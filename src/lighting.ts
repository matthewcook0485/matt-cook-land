import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";

// Static world batches are already in world space. Move diffuse light,
// fog and tile decoding out of the per-pixel path. Keep the standard
// pipeline for WebGPU and for the shadow-receiving cinematic tier.
export function daylight(source: StandardMaterial) {
  const scene = source.getScene();
  if (scene.getEngine().isWebGPU) return source;
  const contact = source.ambientTexture;
  const mat = new ShaderMaterial(
    contact ? "Baked ground" : "Baked district",
    scene,
    {
      vertexSource: `precision highp float;
 attribute vec3 position,normal;attribute vec4 color;attribute vec2 uv;
 uniform mat4 worldViewProjection; uniform vec3 sun; uniform float mist;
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
   vec3 value=ambient+vec3(.67,.557,.39)*diff;
   if(layer==10.)value=vec3(.95,1.,1.06);
   float f=max(0.,gl_Position.w)*mist;
   lit=vec4(color.rgb*value,exp(-f*f));
   #ifdef CONTACT
   ao=uv2;
   #endif
 }`,
      fragmentSource: `precision highp float;
 uniform sampler2D paint;
 varying vec4 surface,lit;
 #ifdef CONTACT
 varying vec2 ao; uniform sampler2D shade;
 #endif
 void main(){
    vec2 p=surface.xy;
    vec3 rgb=textureGrad(paint,(surface.zw+fract(p)*.99+.005)*.25,dFdx(p)*.25,dFdy(p)*.25).rgb*lit.rgb;
    #ifdef CONTACT
    rgb*=texture2D(shade,ao).rgb;
    #endif
    gl_FragColor=vec4(mix(vec3(.77,.84,.88),rgb,lit.a),1.);
 }`,
    },
    {
      attributes: contact
        ? ["position", "normal", "uv", "uv2", "color"]
        : ["position", "normal", "uv", "color"],
      uniforms: ["worldViewProjection", "sun", "mist"],
      samplers: contact ? ["paint", "shade"] : ["paint"],
      defines: contact ? ["#define CONTACT"] : [],
    },
  );
  mat.backFaceCulling = false;
  const paint = source.diffuseTexture!;
  paint.anisotropicFilteringLevel = 1;
  mat.setTexture("paint", paint);
  if (contact) mat.setTexture("shade", contact);
  const sun = scene.getLightByName("Afternoon") as DirectionalLight;
  const sync = () => {
    mat.setVector3("sun", sun.direction.normalizeToNew().scaleInPlace(-1));
    mat.setFloat("mist", scene.fogDensity);
  };
  sync();
  const obs = scene.onBeforeRenderObservable.add(sync);
  mat.onDisposeObservable.add(() => obs.remove());
  return mat;
}
