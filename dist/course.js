// The channels in this original 1024px field hold overlapping tapered grass
// blades, pebble relief and branching weather marks. Each wraps seamlessly.
// Use the same texture in the park, nearby terrain and the wet lighting pass.
const fields=new WeakMap()
export function groundField(scene){
 let field=fields.get(scene)
 if(!field){
   const B=BABYLON
   field=new B.Texture('course.webp',scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE)
   field.wrapU=field.wrapV=B.Texture.WRAP_ADDRESSMODE
   field.anisotropicFilteringLevel=scene.metadata?.software?1:scene.metadata?.fast?2:8
   fields.set(scene,field)
 }
 return field
}
// Physical scales stay locked to metres, even across the park slab and
// streamed terrain cells. Fast mode skips the two taps for surface normals.
export function grade(fast,plaza=false){
 if(fast&&plaza)return `
 {
   // The plaza already includes its own tree and path masks.
   vec3 textureG=texture2D(groundCourse,mat2(.213,.046,-.046,.213)*vPositionW.xz).rgb-.5;
   vec3 lawnG=vec3(.824,.868,.941)+vec3(.98,.944,.71)*textureG.r+.176*textureG.b;
   baseColor.rgb*=baseColor.g-baseColor.r>.024?lawnG:vec3(1.+.375*textureG.g);
 }
 `
 if(fast)return `
 {
   // One texture fetch, including wear. No normal reconstruction or depth pass.
   vec3 site=baseColor.rgb;
   vec3 grainG=texture2D(groundCourse,mat2(.213,.046,-.046,.213)*vPositionW.xz).rgb-.5;
   bool turfG=site.g-site.r>.019&&site.g-site.b>.061;
   bool roadG=abs(site.r-site.b)<.054&&site.r<.607;
   vec3 bladeG=vec3(.819,.866,.924)+vec3(.988,.936,.756)*grainG.r+vec3(.36,.175,.063)*grainG.b;
   float darkenG=grainG.g*(roadG?.908:.414)+grainG.b*(roadG?.254:.091);
   vec3 shadeG=turfG?bladeG:vec3(site.b-site.r>.098?1.:1.+darkenG);
   baseColor.rgb*=clamp(shadeG,.412,1.615);
 }
 `
 return `
 {
   vec3 site=baseColor.rgb;
   vec2 fieldPos=vPositionW.xz;
   // The default yellow-green lawn has only eight levels of green-red.
   // Require a distinct blue deficit as well, protecting cyan and grey.
   float grassG=smoothstep(.008,.031,site.g-site.r)*smoothstep(.027,.096,site.g-site.b);
   float wearG=${plaza?'0.':'(1.-smoothstep(.027,.085,abs(site.r-site.b)))*(1.-smoothstep(.46,.666,site.r))*(1.-grassG)'};
   float waterG=${plaza?'0.':'smoothstep(.06,.112,site.b-site.r)*smoothstep(.03,.099,site.g-site.r)'};
   vec2 fineUV=mat2(.277,.061,-.061,.277)*fieldPos;
   vec3 pellet=texture2D(groundCourse,fineUV).rgb;
   float herb=pellet.r-.5;
   float chip=pellet.g-.5;
   vec2 longUV=mat2(.063,-.047,.047,.063)*fieldPos;
   float stain=texture2D(groundCourse,longUV).b-.5;
   float worn=max(0.,-.291-stain);
   float inkG=chip*(.447+.418*wearG)+stain*(.121+.294*wearG)-worn*.78*wearG;
   vec3 gritG=vec3(1.+inkG)+vec3(.051,.014,-.046)*stain;
   // Damp green pockets, golden thatch and brighter cut tips.
   vec3 clumpG=vec3(.818,.844,.936)+vec3(.54,.265,.09)*stain+vec3(1.12,.982,.837)*herb;
   float nearG=1.-smoothstep(6.,21.,distance(vPositionW,vEyePosition.xyz));
   vec2 bumpG=mix(vec2(.00070,.00023),vec2(.00118,.00026),grassG);
   vec2 rx=texture2D(groundCourse,fineUV+bumpG).rg;
   vec2 rz=texture2D(groundCourse,fineUV+vec2(-bumpG.y,bumpG.x)).rg;
   vec2 ridge=mix(pellet.gg-vec2(rx.y,rz.y),pellet.rr-vec2(rx.x,rz.x),grassG);
   float amount=(1.-waterG)*nearG*(.39+grassG*.38+wearG*.17);
   normalW=normalize(normalW+amount*vec3(ridge.x,0.,ridge.y));
   float rimG=1.-abs(viewDirectionW.y);
   // Project the cut tips toward the eye at grazing angles. Different
   // depths make the grass occlude its own roots without shell geometry.
   vec2 shelter=mat2(.277,.061,-.061,.277)*viewDirectionW.xz;
   vec3 tips=texture2D(groundCourse,fineUV+shelter*min(.096,.034/max(.1,abs(viewDirectionW.y)))).rgb;
   float occlude=smoothstep(.625,.854,tips.r)*nearG;
   clumpG=mix(clumpG,vec3(1.09,1.11,1.008)+vec3(.36,.26,.10)*stain,occlude*.72);
   clumpG+=vec3(.18,.13,.064)*nearG*rimG*max(.0,herb+.27);
   gritG+=wearG*nearG*rimG*vec3(.061,.076,.081)*max(0.,chip+.3);
   baseColor.rgb*=mix(vec3(1.),clamp(mix(gritG,clumpG,grassG),.35,1.66),1.-waterG);
 }
 `
}
