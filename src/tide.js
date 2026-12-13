// The hulls sample the same travelling wave field as the sea vertex shader.
// Amplitude, wave vector and angular frequency in world units and seconds.
const swells = [
  [0.39, 0.103, 0.31, 1.71],
  [0.215, -0.336, 0.37, 2.2],
  [0.11, 0.508, 0.642, 2.81],
  [0.062, 0.21, 1.44, 3.67],
  [0.034, -1.92, 1.26, 4.63],
]
export const moorings = [
  [-29, 175, 0, 1.17],
  [33, 175, Math.PI, 0.99],
]
export function waveHeight(x, z, t) {
  const f = Math.min(1, Math.max(0, (z - 144) / 18))
  return (
    swells.reduce((h, [a, k, l, w]) => h + a * Math.sin(x * k + z * l + t * w), 0) * f * f * (3 - 2 * f)
  )
}
export const tideVertex = `
 uniform float time;
 varying vec3 pos;
 varying vec4 clip;
 varying vec3 swell;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  float a=smoothstep(144.,162.,p.z);
  swell=vec3(0.);
  ${swells
    .map(
      ([h, k, l, w]) => `{
   vec2 dir=vec2(${k},${l});
   float phase=dot(dir,p.xz)+time*${w};
   float amplitude=${h}*a;
   swell.xy+=dir*(amplitude*cos(phase));
   swell.z+=amplitude*sin(phase);
  }`,
    )
    .join('\n')}
  p.y+=swell.z;
  p.xz+=swell.xy*.66;
  pos=p.xyz;
  clip=projectionMatrix*viewMatrix*p;
  gl_Position=clip;
 }`
// The film of foam moves back down the beach between successive breakers.
export const seaFragment = `
 varying vec3 pos,swell;
 varying vec4 clip;
 uniform sampler2D mirror,noiseTex;
 uniform vec4 ripples[8];
 float detail(vec2 uv){
   return .49*cloudNoise(uv)+.28*cloudNoise(uv*2.32)+.15*cloudNoise(uv*4.72)+.08*cloudNoise(uv*9.07);
 }
 uniform vec4 hulls[2];
 uniform vec2 way;
 float wake(vec2 p,vec2 center,float yaw,float scale,float speed){
    vec2 m=p-center;
    vec2 hull=vec2(dot(m,vec2(cos(yaw),-sin(yaw))),dot(m,vec2(sin(yaw),cos(yaw))))/scale;
    float d=length(hull/vec2(13.38,3.44));
    float aft=-hull.x*sign(speed)-6.;
    float fade=clamp(abs(speed)*.09,0.,1.)*smoothstep(0.,5.,aft)*(1.-smoothstep(8.,43.,aft));
    float ribbon=abs(abs(hull.y)-2.74-aft*.26);
    float trail=fade*((1.-smoothstep(0.,3.2,ribbon))*.93+.53*(1.-smoothstep(.5,5.,abs(hull.y))));
    return trail+(1.-smoothstep(.08,.74,abs(d-1.)))*(.69+.31*sin(4.*time+d*22.+hull.x));
 }
 void main(){
  vec2 p=pos.xz,screen=clip.xy/clip.w*.5+.5;
  vec3 eye=normalize(cameraPosition-pos);
  float range=length(cameraPosition-pos);
  float coast=p.y+1.75*sin(p.x*.22)+.91*cos(p.x*.63);
  vec2 drift=vec2(-.07,.48)*time;
  float chop=detail((p+drift)*.78);
  vec2 eddy = vec2(chop,detail(p*1.9+vec2(.46,-.15)*time))-.5;
  vec2 rip=texture2D(noiseTex,p*.046+time*vec2(.007,.031)+eddy*.027).xy-.5;
  rip+=.58*(texture2D(noiseTex,p*.117-time*vec2(.019,-.052)).yx-.5);
  rip+=.24*(texture2D(noiseTex,p*.361+time*vec2(.063,.011)).xy-.5);
  float foam=0.;
  for(int i=0;i<8;i++){
    vec4 r=ripples[i];float t=time-r.z;
    if(t>0.&&t<1.7){
     vec2 q=p-r.xy;float dist=length(q),d=dist-t*r.w;
     float w=sin(d*33.)*exp(-abs(d)*7.)*(1.-t/1.7);
     rip+=w*1.55*q/max(.04,dist);foam+=max(0.,w);
    }
  }
  float shore=1.-smoothstep(148.,163.,coast);
  float breaker=.5+.5*sin((coast-144.)*1.45+1.89*time+chop*4.);
  vec2 slope=-swell.xy+(.46*rip+eddy*.072)*mix(1.,.29,smoothstep(24.,100.,range));
  slope.y+=.1*shore*breaker;
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 reflectedEye=reflect(-eye,n);
  float incidence=clamp(dot(eye,n),0.,1.);
  float fresnel=.038+.962*pow(1.-incidence,4.2);
  vec2 uv=vec2(screen.x,1.-screen.y)+slope*vec2(.098,.216);
  float safe=smoothstep(0.,.05,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
  vec3 refl=mix(sky(reflectedEye),texture2D(mirror,clamp(uv,.002,.998)).rgb,.91*safe);
  vec3 deep=mix(vec3(.009,.077,.098),vec3(.004,.021,.042),night);
  vec3 shoal=mix(vec3(.041,.25,.209),vec3(.009,.103,.112),night);
  vec3 c=mix(deep,shoal,shore*(.47+.71*chop));
  float crest=smoothstep(.08,.67,swell.z+eddy.x*.83);
  c+=mix(vec3(.023,.26,.231),vec3(.013,.091,.127),night)*crest;
  c=mix(c,refl*vec3(.74,.91,1.),.24+.69*fresnel);
  float light=max(0.,dot(reflectedEye,mix(sun,moon,night)));
  c+=mix(vec3(1.,.63,.29),vec3(.46,.74,1.),night)*(pow(light,460.)*5.1+pow(light,49.)*.48);
  float wind=detail((p+drift*.81)*4.22);
  float froth=0.;
  for(int j=0;j<2;j++)froth+=wake(p,hulls[j].xy,hulls[j].z,hulls[j].w,way[j]);
  float beach=min(length(p-vec2(-72.,310.)),length(p-vec2(81.,355.)));
  froth+=1.-smoothstep(.18,2.5,abs(beach-40.7-.64*sin(time*2.)-chop));
  float breaking=pow(breaker,5.)*(1.-smoothstep(148.,160.,coast));
  float swash=1.-smoothstep(.2,1.71,abs(coast-148.37-.71*sin(time*1.52+p.x*.34)-eddy.x*1.35));
  float whitecap=smoothstep(.52,.78,swell.z+eddy.y*.35);
  float frothMask=smoothstep(.55,1.21,breaking*.87+swash+whitecap*.81+froth+wind*.98+foam*.8-.21);
  vec3 milk=mix(vec3(.83,.91,.85),vec3(.22,.38,.49),night)*(.49+.87*wind);
  c=mix(c,milk,clamp(frothMask,0.,.9));
  for(int i=0;i<12;i++){
    vec3 d=lamps[i]-pos;
    float spec=pow(max(dot(normalize(normalize(d)+eye),n),0.),99.);
    c+=tints[i]*(spec*2.+.015)/(.55+dot(d,d));
  }
  vec3 horizon=mix(sky(normalize(vec3(-eye.x,.025,-eye.z)))*.77+vec3(.016,.025,.037),vec3(.041,.069,.11),night);
  c=mix(c,horizon,smoothstep(51.,231.,range));
  gl_FragColor=vec4(c,1.);
 }`
