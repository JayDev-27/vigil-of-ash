import { coarse, sideways } from './mobile.js'
import { seaFragment, tideVertex } from './tide.js'
import { wildRoads } from './paths.js'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { V, min, pi, clamp } from './mesh.js'

const common = `
uniform float time;
uniform vec3 lamps[12];
uniform vec3 tints[12];
uniform sampler2D env;
uniform sampler2D shade;
uniform mat4 actorVP;
uniform sampler2D actorShade,roads;
uniform mat4 lightVP, fieldVP;
uniform sampler2D fieldShade;
float exterior(vec3 p){
 return max(max(smoothstep(8.,17.,p.z),smoothstep(17.,24.,abs(p.x))),smoothstep(69.,75.,-p.z));
}
uniform float night, reflected;
uniform sampler2D grain;
const vec3 moon=vec3(-.29,.347,-.892);
float hash(vec2 p);
float cloudNoise(vec2 uv){
 return texture2D(grain,uv/256.).x;
}
float ridge(vec2 q) {
 float v=0.;
 for(int i=0;i<7;i++){
   v+=(cloudNoise(q)-.5)*exp2(-.86*float(i));
   q=mat2(1.66,-1.21,1.21,1.66)*q+3.4;
 }
 return v;
}
vec3 moonSky(vec3 d){
 float mu=length(d-moon);
 float halo=.005/(.019+mu*mu);
 vec3 blue=vec3(.44,.62,.92);
 vec3 c=blue*(.016+halo*.82);
 vec2 q=d.xz/(.41+max(-.18,d.y))*4.4+vec2(138.+time*.009,31.);
 float turbulence=ridge(q);
 float clouds=turbulence+.067+(.23-min(.23,d.y))*.6-.68*exp(-mu*11.);
 float coverage=smoothstep(-.04,.09,clouds);
 float edge=1.-smoothstep(.015,.44,clouds);
 float radiance=(.014+halo*2.5+.26*exp(-mu*4.))*(.21+edge*edge);
 float stars=smoothstep(.9989,1.,hash(floor(d.xy*1190.)))*.56;
 vec2 horizon=normalize(d.xz+vec2(.0001));
 float ribbon=d.y-.24-.09*sin(9.*horizon.x+time*.079)-.046*cos(17.*horizon.y+time*.162);
 float ray=cloudNoise(horizon*97.+time*.22)+.33*cloudNoise(horizon*341.+time*.156);
 float frost=smoothstep(63.,101.,-cameraPosition.z);
 vec3 aurora=vec3(.033,.263,.192)*frost*exp(-abs(ribbon)*10.)*ray*smoothstep(-.01,.076,ribbon+.053);
 c+=aurora;
 float maria=.93+.96*ridge(d.xy*164.)+.44*ridge(d.xy*392.);
 vec3 corona=vec3(.84,.88,1.)*(halo+max(.23,maria)*(1.-smoothstep(.029,.031,mu))*2.79);
 c=mix(c+stars+corona,blue*(radiance+.019)+vec3(.24,.25,.3)*radiance,coverage);
 return mix(c,vec3(.057,.091,.138),1.-smoothstep(-.095,.115,d.y));
}
const vec3 sun=vec3(.364,.385,-.848);
float hash(vec2 p){return fract(sin(dot(p,vec2(41.32,289.14)))*4375.347);}
vec3 sky(vec3 dir){
 float mu=length(dir-sun);
 vec2 uv=vec2(atan(dir.x,-dir.z)*.159155+.548, .5+asin(clamp(dir.y,-1.,1.))*.31831-.11);
 vec3 c=texture2D(env,uv).rgb;
 float gray=dot(c,vec3(.32,.56,.12));
 c*=vec3(.84,.89,1.);
 c=mix(vec3(gray),c,.38)*vec3(.235,.443,.786);
 c*=smoothstep(0.,1.7,gray)+.06;
 c=mix(c,c*vec3(2.42,1.24,.56),exp(-mu*3.65));
 c+=vec3(1.,.59,.19)*(.085/(.042+mu*mu)+6.*exp(-mu*29.));
 c=c*.58/(1.+.32*c);
 if(night<.01)return c;
 #ifdef SKY
 return mix(c,moonSky(dir),night);
 #else
 return mix(c,vec3(.053,.094,.18)+vec3(.47,.61,.84)/(.18+21.*dot(dir-moon,dir-moon)),night);
 #endif
}
vec3 air(vec3 c,vec3 p){
 vec3 delta=p-cameraPosition;
 float d=length(delta);
 float glow=pow(max(dot(normalize(delta),sun),0.),14.);
 float low=exp(-max(p.y-.2,0.)*.88);
 float inside=smoothstep(33.,40.,-p.z)*(1.-exterior(p));
 glow=mix(glow,pow(max(dot(normalize(delta),moon),0.),16.),night);
 vec3 fog=mix(vec3(.059,.101,.153),vec3(.054,.025,.043),inside);
 float field=exterior(cameraPosition);
 fog=mix(fog,vec3(.165,.219,.277)+vec3(.19,.106,.036)*glow,field);
 fog=mix(fog,vec3(.05,.093,.153)+vec3(.23,.29,.46)*glow,field*night);
 float alpine=smoothstep(62.,108.,-cameraPosition.z);
 fog=mix(fog,vec3(.27,.363,.502)*(1.-.35*night),alpine*.54);
 // Keep the mid-distance stonework legible against the backlit sky.
 float fortress=(1.-smoothstep(23.,33.,abs(p.x)))*smoothstep(-78.,-70.,p.z)*(1.-smoothstep(17.,23.,p.z))*smoothstep(1.,9.,p.y);
 float k=1.-exp(-d*(.0041+low*.011+max(0.,d-42.)*mix(.00058,.000051,field))*(1.-.62*fortress*field));
 glow*=1.-fortress*.51;
 c=mix(c,fog*(.58+low*.94),min(.94,k));
 return c+glow*mix(vec3(1.,.63,.23),vec3(.46,.66,1.),night)*min(1.,d*.0041)*(1.-inside)*(1.-night*.7);
}
`
const vertex = `
uniform float time;
varying vec3 wp,wn,vc,local;
varying vec2 tex;
void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 #ifdef SAIL
 float bow=sin(3.14159*uv.y)*sin(3.14159*uv.x);
 world.x+=bow*.096*sin(time*2.85+world.z+world.y);
 world.z+=bow*(.21*sin(time*1.53+world.x*.63)+.066*cos(time*4.5+world.y*2.7));
 #endif
 #ifdef WIND
 float amount=uv.y;
 world.x+=amount*(.08*sin(1.85*time+world.x*.81+world.z*.53)+.042*cos(time*3.41+world.z*1.75));
 world.z+=amount*.049*cos(2.03*time+world.x*.61);
 #endif
 wp=world.xyz;wn=normalize(mat3(modelMatrix)*normal);
 vc=color;tex=uv;local=position;gl_Position=projectionMatrix*viewMatrix*world;
}`
const fragment =
  common +
  `
varying vec3 wp,wn,vc,local;
varying vec2 tex;
uniform sampler2D albedo, normals;
uniform float strength,gloss,metal,gain;
uniform sampler2D track,trackNormal;
uniform vec4 sight;
float shadow(vec3 p,float ndl){
 bool wide=exterior(p)>.5;
 vec3 uv=((wide?fieldVP:lightVP)*vec4(p,1.)).xyz*.5+.5;
 if(max(abs(uv.x-.5),abs(uv.y-.5))>.497)return 1.;
 float depth=uv.z-.00034-.00064*(1.-ndl),s=0.;
 for(int i=0;i<4;i++){
   vec2 offset=vec2(float(i%2)-.5,float(i/2)-.5);
   s+=step(depth,wide?texture2D(fieldShade,uv.xy+offset*.00033).r:texture2D(shade,uv.xy+offset*.00045).r);
 }
 float base=.16+.21*s;
 vec3 a=(actorVP*vec4(p,1.)).xyz*.5+.5;
 float border=max(abs(a.x-.5),abs(a.y-.5));
 if(border<.5 && a.z<1.&&a.z>0.){
  float penumbra=0.;
  for(int j=0;j<4;j++){
   vec2 offset=vec2(float(j%2)-.5,float(j/2)-.5)*.00165;
   penumbra+=step(a.z-.00095-.00074*(1.-ndl),texture2D(actorShade,a.xy+offset).r);
  }
  base*=mix(.18+penumbra*.205,1.,smoothstep(.41,.5,border));
 }
 return base;
}
void main(){
 if(reflected>.5&&wp.y<.056)discard;
 #ifdef CRAG
 float nearRock=distance(wp,cameraPosition);
 if(nearRock<1.97&&hash(floor(gl_FragCoord.xy))>smoothstep(1.13,1.97,nearRock))discard;
 #endif
 #if defined(BRUSH) || defined(WIND)
 float eye=distance(wp,cameraPosition);
 if(eye<3.26&&hash(floor(gl_FragCoord.xy))>smoothstep(2.22,3.26,eye))discard;
 // Dither only the foliage that intersects the sight line to the knight.
 if(eye<10. && sight.w>.5 && reflected<.5){
   vec3 arm=sight.xyz-cameraPosition;
   float f=dot(wp-cameraPosition,arm)/max(.01,dot(arm,arm));
   if(f>0.&&f<1.055){
     float gap=length(wp-cameraPosition-arm*f);
     if(gap<1.68&&hash(floor(gl_FragCoord.xy))>smoothstep(.79,1.68,gap))discard;
   }
 }
 #endif
 // Soften a stair rail or pier crossing the shoulder camera indoors.
 if((wp.y>89. || (wp.z>150. && sight.w>1.5)) && sight.w>.5){
   vec3 arm=sight.xyz-cameraPosition;
   float f=dot(wp-cameraPosition,arm)/max(.01,dot(arm,arm));
   if(f>0.&&f<.83){
     float gap=length(wp-cameraPosition-arm*f);
     if(gap<.93&&hash(floor(gl_FragCoord.xy))>smoothstep(.38,.93,gap))discard;
   }
 }
 vec3 base=vc;
 vec3 n=normalize(wn)*(gl_FrontFacing?1.:-1.);
 #ifdef PAINT
 vec4 t=texture2D(albedo,tex);
 #ifdef ROOTED
 #ifdef TURF
 float endFade=smoothstep(.04,.33,min(tex.x,1.-tex.x));
 if(t.a*endFade<.36)discard;
 #else
 if(t.a<.27)discard;
 #endif
 base*=.42+.72*tex.y;
 #else
 if(t.a<.4)discard;
 #endif
 base*=t.rgb;
 #ifdef SKIN
 // The scan's closed eyelids have a folded UV seam. Project the eyes on
 // the local frontal plane so the tear ducts and lids meet continuously.
 vec2 eye=vec2(abs(local.x)-.0344,.0424-local.y);
 float a=eye.x/.0176;
 float browY=eye.y+.011+.0045*a-.004*a*a;
 float eyebrow=smoothstep(0.,.67,1.22-abs(a))*(1.-smoothstep(.001,.0057,abs(browY)));
 base*=1.-eyebrow*.78;
 float shape=max(0.,1.-a*a);
 float mid=eye.y+.0027*a;
 float blink=smoothstep(.0,.062,abs(mod(time+.742,4.89)-2.4));
 float top=mid+mix(-.004,.00356,blink)*shape;
 float bottom=.00355*shape-mid;
 float edge=min(min(top,bottom),(.0176-abs(eye.x)));
 float iris=length(eye*vec2(1.,.93));
 float occlusion=1.-.65*smoothstep(.033,.073,local.y);
 occlusion*=1.-.62*smoothstep(.046,.086,abs(local.x));
 base*=mix(vec3(.61,.52,.45),vec3(1.),smoothstep(.005,.022,iris));
 base*=occlusion;
 float cut=abs(local.x-.051-.32*(local.y-.038)+.00053*sin(local.y*680.));
 float scar=(1.-smoothstep(.0002,.0018,cut))*smoothstep(.0,.015,.043-abs(local.y-.041));
 base*=mix(vec3(1.),vec3(.91,.61,.63),scar);
 vec3 color=mix(vec3(.062,.075,.068),vec3(.33,.281,.22),smoothstep(.0057,.0063,iris));
 color=mix(vec3(.005),color,smoothstep(.0023,.0031,iris));
 color+=vec3(.026,.064,.082)*(1.-smoothstep(.003,.0052,iris));
 color*=.44+.56*smoothstep(.0,.004,top);
 color+=vec3(.9,1.,1.2)*(1.-smoothstep(.0004,.0013,length(eye-vec2(.002*sign(local.x),-.0017))));
 float lid=1.-smoothstep(.0004,.002,abs(top));
 base*=1.-.67*lid*smoothstep(0.,.52,shape);
 base=mix(base,color,smoothstep(-.0005,.00046,edge));
 #endif
 #endif
 #ifdef LITGLASS
 gl_FragColor=vec4(air(base*gain,wp),1.);
 return;
 #endif
 #ifdef STONE
 vec3 s=texture2D(albedo,tex).rgb;
 vec3 st=texture2D(normals,tex).xyz*2.-1.;
 #if defined(ASHLAR) || defined(SHINGLE)
 // World-aligned joints continue across the corners of the tower drums.
 // A narrow bevel and chipped mortar stay resolved beyond the causeway.
 float axis=abs(n.x)>abs(n.z)?wp.z:wp.x;
 #ifdef SHINGLE
 vec2 course=vec2(axis*2.4,wp.y*2.94);
 #else
 vec2 course=vec2(axis*.87,wp.y*1.91);
 #endif
 course+=.052*(texture2D(normals,(wp.xy+vec2(wp.z,0.))*.14).rg-.5);
 float row=floor(course.y);
 course.x+=mod(row,2.)*.5+cloudNoise(vec2(row,0.))*.32;
 vec2 uv=fract(course);
 vec2 seam=min(uv,1.-uv)*vec2(1.6,1.);
 float grainK=cloudNoise(floor(course)+.5);
 float weather=cloudNoise(vec2(axis*.92,wp.y*.18)+wp.z*.017);
 float joint=1.-smoothstep(.005,.071,min(seam.x,seam.y));
 float lip=smoothstep(.855,.966,uv.y)*(1.-joint);
 float cut=smoothstep(.79,.98,abs(n.y));
 #ifdef SHINGLE
 s*=vec3(.74,.83,1.14)*(.68+grainK*.77)*(.7+weather*.64)*(1.-.57*joint+.69*lip);
 #else
 s*=mix((.71+.62*grainK)*(.61+.64*weather)*(1.-.68*joint+.57*lip),1.,cut);
 #endif
 st.y+=(lip-.57*joint)*.53;
 #endif
 #ifdef EARTH
 vec2 q=wp.xz;
 float center=1.18*sin((q.y-48.)*.158)*smoothstep(48.,56.,q.y)*(1.-smoothstep(61.,69.,q.y));
 float path=abs(q.x-center);
 float lane=abs(abs(q.x)-32.-1.6*sin(q.y*.172));
 path=min(path+step(q.y,9.)*30.,min(lane,abs(q.y+82.)+.4*sin(q.x)));
 float edge=texture2D(albedo,q*.055).g;
 float erosion=1.-smoothstep(1.27,2.41,path+.24*cos(2.7*q.y)+.36*sin(1.4*q.x+q.y)+edge*1.8);
 float r=texture2D(roads,q/vec2(240.,360.)+.5).r;
 erosion=max(erosion*(1.-smoothstep(80.,89.,abs(q.y))),smoothstep(.12,.9,r+.09*sin(q.x*2.32+q.y)+.31*edge));
 erosion*=.9+.10*sin(3.8*path);
 float hue=cloudNoise(q*.12);
 s*=mix(vec3(.76,.92,.72),vec3(1.38,1.05,.87),hue);
 s=mix(s*vec3(.55,.695,.54),texture2D(track,q*.23).rgb,erosion);
 st=mix(st,texture2D(trackNormal,q*.23).xyz*2.-1.,erosion);
 vec3 micro=texture2D(albedo,q*.59+q.yx*.21).rgb;
 s*=.76+1.15*micro;
 s=mix(s,s*vec3(.71,1.28,.83),smoothstep(43.,66.,-wp.x));
 base*=s*gain*(.49+1.82*edge);
 #else
 float lum=dot(s,vec3(.29,.57,.14));
 base*=mix(vec3(lum),s,.29)*gain;
 #endif
 vec3 dx=dFdx(wp),dy=dFdy(wp);
 vec2 du=dFdx(tex),dv=dFdy(tex);
 vec3 t0=cross(dy,n),t1=cross(n,dx);
 vec3 tangent=t0*du.x+t1*dv.x,binormal=t0*du.y+t1*dv.y;
 n=normalize(n+(tangent*st.x+binormal*st.y)*strength*inversesqrt(max(max(dot(tangent,tangent),dot(binormal,binormal)),.0000000001)));
 #endif
 #ifdef STEEL
 vec2 uv=wp.xy*1.67+wp.zy*vec2(1.8,.2);
 vec3 scratch=texture2D(normals,uv).rgb-.5;
 n=normalize(n+scratch*.49);
 base*=.55+.97*texture2D(albedo,uv).g;
 base*=.63+.82*texture2D(albedo,tex*.88).r;
 #endif
 #ifdef WIND
 n=normalize(vec3(wn.x,.97,wn.z));
 #endif
 #if defined(STONE) || (defined(WIND) && !defined(ROOTED))
 float snow=smoothstep(84.,101.,-wp.z+3.6*cloudNoise(wp.xz*.7));
 snow*=smoothstep(.31,.87,n.y+.14*cloudNoise(wp.xz*3.6));
 base=mix(base,vec3(.72,.805,.916)*(.63+.5*cloudNoise(wp.xz*1.2)),snow*.92);
 #endif
 vec3 view=normalize(cameraPosition-wp);
 vec3 l=normalize(vec3(.54,.83,-.43));
 float outdoors=max(exterior(wp),1.-smoothstep(32.,38.,-wp.z));
 float nl=max(0.,dot(l,n)),shadeK=shadow(wp,nl)*outdoors;
 float fres=pow(1.-clamp(dot(n,view),0.,1.),4.);
 vec3 amb=mix(vec3(.024,.031,.043),vec3(.21,.33,.51),n.y*.5+.5);
 amb+=vec3(.16,.21,.31)*max(0.,dot(n,normalize(vec3(-.55,.41,.52))));
 amb*=mix(vec3(.72,.49,.52),vec3(1.),outdoors);
 float dusk=night*outdoors;
 amb*=mix(vec3(1.),vec3(.31,.345,.415),dusk);
 vec3 sunlight=mix(vec3(.91,.65,.34),vec3(.181,.282,.51),dusk)*shadeK;
 vec3 diff=amb+sunlight*nl;
 #if defined(ASHLAR) || defined(SHINGLE)
 float inKeep=smoothstep(-79.,-68.,wp.z)*(1.-smoothstep(17.,23.,wp.z))*(1.-smoothstep(24.,31.,abs(wp.x)));
 vec3 rimlight=vec3(.33,.43,.63)*pow(max(dot(n,normalize(vec3(-.88,.39,.29))),0.),3.);
 diff+=inKeep*(rimlight*(.46+.66*night)+vec3(.059,.061,.086));
 // Warm light escaping window galleries; illumination is fixed to the facade.
 vec2 tower=vec2(abs(wp.x)-8.36,wp.z-12.59);
 float roundness=length(tower);
 float openings=pow(max(0.,cos(8.*atan(tower.x,tower.y))),5.);
 float glowTower=exp(-abs(roundness-3.88)*1.27)*openings*(exp(-abs(wp.y-12.54)*.52)+.63*exp(-abs(wp.y-21.61)));
 float roseGlow=exp(-abs(length(vec2(wp.x,wp.y-11.69))-1.15)*1.51-abs(wp.z-14.1))+
 exp(-abs(length(vec2(wp.x,wp.y-31.93))-2.96)*.86-abs(wp.z+29.82));
 diff+=vec3(2.77,.884,.203)*(glowTower+roseGlow)*(.55+night*.83);
 #endif
 #ifdef WIND
 float scatter=pow(max(0.,dot(view,-l)),2.);
 diff+=vec3(.54,.416,.201)*(.22+scatter)*shadeK*(1.-.57*dusk);
 #endif
 if(wp.y>89.){
   float side=.5+.5*n.y;
   diff=mix(vec3(.043,.036,.047),vec3(.17,.205,.287),side);
   diff+=vec3(.18,.21,.32)*max(0.,dot(n,normalize(vec3(.28,.37,-.84))))*mix(.4,1.,night);
   sunlight=vec3(.04,.053,.09);
   #ifdef BRUSH
    vec2 grainPos=vec2(wp.x+wp.z,wp.y-wp.z*.04);
    float grainLine=sin(grainPos.y*127.+8.*cloudNoise(grainPos*vec2(1.7,20.)));
    base*=.98+.124*grainLine+.062*sin(grainPos.y*295.);
   #endif
 }
 vec3 spec=sunlight*pow(max(dot(n,normalize(l+view)),0.),gloss)*2.;
 for(int i=0;i<12;i++){
   vec3 d=lamps[i]-wp;
   float ds=dot(d,d);
   if(ds<92.){
     vec3 le=d*inversesqrt(ds+.0001);
     vec3 power=tints[i]*mix(vec3(1.),vec3(.8,.98,1.36),dusk)*(1.-ds/92.)/(.39+ds);
     diff+=power*(max(.0,dot(le,n))+.09);
     spec+=power*pow(max(dot(n,normalize(le+view)),0.),gloss)*1.8;
   }
 }
 #if defined(STEEL) || (defined(PAINT) && !defined(SKIN))
 float backlight=pow(clamp(dot(n,normalize(vec3(-.55,.49,.48))),0.,1.),2.);
 diff+=vec3(.27,.363,.51)*dusk*(.48+backlight);
 #endif
 vec3 ref=reflect(-view,n);
 vec3 refl=vec3(.25,.36,.56)*smoothstep(-.46,.75,ref.y);
 #ifdef STEEL
 refl=sky(ref)*.46+vec3(.06,.078,.104);
 refl*=.07+smoothstep(-.18,.25,ref.y);
 refl+=vec3(1.5,1.34,.98)*pow(max(dot(ref,normalize(vec3(.72,.29,-.61))),0.),29.);
 refl+=vec3(.89,1.17,1.52)*pow(max(dot(ref,normalize(vec3(-.28,.48,.44))),0.),14.);
 #endif
 vec3 c=base*diff*(1.-metal*.67);
 #ifdef SKIN
 c=base*(diff*.49+vec3(.22,.237,.272));
 fres*=.05;spec*=.03;
 #endif
 #ifdef BRUSH
 c*=.91;
 fres*=.18;spec*=.076;
 #endif
 #ifdef STONE
 float rain=texture2D(albedo,wp.xz*.166).g;
 // Damp stone gathers moss in cool crevices. Scatter the wet highlights
 // with the material map rather than giving every surface the same gloss.
 #ifndef EARTH
 float moss=smoothstep(.52,.99,cloudNoise(wp.xz*.59+wp.xy*.65)+.37*rain)
            *(1.-smoothstep(1.5,14.,wp.y))*(1.-smoothstep(78.,98.,-wp.z));
 c=mix(c,c*vec3(.57,.86,.38),moss*.85);
 c+=spec*mix(.002,.024,smoothstep(.07,.31,rain));
 #else
 float wetPath=smoothstep(.32,.71,cloudNoise(wp.xz*.59)+rain*.23)*max(erosion,.18);
 c*=1.-.29*wetPath;
 c+=wetPath*(spec*.073+refl*.16*fres);
 #endif
 if(wp.y<.42 && n.y>.61){
   float wet=smoothstep(.02,.23,rain);
   c*=.74;
   c+=(vec3(.035,.059,.091)+spec*.092)*wet*(.28+.72*fres);
 }
 #endif
 c+=(spec+refl*(.52+.48*outdoors))*mix(vec3(.009+.11*fres),base,metal);
 c+=vec3(.16,.21,.26)*fres*.104;
 c*=.51+.49*smoothstep(-.04,.48,wp.y);
 if(wp.y>89.){
    float key=shadow(wp,nl);
    c*=.78+.22*key;
    c+=vec3(.12,.086,.048)*(1.-exp(-length(cameraPosition-wp)*.008));
 }
 gl_FragColor=vec4(air(c,wp),1.);
}`
const waterFrag =
  common +
  `
varying vec3 pos;
varying vec4 clip;
uniform sampler2D mirror,noiseTex;
uniform vec4 ripples[8];
void main(){
 vec2 p=pos.xz,uv=clip.xy/clip.w*.5+.5;
 vec2 wave=texture2D(noiseTex,p*.056+time*vec2(.013,.006)).xy-.5;
 wave+=texture2D(noiseTex,p*.129-time*vec2(.009,.017)).yx-.5;
 float coast=smoothstep(141.,154.,p.y);
 wave*=.17+coast*.53;
 wave+=coast*vec2(.028*cos(p.y*2.+p.x*.71+time*1.6),.07*sin(p.y*4.4+time*1.3));
 float foam=0.;
 for(int i=0;i<8;i++){
  vec4 r=ripples[i];
  vec2 diff=p-r.xy;float dist=length(diff);
  float age=time-r.z, f=dist-age*r.w;
  if(age>0.&&age<1.5&&abs(f)<.46){
    float w=sin(f*38.)*exp(-abs(f)*8.)*(1.-age/1.5);
    wave+=w*.18*diff/max(.02,dist);foam+=max(w,0.);
  }
 }
 vec3 n=normalize(vec3(wave.x,1.,wave.y));
 vec3 view=normalize(cameraPosition-pos);
 vec3 ref=texture2D(mirror,clamp(vec2(uv.x,1.-uv.y)+wave*vec2(.18,.62),.002,.998)).rgb;
 float f=pow(1.-max(0.,dot(view,n)),3.);
vec3 depths=mix(vec3(.005,.012,.019),vec3(.005,.076,.071),smoothstep(43.,58.,-p.x));
 vec3 c=mix(depths,ref*vec3(.8,.91,.99),.38+.57*f);
 float glint=max(0.,dot(reflect(-view,n),mix(sun,moon,night)));
 c+=mix(vec3(.91,.61,.26),vec3(.68,.83,1.),night)*pow(glint,270.)*1.72;
 for(int i=0;i<12;i++){
  vec3 d=lamps[i]-pos;
  float spec=pow(max(dot(normalize(normalize(d)+view),n),0.),160.);
  c+=tints[i]*(spec*2.+.025)/(.55+dot(d,d));
 }
 float sand=p.y+1.75*sin(p.x*.22)+.91*cos(p.x*.63);
 float froth=(1.-smoothstep(.1,.99,abs(sand-147.-.62*cos(time*.97+wave.y*9.))))*coast;
 c+=foam*vec3(.19,.27,.32)+vec3(.38,.52,.64)*froth;
 gl_FragColor=vec4(air(c,pos),1.);
}`
const screenVS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const post = `
uniform sampler2D frame,depth,bloom,lastRoom;
uniform float dissolve;
uniform vec2 px;
uniform vec3 sunPos;
uniform float hit,fade,night,focus;
varying vec2 v;
float dist(vec2 uv){return .09/(1.-texture2D(depth,uv).r*.999814815);}
vec3 curve(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec3 c=texture2D(frame,v).rgb;
 float z=dist(v),ao=0.;
 if(focus>0.&&z>focus+.48){
   float blur=clamp((z-focus-.48)*.68,0.,1.)*6.8;
   vec2 v0=vec2(.5,.866);
   for(int j=0;j<18;j++){
     v0=mat2(-.737,.675,-.675,-.737)*v0;
     c+=texture2D(frame,v+px*v0*sqrt(float(j)+1.)*blur*.234).rgb;
   }
   c/=19.;
 }
 vec2 d=vec2(.819,.573);
 for(int i=0;i<12;i++){
  d=mat2(-.737,.675,-.675,-.737)*d;
  float r=(1.+float(i))*.083;
  vec2 o=d*r*clamp(295./z,4.,42.)*px;
  float a=z-dist(v+o),b=z-dist(v-o);
  float f=.02+z*.0008+r*.028;
  float x=smoothstep(f*.16,f,a)*(1.-smoothstep(.24,1.22,a));
  float y=smoothstep(f*.16,f,b)*(1.-smoothstep(.24,1.22,b));
  ao+=(x+y)*smoothstep(-.03,f*2.,a+b);
 }
 c*=1.-min(.64,ao*.064);
 vec3 glow=texture2D(bloom,v).rgb;
 c+=glow*.375;
 if(sunPos.z>0.&&length(sunPos.xy-v)<.76){
  vec2 toSun=sunPos.xy-v;
  float scatter=0.;
  vec2 s=v+toSun*.009*fract(dot(gl_FragCoord.xy,vec2(.856,.239)));
  for(int i=0;i<22;i++){
   s+=toSun*.035;
   scatter+=smoothstep(.99982,.99995,texture2D(depth,s).r);
  }
  c+=mix(vec3(1.,.607,.24),vec3(.51,.66,1.),night)*scatter*.0024*exp(-5.*length(toSun));
 }
 float vig=dot(v-.5,v-.5);
 c*=1.-.94*vig;
 c=curve(c*.72);
 c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.075);
 c=pow(max(c,vec3(0.)),vec3(.47));
 c+=vec3(.004,.008,.017);
 c+=vec3(.88,.026,.008)*vig*hit*2.;
 c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.017;
 if(dissolve>0.) {
   vec2 uv=.5+(v-.5)*(1.-.062*(1.-dissolve));
   vec3 prior=texture2D(lastRoom,uv).rgb;
   c=mix(c,prior,smoothstep(.0,1.,dissolve));
 }
 gl_FragColor=vec4(c*fade,1.);
}`
const blur = `
uniform sampler2D source;
uniform vec2 stepUV;
uniform float threshold;
varying vec2 v;
void main(){
 vec3 c=vec3(0.);float weight=0.;
 for(int i=-6;i<=6;i++){
  float w=exp(-.072*float(i*i));
  vec3 a=texture2D(source,v+float(i)*stepUV).rgb;
  c+=max(min(a,vec3(10.))-threshold,vec3(0.))*w;weight+=w;
 }
 gl_FragColor=vec4(c/weight,1.);
}`
export const u = (v) => ({ value: v })
export async function renderKit(el, progress) {
  const ren = new T.WebGLRenderer({ canvas: el, powerPreference: 'high-performance', antialias: false })
  if (!ren.extensions.has('EXT_color_buffer_float') && !ren.extensions.has('EXT_color_buffer_half_float'))
    throw new Error('WebGL floating-point color targets are required')
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(52, 1, 0.09, 486)
  const reflectCam = cam.clone(),
    light = new T.OrthographicCamera(-27, 27, 36, -36, 0.1, 135)
  const rt = (depthBuffer = false) => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer })
  const frame = rt(true),
    mirror = rt(true),
    glowA = rt(),
    glowB = rt()
  frame.depthTexture = new T.DepthTexture(1, 1)
  const shadow = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048) })
  const fieldShade = new T.WebGLRenderTarget(3072, 3072, { depthTexture: new T.DepthTexture(3072, 3072) })
  const manager = new T.LoadingManager()
  manager.onProgress = (_, done, total) => progress?.(0.07 + (0.46 * done) / total, 'Gathering textures')
  if (window.vigilAssets) manager.setURLModifier((url) => window.vigilAssets[url] || url)
  const loader = new T.TextureLoader(manager)
  const [faceData, skin, hdr, ...maps] = await Promise.all([
    new T.FileLoader(manager).setResponseType('arraybuffer').loadAsync('./art/visage.bin'),
    loader.loadAsync('./art/visage.jpg'),
    new HDRLoader(manager).loadAsync('./art/sky.hdr'),
    ...[
      'castle_brick_01',
      'mossy_rock',
      'monastery_stone_floor',
      'withered_grass',
      'stony_dirt_path',
      'rock_face_03',
    ].flatMap((id) =>
      ['diff', 'nor_gl'].map(async (k) => {
        let t = await loader.loadAsync('./art/' + id + '_' + k + '.jpg')
        t.wrapS = t.wrapT = T.RepeatWrapping
        t.anisotropy = 4
        if (k === 'diff') t.colorSpace = T.SRGBColorSpace
        return t
      }),
    ),
  ])
  hdr.wrapS = T.RepeatWrapping
  const pixels = new Uint8Array(256 * 256)
  let seed = 6324
  for (let j = 0; j < pixels.length; j++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    pixels[j] = seed >>> 24
  }
  const grain = new T.DataTexture(pixels, 256, 256, T.RedFormat)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.minFilter = grain.magFilter = T.LinearFilter
  grain.needsUpdate = true
  // The same road splines are painted into the terrain mask and the chart.
  const sheet = document.createElement('canvas')
  sheet.width = 1536
  sheet.height = 2304
  const ctx = sheet.getContext('2d')
  ctx.setTransform(1536 / 240, 0, 0, 1536 / 240, 768, 1152)
  ctx.fillStyle = '#000'
  ctx.fillRect(-120, -180, 240, 360)
  ctx.lineCap = ctx.lineJoin = 'round'
  for (let path of wildRoads) {
    ctx.beginPath()
    for (let [x, z] of path) ctx.lineTo(x, z)
    for (let [width, value] of [
      [4.33, 41],
      [3.6, 99],
      [3.08, 178],
      [2.35, 239],
    ]) {
      ctx.lineWidth = width
      ctx.strokeStyle = 'rgb(' + value + ',0,0)'
      ctx.stroke()
    }
  }
  const roads = new T.CanvasTexture(sheet)
  roads.flipY = false
  const actorShadow = new T.WebGLRenderTarget(1024, 1024, { depthTexture: new T.DepthTexture(1024, 1024) })
  const actorLight = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 45)
  actorLight.layers.set(2)
  const U = {
    roads: u(roads),
    actorVP: u(new T.Matrix4()),
    actorShade: u(actorShadow.depthTexture),
    grain: u(grain),
    reflected: u(0),
    time: u(0),
    hulls: u([new T.Vector4(), new T.Vector4()]),
    way: u(new T.Vector2()),
    env: u(hdr),
    lamps: u(Array.from({ length: 12 }, () => V(0, -40, 0))),
    tints: u(Array.from({ length: 12 }, () => V())),
    shade: u(shadow.depthTexture),
    lightVP: u(new T.Matrix4()),
    fieldVP: u(new T.Matrix4()),
    fieldShade: u(fieldShade.depthTexture),
    track: u(maps[8]),
    trackNormal: u(maps[9]),
    night: u(1),
    focus: u(0),
    sight: u(new T.Vector4(0, 0, 0, 0)),
  }
  const ripples = Array.from({ length: 8 }, () => new T.Vector4(0, 0, -5, 1))
  let ir = 0
  function ripple(x, z, speed = 1.65) {
    ripples[ir++ % 8].set(x, z, U.time.value, speed)
  }
  function material(defines = {}, tile = 0, gain = 1, s = 0.7, metal = 0, gloss = 32, i = 0, map = null) {
    const m = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      defines,
      side: T.DoubleSide,
      vertexColors: true,
      uniforms: {
        ...U,
        albedo: u(map || maps[i]),
        normals: u(maps[i + 1]),
        strength: u(s),
        metal: u(metal),
        gloss: u(gloss),
        gain: u(gain),
      },
    })
    m.tile = tile
    m.unlit = !!defines.LITGLASS
    return m
  }
  skin.colorSpace = T.SRGBColorSpace
  const scan = new T.BufferGeometry(),
    count = new Uint32Array(faceData, 0, 1)[0]
  const data = new T.InterleavedBuffer(new Float32Array(faceData, 4, count * 8), 8)
  scan.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
  scan.setAttribute('normal', new T.InterleavedBufferAttribute(data, 3, 3))
  scan.setAttribute('uv', new T.InterleavedBufferAttribute(data, 2, 6))
  scan.setIndex(new T.BufferAttribute(new Uint16Array(faceData, 4 + count * 32), 1))
  const M = {
    scan,
    skin: material({ PAINT: 1, SKIN: 1 }, 0, 1, 1, 0, 32, 0, skin),
    wall: material({ STONE: 1, ASHLAR: 1 }, 7.8, 1.43, 1.57),
    roof: material({ STONE: 1, SHINGLE: 1 }, 4.3, 1.56, 1.09, 0, 32, 2),
    rock: material({ STONE: 1 }, 3, 1.12, 0.69, 0, 45, 2),
    paving: material({ STONE: 1 }, 4.5, 2.15, 1, 0.06, 64, 4),
    earth: material({ STONE: 1, EARTH: 1 }, 5, 0.57, 1.3, 0, 29, 6),
    cliff: material({ STONE: 1, CRAG: 1 }, 6, 1.35, 0.96, 0, 26, 10),
    reeds: material({ WIND: 1 }, 0, 1, 0, 0, 8),
    foliage: material({ BRUSH: 1, WIND: 1 }, 0, 1, 0, 0, 9),
    plain: material(),
    steel: material({ STEEL: 1 }, 0, 1, 1, 0.8, 76, 2),
    branch: material({ BRUSH: 1, STONE: 1 }, 3, 1.12, 0.69, 0, 45, 2),
    leaf: material({ BRUSH: 1 }, 0, 1, 1, 0, 6),
    glass: material({ LITGLASS: 1 }, 0, 4.8),
    sail: (tex) => material({ PAINT: 1, SAIL: 1 }, 0, 0, 1, 0, 15, 0, tex),
    paint: (tex, light = 0) =>
      material(light ? { LITGLASS: 1, PAINT: 1 } : { PAINT: 1 }, 0, light, 1, 0, 22, 0, tex),
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(485, 48, 24),
    new T.ShaderMaterial({
      defines: { SKY: 1 },
      side: T.BackSide,
      depthWrite: false,
      uniforms: U,
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
      fragmentShader: common + 'varying vec3 dir;void main(){gl_FragColor=vec4(sky(normalize(dir)),1.);}',
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = 9
  scene.add(sky)
  const water = new T.Mesh(
    new T.PlaneGeometry(34, 42),
    new T.ShaderMaterial({
      uniforms: { ...U, mirror: u(mirror.texture), noiseTex: u(maps[3]), ripples: u(ripples) },
      vertexShader:
        'varying vec3 pos;varying vec4 clip;void main(){vec4 p=modelMatrix*vec4(position,1.);pos=p.xyz;clip=projectionMatrix*viewMatrix*p;gl_Position=clip;}',
      fragmentShader: waterFrag,
    }),
  )
  water.rotation.x = -pi / 2
  water.position.set(0, 0, -11)
  const lake = water.clone()
  lake.geometry = new T.PlaneGeometry(76, 31)
  lake.position.z = 37
  const mere = water.clone()
  mere.geometry = new T.PlaneGeometry(32, 40)
  mere.position.set(-57, 0, 32)
  const spring = water.clone(),
    sea = water.clone()
  spring.geometry = new T.PlaneGeometry(37, 51)
  spring.position.set(-89.5, 0, -15.5)
  // Concentrate vertices around the playable coast. The far rows
  // stretch into the haze rather than terminating on a visible rectangle.
  sea.geometry = new T.PlaneGeometry(1, 1, 384, 300)
  const pos = sea.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2,
      v = 0.5 - pos.getY(i)
    pos.setXYZ(i, 192 * u + 353 * u ** 9, -(141 + 341 * v + 419 * v ** 9), 0)
  }
  sea.position.set(0, 0, 0)
  sea.material = new T.ShaderMaterial({
    uniforms: water.material.uniforms,
    vertexShader: tideVertex,
    fragmentShader: common + seaFragment,
  })
  sea.frustumCulled = false
  scene.add(water, lake, mere, spring, sea)
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
    postCam = new T.Camera()
  quad.frustumCulled = false
  const screen = (fragmentShader, uniforms) =>
    new T.ShaderMaterial({
      vertexShader: screenVS,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    })
  const blurMat = screen(blur, { source: u(null), stepUV: u(new T.Vector2()), threshold: u(0.7) })
  // Preserve the last completed scene on the GPU only when a threshold is crossed.
  let previous = null,
    enteredAt = -10
  function transition() {
    const w = frame.width,
      h = frame.height
    if (!previous || previous.width !== w || previous.height !== h) {
      previous?.dispose()
      previous = new T.WebGLRenderTarget(w, h, { depthBuffer: false })
      final.uniforms.lastRoom.value = previous.texture
    }
    // The completed HDR frame and bloom still hold the last view between frames.
    final.uniforms.dissolve.value = 0
    quad.material = final
    final.uniforms.lastRoom.value = null
    ren.setRenderTarget(previous)
    ren.render(quad, postCam)
    ren.setRenderTarget(null)
    final.uniforms.lastRoom.value = previous.texture
    enteredAt = U.time.value
  }
  const final = screen(post, {
    lastRoom: u(null),
    dissolve: u(0),
    sunPos: u(V()),
    night: U.night,
    focus: U.focus,
    frame: u(frame.texture),
    depth: u(frame.depthTexture),
    bloom: u(glowB.texture),
    hit: u(0),
    fade: u(1),
    px: u(new T.Vector2()),
  })
  const depthMat = new T.MeshDepthMaterial({ side: T.DoubleSide })
  function bake() {
    const focus = V(0, 4, -17)
    light.position.copy(focus).addScaledVector(V(0.54, 0.83, -0.43), 64)
    light.lookAt(focus)
    light.updateMatrixWorld()
    U.lightVP.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    let hidden = []
    scene.traverseVisible((o) => {
      if (o.isMesh && !o.castShadow) {
        o.visible = false
        hidden.push(o)
      }
    })
    scene.overrideMaterial = depthMat
    ren.setRenderTarget(shadow)
    ren.render(scene, light)
    const wide = new T.OrthographicCamera(-196, 196, 193, -193, 0.2, 513)
    wide.position.set(0, 3, 0).addScaledVector(V(0.54, 0.83, -0.43), 245)
    wide.lookAt(0, 3, 0)
    wide.updateMatrixWorld()
    U.fieldVP.value.multiplyMatrices(wide.projectionMatrix, wide.matrixWorldInverse)
    ren.setRenderTarget(fieldShade)
    ren.render(scene, wide)
    scene.overrideMaterial = null
    hidden.forEach((o) => (o.visible = true))
  }
  let quality = 1
  function resize(q = quality) {
    quality = q
    // Optional 2x supersampling at 1080p. Respect device limits on wide monitors.
    const [width, height] = sideways() ? [innerHeight, innerWidth] : [innerWidth, innerHeight]
    // Dense phone displays can exceed 3M pixels even at the default setting.
    const budget = coarse() && q <= 1 ? 1250000 : 2200000
    const pixels = q === 2 ? 3840 * 2160 : budget * q * q
    const limit = ren.capabilities.maxTextureSize
    const ratio = min(
      q === 2 ? 2 : devicePixelRatio * q,
      Math.sqrt(pixels / (width * height)),
      limit / width,
      limit / height,
    )
    const w = Math.ceil(width * ratio),
      h = Math.ceil(height * ratio)
    ren.setSize(w, h, false)
    frame.setSize(w, h)
    mirror.setSize(w >> 1, h >> 1)
    glowA.setSize(w >> 2, h >> 2)
    glowB.setSize(w >> 2, h >> 2)
    final.uniforms.px.value.set(1 / w, 1 / h)
    cam.aspect = width / height
    cam.fov = cam.aspect < 1.1 ? 66 : 56
    cam.updateProjectionMatrix()
    reflectCam.projectionMatrix.copy(cam.projectionMatrix)
  }
  resize()
  window.addEventListener('resize', () => resize())
  const tiles = []
  cam.layers.enable(1)
  // Water reflects the buildings, silhouettes and nearby actors. Fine grass
  // and other tiny details are below the reflection target's resolution.
  function classify() {
    scene.traverse((o) => {
      if (!o.isMesh) return
      if (o.geometry.userData.cell) tiles.push(o)
      if (
        o.material === M.reeds ||
        o.material.defines?.TURF ||
        o.material === M.leaf ||
        o.material === M.skin
      )
        o.layers.set(1)
    })
  }
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  const courtWater = new T.Box3(V(-17, -0.05, -32), V(17, 0.05, 10))
  const moatWater = new T.Box3(V(-35, -0.05, 25), V(35, 0.05, 50))
  const mereWater = new T.Box3(V(-72, -0.1, 12), V(-41, 0.1, 52))
  const springBounds = new T.Box3(V(-108, -0.1, -41), V(-71, 0.1, 10))
  const seaBounds = new T.Box3(V(-545, -1, 141), V(545, 1, 901))
  const actorCenter = V()
  function draw(time, hit = 0, fade = 1) {
    U.time.value = time
    let p = cam.position
    water.visible = lake.visible = mere.visible = spring.visible = sea.visible = false
    if (!tiles.length) classify()
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    for (let tile of tiles) {
      const range =
        tile.material === M.reeds || tile.material.defines?.TURF
          ? 49
          : tile.material === M.foliage || tile.material === M.branch
            ? 137
            : 485
      tile.visible = tile.geometry.boundingBox.distanceToPoint(p) < range
    }
    // The light footprint follows the camera in texel-sized steps.
    cam.getWorldDirection(actorCenter).multiplyScalar(5.1).add(p)
    actorCenter.set(
      Math.round(actorCenter.x * 51.2) / 51.2,
      Math.round(actorCenter.y * 51.2) / 51.2,
      Math.round(actorCenter.z * 51.2) / 51.2,
    )
    actorLight.position.copy(actorCenter).addScaledVector(V(0.54, 0.83, -0.43), 19.4)
    actorLight.lookAt(actorCenter)
    actorLight.updateMatrixWorld()
    U.actorVP.value.multiplyMatrices(actorLight.projectionMatrix, actorLight.matrixWorldInverse)
    scene.overrideMaterial = depthMat
    ren.setRenderTarget(actorShadow)
    ren.render(scene, actorLight)
    scene.overrideMaterial = null
    const high = p.y > 9
    const courtVisible =
      (high || (p.z > -38 && p.z < 61 && Math.abs(p.x) < 23)) && frustum.intersectsBox(courtWater)
    const lakeVisible = (high || p.z > -35 || Math.abs(p.x) > 22) && frustum.intersectsBox(moatWater)
    const mereVisible = (high || p.x < -20 || p.z > 15) && frustum.intersectsBox(mereWater)
    const atSpring = frustum.intersectsBox(springBounds) && (high || p.x < -38)
    const atSea = frustum.intersectsBox(seaBounds) && (high || p.z > 84)
    if (p.y < 85 && (courtVisible || lakeVisible || mereVisible || atSpring || atSea)) {
      const d = cam.getWorldDirection(V())
      reflectCam.position.set(p.x, -p.y, p.z)
      d.y *= -1
      reflectCam.lookAt(d.add(reflectCam.position))
      U.reflected.value = 1
      ren.setRenderTarget(mirror)
      ren.render(scene, reflectCam)
      U.reflected.value = 0
      water.visible = courtVisible
      lake.visible = lakeVisible
      mere.visible = mereVisible
      spring.visible = atSpring
      sea.visible = atSea
    }
    ren.setRenderTarget(frame)
    ren.render(scene, cam)
    quad.material = blurMat
    const bu = blurMat.uniforms
    for (let i = 0; i < 2; i++) {
      bu.source.value = i ? glowA.texture : frame.texture
      bu.threshold.value = i ? 0 : 0.59
      bu.stepUV.value.set(i ? 0 : 1 / glowA.width, i ? 1 / glowA.height : 0)
      ren.setRenderTarget(i ? glowB : glowA)
      ren.render(quad, postCam)
    }
    const loc = final.uniforms.sunPos.value.set(0.364, 0.385, -0.848)
    if (U.night.value > 0.5) loc.set(-0.29, 0.347, -0.892)
    const front = loc.dot(cam.getWorldDirection(V()))
    loc.multiplyScalar(129).add(cam.position).project(cam)
    loc.set(
      0.5 + 0.5 * loc.x,
      0.5 + 0.5 * loc.y,
      front > 0.66 && loc.x < 1.05 && loc.x > -1.05 && loc.y < 1.05 ? 1 : 0,
    )
    quad.material = final
    final.uniforms.hit.value = hit
    final.uniforms.fade.value = fade
    final.uniforms.dissolve.value = clamp(1 - (time - enteredAt) / 0.38)
    ren.setRenderTarget(null)
    ren.render(quad, postCam)
  }
  return { scene, cam, ren, transition, draw, bake, U, M, ripple, resize }
}
