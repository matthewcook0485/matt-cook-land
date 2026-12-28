import { RawTexture2DArray } from "@babylonjs/core/Materials/Textures/rawTexture2DArray";
import { Constants } from "@babylonjs/core/Engines/constants";
import type { Scene } from "@babylonjs/core/scene";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";

// Static world batches are already in world space. Move diffuse light,
// fog and tile decoding out of the per-pixel path. Keep the standard
// pipeline for WebGPU and for the shadow-receiving cinematic tier.
// Native repeat filtering per layer without derivatives across atlas borders.
export async function layers(scene: Scene) {
  if (
    scene.getEngine().isWebGPU ||
    !scene.getEngine().getCaps().texture2DArrayMaxLayerCount
  )
    return;
  try {
    const image = new Image();
    image.src = "/art/surfaces.jpg";
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const bytes = new Uint8Array(16 * 512 * 512 * 4);
    for (let j = 0; j < 16; j++) {
      ctx.drawImage(
        image,
        (j % 4) * 512,
        (j >> 2) * 512,
        512,
        512,
        0,
        0,
        512,
        512,
      );
      bytes.set(ctx.getImageData(0, 0, 512, 512).data, j * 512 * 512 * 4);
    }
    const tex = new RawTexture2DArray(
      bytes,
      512,
      512,
      16,
      Constants.TEXTUREFORMAT_RGBA,
      scene,
      true,
      false,
      Constants.TEXTURE_TRILINEAR_SAMPLINGMODE,
    );
    tex.anisotropicFilteringLevel = 1;
    return tex;
  } catch (err) {
    console.warn("Using atlas filtering", err);
  }
}
export function daylight(source: StandardMaterial, tiles?: RawTexture2DArray) {
  const scene = source.getScene();
  if (scene.getEngine().isWebGPU) return source;
  const contact = source.ambientTexture;
  const mat = new ShaderMaterial(
    contact ? "Baked ground" : "Baked district",
    scene,
    {
      vertexSource: `precision highp float;
 attribute vec3 position,normal;attribute vec4 color;attribute vec2 uv;
 uniform mat4 worldViewProjection; uniform vec3 sun,eye,sunColor; uniform float mist,day;
 varying vec4 surface,lit;
 #ifdef CONTACT
 attribute vec2 uv2; varying vec2 ao;
 #endif
 void main(){
   gl_Position=worldViewProjection*vec4(position,1.);
   float layer=floor(uv.x/512.);
   surface=vec4(uv.x-layer*512.,uv.y,mod(layer,4.),floor(layer/4.));
   float diff=max(0.,dot(normal,sun));
   float up=normal.y*.5+.5;
   vec3 ambient=mix(vec3(.36,.32,.28),vec3(.74,.805,.91),up);
   vec3 value=ambient*mix(vec3(.18,.235,.34),vec3(1.),day)+sunColor*diff;
   if(layer==10. || layer==12. || layer==9.){
      vec3 V=normalize(eye-position);
      float nv=clamp(abs(dot(V,normal)),0.,1.);
      float a=1.-nv;float fresnel=.04+.96*a*a*a*a*a;
      if(layer==10.)value=mix(vec3(3.62,1.79,.81),vec3(1.08,1.15,1.22)+vec3(.77,.88,.95)*fresnel,day);
      else value+=vec3(.42,.51,.57)*fresnel*day;
      // Bounded Cook-Torrance highlight on coated surfaces, evaluated per vertex.
      float rough=layer==9.?.49:.31;
      float a2=rough*rough*rough*rough;
      vec3 halfV=normalize(V+sun);
      float nh=max(0.,dot(normal,halfV));
      float den=1.+nh*nh*(a2-1.);
      float D=a2/(3.14159*den*den);
      float k=(rough+1.)*(rough+1.)*.125;
      float G=diff/(diff*(1.-k)+k)*nv/(nv*(1.-k)+k);
      value+=sunColor*min(.39,D*G*(.04+.96*pow(max(0.,1.-dot(V,halfV)),5.))/(4.*nv+.001));
   }
   float f=max(0.,gl_Position.w)*mist;
   lit=vec4(color.rgb*value,exp(-f*f));
   #ifdef CONTACT
   ao=uv2;
   #endif
 }`,
      fragmentSource: `precision highp float;
 #ifdef LAYERS
 uniform highp sampler2DArray layers;
 #else
 uniform sampler2D paint;
 #endif
 uniform vec3 horizon;
 varying vec4 surface,lit;
 #ifdef CONTACT
 varying vec2 ao; uniform sampler2D shade;
 #endif
 void main(){
    vec2 p=surface.xy;
    #ifdef LAYERS
    vec3 rgb=texture(layers,vec3(p,surface.z+4.*surface.w)).rgb*lit.rgb;
    #else
    vec3 rgb=textureGrad(paint,(surface.zw+fract(p)*.99+.005)*.25,dFdx(p)*.25,dFdy(p)*.25).rgb*lit.rgb;
    #endif
    #ifdef CONTACT
    rgb*=texture2D(shade,ao).rgb;
    #endif
    gl_FragColor=vec4(mix(horizon,rgb,lit.a),1.);
 }`,
    },
    {
      attributes: contact
        ? ["position", "normal", "uv", "uv2", "color"]
        : ["position", "normal", "uv", "color"],
      uniforms: [
        "worldViewProjection",
        "sun",
        "mist",
        "eye",
        "horizon",
        "day",
        "sunColor",
      ],
      samplers: [tiles ? "layers" : "paint", ...(contact ? ["shade"] : [])],
      defines: [
        ...(tiles ? ["#define LAYERS"] : []),
        ...(contact ? ["#define CONTACT"] : []),
      ],
    },
  );
  mat.backFaceCulling = false;
  const paint = source.diffuseTexture!;

  mat.setTexture(tiles ? "layers" : "paint", tiles || paint);
  if (contact) mat.setTexture("shade", contact);
  const sun = scene.getLightByName("Afternoon") as DirectionalLight;
  const sync = () => {
    mat.setVector3("sun", sun.direction.normalizeToNew().scaleInPlace(-1));
    mat.setVector3("eye", scene.activeCamera!.position);
    mat.setColor3("horizon", scene.fogColor);
    mat.setFloat(
      "day",
      Math.max(0, Math.min(1, (sun.intensity - 0.12) / 0.94)),
    );
    mat.setColor3("sunColor", sun.diffuse.scale(sun.intensity * 0.63));
    mat.setFloat("mist", scene.fogDensity);
  };
  sync();
  const obs = scene.onBeforeRenderObservable.add(sync);
  mat.onDisposeObservable.add(() => obs.remove());
  return mat;
}

// One immutable buffer per cell. The camera-facing rotation and fog are
// per-vertex, so walking never rewrites a forest of billboard positions.
export function leaves(source: StandardMaterial) {
  const scene = source.getScene();
  if (scene.getEngine().isWebGPU) return source;
  const mat = new ShaderMaterial(
    "Canopy cutout",
    scene,
    {
      vertexSource: `precision highp float;
attribute vec3 position,normal; attribute vec4 color; attribute vec2 uv;
uniform mat4 worldViewProjection;uniform vec3 eye;uniform float mist;
varying vec4 tint; varying vec2 v;
void main(){
 vec2 delta=normal.xy-eye.xz;
 vec2 edge=vec2(-delta.y,delta.x)*normal.z*inversesqrt(max(dot(delta,delta),.02));
 gl_Position=worldViewProjection*vec4(normal.x+edge.x,position.y,normal.y+edge.y,1.);
 float f=max(0.,gl_Position.w)*mist;
 tint=vec4(color.rgb*(1.03-.26*uv.y),exp(-f*f));v=uv;
}`,
      fragmentSource: `precision mediump float;
varying vec4 tint; varying vec2 v; uniform sampler2D tree; uniform vec3 horizon; uniform vec3 season;
void main(){
 vec4 leaf=texture2D(tree,v);
 if(leaf.a<.42)discard;
 gl_FragColor=vec4(mix(horizon,leaf.rgb*tint.rgb*season,tint.a),1.);
}`,
    },
    {
      attributes: ["position", "normal", "uv", "color"],
      uniforms: ["worldViewProjection", "eye", "mist", "season", "horizon"],
      samplers: ["tree"],
      needAlphaTesting: true,
    },
  );
  mat.backFaceCulling = false;
  mat.setTexture("tree", source.diffuseTexture!);
  const sun = scene.getLightByName("Afternoon") as DirectionalLight;
  scene.onBeforeRenderObservable.add(() => {
    mat.setVector3("eye", scene.activeCamera!.position);
    mat.setFloat("mist", scene.fogDensity);
    mat.setColor3("horizon", scene.fogColor);
    mat.setColor3("season", sun.diffuse.scale(0.28 + sun.intensity * 0.74));
  });
  return mat;
}
