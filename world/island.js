async function enterMaree(DATA,PAYLOAD,MAREE_AUDIO){

const coralSources=(DATA.expansion?.glows||[]).map(([x,y])=>'vec2('+x.toFixed(3)+','+y.toFixed(3)+')').join(',')
const tidePatterns=`
float bell05(float x){return exp(-x*x);}
const vec2 coral05[13]=vec2[13](${coralSources});
float shorePatch(vec2 q){
 float lum=.0;
 for(int j=0;j<13;j++){
   vec2 a=q-coral05[j];
   lum+=1./(1.+dot(a,a)*2.45);
 }
 return lum;
}
`
const placeLight=`
in vec3 localPoint;
uniform highp sampler2D reflected;
vec3 sailCloth(vec3 c,vec3 v,vec3 n,float d,vec3 albedo){
 vec3 q=localPoint-vec3(.112,0.,5.19);
 float angle=atan(q.z,q.y)*2.96;
 vec2 uv=vec2(q.x,angle);
 float soft=tint(uv*vec2(3.1,1.83))*.46+tint(uv*vec2(6.38,5.13))*.31+tint(uv*18.3)*.23;
 float weave=(tint(uv*vec2(41.,128.))+tint(uv*vec2(164.,39.))-.93)*(1.-smoothstep(6.,35.,d));
 float wash=bell05(q.x/6.25)*(.627+.373*bell05((q.z+1.15)/2.32));
 float rim=pow(1.-clamp(abs(dot(n,v)),.0,1.),2.05);
 vec3 skin=mix(c,albedo*(.376+.213*n.z),.23);
 skin*=.853+soft*.274+weave*.101;
 skin+=albedo*(.287+.52*wash)*vec3(1.,.797,.49)*(.076+.602*dusk+.193*amberSun);
 skin+=vec3(1.,.843,.569)*(.126*rim+.028*soft);
 return skin;
}
vec3 polishedWheel(vec3 c,vec3 v,vec3 n,vec3 albedo){
 vec3 ray=reflect(-v,n);
 float radius=length(localPoint.xz);
 float groove=.46*tint(localPoint.xz*142.)+.54*tint(vec2(radius*237.,1.28));
 float fall=.25+.75*smoothstep(-.15,.86,ray.z);
 vec3 blue=mix(vec3(.038,.072,.096),vec3(.257,.384,.511),fall);
 float reflection=.83*bell05((ray.x-.512)*4.2)+.69*bell05((ray.z+.116)*9.)+.347*bell05((ray.x+.77)*5.);
 vec3 metal=albedo*vec3(1.,.921,.774)*(.243+.279*fall+.205*groove)+blue*.223;
 metal+=vec3(1.13,.744,.293)*(.069+reflection*(.267+.214*groove))*pow(albedo.r,1.26);
 float edge=pow(1.-abs(dot(n,v)),1.92);
 return mix(c,metal,.628)+vec3(.346,.207,.096)*edge;
}

float shafts(vec3 source,vec3 endPoint,float size){
 vec3 travel=p-eye;float limit=length(travel);
 vec3 d=travel/max(limit,.0001);
 vec3 a=normalize(endPoint-source),b=source-eye;
 float dotDA=dot(a,d),det=max(.03,1.-dotDA*dotDA);
 float t=clamp((dot(d,b)-dotDA*dot(a,b))/det,.0,limit);
 vec3 v=eye+t*d-source;
 float l=dot(v,a);
 vec3 side=v-a*l;
 float r=size*(.53+.099*max(.0,l));
 float scatter=exp(-dot(side,side)/(r*r));
 float mask=smoothstep(-.55,.67,l)*(1.-smoothstep(6.395,10.4,l))*smoothstep(.0,.87,limit-t);
 float grain=tint(vec2(side.x*4.1+side.z*1.46,side.y*5.4)+showtime*.026);
 return scatter*mask*(.47+.68*grain)*min(1.51,1./sqrt(det));
}
vec3 clockRoom(vec3 c,vec3 n,vec3 v,int k,vec3 albedo){
 vec3 q=p-vec3(0.,12.,78.);
 float radius=length(vec2(min(abs(q.x),abs(q.y)),q.z));
 float fres=1.-clamp(abs(dot(n,v)),.0,1.);
 if(k==230)c=polishedWheel(c,v,n,albedo);
 else if(k==255&&max(abs(q.x),abs(q.y))>4.875){
   float pane=tint(vec2(radius*3.737,p.x*6.27+p.y*7.836+p.z*.632));
   float halo=1.-smoothstep(2.14,4.814,radius);
   vec3 stained=albedo*mix(vec3(.744,.811,.884),vec3(1.099,1.075,1.076),halo);
   stained+=vec3(.341,.684,.864)*halo*.231;
   if(albedo.r>albedo.b)stained=albedo*vec3(1.12,1.016,.833)+.063;
   c=stained*(.92+.15*pane);
 }else{
   float height=1.-smoothstep(2.519,5.16,abs(q.z));
   float glint=abs(n.x)*.23+abs(n.y)*.173;
   c+=vec3(.137,.181,.277)*albedo*(.61+height)*(glint+.62*height);
   c+=vec3(.228,.132,.057)*fres*fres;
 }
 if(mode==0&&abs(eye.x)<5.51&&abs(eye.y-12.)<5.51&&eye.z>73.86&&eye.z<82.79){
   float west=shafts(vec3(-4.93,12.2,80.75),vec3(1.7,13.45,74.3),1.18);
   float south=shafts(vec3(.6,7.1,80.1),vec3(-.45,14.1,74.4),.864);
   c+=west*vec3(.165,.117,.063)+south*vec3(.066,.11,.167);
 }
 return c;
}
vec3 millRoom(vec3 c,vec3 n,int k,vec3 albedo){
 vec3 fire=p-vec3(-106.64,37.19,60.742);
 float leak=(.892+.126*sin(showtime*6.47)+.059*sin(showtime*13.465+.281));
 float close=1./(1.+dot(fire,fire)*1.467);
 c+=leak*close*vec3(.826,.284,.078)*(.354+albedo*.786)*(.543+.78*max(.0,dot(n,normalize(-fire))));
 if(k==255&&dot(fire,fire)<.81)c*=leak;
 vec3 sky=p-vec3(-105.,34.585,62.547);
 vec2 q=sky.xz+vec2(.44,.21)*sky.y-vec2(.0,2.673);
 float a=atan(q.y,q.x)+showtime*.264;
 float gap=smoothstep(-.89,.639,cos(12.*a));
 float inner=bell05(length(sky)/4.09);
 c+=inner*vec3(.22,.26,.31)*albedo*(.29+.591*gap)*(.369+max(.0,-n.y));
 if(mode==0&&length(eye.xy-vec2(-105.,37.282))<3.475)c+=shafts(vec3(-104.72,34.6,63.01),vec3(-105.732,37.853,60.18),1.452)*vec3(.086,.078,.066)*(.34+.572*gap);
 return c;
}

vec3 stationWash(vec3 c,vec3 v,vec3 n,vec3 albedo,int k){
 vec2 d=p.xy-vec2(98.44,-60.11);
 vec3 pos=vec3(dot(d,vec2(.672677,.739936)),dot(d,vec2(-.739936,.672677)),p.z-2.57);
 float inside=1.-smoothstep(2.286,3.35,max(abs(pos.x),abs(pos.y)));
 float night=.093+.805*dusk+.242*amberSun;
 vec3 lantern=vec3(.178,.065,2.275)-pos;
 float z=max(.1,length(lantern));
 vec3 n0=vec3(dot(n.xy,vec2(.672677,.739936)),dot(n.xy,vec2(-.739936,.672677)),n.z);
 float wash=(.23+.77*max(0.,dot(n0,lantern/z)))/(1.+.479*z*z);
 vec3 dome=vec3(1.642,1.678,2.083)-vec3(abs(pos.xy),pos.z);
 wash+=.53*(.329+.671*abs(n.z))/(1.+2.116*dot(dome,dome));
 float grazes=bell05((abs(pos.y)-2.3)*2.256)*bell05((pos.z-2.144)*2.84);
 vec3 lamp=pos-vec3(-2.646,2.261,2.322);
 float wall=.538/(1.+dot(lamp,lamp));
 if(k!=255){
    float hood=1.-smoothstep(2.11,2.37,pos.z)*(.25+.6*max(.0,n.z));
    c+=vec3(1.,.509,.194)*night*(.108+.94*albedo)*((.993*wash+.361*grazes)*inside+.731*wall)*hood;
    float keys=bell05(length(pos-vec3(-.393,.65,.996))*1.381);
    c+=keys*night*vec3(.382,.196,.066)*albedo;
    c+=vec3(.047,.026,.007)*bell05(pos.z*2.3)*inside*night;
    if(pos.z>.52&&pos.z<1.62&&length(pos.xy)<1.97){
        vec3 localView=vec3(dot(v.xy,vec2(.672677,.739936)),dot(v.xy,vec2(-.739936,.672677)),v.z);
        c+=night*vec3(.731,.449,.142)*pow(max(.0,dot(normalize(lantern/z+localView),n0)),46.);
    }
 }
 return c;
}
vec3 lotusMirror(vec3 c,vec3 v){
 vec2 q=p.xy;
 float a=tint(q*vec2(4.45,7.8)+showtime*vec2(.17,.622));
 float b=tint(q*vec2(9.43,12.11)+a*1.778-showtime*vec2(.42,-1.55));
 vec2 slope=vec2(a-.5,b-.5);
 vec4 clip=view(vec3(p.xy,2.*sea-p.z));
 vec2 uv=clamp(clip.xy/max(.002,clip.w)*.5+.5+vec2(.021,.047)*slope,vec2(.002),vec2(.998));
 vec4 mirror=mode==0?texture(reflected,uv):vec4(.0);
 vec3 air=mix(vec3(.671,.774,.806),vec3(.331,.344,.382),dusk);
 vec3 glass=mirror.rgb+(1.-mirror.a)*air;
 vec3 bed=c*vec3(.513,.731,.771)+vec3(.005,.048,.052)+.047*slope.x;
 float edge=pow(1.-clamp(abs(v.z),.0,1.),3.);
 vec3 water=mix(bed,glass,.124+.733*edge);
 float lights=.0;
 const vec2 lamps[9]=vec2[9](vec2(111.91,16.007),vec2(112.6,15.29),vec2(112.658,18.703),vec2(114.864,14.209),vec2(114.277,19.955),vec2(115.692,18.089),vec2(116.65,19.178),vec2(117.603,16.807),vec2(117.136,15.817));
 for(int i=0;i<9;i++){
   float r=length(q-lamps[i]+slope*.159);
   lights+=bell05(r/.343)*.84+bell05(r/.654)*(.164+.161*sin(r*22.-showtime*3.35-float(i)));
 }
 water+=vec3(1.,.662,.268)*lights*(.285+.724*dusk)*(.59+.621*a);
 return water;
}
`


'use strict'
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const {cos,sin,tan,atan2,PI,sqrt,min,max,abs,hypot}=Math
const clamp=(x,a,b)=>max(a,min(x,b)),rad=PI/180
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,t)=>a.map(x=>x*t)
const norm=a=>hypot(...a),unit=a=>mul(a,1/(norm(a)||1)),mix=(a,b,t)=>a+(b-a)*t,lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const V3=x=>new Float32Array(x),rail=DATA.rail,CAMS=DATA.cameras,Z=DATA.zones
function sample(s){
 if(rail.closed&&(s<0||s>=rail.length))s=((s%rail.length)+rail.length)%rail.length
 const p=rail.points,t=s/rail.length*(p.length-1),i=clamp(Math.floor(t),0,p.length-2)
 return lerp(p[i],p[i+1],t-i)
}
function travel(sec,dusk){
 const table=dusk?rail.evening:rail.trips
 const period=table.at(-1).end,t=sec<0?(sec%period+period)%period:sec%period
 let leg=table.find(a=>a.end>t)||table[0],dt=t-leg.depart,left=leg.end-t
 const rate=leg.speed||4.2,a=leg.accel||1.2,ramp=rate/a
 const v=dt<=0?0:dt<ramp?.5*a*dt*dt:left<ramp?abs(leg.to-leg.s)-.5*a*left*left:(dt-.5*ramp)*rate
 return {s:leg.s+Math.sign(leg.to-leg.s)*v,name:dt<=0?rail.stations[leg.station].name:'前往'+rail.stations[leg.next].name,
    moving:dt>0,leg,speed:max(0,min(rate,a*dt,a*left)),remain:dt<=0?-dt:left}
}
function viewFrom(cam){
 const f=unit(sub(cam[2],cam[1]))
 return {target:cam[2].slice(),dist:norm(sub(cam[2],cam[1])),yaw:atan2(f[0],f[1]),pitch:Math.asin(-f[2]),fov:cam[3]}
}
function axes(v){
 const a=v.yaw,b=v.pitch
 const right=[cos(a),-sin(a),0],front=[sin(a)*cos(b),cos(a)*cos(b),-sin(b)],up=cross(right,front),eye=sub(v.target,mul(front,v.dist))
 return {eye,right,front,up,f:1/tan(v.fov*rad/2)}
}
const mat=(x=[1,0,0],y=[0,1,0],z=[0,0,1],p=[0,0,0])=>V3([...x,0,...y,0,...z,0,...p,1])
function motionPose(name,t,h=0){
 const r=DATA.motion[name],p=r.p
 const z=((t%r.duration)+r.duration)%r.duration/r.duration*(p.length-1)
 const i=min(Math.floor(z),p.length-2),u=z-i
 const a=p[i],b=p[i+1]
 let o=a.map((x,k)=>x+u*(b[k]-x-(k<3?0:2*PI*Math.round((b[k]-x)/(2*PI)))))
 if(name==='flotilla')o[2]+=h
 const [x,y,hgt,rX,rY,rZ]=o
 const a0=cos(rX),a1=sin(rX),b0=cos(rY),b1=sin(rY),c0=cos(rZ),c1=sin(rZ)
 return mat([c0*b0,c1*b0,-b1],[c0*b1*a1-c1*a0,c1*b1*a1+c0*a0,b0*a1],[c0*b1*a0+c1*a1,c1*b1*a0-c0*a1,b0*a0],[x,y,hgt])
}
function matrix(q,s,h,t=0,minutes=1026.){
 const name=q.move
 if(q.watch){
  const [x,y,z,a]=q.watch,p=2*PI*minutes/(name.endsWith('m')?60.:720.)
  const A=cos(a),B=sin(a),C=cos(p),D=sin(p)
  return mat([A*C,B*C,-D],[-B,A,0],[A*D,B*D,C],[x,y,z])
 }
 if(name==='tideBand'||name==='tideMoon'||name==='tideStar'){
  const angle=(h+.9)*.137,r=2*PI*s/rail.length,mid=rail.hub
  const [a,b,k]=name==='tideBand'?[1.146+angle*.47,0,2*r+.335]:name==='tideMoon'?[.671-angle,.273,-3*r-.15]:[PI/2,.12*sin(4*r),r+.28]
  const A=cos(a),B=sin(a),C=cos(b),D=sin(b),E=cos(k),F=sin(k)
  return mat([E*C,F*C,-D],[E*D*B-F*A,F*D*B+E*A,C*B],[E*D*A+F*B,F*D*A-E*B,C*A],[...mid,38.36])
 }
 if(DATA.motion?.[name])return motionPose(name,t,h)
 if(q.place){
  const [x,y,z,a,l,w,t]=q.place
  return mat([l*cos(a),l*sin(a),0],[-w*sin(a),w*cos(a),0],[0,0,t],[x,y,z+(name==='float'?max(-.5,h):0)])
 }
 if(name==='vinyl'){
  const a=-2*PI*1.30*t
  return mat([cos(a),sin(a),0],[-sin(a),cos(a),0],undefined,q.center)
 }
 if(name.startsWith('chime')){
  const i=Number(name.slice(5)),a=(i>5?.064:.133)*sin((3.54+.16*i)*t+.86*i)*(.61+.39*sin(.76*t+.28*i))
  return mat([cos(a),0,-sin(a)],undefined,[sin(a),0,cos(a)],q.center)
 }
 if(name==='tram'){
  const c=lerp(sample(s+1.59),sample(s-1.59),.5),a=unit(sub(sample(s+1.59),sample(s-1.59))),b=unit(cross([0,0,1],a)),n=cross(a,b)
  return mat(a,b,n,c)
 }
 if(name==='tideview')return mat(undefined,undefined,undefined,[0,0,h])
 if(name==='float')return mat(undefined,undefined,undefined,[0,0,max(-.5,h)])
 if(name==='ship')return mat(undefined,undefined,undefined,[q.center[0],q.center[1],max(.2,h)])
 if(name.startsWith('dial')){
  const t=+name.slice(4)*PI/2,phi=PI*(2.40-h)/6.6
  const v=[cos(t),sin(t),0],j=[-sin(t),cos(t),0],z=[0,0,1]
  return mat(add(mul(v,cos(phi)),mul(z,-sin(phi))),j,add(mul(v,sin(phi)),mul(z,cos(phi))),q.tag?q.center:[5.74*sin(t),12-5.74*cos(t),78])
 }
 return mat(undefined,undefined,undefined,q.center)
}

function atlasBytes(text){
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(text)
 const s=atob(text),b=new Uint8Array(s.length)
 for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)
 return b
}
async function meshes(){
 const raw=PAYLOAD;PAYLOAD=null
 const buffer=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
 const packed=new Int16Array(buffer),rgb=new Uint8Array(buffer)
 const buf=new ArrayBuffer(DATA.total*36),xyz=new Int16Array(buf),colors=new Uint8Array(buf)
 let groups=[],t=0
 for(const [name,count] of Object.entries(DATA.sizes)){
  const info={name,base:t*3,count:count*3,...DATA.details[name]}

  info.anchored=!/^(static|market|scale|fenestration|roomProps|roomShell|flow)$/.test(info.move)
  if(info.instances?.length)for(const place of info.instances)groups.push({...info,place,radius:info.radius*max(...place.slice(4))})
  else groups.push(info)
  for(let j=0;j<count;j++,t++)for(let i=0;i<3;i++){
   const off=t*18+i*6,a=t*11+i*3,col=t*22+18
   xyz[off]=packed[a];xyz[off+1]=packed[a+1];xyz[off+2]=packed[a+2]
   colors[off*2+6]=rgb[col];colors[off*2+7]=rgb[col+1];colors[off*2+8]=rgb[col+2];colors[off*2+9]=rgb[col+3]
  }
 }
 groups.sort((a,b)=>Number(!!a.clear)-Number(!!b.clear))
 return {buf,groups}
}
const uniforms=`#version 300 es
precision highp float;
precision highp int;
uniform vec3 eye,rt,up,fw;
uniform int mode;
uniform float poolPower;
uniform vec4 subLights[16],workLamp,railLamp;
uniform vec2 volley;
vec3 flareLight(vec3 n){
   return vec3(1.65,.836,.217)*volley.x*(.055+.72*max(0.,dot(n,vec3(.213,-.921,.316))))+
          vec3(.512,.982,1.446)*volley.y*(.061+.888*max(0.,dot(n,vec3(.455,-.807,.351))));
}
vec3 wickLight(vec3 p,vec3 n){
   vec3 d=workLamp.xyz-p;
   float r2=dot(d,d);
   float incidence=max(.0,dot(n,d*inversesqrt(max(r2,.0001))));
   float vis=(.074+.713*incidence)*(1.-smoothstep(.72,2.67,r2));
   return vis*vec3(1.,.607,.237)*workLamp.w/(1.+4.16*r2);
}
uniform float asp,lens,sea,dusk,dtime,rain,mini,showtime,cinema,amberSun,hdr;
vec3 preserve(vec3 c){
 if(hdr>.5||cinema<.5)return c;
 return min(c,vec3(.68))+.32*(1.-exp(-max(c-.68,vec3(.0))/.32));
}
uniform vec3 sun;

uniform vec3 portraitX,portraitY,portraitL;
uniform vec4 portraitPivot;
uniform highp sampler2DShadow portraitDepth;
vec3 portraitSpace(vec3 p){
 vec3 d=p-portraitPivot.xyz;
 return vec3(dot(d,portraitX),dot(d,portraitY),-dot(d,portraitL))/vec3(4.5,4.5,7.2);
}
float portraitShade(vec3 point,vec3 n){
 if(portraitPivot.w<.001)return 0.;
 vec3 v=portraitSpace(point+.0061*n);
 float strength=portraitPivot.w*(1.-smoothstep(.64,.983,max(max(abs(v.x),abs(v.y)),abs(v.z))));
 if(strength<.001)return 0.;
 float inv=1./float(textureSize(portraitDepth,0).x);
 vec3 z=v*.5+.5;
 z.z-=.00032;
 vec2 e=vec2(1.04,.576)*inv;
 vec2 j=vec2(-e.y,e.x);
 float lit=texture(portraitDepth,z)*1.72;
 lit+=texture(portraitDepth,z+vec3(e,0.));
 lit+=texture(portraitDepth,z-vec3(e,0.));
 lit+=texture(portraitDepth,z+vec3(j,0.));
 lit+=texture(portraitDepth,z-vec3(j,0.));
 lit+=.57*texture(portraitDepth,z+vec3(e+j,0.));
 lit+=.57*texture(portraitDepth,z+vec3(e-j,0.));
 lit+=.57*texture(portraitDepth,z+vec3(j-e,0.));
 lit+=.57*texture(portraitDepth,z-vec3(e+j,0.));
 return strength*(1.-.125*lit);
}
uniform int paletteId;
uniform float scriptedLight;

uniform vec3 skyKey[12];
vec3 lateSun(){
 if(scriptedLight>.5)return skyKey[7];
 return normalize(mix(sun,vec3(-.615,.761,.079),float(paletteId>0)*dusk));
}
bool covered(vec3 p){
 vec3 h=mix(vec3(-21.,-25.,3.20),vec3(-9.25,12.10,3.20),mini);
 vec3 r=mix(vec3(-6.,-12.35,58.),vec3(9.7,12.45,10.4),mini);
 bool shop=all(lessThan(abs(p.xy-h.xy),vec2(3.77,2.661)))&&p.z<h.z+8.;
 bool den=all(lessThan(abs(p.xy-r.xy),vec2(2.511,2.482)))&&p.z<r.z+3.66;
 if(mini>.5)return shop||den||(p.y>16.51&&p.y<19.73&&abs(p.x)<20.&&p.z<14.75)||(abs(p.x)<2.4&&abs(p.y)<6.&&p.z<5.65-.089*p.y*p.y);
 vec2 platform=p.xy-vec2(98.44,-60.11);
 bool roof=p.z<5.07&&abs(dot(platform,vec2(.672677,.739936)))<2.394&&abs(dot(platform,vec2(-.739936,.672677)))<2.306;
 return shop||den||roof||(abs(p.x)<6.4&&abs(p.y-24.)<8.21&&p.z<69.9)||(abs(p.x)<4.86&&abs(p.y+88.)<2.71&&p.z<0.)||
 (abs(p.x+46.5)<2.78&&abs(p.y+18.)<3.1&&p.z<10.53)||(abs(p.x+46.54)<2.72&&abs(p.y-2.)<3.36&&p.z<10.75)||
 (abs(p.x)<2.45&&abs(p.y+34.)<5.&&p.z<5.52-.094*(p.y+34.)*(p.y+34.));
}
vec3 shadeCoord(vec3 p){
 vec3 lt=normalize(cross(sun,vec3(0.,0.,1.)));
 vec3 v=p-mix(vec3(0.,-19.,25.),vec3(0.,0.,7.),mini);
 return vec3(dot(v,lt),dot(v,cross(sun,lt)),-dot(v,sun))/mix(vec3(157.,139.,258.),vec3(29.,31.,49.),mini);
}
const float nearZ=.064,farZ=1100.;
float zclip(float w){return ((farZ+nearZ)*w-2.*nearZ*farZ)/(farZ-nearZ);}
vec4 view(vec3 pos){
 vec3 v=pos-eye;
 float w=dot(v,fw);
 return vec4(dot(v,rt)*lens/asp,dot(v,up)*lens,zclip(w),w);
}
vec3 fogcolor(){
 vec3 coast=mix(vec3(.84,.872,.865),vec3(.446,.547,.626),dusk);
 coast=mix(coast,vec3(.978,.796,.585),amberSun);
 if(scriptedLight>.5)return mix(skyKey[4],skyKey[4]*vec3(.961,1.021,1.05),rain);
 return mix(coast,vec3(.667,.733,.774),rain);
}
float grit(vec2 st){
 vec3 p0=fract(st.xyx*vec3(.11361,.17483,.11793));p0+=dot(p0,p0.yxz+18.21);
 return fract((p0.x+p0.y)*p0.z);
}
float tint(vec2 uv){
 vec2 c=floor(uv),a=fract(uv);
 a=a*a*(3.-2.*a);
 return mix(mix(grit(c),grit(c+vec2(1.,0.)),a.x),mix(grit(c+vec2(0.,1.)),grit(c+1.),a.x),a.y);
}
`
const vmain=uniforms+`
layout(location=0) in vec3 point;
layout(location=1) in vec4 col;
layout(location=2) in mat4 copies;
uniform bool useCopies;
uniform float puppet;
uniform mat4 model;
uniform float metric;
out vec4 paint;
out vec3 p;
out vec3 panel;
out vec3 localPoint;
flat out vec3 stockX,stockY;
out vec3 toEye;
void main(){
 mat4 mount=useCopies?copies:model;
 vec3 local=point*metric;
 vec3 restPoint=local;
 if(puppet>.01){
  vec3 animal=local/puppet;
  float w=smoothstep(.91,2.862,-animal.x);
  float a=.218*sin(showtime*2.37+animal.x*.72+puppet*3.06)*w;
  vec2 xz=animal.xz+vec2(.921,0.);
  animal.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*xz-vec2(.921,.0);
  float z=sin(2.277*showtime+animal.x*.8+puppet*4.12);
  animal.z+=.313*z*smoothstep(.791,1.533,abs(animal.y))*(1.-w);
  local=animal*puppet;
 }
 p=(mount*vec4(local,1.)).xyz;
 bool anchored=mount[1].w>.5;
 localPoint=anchored?restPoint:p;
 stockX=anchored?normalize(mount[0].xyz):vec3(1.,0.,0.);
 stockY=anchored?normalize(mount[1].xyz):vec3(0.,1.,0.);

 if(col.a>.99&&col.r>.94&&p.x< -106.37&&p.x> -107.24&&p.z>60.402&&p.z<61.28&&abs(p.y-37.245)<.414){
   float h=clamp(p.z-60.432,.0,.533);
   p.z+=h*.155*(sin(showtime*5.63+17.8*p.y)+.63*cos(showtime*9.4+18.3*p.x));
   p.y+=.068*h*sin(showtime*6.31+9.48*p.y);
 }
 paint=col;panel=vec3(0.);
 if(abs(col.a*255.-240.)<.45){

   int index=int(col.r*255.+.5);
   int code=int(col.g*255.+.5),side=code/2;
   vec2 edges[3]=vec2[3](vec2(.0,.42),vec2(.066,.934),vec2(.58,1.));
   int v=gl_VertexID%3;
   if(code%2==1&&v>0)v++;
   float u=edges[side][int(v==1||v==2)];
   float y=v<2?0.:1.;
   int grid=index<18?3:2;
   int tile=index<18?index%9:(index-18)%4;
   int sheet=index<18?index/9:2+(index-18)/4;
   panel=vec3((vec2(float(tile%grid),float(tile/grid))+vec2(.019+.962*u,.027+.946*(1.-y)))/float(grid),float(sheet));
 }
 if(abs(col.a*255.-222.)<.41||abs(col.a*255.-232.)<.41){

   float H=p.y>32.&&p.z>26.?56.93:abs(p.x-106.)>5.?(p.x<106.?24.622:25.03):26.55;
   float tau=sqrt(max(.0,H-p.z)*.20387);
   float h=smoothstep(.01,.9,tau),w=col.a<.89?.083:.046;
   p.y+=w*h*sin(8.63*p.x-9.61*tau+8.61*showtime);
   p.x+=w*h*.76*cos(4.77*p.x-6.44*tau+5.94*showtime);
 }
 toEye=p-eye;
 if(mode==1)gl_Position=vec4(shadeCoord(p),1.);
 else gl_Position=view(mode==2?vec3(p.xy,2.*sea-p.z):p);
}`
const fmain=uniforms+`
in vec3 p;
in vec4 paint;
in vec3 panel;
in vec3 toEye;
flat in vec3 stockX,stockY;
uniform highp sampler2DArray roomAtlas,surfaces;
uniform highp sampler3D lampGrid;
uniform vec3 lampOrigin,lampExtent;
uniform float mapped;
uniform float furnishing;
uniform vec4 litRoom;
uniform highp sampler2DShadow shadowMap;
out vec4 frag;
${DATA.mini?'in vec3 localPoint;':tidePatterns+placeLight}

float laneLight(vec3 p,vec3 n) {
 vec2 d=p.xy-vec2(0.,13.);
 float t=atan(d.y/46.9,d.x/50.25);
 float k=clamp(floor((t-.318)/.181+.5),0.,5.);
 float a=.318+.181*k;
 vec2 q=vec2(cos(a),sin(a));
 vec2 e=normalize(q/vec2(50.25,46.9));
 vec2 r=vec2(-e.y,e.x);
 vec2 off=d-q*vec2(50.25,46.9);
 float x=dot(off,r),y=dot(off,e);
 float z=p.z-19.68;
 if(y<1.96||y>7.63||abs(x)>5.82)return 0.;
 vec3 dir=vec3(dot(n.xy,r),dot(n.xy,e),n.z);
 vec3 door=vec3(-1.836-x,2.74-y,2.72-z);
 float v=.65*(.296+max(0.,dot(normalize(door),dir)))/(1.+dot(door,door)*1.26);
 for(int i=0;i<2;i++){
  float u=float(i)*1.905+.387;
  vec3 windowDir=vec3(u-x,2.678-y,1.613-z);
  float light=max(dot(normalize(windowDir),dir),.15);
  v+=.475*light/(.88+dot(windowDir,windowDir)*1.17);
  float X=x-u-.256*(y-2.495);
  float radius=.525+.105*(y-2.342);
  float aperture=(1.-smoothstep(radius-.08,radius+.18,abs(X)))*(.44+.56*smoothstep(.025,.116,abs(X)));
  v+=.201*aperture*(1.-smoothstep(2.65,5.63,y))*smoothstep(.81,.97,n.z);
 }
 vec3 lamp=vec3(4.98-abs(x),6.19-y,2.33-z);
 v+=.86*(.24+max(0.,dot(dir,normalize(lamp))))/(1.+dot(lamp,lamp)*.752);
 return v;
}
float dropSeed(vec2 p){
 vec3 x=fract(p.xyx*vec3(.1031,.11369,.13787));x+=dot(x,x.yzx+37.314);
 return fract((x.x+x.y)*x.z);
}
vec3 architecture(vec3 raw,int k){
 const vec3 colors[27]=vec3[27](
  vec3(0.9255,0.8275,0.6863),
  vec3(1.0000,0.9176,0.7765),
  vec3(0.7647,0.6353,0.4980),
  vec3(0.9569,0.8863,0.7608),
  vec3(0.8196,0.7137,0.5804),
  vec3(0.9725,0.9569,0.9216),
  vec3(0.2471,0.4000,0.5098),
  vec3(0.1294,0.2824,0.4392),
  vec3(0.9843,0.9098,0.7804),
  vec3(0.7020,0.4118,0.2863),
  vec3(0.9216,0.8314,0.6824),
  vec3(0.5059,0.3137,0.2431),
  vec3(0.9333,0.8392,0.6706),
  vec3(0.7647,0.6353,0.4824),
  vec3(0.9490,0.8902,0.8000),
  vec3(0.6510,0.3608,0.2667),
  vec3(0.2471,0.4000,0.3647),
  vec3(0.9412,0.8588,0.7529),
  vec3(0.3451,0.4510,0.4863),
  vec3(0.7255,0.7765,0.7255),
  vec3(0.2588,0.3137,0.3569),
  vec3(0.8392,0.8118,0.7137),
  vec3(0.4745,0.5216,0.5373),
  vec3(0.9255,0.9137,0.8627),
  vec3(0.2667,0.4118,0.4000),
  vec3(0.1922,0.3412,0.3490),
  vec3(0.9059,0.9216,0.9020));
 int i=(paletteId-1)*9;
 float Y=dot(raw,vec3(.228,.687,.085));

 if(k>=51&&k<=55){
    float l=k==51?.651:k==52?.831:k==53?.502:k==54?.85:.675;
    return colors[i+k-51]*clamp(1.+.58*(Y-l),.876,1.167);
 }
 if(k==56)return mix(raw,colors[i+4],.556)*.932;
 if(k==57)return mix(raw,colors[i+8],.558)*(.857+.172*Y);
 if(k==50)return mix(raw,colors[i+5],.818);
 if(k==12)return mix(raw,colors[i+6]*(.813+.511*Y),p.z<12.&&paletteId==2?.288:.841);
 if(k==21&&furnishing<.5)return mix(raw,colors[i+7]*(.591+1.04*Y),.823);
 return raw;
}
vec3 surface(vec3 raw,vec3 coord,inout vec3 n,float dist,out float gloss){
 gloss=.0;
 int k=int(floor(paint.a*255.+.5));

 mat3 frame=mat3(stockX,stockY,cross(stockX,stockY));
 vec3 face=transpose(frame)*n;
 vec3 an=abs(face);
 bool sideX=an.x>an.y+.0005;
 vec2 u=an.z>.64?coord.xy:(sideX?coord.yz:coord.xz);
 vec2 uv=u+coord.z*.044;
 float broad=tint(uv*.51)-.50;
 float medium=tint(uv*3.7)-.5;
 float fine=tint(uv*29.)-.5;
 float near=1.-smoothstep(45.,159.,dist);
 float micro=1.-smoothstep(17.,63.,dist);
 float var=.058*broad+.046*medium*near+.039*fine*micro;
 if((k==8&&mapped<.5)||k==12){
   bool roof=k==12;
   vec2 axes=roof?vec2(.22,.33):(an.z>.79?vec2(1.19,.748):vec2(1.07,.461));
   if(roof&&sideX)u=u.yx;
   vec2 b=u/axes;
   b.x+=floor(b.y)*.5;
   vec2 a=fract(b),dd=max(fwidth(b),vec2(.001));
   float gh=grit(floor(b));
   vec2 groove=smoothstep(vec2(.002),dd*1.15+vec2(.029),min(a,1.-a));
   float shade=1.-min(groove.x,groove.y);
   float wgt=1.-smoothstep(.17,.9,max(dd.x,dd.y));
   var+=wgt*((gh-.5)*(roof?.175:.091)-shade*(roof?.26:.152)+.054*(1.-smoothstep(.015,.14,a.y)));
   if(roof)var+=wgt*(.041*sin(6.283*a.x)+.074*a.y-.026);
   var+=.045*medium;
 }else if(k==20){
   var+=.12*(tint(u*vec2(1.18,21.6))-.5)*near;
 }else if(k==30){

   vec2 q=coord.xy;
   float crest=1.04*sin(.128*q.x-.166*q.y)+.42*cos(.231*q.x+.147*q.y)
              +.129*sin(.517*q.x+.784*q.y)+.29*cos(.063*q.x-.115*q.y);
   float bed=coord.z-crest+.128*(tint(q*.47+coord.z*.176)-.5)+.051*medium;
   float fold=bed*1.273+.109*sin(1.17*bed+.029*q.x)+.213*sin(.91*bed+.1*q.y);
   float dd=max(fwidth(fold),.013);
   float joint=abs(fract(fold)-.5);
   float band=1.-smoothstep(.009,.048+.64*dd,joint);
   float ridge=1.-smoothstep(.017,.065+.53*dd,abs(fract(fold+.101)-.5));
   float bars=(1.-smoothstep(.074,.538,dd))*(1.-.93*an.z);
   var+=.21*broad+.119*medium+.05*fine*near+bars*(.117*ridge-.219*band+.071*(fract(fold)-.5));
   float frost=smoothstep(.48,.81,tint(q*.164+coord.z*.493)+.261*medium);
   raw=mix(raw,vec3(.944,.911,.822),.113*frost*smoothstep(1.75,6.5,coord.z));
   raw=mix(raw,vec3(.248,.379,.402),.246*(1.-smoothstep(1.01,3.62,coord.z+.461*broad)));
 }else if(k==40){
   var+=.225*broad+.142*medium+.061*near*fine;
 }else if(k==50){
   float peel=tint(u*2.13+2.32);
   var+=.08*broad+.086*near*medium+.071*near*fine;
   raw=mix(raw,vec3(.793,.72,.596),.51*smoothstep(.771,.949,peel+.089*fine));
 }else if(k==1||k==45){
   var=.029*broad+.025*medium*near+.041*micro*fine;
 }

 int id=k==50?0:k==8?1:k==30?2:(k==20||k==21)?3:k==9?4:-1;
 if(k>=51&&k<=57)id=k==51?1:4;
 if(id>=0 && mapped>.5){

   vec3 T=an.z>.7?vec3(sign(face.z),.0,.0):sideX?vec3(.0,sign(face.x),.0):vec3(-sign(face.y),.0,.0);
   vec3 B=an.z>.7?vec3(.0,1.,.0):vec3(.0,.0,1.);
   vec2 mapUV=vec2(dot(coord,T),-dot(coord,B));
   T=frame*T;
   T=normalize(T-n*dot(n,T));B=cross(n,T);
   float span=id==0?1.54:id==1?2.87:id==2?6.72:id==3?2.14:2.83;
   if(k>=51&&k<=57)span=k==51?(paletteId==2?1.513:3.27):k==56?2.893:2.37;
   mapUV=mapUV/span;
   if(k==21)mapUV*=vec2(.77,.43);
   if(k==30){
     mapUV=mat2(.516,-.857,.857,.516)*mapUV;
     mapUV+=vec2(.091,.057)*(tint(coord.xy*.191+coord.z*.208)-.5);
   }
   float layer=float(2*id);
   vec3 material=texture(surfaces,vec3(mapUV,layer),-.21).rgb;
   vec3 detail=texture(surfaces,vec3(mapUV,layer+1.),-.22).rgb*2.-1.;
   float ao=mix(1.,material.b,id==0?.133:id==1?.293:.261);
   float response=id==0?.602:id==1?1.0:id==2?.374:id==3?(k==21?.307:.763):.411;
   float strength=id==0?.335:id==1?.67:id==2?.437:id==3?(k==21?.181:.501):.263;
   if(k>=51&&k<=57){strength=k==51?.558:.27;response=k==51?.964:k==52?.212:.375;}
   if(k==51){
     float weather=smoothstep(.42,.875,tint(u*.68)+.14*medium);
     var+=.11*(weather-.5)+.073*medium;
     if(paletteId==2)raw=mix(raw,vec3(.845,.731,.598),.562*smoothstep(.693,.938,weather+.138*fine));
   }
   if(k==30)ao=mix(1.,ao,.523);
   if(k==46){response=.0;strength=.0;}
   float relief=(.91+.23*micro)*strength;
   n=normalize(n+(T*detail.x+B*detail.y)*relief);
   gloss=clamp(1.-material.g,.05,.93)*(id==3?.79:id==0?.254:.534);
   var*=id==0?.438:.65;
   var+=response*(material.r-.502)*(.64+.39*near)+ao-1.;
   if(id==0)var+=.041*(tint(coord.xy*.86+coord.z*.35)-.5);
 }
 return raw*max(.183,1.+var);
}
float lit(vec3 n){
 vec3 q=shadeCoord(p+n*mix(.062,.016,mini))*.5+.5;
 if(any(lessThan(q,vec3(.001)))||any(greaterThan(q,vec3(.999))))return 1.;
 q.z-=.00011;
 vec2 d=vec2(.42)/vec2(textureSize(shadowMap,0));
 return .25*(texture(shadowMap,q+vec3(d.x,d.y,0.))+texture(shadowMap,q+vec3(-d.x,d.y,0.))+texture(shadowMap,q+vec3(d.x,-d.y,0.))+texture(shadowMap,q+vec3(-d.x,-d.y,0.)));
}
void main(){
 if(mode==2 && p.z<sea)discard;
 vec3 n=normalize(cross(dFdx(toEye),dFdy(toEye)));
 vec3 target=mode==2?vec3(eye.xy,2.*sea-eye.z):eye;
 if(dot(n,target-p)<0.)n=-n;
 vec3 v=normalize(target-p);
 float dist=length(target-p),tail=1.-smoothstep(.06,1.,abs(dot(n,v)));
 vec3 macro=n;
 float gloss=0.;
 int materialId=int(floor(paint.a*255.+.5));
 vec3 albedo=paletteId>0?architecture(paint.rgb,materialId):paint.rgb;
 if(mode==0)albedo=surface(albedo,localPoint,n,dist,gloss);
 float key=dot(n,sun);
 float vis=lit(macro);
 float amb=(.5+.5*n.z);
 vec3 light=mix(vec3(.586,.674,.78),vec3(.334,.396,.582),dusk)*(.738+.37*amb);
 float direct=smoothstep(-.04,.36,key)*vis*(1.-.82*rain);
 light+=rain*vec3(.05,.054,.043);
 light=mix(light,light*vec3(.951,.966,1.043),.63*(1.-direct));
 light+=mix(vec3(.592,.49,.346),vec3(.54,.303,.212),dusk)*direct*(.53+.545*key);
 light+=.014*n.x-.023*n.y;
 if(cinema>.01){

   vec3 sky=mix(vec3(.244,.314,.369),vec3(.063,.115,.164),dusk);
   sky=mix(sky,vec3(.212,.271,.315),amberSun);
   sky=mix(sky,vec3(.323,.388,.433),rain);
   vec3 fill=sky*(.55+.773*amb)+mix(vec3(.116,.092,.068),vec3(.042,.023,.014),dusk)*(1.-amb);
   fill+=vec3(.011,.034,.038)*(1.-smoothstep(4.,27.,p.z))*(1.-amb);
   vec3 irradiance=mix(vec3(1.091,.907,.698),vec3(.341,.131,.053),dusk);
   irradiance=mix(irradiance,vec3(1.534,.792,.304),amberSun);
   if(paletteId>0){
     float east=dusk*clamp(.6-.59*n.y+.26*n.z,.0,1.);
     fill+=vec3(.029,.035,.052)*east;
     irradiance+=vec3(.726,.367,.176)*dusk;
     if(materialId==30){
       float wash=smoothstep(1.15,4.9,p.z);
       fill+=vec3(.062,.057,.051)*(.45+.797*amb)*dusk*wash;
       irradiance+=vec3(.084,.228,.268)*dusk;
     }
     if(materialId==40)fill+=vec3(.011,.038,.017)*dusk;
     if(materialId>=51&&materialId<=55||materialId==57){
       float edge=1.-.391*smoothstep(.3,.91,n.x);
       float rise=.51+.52*smoothstep(.03,31.,p.z);
       float orient=.45+.56*max(0.,-n.y);
       float kick=(.024+.135*orient)*edge*rise;
       if(materialId==52||materialId==54)kick+=.141;
       if(materialId==53)kick*=.29;
       if(paletteId==3&&materialId!=52)kick*=.474;
       if(materialId==57)kick*=1.257;
       fill+=vec3(1.,.663,.315)*kick*dusk;
       irradiance+=vec3(.327,.222,.109)*dusk;
     }
   }
   if(scriptedLight>.5){
      float moon=skyKey[9].y;
      float facing=clamp(.55-.55*n.y+.19*n.z,.0,1.);
      vec3 bounce=mix(vec3(.107,.067,.039),vec3(.024,.022,.029),dusk);
      fill=skyKey[5]*(.485+.752*amb)+bounce*(1.-amb)+vec3(.009,.018,.025)*facing;
      fill+=vec3(.004,.027,.032)*(1.-smoothstep(4.,23.,p.z))*(1.-amb);
      irradiance=skyKey[6];

      if(materialId==30)fill+=vec3(.016,.021,.028)*smoothstep(-2.,5.,p.z)*dusk;
      if(materialId>=51&&materialId<=55||materialId==57){
         float ledge=(materialId==52||materialId==54)?.167:materialId==53?.012:.067;
         float k=(ledge+.026*(1.-max(.0,n.x))+.033*facing)*smoothstep(.12,.95,skyKey[9].x);

         float windowWash=smoothstep(.0,.946,skyKey[9].x);
         float shade=.39+.61*clamp(.5+.5*dot(n,normalize(vec3(p.xy,.22))),0.,1.);
         if(materialId==57)k*=1.48;
         else if(materialId!=53)k+=windowWash*(.088+.118*(1.-amb))*shade;
         if(paletteId==3)k*=.59;
         fill+=vec3(1.,.481,.148)*k;
      }
      float west=smoothstep(-.05,.862,dot(n,skyKey[7]));
      float after=pow(max(.0,1.-abs(dot(n,v))),1.8)*west;
      fill+=skyKey[11]*after*(1.-moon);

      fill+=rain*vec3(.006,.013,.024);
   }
   float lambert=max(.0,key+.057)*vis*(1.-.92*rain)*smoothstep(-.063,.076,dot(macro,sun));
   light=mix(light,sqrt(max(fill+irradiance*lambert,vec3(.002))),cinema);
 }
 vec3 c=albedo*light+mix(vec3(.019,.021,.033),vec3(.008,.011,.013),cinema);
 if(gloss>.0){
   float spec=pow(max(.0,dot(n,normalize(sun+v))),11.+84.*gloss);
   c+=vec3(1.,.863,.695)*gloss*spec*direct*(.24+.29*rain);
   c+=gloss*tail*vec3(.042,.063,.074)*(.55+.45*amb);
 }
 if(paletteId>0&&materialId>=51&&materialId<=55){
   float up=smoothstep(.0,2.1,p.z);
   float wash=(.368+.319*dusk)*(.145+.855*dusk+.37*amberSun);
   float posts=pow(max(.0,.5+.5*sin(p.x*1.609-p.y*1.165)),3.);
   float band=exp(-.243*abs(p.z-5.77)) +.99*exp(-.184*abs(p.z-20.08));
   float wick=band*(.056+.35*posts)*wash*up*(1.-abs(n.z));
   c+=vec3(.969,.547,.238)*wick;
 }
 c+=vec3(.016,.017,.029)*(1.-direct)*(1.-.73*cinema);

 if(mode==0&&dist<85.){
   vec3 f=p-vec3(3.79,-90.2,-1.94);
   vec3 g=p-vec3(3.79,-85.8,-1.94);
   vec3 w=p-vec3(.15,-87.81,-2.68);
   vec3 y=p-vec3(-5.07,-14.193,59.22)-mini*vec3(15.7,24.8,-47.60);
   vec3 e=p-vec3(-21.35,-27.63,5.36)-mini*vec3(11.75,37.10,0.);
   vec3 kitchen=p-vec3(-19.62,-23.176,4.295)-mini*vec3(11.75,37.1,0.);
   vec3 b=p-vec3(0.,mix(-34.,0.,mini),5.18);
   vec3 t=p-vec3(-24.28,-18.49,38.31);
   float amber=.94/(1.+1.85*dot(f,f))+.94/(1.+1.85*dot(g,g))+.46/(1.+.88*dot(w,w))+.79/(1.+6.14*dot(y,y))+.69/(1.+1.63*dot(e,e))+.37/(1.+.31*dot(t,t));
   amber+=1.12/(1.+1.01*dot(kitchen,kitchen));
   if(mini>.5){
     vec3 u=p-vec3(clamp(p.x,-4.05,3.35),17.16,17.04);
     amber+=.78/(1.+dot(u,u)*2.56);
     u=p-vec3(sign(p.x)*2.18,sign(p.y)*2.45,8.53);
     amber+=.96/(1.+dot(u,u)*1.15);
   }else{
     vec3 u=p-vec3(-47.34,-16.924,4.505);
     amber+=1.52/(1.+dot(u,u)*2.24);
     u=p-vec3(-45.43,-19.32,4.49);
     amber+=1.087/(1.+dot(u,u)*1.04);
     u=p-vec3(-47.84,3.52,4.55);
     amber+=.87/(1.+dot(u,u)*2.305);
     u=p-vec3(-45.68,.71,5.24);
     amber+=.48/(1.+dot(u,u)*2.48);
     if(p.z>19.56&&p.z<23.68&&p.x>9.&&p.y>20.&&dusk+rain>.01){
       amber+=laneLight(p,n)*(.918*dusk+.315*rain);
     }
     if(litRoom.z>1.&&abs(p.z-litRoom.z)<2.44){
       u=p-litRoom.xyz;
       amber+=(litRoom.w<.5?.484:litRoom.w<1.5?.89:0.)*(.34+.34*dusk)/(1.+dot(u,u)*.83);
     }
     u=p-vec3(.78,-86.02,-2.321);
     c+=vec3(.09,.14,.16)/(1.+dot(u,u)*.37);
   }
   c+=albedo*amber*mix(vec3(1.,.63,.257),vec3(.958,.575,.241),cinema)*(.55+.92*dusk+.54*rain+.127*amberSun);
   c+=vec3(.064,.126,.153)/(1.+.29*dot(b,b));
 }
 c+=mix(vec3(.067,.058,.038),vec3(.104,.064,.025),dusk)*tail*direct*(1.-.38*cinema);
 if(abs(paint.a*255.-240.)<.45){
   vec3 al=texture(roomAtlas,panel,-.22).rgb;
   float lightness=paint.b;
   float height=mix(.594,.862,lightness);
   vec3 day=vec3(height,height+.009,height+.036)*(1.-.18*rain);
   vec3 litNight=mix(vec3(.129,.185,.232),vec3(1.245,.996,.773),smoothstep(.09,.927,lightness));
   vec3 lighting=mix(mix(day,day*vec3(1.173,1.054,.827),amberSun),litNight,dusk);
   if(scriptedLight>.5){
      float onset=.15+.474*(1.-lightness)+.073*sin(paint.r*83.);
      float wick=smoothstep(onset-.071,onset+.147,skyKey[9].x);
      vec3 shade=mix(day*vec3(1.081,1.007,.927),vec3(.123,.173,.239),dusk);
      vec3 tungsten=litNight*vec3(1.114,1.035,.94);
      lighting=mix(shade,tungsten,wick);
   }
   float roomFactor=1.-.17*smoothstep(24.,98.,dist);
   c=al*lighting*roomFactor+vec3(.014,.016,.024);
   c+=dusk*lightness*vec3(.033,.014,.003);
   if(scriptedLight>.5){

     float wick=smoothstep(.22,.69,lightness)*smoothstep(.214,.88,skyKey[9].x);
     float distant=smoothstep(17.,102.,dist);
     c+=wick*distant*(.43+.69*lightness)*vec3(.492,.233,.052);
     c+=al*vec3(.82,.32,.041)*wick*distant;
   }
   if(paint.g*255.<1.6||paint.g*255.>3.6)c*=.645;
 }
 if(furnishing>.5&&abs(paint.a*255.-240.)>.55){
    vec3 base=albedo*mix(vec3(.91,.825,.716),vec3(1.14,.886,.663),dusk);
    c=mix(c,base*(.821+.227*n.z),.82)+vec3(.026,.011,.002);
 }
 if(materialId==46){
   vec3 softbox=normalize(vec3(-.52,-.21,.833)+v);
   float silk=pow(max(.0,dot(softbox,macro)),53.);
   vec3 ray=reflect(-v,macro);
   float strip=smoothstep(.828,.942,ray.z);
   c+=vec3(.733,.802,.872)*(.47*silk+.114*strip+.129*tail*tail);
   c+=pow(max(.0,dot(normalize(v+vec3(.39,.24,.877)),macro)),113.)*vec3(.587,.321,.179);
 }
 if(paint.a>.97){
   float lamp=scriptedLight>.5?skyKey[9].x:dusk;
   c=mix(c,paint.rgb*vec3(1.42,1.12,.86)+.031,.35+.65*lamp)+paint.rgb*cinema*vec3(.87,.526,.21)*(.23+.69*lamp+.28*amberSun);
 }
 float opacity=1.;
 if(paint.a>.23&&paint.a<.82){
   c=mix(c,vec3(.53,.78,.84)+.14*tail,.31+.43*tail);
   opacity=clamp((paint.a*255.-64.)/145.,.031,1.)+.18*tail;
   if(abs(paint.a*255.-75.)<.5||abs(paint.a*255.-71.)<.5){
     vec3 r=reflect(-v,n);
     float g=pow(1.-max(.0,dot(v,n)),3.1);
     float reflection=smoothstep(-.39,.55,r.z);
     vec3 ambient=mix(mix(vec3(.052,.23,.27),vec3(.357,.69,.925),reflection),mix(vec3(.103,.135,.25),vec3(.34,.41,.65),reflection),dusk);
     c=ambient+pow(max(0.,dot(r,sun)),198.)*vis*vec3(1.23,.84,.42);

     float nearGlass=1.-smoothstep(6.,18.,dist);
     vec2 viewUV=vec2(r.x-r.y*.69,r.z);
     float skyveil=smoothstep(.49,.83,tint(viewUV*vec2(3.51,7.1)+dtime*.002));
     c+=mix(vec3(.325,.278,.233),vec3(.192,.119,.079),dusk)*skyveil*nearGlass;
     float horizon=exp(-abs(r.z+.04)*13.);
     c+=vec3(.384,.24,.139)*dusk*horizon;
     c=mix(c,c*vec3(.861,.954,1.056)+vec3(.466,.169,.041)*amberSun*horizon,cinema);
     opacity=.117+g*.572+.034*direct+.037*skyveil*nearGlass;
     opacity-=cinema*.024;
     if(scriptedLight>.5)opacity*=1.-.341*skyKey[9].x*smoothstep(19.,95.,dist);
     if(rain>.008&&nearGlass>.001){
       vec2 uv=vec2(dot(p.xy,vec2(-n.y,n.x)),p.z);
       vec2 cell=vec2(uv.x*13.83+uv.y*1.76,uv.y*11.127+1.612*uv.x);
       vec2 key=floor(cell);
       float o=dropSeed(key+11.);
       vec2 center=vec2(.146+.708*dropSeed(key+513.2),.166+.64*dropSeed(key+55.));
       vec2 q=(fract(cell)-center)*vec2(1.,1.19);
       float size=.025+.102*o*o;
       float line=length(q) /size;
       float drop=(1.-smoothstep(.63,1.21,line))*smoothstep(.237,.433,o);
       float rim=(1.-smoothstep(.47,.95,length(q/size+vec2(.17,-.405))));
       c=mix(c,vec3(.134,.206,.271)+.69*rim,drop);
       opacity+=rain*nearGlass*drop*.46;
     }
   }
 }
 if(abs(paint.a*255.-45.)<.55){
   vec3 halfWay=normalize(v+sun);
   float sparkle=pow(max(0.,dot(halfWay,n)),32.);
   c+=vec3(.756,.539,.296)*sparkle*vis+.07*tail;
   if(cinema>.5){
     vec3 ray=reflect(-v,n);
     float spec=pow(max(0.,dot(ray,sun)),113.);
     vec3 brass=mix(vec3(.119,.087,.056),vec3(.79,.699,.378),smoothstep(-.193,.071,ray.z));
     c=mix(c,brass*(.74+.26*vis),.213+.22*tail)+vec3(1.075,.874,.46)*spec*vis*(1.-rain);
   }
 }
 if(workLamp.w>.001&&abs(p.x-workLamp.x)<1.67&&abs(p.y-workLamp.y)<1.67)
   c+=wickLight(p,n)*(.079+.422*albedo);
 if(p.x>102.&&p.x<126.&&p.y>6.&&p.y<26.&&p.z<8.)
   c+=flareLight(n)*(.093+.286*albedo);
 if(mini<.5&&abs(p.x-106.)<11.5&&p.y>18.2&&p.y<64.&&min(abs(p.z-26.55),abs(p.z-56.93))<2.48){

   if(materialId==234)c=vec3(.412,.369,.284)+vec3(1.,.775,.513)*poolPower*1.64;
   else if(poolPower>.001){
     float e=.0;
     for(int k=0;k<16;k++){
       vec3 L=subLights[k].xyz-p;
       float r2=dot(L,L);
       if(r2<9.)e+=(.136+.21*max(.0,dot(n,normalize(L))))/(1.+r2*2.51)*(1.-smoothstep(3.25,9.,r2));
     }
     float pulse=.66+.49*tint(p.xy*2.52+p.z*5.76+showtime*.793);
     c+=e*poolPower*vec3(1.,.777,.471)*pulse*(.57+albedo*.58);
   }
   if((materialId==118||materialId==145)&&p.z>56.91&&p.y>55.82&&abs(p.x-106.)<1.12){
      float f=tint(vec2(p.x*52.+p.z*5.,p.z*14.+showtime*6.3));
      c=mix(vec3(.43,.535,.536),vec3(.974,.955,.893),f);
      c+=poolPower*vec3(.28,.132,.04)*(1.-smoothstep(.03,.55,abs(p.z-56.93)));
      opacity=.214+.279*f+.34*tail;
   }
 }
 if(mini<.5&&p.z<17.1&&length(p.xy-vec2(-100.,-7.3))<13.){
   vec3 D=p-vec3(-100.,-7.5,3.82);
   vec2 litXY=D.xy+vec2(1.86*sin(showtime*.816),1.85*cos(showtime*.53));
   float pool=(1.-smoothstep(.0,5.4,length(litXY)))*exp(-.7*abs(D.z));
   if(D.z<1.23)c*=vec3(.724,.813,.837)+.105*pool;
   c+=vec3(.029,.096,.106)*pool;
   float stage=1.-smoothstep(5.52,7.45,length(D.xy));
   c+=vec3(.029,.082,.128)*tail*stage;
   float wash=max(.0,1.-abs(D.y)/3.3)*max(.0,1.-abs(D.z-3.31)/3.52);
   c+=vec3(.045,.113,.146)*wash;
 }
 if(mini<.5 && cinema>.1 && (dusk>.005||amberSun>.005||rain>.1) && materialId<200){
    vec3 q=(p+macro*.245-lampOrigin)/lampExtent;
    float e=texture(lampGrid,q).r;
    float gleam=pow(e,1.36)*(.089+.291*dusk+.091*amberSun+.039*rain);
    if(scriptedLight>.5)gleam*=.63+(.744+.685*smoothstep(24.,128.,dist))*skyKey[9].x;
    if(scriptedLight>.5&&p.z>66.&&abs(p.x)<22.&&abs(p.y)<31.)gleam*=1.-.336*smoothstep(66.,78.,p.z);

    if(abs(p.x-98.44)<4.75&&abs(p.y+60.11)<4.75&&p.z>2.&&p.z<6.3)gleam*=.14;
    c+=vec3(1.,.587,.226)*gleam*(.57+.61*albedo+.163*rain);
 }
 ${DATA.mini?'':`
 if(materialId==237){
    float nearTrain=1.-smoothstep(2.,17.,distance(p,railLamp.xyz));
    float radial=length(p.xy-vec2(64.,-10.));
    float phase=dot(normalize(p.xy-vec2(64.,-10.)+vec2(.0001)),normalize(railLamp.xy-vec2(64.,-10.)+vec2(.0001)));
    float flash=smoothstep(.951,.999,phase)*(1.-smoothstep(10.,14.,radial))*smoothstep(416.,548.,railLamp.w)*(1.-smoothstep(808.,848.,railLamp.w));
    c=mix(c*.27+vec3(.23,.143,.049),vec3(2.21,1.327,.529),.09+.211*dusk+.313*flash+.62*nearTrain);
 }
 if(materialId==231)c=sailCloth(c,v,n,dist,albedo);
 if(materialId==233)c=lotusMirror(c,v);
 if(abs(p.x-98.44)<4.565&&abs(p.y+60.11)<4.565&&p.z>2.19&&p.z<6.)c=stationWash(c,v,n,albedo,materialId);
 if(abs(p.x)<5.064&&abs(p.y-12.)<5.064&&p.z>74.125&&p.z<82.072)c=clockRoom(c,n,v,materialId,albedo);
 if(distance(p.xy,vec2(-105.,37.282))<2.794&&p.z>56.589&&p.z<65.3)c=millRoom(c,n,materialId,albedo);
 if(abs(p.x-11.4)<7.8&&abs(p.y+105.2)<10.4&&p.z<.2){
    float fluid=shorePatch(p.xy+vec2(.1)*sin(p.z*5.17));
    float under=smoothstep(-4.06,-3.54,p.z)*(1.-smoothstep(-3.12,.12,p.z));
    c+=vec3(.082,.225,.204)*fluid*(.766+.199*sin(showtime*1.672+3.624*p.z))*(.341+.583*dusk)*(.682+.69*albedo);
    c+=albedo*vec3(.2,.198,.184)*(.531+.59*under);
    if(materialId==255&&albedo.g>albedo.r+.027)c=mix(c,albedo*vec3(.848,1.36,1.297),.86);
    float sheen=pow(1.-abs(dot(n,v)),2.77);
    if(materialId<62)c+=vec3(.223,.364,.411)*sheen*(1.-smoothstep(-3.8,.36,p.z));
 }
 if(p.z>2.41&&p.z<4.96&&distance(p.xy,vec2(98.44,-60.11))<2.1&&max(max(albedo.r,albedo.g),albedo.b)<.28){
   vec3 ray=reflect(-v,n);
   float streak=bell05((ray.z-.041)*15.);
   c+=vec3(.237,.21,.188)*streak+vec3(.108,.129,.14)*(.181+smoothstep(.21,.77,ray.z)*.65);
 }
 `}
 float delta=p.z-sea;
 float tideNoise=(tint(localPoint.xy*3.4+localPoint.z*.66)-.5)*.164;
 float damp=1.-smoothstep(.08,.63,delta+tideNoise);
 float moss=(1.-smoothstep(.057,.232,abs(delta-.145+tideNoise)))*smoothstep(.18,.72,tint(localPoint.xy*2.63+localPoint.z*8.16));
 if(p.z>1.42&&distance(p.xy,vec2(98.44,-60.11))<34.){moss*=.06;damp*=.55;}
 c=mix(c,c*vec3(.664,.781,.797)+vec3(.021,.049,.062),damp);
 c=mix(c,c*vec3(.571,.801,.528)+vec3(.078,.141,.075),moss*(1.-abs(n.z))*.69);
 if(furnishing>.5&&litRoom.w>.5&&distance(p.xy,litRoom.xy)<3.51&&abs(p.z-litRoom.z)<1.97){
   if(litRoom.w>1.5)c=mix(c*vec3(.194,.26,.427),vec3(.028,.043,.083),.37);
   else if(abs(paint.a*255.-240.)<.45){
     vec3 t=texture(roomAtlas,panel,-.19).rgb;
     c=t*vec3(1.116,.996,.841)+vec3(.065,.034,.005);
   }else c=c*vec3(1.13,1.027,.843)+vec3(.05,.028,.008);
 }
 if(rain>.005 && !covered(p) && paint.a<.23 && n.z>.21){
   float wet=rain*smoothstep(.24,.96,n.z)*(.636+.35*tint(localPoint.xy*1.876));
   vec3 moody=vec3(.481,.63,.727);
   float sheen=.59*pow(1.-max(dot(v,n),.0),2.)+.082;
   float gloss=pow(max(0.,dot(n,normalize(v+sun))),28.)*.28;
   c=mix(c,c*.702+moody*sheen+vis*gloss,wet);
 }
 if(rain>.005)c=mix(c,fogcolor(),.82*rain*(1.-exp(-.0065*max(0.,dist-2.9))));
 float density=scriptedLight>.5?.00118+.00038*amberSun+.00043*rain-.000357*skyKey[9].y:.000653+.000167*cinema+.00038*amberSun;
 c=mix(c,fogcolor(),min(.57,1.-exp(-density*max(0.,dist-23.))));
 if(cinema>.1){
   float air=pow(max(.0,dot(-v,sun)),5.)*(1.-.857*rain);
   if(scriptedLight>.5){
     float scatter=pow(max(.0,dot(-v,lateSun())),8.);
     float k=1.-smoothstep(.26,.87,skyKey[9].y);
     c+=skyKey[2]*scatter*k*(.114+.161*amberSun)*(1.-exp(-.019*dist));
     c+=vec3(.021,.037,.057)*air*skyKey[9].y*(1.-exp(-.015*dist));
   }else c+=vec3(1.,.774,.497)*air*(.074+.266*amberSun+.101*dusk)*(1.-exp(-.029*dist));
 }
 if(mode==0&&dist<13.&&opacity>.986&&paint.a<.83){
   float v=portraitShade(p,n);
   c*=vec3(1.)-vec3(.352,.319,.237)*v;
 }
 if(mode==2)c*=.96;
 frag=vec4(mode==0?preserve(c):c,opacity);
}`
const backdropV=`#version 300 es
out vec2 uv;
void main(){
 vec2 a=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=a;
 gl_Position=vec4(a*2.-1.,0.,1.);
}`
const backdropF=uniforms+`
in vec2 uv;
uniform highp sampler2D reflected,reefMap;
uniform vec4 reefBox;
uniform highp sampler2DShadow shadowMap;
out vec4 frag;
${DATA.mini?'':tidePatterns}
float hash21(vec2 p){vec3 f=fract(p.xyx*vec3(.1031,.1123,.1367));f+=dot(f,f.yzx+21.321);return fract((f.x+f.y)*f.z);}
float haze(vec2 p){
 vec2 id=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash21(id),hash21(id+vec2(1.,0.)),f.x),mix(hash21(id+vec2(0.,1.)),hash21(id+1.),f.x),f.y);
}
vec3 sky(vec3 u){
 float h=max(0.,u.z);
 vec3 high=mix(vec3(.168,.549,.868),vec3(.046,.111,.269),dusk);
 vec3 low=mix(vec3(.992,.906,.806),vec3(1.05,.658,.454),dusk);
 high=mix(high,mix(vec3(.178,.437,.679),vec3(.043,.101,.176),dusk),cinema);
 high=mix(high,vec3(.213,.38,.55),amberSun);
 low=mix(low,mix(vec3(1.153,1.024,.886),vec3(.804,.621,.551),dusk),cinema);
 low=mix(low,vec3(1.411,.882,.497),amberSun);
 float facingSun=clamp(.5+.5*dot(normalize(u.xy+vec2(.0001)),normalize(lateSun().xy)),0.,1.);
 if(paletteId>0){
    high=mix(high,vec3(.046,.147,.269),dusk);
    low=mix(low,mix(vec3(.421,.496,.602),vec3(1.262,.685,.402),pow(facingSun,2.87)),dusk);
 }
 if(scriptedLight>.5){
   high=skyKey[0];
   low=mix(skyKey[1],skyKey[2],pow(facingSun,2.376));
 }
 vec3 value=mix(low,high,1.-exp(-h*(4.71-.76*cinema+.897*dusk*float(paletteId>0))));
 vec2 q=u.xy/max(.063,h+.089);
 if(scriptedLight>.5)q+=vec2(.656,.145)*skyKey[9].z;
 float p=haze(q*vec2(.91,1.32))*.49+haze(q*vec2(2.2,3.9))*.253+haze(q*vec2(4.5,9.1))*.147+haze(q*vec2(12.,19.))*.079+haze(q*41.)*.031;
 float cloud=smoothstep(.513,.786,p);
 vec3 cloudtone=mix(vec3(.986,.976,.952),vec3(.993,.698,.598),dusk);
 float silver=pow(max(.0,dot(u,lateSun())),3.);
 cloudtone=mix(cloudtone,mix(vec3(.973,.964,.941),vec3(.54,.498,.536),dusk),cinema);
 cloudtone=mix(cloudtone,vec3(1.175,.792,.554),amberSun);
 if(paletteId>0)cloudtone=mix(cloudtone,mix(vec3(.286,.387,.501),vec3(1.29,.722,.538),pow(facingSun,2.29)),dusk);
 if(scriptedLight>.5){
    float silverEdge=smoothstep(.417,.59,p)*(1.-smoothstep(.565,.71,p));
    float back=smoothstep(.32,1.,facingSun);
    cloudtone=mix(skyKey[3],mix(skyKey[3],skyKey[2],.429+.213*silverEdge),back);
    cloudtone+=vec3(1.,.768,.586)*silverEdge*silver*(.096+.24*skyKey[10].z);
    cloudtone*=mix(.816,1.103,back);
    cloud=mix(cloud,smoothstep(.476,.798,p),.634);
    vec3 band=mix(skyKey[3],skyKey[0],.517);
    value=mix(value,band,.237*smoothstep(.002,.21,h)*(1.-smoothstep(.214,.564,h)));
 }
 cloudtone*=1.+cinema*(.37*(p-.647)+.126*silver);
 value=mix(value,cloudtone,(.788-.095*cinema)*cloud*(1.-smoothstep(.51,.925,h)));
 float ang=atan(u.y,u.x);
 vec2 dir=vec2(sin(ang),cos(ang));
 float ridge=.007+.034*haze(dir*7.)+.020*haze(dir*15.7)+.009*haze(dir*42.16)+.004*haze(dir*132.);
 float hills=.004+.017*haze(dir*11.+19.)+.007*haze(dir*48.)+.0018*haze(dir*156.);
 vec3 farhill=mix(vec3(.692,.816,.848),vec3(.494,.473,.628),dusk);
 vec3 nearhill=mix(vec3(.477,.687,.741),vec3(.245,.294,.461),dusk);
 farhill=mix(farhill,mix(vec3(.711,.784,.807),vec3(.365,.436,.517),dusk),cinema);
 nearhill=mix(nearhill,mix(vec3(.459,.581,.635),vec3(.211,.299,.382),dusk),cinema);
 farhill=mix(farhill,vec3(.938,.729,.573),amberSun);
 nearhill=mix(nearhill,vec3(.548,.517,.518),amberSun);
 if(scriptedLight>.5){
    farhill=mix(skyKey[4],low,.206+.204*pow(facingSun,4.))*vec3(.814,.84,.875);
    nearhill=mix(skyKey[0],skyKey[4],.35)*vec3(.84,.895,.896);
 }
 value=mix(farhill,value,smoothstep(ridge-.0008,ridge+.0008,u.z));
 value=mix(mix(nearhill,farhill,.65*exp(-36.*h)),value,smoothstep(hills-.0008,hills+.0008,u.z));
 float shine=max(0.,dot(u,mix(normalize(vec3(-.6,.86,.24-.104*dusk)),lateSun(),cinema)));
 vec3 clear=value+vec3(1.,.76,.43)*(.215*pow(shine,24.)+.296*pow(shine,580.)+.85*smoothstep(.99936,.99955,shine)*float(fw.z>=-.054));
 if(cinema>.1){
   float disk=pow(shine,137.0)*.204+pow(shine,2048.)*.49+1.71*smoothstep(.99984,.99995,shine);
   clear=value+(vec3(1.,.795,.521)-vec3(0.,.124,.147)*max(amberSun,dusk))*(disk+.167*silver+.186*pow(shine,16.))*(1.-smoothstep(.688,.798,p)*.661*smoothstep(.018,.079,u.z));
 }
 if(scriptedLight>.5){
    float elevation=skyKey[7].z;
    float occlude=smoothstep(ridge-.001,ridge+.001,u.z);
    float sunset=smoothstep(-.119,.028,elevation);
    float disk=pow(shine,158.)*.313+pow(shine,1830.)*.56+2.67*smoothstep(.999797,.999866,shine)*occlude;
    clear=value+vec3(1.,.673,.379)*((disk+.181*pow(shine,22.))*sunset+.095*silver*skyKey[10].z)*(1.-.68*cloud);
    float moon=max(.0,dot(skyKey[8],u));
    float limb=smoothstep(.999874,.99991,moon)*(.954+.063*haze(u.xy*341.));
    clear+=vec3(.86,.93,1.)*skyKey[9].y*(1.46*limb+.293*pow(moon,1549.)+.115*pow(moon,106.))*(1.-.91*cloud);
 }
 vec3 overcast=mix(vec3(.811,.866,.885),vec3(.36,.512,.65),smoothstep(0.,.72,h))+vec3(.178)*(p-.5);
 if(mini<.5&&dusk>.01){
  vec2 ast=vec2(atan(u.y,u.x)*117.,asin(clamp(u.z,-1.,1.))*117.);
  float seed=hash21(floor(ast));
  float s0=length(fract(ast)-(.28+.44*vec2(seed,hash21(floor(ast)+6.34))));
  float stars=scriptedLight>.5?skyKey[9].y*1.49*(1.-cloud):dusk;
  clear+=vec3(.81,.92,1.)*stars*(paletteId>0?.38:1.)*smoothstep(.09,.39,u.z)*step(.973,seed)*(1.-smoothstep(.0,.146,s0))*(.666+.269*cos(213.117*seed+showtime));
 }
 if(scriptedLight>.5)overcast=mix(value,skyKey[4],.41)+.039*(p-.5);
 return mix(clear,mix(overcast,value,.16),rain);
}
void main(){
 vec2 t=uv*2.-1.;
 vec3 ray=normalize(fw+(rt*t.x*asp+up*t.y)/lens);
 float d=(sea-eye.z)/ray.z;
 gl_FragDepth=1.;
 if(d<0. || d>1000. || ray.z>0.){frag=vec4(preserve(sky(ray)),1.);return;}
 vec3 p=eye+ray*d;
 float h=-ray.z;
 float k=dot(ray*d,fw);
 gl_FragDepth=clamp(zclip(k)/k*.5+.5,0.,1.);
 vec2 u=vec2(dot(p.xy,rt.xy),dot(p.xy,vec2(-rt.y,rt.x)));
 vec2 v=u*vec2(.52,3.4)+dtime*vec2(.12,-.26);
 float wave=haze(v)*.63+haze(2.26*v+.29*dtime)*.37;
 float resolveWave=1.-smoothstep(.49,5.74,max(fwidth(v).x,fwidth(v).y));
 wave=mix(.495,wave,.32+.68*resolveWave);
 vec2 ripple=(vec2(haze(v*.5)-.5,wave-.5)*vec2(.007,.024))*(1.-.46*h)*(.42+.58*resolveWave);
 if(rain>.005){
   vec2 cell=p.xy*1.74;
   float when=fract(hash21(floor(cell))+dtime*1.91);
   float rippleRad=length(fract(cell)-.5);
   float ring=(1.-smoothstep(.0,.064,abs(rippleRad-.43*when)))*(1.-when);
   wave+=ring*rain*.772;ripple+=rain*vec2(.003,-.005)*ring;
 }
 vec4 r=texture(reflected,clamp(uv+ripple,vec2(.001),vec2(.999)));
 float seabed=haze(p.xy*.052)*.31+.21*haze(p.xy*.095)+.23*(1.-h)+.25*haze(p.xy*.018);
 vec3 seaColor=mix(mix(vec3(.069,.44,.512),vec3(.065,.232,.36),dusk),mix(vec3(.204,.693,.706),vec3(.142,.415,.531),dusk),seabed);
 if(cinema>.01){
   vec3 deep=mix(vec3(.036,.278,.371),vec3(.024,.13,.189),dusk);
   vec3 shoal=mix(vec3(.139,.594,.602),vec3(.113,.309,.361),dusk);
   float shelf=.081*(haze(p.xy*.062+1.8)-.5)+.062*(haze(p.xy*.147)-.5);
   seaColor=mix(deep,shoal,smoothstep(.067,.983,seabed+shelf));
   seaColor*=1.-.19*amberSun;
 }
 vec3 shade=shadeCoord(p+vec3(0.,0.,.023))*.5+.5;
 if(all(greaterThan(shade,vec3(.001)))&&all(lessThan(shade,vec3(.999))))seaColor*=.79+.21*texture(shadowMap,shade);
 vec3 s=sky(normalize(vec3(ray.xy+ripple*2.38,-ray.z+ripple.y*6.)));
 seaColor*=.845+.16*exp(-abs(d)*.016);
 seaColor=mix(seaColor,s,.045+.72*pow(1.-h,3.2));
 float frac=(.35+.55*pow(1.-h,2.1));
 seaColor=seaColor*(1.-r.a*frac)+r.rgb*frac;
 float glitter=max(0.,dot(ray.xy,vec2(-.61,.78)));
 if(cinema>.5){

   vec2 gust=(vec2(haze(v*1.81+vec2(.0,.28*dtime)),haze(v*3.23-dtime*.172))-.5)*resolveWave;
   vec3 waveRay=normalize(vec3(ray.xy+rt.xy*(.146*gust.x+.074*(wave-.5)),h+.221*(wave-.5)+.418*gust.y));
   float spark=max(.0,dot(lateSun(),waveRay));
   vec3 beam=mix(vec3(.996,.9,.721),vec3(1.25,.686,.289),max(amberSun,dusk));
   if(scriptedLight>.5){
     beam*=smoothstep(-.081,.035,skyKey[7].z);
     float m=max(.0,dot(skyKey[8],waveRay));
     seaColor+=vec3(.664,.787,.913)*(1.-r.a)*skyKey[9].y*(.041*pow(m,26.)+.078*pow(m,134.)+.758*pow(m,1836.));
   }
   seaColor+=beam*(1.-rain)*(1.-.877*r.a)*(.109*pow(spark,21.)+.229*pow(spark,121.)+1.78*pow(spark,2311.));
   seaColor+=(.062*gust.y+.055*(wave-.46))*(1.-smoothstep(17.,201.,d));
   glitter=max(.0,dot(ray.xy,sun.xy));
 }
 seaColor+=.061*(wave-.48)+vec3(.41,.348,.26)*smoothstep(.798,.95,wave)*(.19+.81*pow(glitter,4.))*(1.-smoothstep(95.,540.,d));

 vec2 qshore=(p.xy-reefBox.xy)/reefBox.zw;
 if(mini<.5&&all(greaterThan(qshore,vec2(0.)))&&all(lessThan(qshore,vec2(1.)))){
   vec4 coast=texture(reefMap,qshore);
   float coastK=sea>.8?mix(coast.y,coast.x,(sea-.8)/1.6):
                sea>-1.6?mix(coast.z,coast.y,(sea+1.6)/2.4):
                mix(coast.w,coast.z,(sea+4.2)/2.6);
   if(coastK>.022){
    float swell=haze(p.xy*.883+vec2(.173,-.253)*dtime);
    float grit=haze(p.xy*4.01+vec2(.635,.218)*dtime);
    float chop=mix(.46,grit,resolveWave*.692+.308);
    float r=(1.-coastK)*3.5+.62*(swell-.446)+.33*(chop-.38);
    float stroke=.5+.5*sin(6.27*r+2.85*dtime+2.91*swell+.895*chop);
    float gust=haze(p.xy*.355+vec2(.11,.181)*dtime);
    float melt=clamp((.756-r)*.93+.399*stroke+1.1*(chop-.549)+1.25*(swell-.505)+1.02*(gust-.5),.0,1.);
    float froth=.81*smoothstep(.706,.966,stroke)*smoothstep(.28,.661,chop+.22*swell+.129*gust-.143)*(1.-smoothstep(.56,3.28,r));
    float mixK=clamp(melt*.921+froth,.0,.931);
    seaColor+=vec3(.005,.088,.095)*coastK*(1.-melt);
    seaColor=mix(seaColor,mix(vec3(.836,.945,.96),vec3(.64,.723,.75),dusk)*(.83+.24*swell),mixK);
   }
 }
 if(mini<.5&&abs(p.x-106.)<14.&&abs(p.y-17.)<19.){

  vec2 q=(p.xy-vec2(106.3,20.662-6.51*sqrt((26.55-sea)/31.929)))*vec2(.505,1.);
  vec2 a=(p.xy-vec2(97.45,30.831-3.584*sqrt((24.622-sea)/29.619)))*vec2(2.22,2.54);
  vec2 b=(p.xy-vec2(114.78,26.36-3.011*sqrt((25.03-sea)/30.02)))*vec2(1.81,2.184);
  if(dot(a,a)<dot(q,q))q=a;
  if(dot(b,b)<dot(q,q))q=b;
  float r=length(q);
  if(r<6.85){
    vec2 wind=q/max(r,.171);
    vec2 drift=wind*showtime*.891;
    float chop=tint(q*1.89-drift);
    float foamNoise=tint(q*5.14+3.67*chop-2.83*drift);
    float speckle=tint(p.xy*15.913+vec2(showtime*.721,showtime*1.63)+chop*5.);
    float distanceFromFall=r+.859*(chop-.5)+.624*(foamNoise-.49)+.521*(wave-.4);
    float rings=sin(6.2*r-4.15*showtime+2.91*wave+1.889*chop);
    float foam=(1.-smoothstep(.634,2.496,distanceFromFall))*(.579+.378*foamNoise+.189*speckle);
    foam+=smoothstep(.614,.93,.512*speckle+.438*foamNoise+.18*rings)*(1.-smoothstep(1.04,4.67,distanceFromFall))*.783;
    foam+=smoothstep(.66,.99,rings)*(1.-smoothstep(1.8,6.63,r))*(.067+.28*wave)*chop;
    vec3 spray=mix(vec3(.893,.928,.9),vec3(.547,.647,.707),dusk)*(1.-.127*rain);
    seaColor=mix(seaColor,spray,min(.98,foam));
  }
 }
 ${DATA.mini?'':`

 if(abs(p.x-10.87)<8.9&&abs(p.y+105.7)<12.48&&sea>-3.478){
   vec2 flow=ripple+.001;
   vec2 q=p.xy+flow*72.+ray.xy*(sea+1.143)*.391;
   float sparkle=shorePatch(q);

   vec2 crest=q-flow*43.;
   float arch=.0;
   for(int j=0;j<10;j+=2){
      vec2 st=crest-.5*(coral05[j]+coral05[j+1]);
      float u=st.x/(j<6?1.76:2.22);
      float sag=.59*min(1.,u*u);
      arch+=bell05((st.y+ray.y*sag)/.231)*(1.-smoothstep(.58,1.15,abs(u)));
   }
   vec2 house=crest-vec2(12.34,-105.4);
   float a=atan(house.x,house.y+.00001),r=length(house);
   float ribs=bell05((r-2.63)*6.14)+.72*bell05((r-1.527)*7.63)
            +.69*bell05(sin(a*8.)*4.13)*(1.-smoothstep(1.93,2.801,r))*smoothstep(.19,.44,r)+.48*bell05(r/.151);
   vec2 edge=abs(p.xy-vec2(10.87,-105.7));
   float bank=(1.-smoothstep(6.32,8.87,edge.x))*(1.-smoothstep(10.72,12.45,edge.y));
   float cover=bank*smoothstep(-3.461,-1.378,sea)*smoothstep(.027,.397,abs(ray.z))*(.82+.24*wave);
   seaColor+=vec3(.086,.386,.337)*sparkle*cover*(.764+.163*sin(showtime+q.x*.7));
   seaColor+=vec3(.048,.102,.087)*cover*bell05((r-.914)/1.728)*(.641+.17*wave);
   seaColor=mix(seaColor,seaColor*vec3(.47,.598,.647),min(.72,.752*cover*(arch+ribs*(.763+.29*wave))));
 }
 `}
 seaColor=mix(seaColor,sky(ray),smoothstep(212.,986.,d));
 seaColor=mix(seaColor,vec3(.411,.551,.627),rain*(.29+.29*smoothstep(18.,185.,d)));
 seaColor=mix(seaColor,sky(ray),rain*smoothstep(42.,470.,d));
 frag=vec4(preserve(seaColor),1.);
}`
const occlusionF=uniforms+`
in vec2 uv;
uniform highp sampler2D frameColor,frameDepth;
uniform vec2 texel;
out vec4 frag;
float depth(vec2 t){
 return nearZ*farZ/(farZ-(farZ-nearZ)*texture(frameDepth,t).r);
}
vec3 pos(vec2 t){
 float z=depth(t);
 return vec3((t*2.-1.)*vec2(asp,1.)/lens,1.)*z;
}
vec3 edge(vec3 p,vec2 delta){
 vec3 high=pos(uv+delta)-p,low=p-pos(uv-delta);
 return abs(high.z)<abs(low.z)?high:low;
}
float creases(vec3 p){
 vec3 n=normalize(cross(edge(p,vec2(texel.x,0.)),edge(p,vec2(0.,texel.y))));
 float z=p.z;
 if(n.z>0.)n=-n;
 float radius=clamp(.026*z,.103,1.97);
 float pixel=clamp(radius*lens/(2.*texel.y*z),4.27,48.);
 float theta=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 vec2 dir=vec2(cos(theta),sin(theta));
 const mat2 turn=mat2(-.7373689,.67549,-.67549,-.7373689);
 float sum=0.;
 for(int j=0;j<14;j++){
  float ang=(float(j)+.5)/14.;
  vec2 v=uv+texel*dir*(1.20+pixel*ang*ang);
  vec3 d=pos(v)-p;
  float reach=max(.001,length(d));
  float cosTheta=dot(n,d)/reach;
  sum+=max(0.,cosTheta-.092-.00073*z/reach)*max(0.,1.-reach/(radius*1.43));
  dir=turn*dir;
 }
 return min(.41,sum*.102);
}
void main(){
 vec3 p=pos(uv);
 float e=(log2(max(.064,p.z))+4.)/15.;
 float occ=p.z<366.?creases(p):0.;
 frag=vec4(occ,floor(e*255.)/255.,fract(e*255.),1.);
}`
const gradeF=uniforms+`
in vec2 uv;
uniform highp sampler2D frameColor,frameDepth,contact;
uniform vec2 texel,pullFocus;
float depthAt(vec2 v){
 return nearZ*farZ/(farZ-(farZ-nearZ)*texture(frameDepth,v).r);
}

vec3 aperture(vec3 c,float z,float circle){
 if(circle<.56)return c;
 vec2 scale=texel*circle;
 float z0=pullFocus.x;
 vec3 total=c*.95;
 float count=.95;
 vec2 dir=vec2(.7071,.7071);
 const mat2 turn=mat2(-.73737,-.67549,.67549,-.73737);
 for(int j=0;j<22;j++){
   float r=sqrt((float(j)+.59)/22.);
   vec2 v=uv+dir*r*scale;
   float q=depthAt(v);
   float weight=(1.-.18*r)*(1.-smoothstep(.04,.26,(z-q)/max(q,.17))*smoothstep(.92,1.23,z/z0));
   vec3 sampleRGB=texture(frameColor,v).rgb;
   weight*=1.+.48*smoothstep(.72,1.12,max(sampleRGB.r,max(sampleRGB.g,sampleRGB.b)));
   total+=weight*sampleRGB;
   count+=weight;
   dir=turn*dir;
 }
 return mix(c,total/count,smoothstep(.56,1.59,circle));
}
out vec4 frag;
float contactAO(float z){
 float e=(log2(max(.064,z))+4.)/15.;
 vec2 size=vec2(textureSize(contact,0));
 vec2 c=uv*size-.5;
 vec2 start=floor(c+.5);
 vec2 factor=vec2(.0);
 for(int i=-1;i<=1;i++){
  for(int j=-1;j<=1;j++){
   vec2 v=start+vec2(i,j);
   vec3 sampleAO=texture(contact,(v+.5)/size).rgb;
   float d=sampleAO.g+sampleAO.b/255.-e;
   float w=exp2(-dot(v-c,v-c)*.91-abs(d)*588.);
   factor+=vec2(sampleAO.r,1.)*w;
  }
 }
 return factor.x/(factor.y+.092);
}
void main(){
 vec3 rgb=texture(frameColor,uv).rgb;
 float z=nearZ*farZ/(farZ-(farZ-nearZ)*texture(frameDepth,uv).r);
 float circle=0.;
 if(pullFocus.y>.01&&cinema>.0){
   circle=clamp((abs(1.-pullFocus.x/max(z,.064))-.155)*1.224,0.,1.)*pullFocus.y/(1080.*texel.y);
   rgb=aperture(rgb,z,circle);
 }
 if(z<366.){
   float occ=contactAO(z)*mix(1.,.489,smoothstep(.67,4.6,circle));
   rgb*=1.-occ*vec3(.982,.96,.921);
 }
 if(cinema>.0){

   vec3 glow=vec3(.0);
   const mat2 turn=mat2(.73737,-.67549,.67549,.73737);
   vec2 dir=vec2(1.,0.);
   float pixels=min(1.74,max(.73,1./(826.*texel.y)));
   for(int j=0;j<16;j++){
      float t=(float(j)+.5)/16.;
      vec3 q=texture(frameColor,uv+texel*dir*(1.52+19.31*t*t)*pixels).rgb;
      float lum=max(q.r,max(q.g,q.b));
      float k=smoothstep(mix(.83,.704,max(dusk,amberSun)),hdr>.5?1.347:.985,lum);
      glow+=min(q,vec3(1.68))*k;
      dir=turn*dir;
   }
   rgb+=glow*(.00355+.0087*dusk+.00376*amberSun);
   if(scriptedLight>.5){
     float y0=dot(rgb,vec3(.2126,.7152,.0722));
     float w=smoothstep(.05,.56,y0)*(1.-smoothstep(.69,1.187,y0));
     rgb=mix(vec3(y0),rgb,skyKey[10].y);
     rgb*=1.+(skyKey[10].x-1.)*(.41+.85*w);
   }
   rgb=max(rgb,vec3(.0));
   float y=dot(rgb,vec3(.2126,.7152,.0722));
   float rich=1.-smoothstep(.58,1.232,y);
   vec3 split=mix(vec3(.026,.018,.009),vec3(-.011,.001,.017),rich);
   rgb=mix(vec3(y),rgb,mix(.779,.945,rich)-.074*rain)+split*smoothstep(.01,.39,y);

   rgb=rgb*1.098-.052;
   rgb=max(vec3(.0),rgb);
   rgb+=vec3(.028,.033,.038)*exp(-7.21*rgb);
   if(hdr>.5)rgb=min(rgb,vec3(.672))+vec3(.328)*(1.-exp(-max(rgb-.672,vec3(.0))/.328));
   else rgb=min(rgb,vec3(.813))+max(vec3(0.),rgb-.813)*.781;
   vec2 d=(uv-.5)*vec2(1.026,.971);
   rgb*=1.021-.203*dot(d,d);
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
   rgb+=grain*(.004+.004*rich);
 }else{
   float y=dot(rgb,vec3(.242,.678,.08));
   rgb=mix(vec3(y),rgb,1.06);
   rgb=.5+(rgb-.5)*1.034+.003;
   vec2 ds=uv-.5;
   rgb*=1.016-.105*dot(ds,ds);
 }
 frag=vec4(rgb,1.);
}`

const dropV=uniforms+`
out vec2 local;
out float life;
out float kind;
void main(){
 int k=gl_VertexID%6;
 float id=float(gl_VertexID/6);
 vec2 s=vec2((k==1||k==2||k==4)?1.:-1.,(k==2||k==4||k==5)?1.:-1.);
 vec3 r=vec3(grit(vec2(id,17.13)),grit(vec2(id,4.64)),grit(vec2(id,88.69)));
 kind=id<46.?1.:0.;
 vec3 p;
 if(kind>.5){
   float age=fract(r.z+dtime*(.28+.11*r.x));
   p=vec3(-19.39,-26.231,4.493)+vec3(11.75,37.10,0.)*mini;
   p+=vec3(r.x*.51-.21+sin(age*4.+r.y*5.)*.078,r.y*.244-.166,.62*age);
   life=.119*sin(3.142*age)*(1.-smoothstep(3.,11.,distance(eye,p)));
   p+=(s.x*rt+s.y*up*1.35)*(.039+age*.142);
 }else{
   vec3 extent=vec3(30.,30.,22.);
   vec3 shift=vec3(.628,.18,-6.91)*dtime;
   p=eye+mod(r*extent+shift-eye,extent)-.5*extent;
   float d=distance(eye,p);
   life=rain*(1.-smoothstep(8.,14.,d))*smoothstep(.44,2.,d)*(.23+.151*r.x);
   if(covered(p)||p.z<sea-.03)life=0.;
   p+=vec3(.008,.0024,-.082)*s.y*(.64+.81*r.x)+rt*s.x*(.0033+.00054*d);
 }
 gl_Position=life<=.0005?vec4(2.,2.,2.,1.):view(p);
 local=s;
}`
const dropF=`#version 300 es
precision highp float;
in vec2 local;
in float life;
in float kind;
out vec4 frag;
void main(){
 float a=1.-smoothstep(.03,1.,dot(local,local));
 frag=kind>.5?vec4(1.,.895,.714,life*a*a):vec4(.86,.938,1.,life*a);
}`
async function graphics(canvas,status=()=>{}){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 if(!gl)throw new Error('请启用浏览器的 WebGL 2 图形加速。')
 const many=(!DATA.mini&&!DATA.lite)?gl.getExtension('WEBGL_multi_draw'):null
 const maxBatch=min(128,Math.floor((gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)-64)/4))

 const parallel=gl.getExtension('KHR_parallel_shader_compile')
 function submit(v,f){
  const p=gl.createProgram()
  const shaders=[v,f].map((code,i)=>{
   const s=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER)
   gl.shaderSource(s,code);gl.compileShader(s);gl.attachShader(p,s);return s
  })
  gl.linkProgram(p)
  return {p,shaders}
 }
 function finish({p,shaders}){
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
   throw new Error([...shaders.map(s=>gl.getShaderInfoLog(s)),gl.getProgramInfoLog(p)].filter(Boolean).join('\n'))
  }
  for(const s of shaders){gl.detachShader(p,s);gl.deleteShader(s)}
  const loc={},count=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)
  for(let i=0;i<count;i++){
   const u=gl.getActiveUniform(p,i).name;loc[u]=gl.getUniformLocation(p,u)
  }
  return {p,loc}
 }
 const program=(v,f)=>finish(submit(v,f))
 const modelV=withBatches(vmain)
 const shaders=[
   submit(modelV,fmain),submit(modelV,'#version 300 es\nprecision highp float; void main(){}'),
   submit(backdropV,backdropF),submit(backdropV,gradeF),submit(backdropV,occlusionF),submit(dropV,dropF)
 ]
 if(!DATA.mini)shaders.push(submit(lightsV,lightsF))
 gl.flush()
 const {buf,groups}=await meshes(),vao=gl.createVertexArray()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW)
 gl.vertexAttribPointer(0,3,gl.SHORT,false,12,0);gl.enableVertexAttribArray(0)
 gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,12,6);gl.enableVertexAttribArray(1)

 const instanceData=new Float32Array(16*max(1,groups.length))
 const instanceBuffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer)
 gl.bufferData(gl.ARRAY_BUFFER,instanceData.byteLength,gl.DYNAMIC_DRAW)
 for(let j=0;j<4;j++){
  gl.enableVertexAttribArray(2+j);gl.vertexAttribPointer(2+j,4,gl.FLOAT,false,64,j*16);gl.vertexAttribDivisor(2+j,1)
 }

 const weights=new Float32Array(16*maxBatch),starts=new Int32Array(maxBatch),lengths=new Int32Array(maxBatch)
 const clusterGroups=many?groups.flatMap(q=>{
  if(!q.cells)return [q]
  return q.cells.map(([a,b,x,y,z,r,s,t])=>({...q,base:q.base+3*a,count:3*b,cells:null,
    box:[(x+r)*.5,(y+s)*.5,(z+t)*.5,(r-x)*.5+.002,(s-y)*.5+.002,(t-z)*.5+.002]}))
 }):groups
 function withBatches(src){
   if(!many)return src
   return src.replace('#version 300 es','#version 300 es\n#extension GL_ANGLE_multi_draw : require')
      .replace('uniform mat4 model;','uniform mat4 model,objects['+maxBatch+'];\nuniform bool packet;')
      .replace('mat4 mount=useCopies?copies:model;','mat4 mount=packet?objects[gl_DrawID]:(useCopies?copies:model);')
      .replace('vec3 local=point*metric;','vec3 local=point*(packet?mount[0].w:metric);')
 }

 const aniso=gl.getExtension('EXT_texture_filter_anisotropic')
 async function layers(entries,unit,wrap,quality){
    const images=await Promise.all((entries||[]).map(async src=>{
      const img=new Image()
      img.src=src;await img.decode();return img
    }))
    const w=images[0]?.naturalWidth||1,h=images[0]?.naturalHeight||1
    const target=gl.TEXTURE_2D_ARRAY
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(target,gl.createTexture())
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,k,wrap)
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    if(aniso&&!DATA.lite)gl.texParameterf(target,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(quality,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
    gl.texStorage3D(target,1+Math.floor(Math.log2(Math.max(w,h))),gl.RGBA8,w,h,images.length||1)
    if(!images.length)gl.texSubImage3D(target,0,0,0,0,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,255,255]))
    images.forEach((img,i)=>{
       if(img.naturalWidth!==w||img.naturalHeight!==h)throw new Error('同组贴图分辨率不同')
       gl.texSubImage3D(target,0,0,0,i,w,h,1,gl.RGBA,gl.UNSIGNED_BYTE,img)
    })
    gl.generateMipmap(target)
 }
 async function shore(mask){
    let u=new Uint8Array(4)
    if(mask){
      const b=atlasBytes(mask.blob)
      u=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
      if(u.byteLength!==mask.w*mask.h*4)throw new Error('岸线采样图尺寸不符')
    }
    const T=gl.TEXTURE_2D
    gl.activeTexture(gl.TEXTURE7)
    gl.bindTexture(T,gl.createTexture())
    gl.texImage2D(T,0,gl.RGBA8,mask?.w||1,mask?.h||1,0,gl.RGBA,gl.UNSIGNED_BYTE,u)
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,k,gl.CLAMP_TO_EDGE)
    gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(T)
 }
 async function lanterns(field){
    let pixels=new Uint8Array(1)
    if(field){
      const b=atlasBytes(field.v)
      pixels=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
      if(pixels.byteLength!==field.d.reduce((a,b)=>a*b))throw new Error('空间灯光尺寸不符')
    }
    const T=gl.TEXTURE_3D
    gl.activeTexture(gl.TEXTURE8);gl.bindTexture(T,gl.createTexture())
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
    gl.texImage3D(T,0,gl.R8,...(field?.d||[1,1,1]),0,gl.RED,gl.UNSIGNED_BYTE,pixels)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(T,k,gl.CLAMP_TO_EDGE)
    gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 }
 status('正在加载街巷与室内材质…')
 await Promise.all([layers(DATA.roomMaps,4,gl.CLAMP_TO_EDGE,4),layers(DATA.surfaceMaps,5,gl.REPEAT,4),shore(DATA.shore),lanterns(DATA.lanterns)])
 gl.activeTexture(gl.TEXTURE0)
 status('正在准备海湾的光影…')
 if(parallel)while(!gl.isContextLost()&&shaders.some(q=>!gl.getProgramParameter(q.p,parallel.COMPLETION_STATUS_KHR)))
    await new Promise(resolve=>setTimeout(resolve,12))
 const [scene,shade,water,grade,occlude,drizzle,festivalProgram=null]=shaders.map(finish)
 const poolLights=DATA.springLamps?new Float32Array(DATA.springLamps.flat()):null
 gl.enable(gl.DEPTH_TEST)
 let W=0,H=0
 const shadowSide=min(3072,gl.getParameter(gl.MAX_TEXTURE_SIZE))
 const tex=()=>{
  let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
  for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR)
  for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
  return t
 }
 const check=()=>{if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('显卡不支持预览缓冲区')}
 let depth=tex()
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,shadowSide,shadowSide,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
 const shadowFBO=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFBO)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0)
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);check()
 const portraitSize=min(1536,gl.getParameter(gl.MAX_TEXTURE_SIZE))
 let portraitMap=null,portraitFbo=null
 if(DATA.cast){
   portraitMap=tex()
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,portraitSize,portraitSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
   portraitFbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,portraitFbo)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,portraitMap,0)
   gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);check()
 }
 const mirror=tex(),reflectFBO=gl.createFramebuffer(),rb=gl.createRenderbuffer()
 const contact=tex(),aoFBO=gl.createFramebuffer()
 let aw,ah
 const frameColor=tex(),frameDepth=tex(),resolve=gl.createFramebuffer()
 const multisample=gl.createFramebuffer(),rcolor=gl.createRenderbuffer(),rdepth=gl.createRenderbuffer()
 const samples=min(4,gl.getParameter(gl.MAX_SAMPLES))

 const halfFloat=!DATA.mini&&!DATA.lite&&!!gl.getExtension('EXT_color_buffer_float')&&
     Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[]).includes(samples)
 const rgbFormat=halfFloat?gl.RGBA16F:gl.RGBA8
 const size=(w,h)=>{
  aw=Math.ceil(w*.625);ah=Math.ceil(h*.625)
  gl.bindFramebuffer(gl.FRAMEBUFFER,aoFBO);gl.activeTexture(gl.TEXTURE6)
  gl.bindTexture(gl.TEXTURE_2D,contact)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,aw,ah,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,contact,0)
  check()
  gl.bindFramebuffer(gl.FRAMEBUFFER,resolve)
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D,frameColor)
  gl.texImage2D(gl.TEXTURE_2D,0,rgbFormat,w,h,0,gl.RGBA,halfFloat?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,frameColor,0)
  gl.activeTexture(gl.TEXTURE3)
  gl.bindTexture(gl.TEXTURE_2D,frameDepth)
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,frameDepth,0)
  check()
  gl.bindFramebuffer(gl.FRAMEBUFFER,multisample)
  for(const [slot,buffer,fmt] of [[gl.COLOR_ATTACHMENT0,rcolor,rgbFormat],[gl.DEPTH_ATTACHMENT,rdepth,gl.DEPTH_COMPONENT24]]){
   gl.bindRenderbuffer(gl.RENDERBUFFER,buffer)
   gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,fmt,w,h)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,slot,gl.RENDERBUFFER,buffer)
  }
  check()
 }

 const spring=poolLights?initSkyWater({gl,groups,buf,tex,check,program,scene}):null
 let cache=''
 if(DATA.cast)status('正在加载港口居民的动作…')
 const cast=DATA.cast?await castCompany(gl,program,many,vao):null
 function render(v,level,evening,sec,elapsed,timetable=evening>.5,rain=0,scalePerson=true){
  const {front,up,right,eye,f}=axes(v)
  const scale=min(devicePixelRatio||1,1.65,Math.sqrt(4300000/(canvas.clientWidth*canvas.clientHeight)))
  const w=max(2,Math.ceil(canvas.clientWidth*scale)),h=max(2,Math.ceil(canvas.clientHeight*scale))
  const rw=Math.ceil(w*.56),rh=Math.ceil(h*.56)
  if(W!==w||H!==h){
   canvas.width=W=w;canvas.height=H=h
   size(w,h)
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mirror)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   gl.bindFramebuffer(gl.FRAMEBUFFER,reflectFBO)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirror,0)
   gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,rw,rh)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)
   check()
  }
  let tr=DATA.mini?{s:0,name:"潮风号",moving:false}:travel(sec,timetable),calls=0,triangles=0
  const cinema=api.cinema,amberSun=api.golden
  const phase=evening*cinema,lowSun=(1.-evening)*amberSun
  const lightDir=[-.56908-cinema*.058+.012*phase-.252*lowSun,-.46922-.032*cinema+1.262*phase+.092*lowSun,.67528-.09*cinema-.506*phase-.351*lowSun]
  if(api.paletteId){lightDir[0]-=.241*phase;lightDir[1]-=1.298*phase;lightDir[2]+=.201*phase}
  const script=cinema?api.lighting:null
  const watchMinutes=api.lighting?bayLight.minutes(api.lighting.t):
    (evening>.5?19*60+16:amberSun?17*60+21:10*60+4)+elapsed/60.
  const sun=script?script.key:unit(lightDir)
  const dressed=api.wharfDressed||festival.film
  const castFilm=cast&&festival.film
  const shadowKey=sun.map(n=>n.toFixed(script?7:3)).join(',')+(dressed?'1':'0')+(castFilm?'/'+festival.local:'')
  if(cast)cast.update(castFilm?festival.castTime??festival.local:elapsed+(cast.offset||0),tr.s,level,sec,timetable)
  const detailLight=cast?cast.portrait(eye,sun,level):null
  const handLight=eye[0]>32?cast?.act.portable:cast?.act.lamp
  function flare(i){
    if(!festival.bursts?.[i]||!castFilm)return 0
    const u=festival.t-festival.bursts[i][3]-.82
    return u<-.063?0:u<0?1+u/.063:.733*Math.exp(-5.83*u)+.267*Math.exp(-1.516*u)
  }
  const spark=[flare(0),flare(1)]
  const performers=mode=>{if(cast)cast.draw(use,mode,eye,front,right,up,f,w/h,level)}
  function use(prog,mode){
   const {p,loc}=prog
   gl.useProgram(p)
   if(loc.portraitPivot){
     if(detailLight){
       gl.uniform3fv(loc.portraitX,detailLight.x);gl.uniform3fv(loc.portraitY,detailLight.y)
       gl.uniform3fv(loc.portraitL,detailLight.l);gl.uniform4fv(loc.portraitPivot,detailLight.c)
     }else gl.uniform4f(loc.portraitPivot,0,0,0,0)
     if(loc.portraitDepth)gl.uniform1i(loc.portraitDepth,cast?13:0)
   }
   if(loc.scriptedLight)gl.uniform1f(loc.scriptedLight,script?1:0)
   if(script&&loc['skyKey[0]'])gl.uniform3fv(loc['skyKey[0]'],script.values)
   if(loc.railLamp&&!DATA.mini)gl.uniform4fv(loc.railLamp,[...sample(tr.s),tr.s])
   if(loc.workLamp)gl.uniform4fv(loc.workLamp,handLight||[0,0,0,0])
   if(loc.volley)gl.uniform2fv(loc.volley,spark)
   if(loc.litRoom)gl.uniform4fv(loc.litRoom,api.localRoom)
   if(loc['subLights[0]']&&poolLights)gl.uniform4fv(loc['subLights[0]'],poolLights)
   if(loc.poolPower)gl.uniform1f(loc.poolPower,api.poolLights===0?clamp(evening+.314*amberSun+.239*rain,0,1):api.poolLights===2?1:0)
   if(loc.reefBox)gl.uniform4fv(loc.reefBox,DATA.shore?.box||[0,0,1,1])
   if(loc.lampOrigin)gl.uniform3fv(loc.lampOrigin,DATA.lanterns?.a||[0,0,0])
   if(loc.lampExtent)gl.uniform3fv(loc.lampExtent,DATA.lanterns?.b||[1,1,1])
   for(let [name,num] of Object.entries({mode,paletteId:api.paletteId,reflected:1,shadowMap:0,frameColor:2,frameDepth:3,roomAtlas:4,surfaces:5,contact:6,reefMap:7,lampGrid:8}))if(loc[name])gl.uniform1i(loc[name],num)
   for(let [k,val] of Object.entries({cinema,amberSun,hdr:halfFloat?1:0,sea:level,dtime:elapsed,showtime:festival.t,asp:w/h,lens:f,dusk:evening,rain,mini:DATA.mini?1:0,mapped:DATA.surfaceMaps?1:0}))if(loc[k])gl.uniform1f(loc[k],val)
   for(let [k,val] of Object.entries({sun,eye,rt:right,up,fw:front}))if(loc[k])gl.uniform3fv(loc[k],val)
  }
  function model(prog,mode,transparent=false){
   use(prog,mode)
   let blending=false
   const bins=new Map()
   const planes=mode===1?null:[front,add(mul(front,w/h/f),right),sub(mul(front,w/h/f),right),add(mul(front,1/f),up),sub(mul(front,1/f),up)]
   function clipped(b){
    const dx=b[0]-eye[0],dy=b[1]-eye[1],dz=(mode===2?2*level-b[2]:b[2])-eye[2]
    if(mode===2&&b[2]+b[5]<level-.055)return true
    for(const d of planes){
     if(dx*d[0]+dy*d[1]+dz*d[2]+b[3]*abs(d[0])+b[4]*abs(d[1])+b[5]*abs(d[2])<-.081)return true
    }
    return false
   }
   const submitted=mode===1?groups:clusterGroups
   for(const q of submitted){
    if(q.wharf&&!dressed)continue
    if(q.box&&clipped(q.box))continue
    if(!!q.clear!==transparent||q.move==='flow')continue
    if(q.move.startsWith('orGear')&&(mode!==0||abs(eye[0])>13.||abs(eye[1]-12.)>13.||abs(eye[2]-78.)>14.))continue
    if(q.move==='market'&&level>-.933)continue
    if(q.move==='scale'&&!scalePerson)continue
    if(mode===1&&(q.clear||q.move!=='static'))continue
    if(q.interiorBox){
     if(mode!==0)continue
     const [lo,hi]=q.interiorBox
     if(hypot(...eye.map((a,j)=>max(0,lo[j]-a,a-hi[j])))>15.)continue
    }
    if(mode===2&&q.clear)continue
    if((q.move==='vinyl'||q.move.startsWith('chime'))&&(mode!==0||norm(sub(q.center,eye))>17.4))continue
    const cable=(!festival.film||screening.duration===132||screening.duration===164)&&festival.cableStamp!=null&&/^(tramcar|gdoor|pulley|bogie)/.test(q.move)
    const M=q.move.startsWith('mail')?mailMatrix(q.move,tr.s,sec,timetable):
          q.move.startsWith('h3')?doorMatrix(q.move,tr.s,sec,timetable):matrix(q,tr.s,level,cable?festival.cableStamp:DATA.motion?.[q.move]?festival.t:elapsed,watchMinutes)

    if(q.anchored)M[7]=1
    if(q.tier){
     const pos=[M[12],M[13],M[14]],delta=sub(pos,eye)
     const range=norm(delta),radius=q.radius
     if(mode!==1){
      if(mode===2)delta[2]=2*level-pos[2]-eye[2]
      const dot=a=>a[0]*delta[0]+a[1]*delta[1]+a[2]*delta[2]
      const z=dot(front),fy=1/f,fx=w/h/f
      if(z< -radius||abs(dot(up))>z*fy+radius*hypot(1,fy)||abs(dot(right))>z*fx+radius*hypot(1,fx))continue
      if(mode===2&&pos[2]+radius<level)continue
     }

     const indoor=['B2','D','D2','B5','B6','H2','H4'].includes(q.tag)

     const near=mode===0&&(DATA.mini||range<(indoor?15+radius*.57:max(38,radius*4.62)))
     if((q.tier==='detail')!==near)continue
    }
    if(!bins.has(q.base))bins.set(q.base,{q,list:[]})
    bins.get(q.base).list.push(M)
   }
   let n=0,furnish=0
   function issue(){
    if(!n)return
    gl.uniform1i(prog.loc.useCopies,0)
    gl.uniform1i(prog.loc.packet,1)
    if(prog.loc.furnishing)gl.uniform1f(prog.loc.furnishing,furnish)
    if(prog.loc.puppet)gl.uniform1f(prog.loc.puppet,0)
    gl.uniformMatrix4fv(prog.loc['objects[0]'],false,weights,0,16*n)
    many.multiDrawArraysWEBGL(gl.TRIANGLES,starts,0,lengths,0,n)
    gl.uniform1i(prog.loc.packet,0)
    n=0;calls++
   }
   for(let {q,list} of bins.values()){
    if(q.clear&&!blending){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);blending=true}
    const room=q.move.startsWith('room')?1:0
    const animal=q.move==='whale'?1:q.move==='calf'?.477:0
    if(many&&list.length===1&&!animal){
      if(n===maxBatch||furnish!==room)issue()
      furnish=room

      if(q.box&&n&&starts[n-1]+lengths[n-1]===q.base&&weights[(n-1)*16+3]===Math.fround(q.step)
          &&weights[n*16-4]===list[0][12]&&weights[n*16-3]===list[0][13]&&weights[n*16-2]===list[0][14]){
        lengths[n-1]+=q.count
      }else{
        weights.set(list[0],n*16)
        weights[16*n+3]=q.step
        starts[n]=q.base;lengths[n]=q.count;n++
      }
      triangles+=q.count/3;continue
    }
    issue()
    gl.uniform1f(prog.loc.metric,q.step)
    if(prog.loc.furnishing)gl.uniform1f(prog.loc.furnishing,room)
    if(prog.loc.puppet)gl.uniform1f(prog.loc.puppet,animal)
    gl.uniform1i(prog.loc.useCopies,list.length>1?1:0)
    if(list.length>1){
      if(q.clear)list.sort((a,b)=>hypot(b[12]-eye[0],b[13]-eye[1],b[14]-eye[2])-hypot(a[12]-eye[0],a[13]-eye[1],a[14]-eye[2]))
      list.forEach((m,i)=>instanceData.set(m,i*16))
      gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer)
      gl.bufferSubData(gl.ARRAY_BUFFER,0,instanceData,0,list.length*16)
      gl.drawArraysInstanced(gl.TRIANGLES,q.base,q.count,list.length)
    }else{
      gl.uniformMatrix4fv(prog.loc.model,false,list[0])
      gl.drawArrays(gl.TRIANGLES,q.base,q.count)
    }
    calls++;triangles+=q.count/3*list.length
   }
   issue()
   if(blending){gl.disable(gl.BLEND);gl.depthMask(true)}
  }
  function lightshow(mode){
   if(!festivalProgram)return
   use(festivalProgram,mode)
   const u=festivalProgram.loc,clock=festival.t
   gl.uniform1f(u.fest,clock)
   gl.uniform1f(u.director,festival.film?1:0)
   const visible=(p,r)=>{
    const q=[p[0]-eye[0],p[1]-eye[1],(mode===2?2*level-p[2]:p[2])-eye[2]]
    const dot=v=>v[0]*q[0]+v[1]*q[1]+v[2]*q[2]
    let z=dot(front)
    return z> -r&&abs(dot(right))<z*w/(h*f)+r*hypot(1,w/(h*f))&&abs(dot(up))<z/f+r*hypot(1,1/f)
   }
   const boat=motionPose('flotilla',clock,level)
   gl.uniform3fv(u.boat,boat.subarray(12,15));gl.uniform2fv(u.ahead,boat.subarray(0,2))
   const power=(festival.active?1:0)*evening*(1-rain*.8)
   gl.uniform1f(u.celebrate,power)
   gl.enable(gl.BLEND);gl.depthMask(false)
   gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   function run(id,n){gl.uniform1i(u.family,id);gl.drawArrays(gl.TRIANGLES,0,n*6);calls++;triangles+=2*n}
   if(power>.02&&(festival.bursts.length||visible([99.,-114.,54.],83.))){
     if(festival.bursts.length)gl.uniform4fv(u['hand[0]'],festival.bursts.flat())
     run(0,(10+festival.bursts.length)*114*7)
   }
   if(visible([106.,25.,14.],22.)){
     gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
     run(1,1548)
     gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   }
   if(visible([-100.,-7.2,6.5],14.)){
     run(2,773)
     if(cast&&DATA.motion?.whale&&DATA.motion?.calf){
       const stick=id=>cast.actorPoint(id,'item',[0,0,.428])
       const whale=id=>motionPose(id,clock,level).subarray(12,15)
       gl.uniform1f(u.actorTime,cast.act.time)
       gl.uniform3fv(u['relay[0]'],[...stick('st_light'),...stick('st_moon'),...whale('whale'),...whale('calf')])
       run(6,286)
     }
   }
   if(visible([-77.,-11.,37.],74.))run(3,106)
   if(visible(boat.subarray(12,15),21.))run(4,313)
   if(visible([-18.695,96.5,81.83],133.))run(5,99)
   gl.disable(gl.BLEND);gl.depthMask(true)
  }
  gl.bindVertexArray(vao)
  if(detailLight){
   gl.bindFramebuffer(gl.FRAMEBUFFER,portraitFbo);gl.viewport(0,0,portraitSize,portraitSize)
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.13,1.)
   gl.depthFunc(gl.LESS);performers(3);gl.disable(gl.POLYGON_OFFSET_FILL)
  }
  if(cast){
    gl.activeTexture(gl.TEXTURE13);gl.bindTexture(gl.TEXTURE_2D,portraitMap)
    gl.activeTexture(gl.TEXTURE0)
  }
  if(cache!==shadowKey){
   gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFBO);gl.viewport(0,0,shadowSide,shadowSide)
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.3,1.35)
   gl.depthFunc(gl.LESS);model(shade,1);if(castFilm)performers(1);gl.disable(gl.POLYGON_OFFSET_FILL);cache=shadowKey
  }
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth)
  if(spring)spring.reflect({use,w,h,eye,front,right,up,f})
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null)
  gl.bindFramebuffer(gl.FRAMEBUFFER,reflectFBO);gl.viewport(0,0,rw,rh)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  if(eye[2]>level){model(scene,2);performers(2);if(spring)spring.draw(use,2);lightshow(2)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,multisample);gl.viewport(0,0,w,h)
  gl.bindTexture(gl.TEXTURE_2D,mirror);gl.depthFunc(gl.ALWAYS)
  use(water,0);gl.drawArrays(gl.TRIANGLES,0,3)
  gl.depthFunc(gl.LESS);model(scene,0);performers(0)
  if(spring?.visible){

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,multisample);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolve)
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER,multisample)
    spring.draw(use,0)
  }
  if(spring){calls+=spring.calls;triangles+=spring.triangles}
  model(scene,0,true);lightshow(0)
  if(rain>.002||norm(sub(eye,DATA.mini?[-7.64,10.87,4.49]:[-19.39,-26.231,4.49]))<11.){
   use(drizzle,0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
   let flakes=rain>.002?6240:46;gl.drawArrays(gl.TRIANGLES,0,flakes*6);calls++;triangles+=flakes*2
   gl.disable(gl.BLEND);gl.depthMask(true)
  }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,multisample)
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolve)
  gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
  gl.disable(gl.DEPTH_TEST)
  gl.bindFramebuffer(gl.FRAMEBUFFER,aoFBO)
  gl.viewport(0,0,aw,ah);use(occlude,0);gl.uniform2f(occlude.loc.texel,1/w,1/h)
  gl.drawArrays(gl.TRIANGLES,0,3);calls++
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h)
  use(grade,0);gl.uniform2f(grade.loc.texel,1/w,1/h)
  const focal=castFilm?(screening.duration===164?journeyFilm.focus(festival.local,eye,front):screening.duration===132?loopFilm.focus(festival.local,eye,front):
     director.aperture(cast,eye,front)||opening07.focus(cast,eye,front)):[1.,0.]
  gl.uniform2f(grade.loc.pullFocus,...focal)
  gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST)
  if(cast){calls+=cast.act.calls;triangles+=cast.act.triangles;tr.people=cast.act.visible}
  tr.draws=calls+2;tr.triangles=triangles;return tr
 }
 const api={render,gl,cast,lighting:null,wharfDressed:true,batching:!!many,halfFloat,poolLights:0,paletteId:DATA.mini?0:1,cinema:DATA.mini?0:1,golden:0,localRoom:[0,0,0,0]}
 return api
}

const tr=DATA.walks.map(w=>{
 let d=[0]
 for(let i=1;i<w.points.length;i++)d.push(d.at(-1)+norm(sub(w.points[i],w.points[i-1])))
 return {...w,d,total:d.at(-1)}
})
function samplePath(t){
 const r=tr[track],n=r.points.length
 if(t<=0)return r.points[0]
 if(t>=r.total)return r.points.at(-1)
 let i=1
 while(i<n-1&&t>r.d[i])i++
 return lerp(r.points[i-1],r.points[i],clamp((t-r.d[i-1])/max(.00001,r.d[i]-r.d[i-1]),0,1))
}
function walkpose(){
 const route=tr[track]
 const p=samplePath(meters),eye=[p[0],p[1],p[2]+route.eye]
 const ahead=samplePath(meters+1.38),behind=samplePath(meters-.54)
 let d=sub(ahead,behind)
 d[2]*=.55;d[2]-=.079*max(1,norm(d))
 let u=unit(d)
 if(route.short==='沿窗散步'){
  const a=.508+.224*Math.sin(meters*.674-.31)
  u=unit([d[0]*Math.cos(a)-d[1]*Math.sin(a),d[0]*Math.sin(a)+d[1]*Math.cos(a),norm(d)*.034])
 }
 if(route.end){

  const stairs=route.short==='沿塔登顶'||route.short==='上钟楼'||route.short==='听齿轮'
  const t=clamp(1-(route.total-meters)/(stairs?3.42:route.short==='沿窗散步'?6.:1.94),0,1)
  const k=t*t*(3-2*t),goal=unit(sub(route.end,eye))
  if(stairs&&t>0){
   const turn=atan2(u[0]*goal[1]-u[1]*goal[0],u[0]*goal[0]+u[1]*goal[1])
   const a=atan2(u[1],u[0])+turn*k, b=mix(Math.asin(u[2]),Math.asin(goal[2]),k)
   u=[cos(a)*cos(b),sin(a)*cos(b),sin(b)]
  }else u=unit(lerp(u,goal,k))
 }
 let camera=viewFrom(['',eye,add(eye,u),61,1])
 camera.yaw+=look[0];camera.pitch=clamp(camera.pitch+look[1],-1.43,1.43)
 camera.target=add(eye,mul(axes(camera).front,camera.dist));v=camera
}

const festival={t:0,active:true,held:false,local:0,sequence:-1,base:0,bursts:[]}
const lightsV=uniforms+`
uniform float fest,celebrate,director;
uniform int family;
uniform vec4 hand[3];
uniform vec3 boat;
uniform vec3 relay[4];
uniform float actorTime;
uniform vec2 ahead;
out vec2 shape;
out vec4 tint4;
flat out int style;
const float tau=6.283185307;
float rnd(float a){return fract(sin(a*16.931+1.9164)*2187.1421);}
vec3 hue(int i){
 if(i==0)return vec3(1.,.568,.19);
 if(i==1)return vec3(.186,.939,1.);
 if(i==2)return vec3(1.,.234,.317);
 if(i==3)return vec3(.55,.352,1.);
 if(i==4)return vec3(1.,.815,.38);
 if(i==5)return vec3(1.,.433,.776);
 return vec3(.65,.921,1.);
}
vec4 projectLight(vec3 point){
 return view(mode==2?vec3(point.xy,2.*sea-point.z):point);
}
void sprite(vec3 a,vec3 b,float w,vec3 rgb,float power,int kind){
 if(power<.002)return;
 int ix=gl_VertexID%6;
 vec2 s=vec2((ix==0||ix==1||ix==3)?-1.:1.,(ix==0||ix==3||ix==5)?-1.:1.);
 vec4 u=projectLight(a),v=projectLight(b);
 if(u.w<.19||v.w<.19)return;
 vec2 delta=(v.xy/v.w-u.xy/u.w)*vec2(asp,1.);
 vec2 dy=length(delta)<.00001?vec2(0.,1.):normalize(delta);
 vec2 dx=vec2(dy.y,-dy.x);
 float width=max(w*lens,.0018*u.w);
 vec4 outPos=s.y>0.?v:u;
 outPos.xy+=(dx*s.x+dy*s.y*(kind==1?.19:1.))*width/vec2(asp,1.);
 gl_Position=outPos;shape=s;style=kind;
 tint4=vec4(rgb,power*(mode==2?.77:1.)*smoothstep(.18,.53,u.w));
}
vec3 flung(vec3 center,vec3 direction,float drag,float gravity,float age){
 return center+direction*(1.-exp(-age*drag))/drag+vec3(.334,.021,-gravity)*age*age;
}
void fireworks(int id){

 int k=id/(114*7),trail=id%7,j=(id/7)%114;
 bool touch=k>=10;
 if(director>.5&&!touch)return;
 int index=touch?k-10:0;
 vec4 cue=hand[index];
 if(touch)k=1+index*2;
 float seed=float(k),u=float(j),tail=float(trail);
 float starts[10]=float[10](.0,2.15,3.02,5.41,7.59,8.55,10.27,11.10,11.83,12.03);
 vec3 burst[10]=vec3[10](vec3(97.,-109.,67.),vec3(70.,-113.,62.),vec3(126.,-126.,75.),vec3(93.,-133.,81.),vec3(127.,-97.,59.),vec3(72.,-110.,76.),vec3(97.,-114.,61.),vec3(62.,-122.,64.),vec3(128.,-117.,67.),vec3(100.,-127.,83.));
 float cycle=floor((fest-starts[k])/16.4);
 float now=mod(fest-starts[k],16.4);
 float dur=1.44+.38*rnd(seed+25.);
 int seq=int(mod(cycle,6.));
 float grain=143.*seed+u+cycle*121.;
 vec3 center=burst[k]+vec3(6.3*(rnd(cycle*2.+seed)-.5),2.*rnd(cycle),3.6*rnd(cycle+1.31*seed));
 if(touch){center=cue.xyz;now=fest-cue.w;dur=.82;cycle=floor(cue.w*3.);seq=int(mod(cycle+float(index),6.));}
 float age=now-dur;
 if(now<0.||age>3.99)return;
 vec3 dye=hue((k*3+seq*2)%7);
 if(k==0||k==9)dye=hue(4);
 if(touch)dye=director>.5?(index==0?vec3(1.,.652,.182):vec3(.686,.891,1.)):hue(1+(seq+index)%5);
 if(age<0.){
  if(j>0)return;
  float a=max(.0,now/dur-tail*.038),b=max(.0,a-.041);
  vec3 delta=vec3(2.7*(rnd(seed)-.5),0.,sea+.473-center.z);
  vec3 p=center+pow(1.-a,1.54)*delta;
  vec3 q=center+pow(1.-b,1.54)*delta;
  sprite(p,q,.097,hue(4),(.86-.12*tail)*celebrate,1);
  return;
 }
 if(j==0&&trail==0){
  sprite(center,center,5.62+13.*age,mix(dye,vec3(1.),.102),(.699*exp(-age*4.7)+.176*exp(-age*1.258))*celebrate,2);
  return;
 }
 float n=(u+.36)/114.;
 float polar=1.-2.*n,yaw=u*2.399963+cycle*.97+seed;
 float rad=sqrt(max(.0,1.-polar*polar));
 vec3 direction=vec3(rad*cos(yaw),rad*sin(yaw),polar);
 bool willow=k==0||k==5||k==9;
 if(k==3||k==6){
  float a=(u+3.*seed)*tau/57.;
  float side=(j<57?.8:-.69)*sin(a);
  direction=normalize(vec3(cos(a),side,sin(a)+.24*cos(a)));
  if(j<57){dye=hue(1);direction*=.71;}
 }else if(k==1||k==8){
   float a=tau*n;
   direction=normalize(vec3(cos(a),.54*sin(a),sin(a)-.211*cos(a)));
   if(j%3==0){direction*=.58;dye=hue(2);}
 }
 float vel=(willow?23.14:18.4)*(.82+.31*rnd(grain));
 direction*=vel*(director>.5?1.19:touch?.947:1.);
 if(k==6)direction*=.691;
 if(j%8==0)dye=hue(4);
 if(director>.5){
   dye=mix(vec3(1.,.498,.104),vec3(1.,.875,.478),rnd(grain+4.));
   if(index==1&&j>56)dye=mix(vec3(.349,.672,1.),vec3(.891,.957,1.),rnd(grain+3.));
 }
 float life=(willow?3.68:2.74)*(.64+.42*rnd(grain+10.));
 float t0=max(.0,age-tail*(willow?.1:.064)),t1=max(.0,t0-(willow?.098:.066));
 if(age>life+.24||t0<=.001)return;
 float drag=willow?.887:.812,grav=willow?3.03:2.56;
 vec3 a=flung(center,direction,drag,grav,t0),b=flung(center,direction,drag,grav,t1);
 float glow=(1.-smoothstep(life*.64,life+.25,age))*(1.-.113*tail);
 glow*=.728+.27*sin(42.*age+7.7*rnd(grain));
 vec3 hot=mix(dye,vec3(1.),.29*exp(-tail*1.13));
 if(director>.5){

    if(trail==0)sprite(a,a,.293+.211*rnd(grain),hot,glow*2.158*celebrate,0);
    else sprite(a,b,.243*(.86+.463*rnd(grain+tail)),hot,1.752*glow*celebrate,1);
 }else if(trail==0)sprite(a,a,.236+.172*rnd(grain),hot,glow*1.79*celebrate,0);
 else sprite(a,b,(willow?.226:.179)*(.64+.57*rnd(grain+tail)),hot,1.32*glow*celebrate,1);
}
void spray(int id){

 float n=float(id);
 bool upper=id<658,side=id>=1344,west=id>=1446;
 vec3 head=upper?vec3(106.378,35.02,26.59):vec3(106.313,20.662-6.51*sqrt((26.55-sea)/31.929),sea+.04);
 if(side)head=vec3(west?97.45:114.78,west?30.831-3.584*sqrt((24.622-sea)/29.619):26.36-3.011*sqrt((25.03-sea)/30.02),sea+.036);
 float a=rnd(n)*tau,f=rnd(n+473.),k=rnd(n+642.),w=rnd(n+195.6);
 float span=side?(west?.33:.48):(upper?2.47:2.72);
 float x=(2.*rnd(n+182.)-1.)*span;
 float scale=side?.49:upper?1.:1.23;
 vec3 start=head+vec3(x,(w-.56)*.47*scale,.0);
 vec3 foam=mix(vec3(.965,.961,.921),vec3(.609,.67,.714),dusk)*(1.-.17*rain);
 if(upper)foam+=vec3(.225,.172,.11)*poolPower*(.49+.51*abs(x)/span);
 if(id%4==0){
   float age=fract(f+showtime*(.37+.46*k));
   float width=scale*(.33+.78*age+.441*w);
   vec3 p=start+scale*vec3((cos(a)*.79+.43)*age,(sin(a)*1.18-.64)*age-.16,.057+(.214+1.094*k)*age);
   float power=smoothstep(.0,.129,age)*(1.-smoothstep(.26,1.,age))*(.11+.245*w);
   sprite(p,p,width,foam,power,2);
 }else{
   float life=sqrt(scale)*(.33+.834*k*k);
   float age=fract(f+showtime/life);
   float t=age*life;
   vec3 v=vec3((1.01+.868*w)*cos(a)+.298,2.224*sin(a)-.66,4.905*life);
   vec3 p=start+t*v-vec3(.0,.0,4.905*t*t);
   vec3 q=p+(v-vec3(.0,.0,9.81*t))*.016;
   float power=smoothstep(.0,.084,age)*(1.-smoothstep(.68,1.,age));
   sprite(p,q,(.013+.031*w)*scale,foam+.132,power*(.46+.41*k),0);
 }
}

void welcome(int id){
 int side=id%2;
 float n=float(id/2),j=rnd(n+41.19),a=rnd(n+71.27),s=side==1?-1.:1.;
 float age=mod(actorTime-50.67,8.)-2.701-(side==1?.504:0.);
 if(age<0.||age>3.23)return;
 vec3 bow=relay[side],crown=relay[side+2];
 if(id<2){
    vec3 spark=bow+.151*normalize(eye-bow);
    sprite(spark,spark,.691,hue(side==1?6:4),.32*smoothstep(0.,.44,age)*(1.-smoothstep(1.51,2.71,age)),0);
    return;
 }
 float u=(age-1.763*j)/(.922+.59*a);
 if(u<=0.||u>=1.)return;
 float life=sin(3.1415927*u);
 float phase=7.8*u+6.283*a;
 vec3 p=mix(bow,crown,u);
 p.x+=s*(.281+.616*a)*life+.124*cos(phase);
 p.y+=.167*sin(phase*1.31);
 p.z+=life*(.526+.41*j)+.046*cos(phase*1.57)-.159*u;
 vec3 c=mix(vec3(1.,.736,.246),vec3(.409,.896,1.),side==1?.895:.144);
 float k=life*(.48+.34*cos(phase+u*12.))*(1.-smoothstep(2.72,3.23,age));
 sprite(p,p,.017+.032*rnd(n+55.17),c,k,0);
}
void theatreLights(int id){
 float n=float(id),j=rnd(n+3.24),a=rnd(n+3.72),k=rnd(n+.31);
 vec3 p;
 if(id<536){

  float s=id%2==0?-1.:1.;
  float u=fract(j+fest*.777);
  float beat=.62+.32*sin(fest*1.31+s*1.48)+.12*sin(fest*3.318);
  float arc=(.66+.47*k)*(2.34+3.11*beat);
  p=vec3(-100.+s*(10.+1.14*(2.*u-1.)+sin(tau*a)*.27),-5.872+.53*(2.*a-1.),3.674+4.*u*(1.-u)*arc);
  vec3 q=p+vec3(.041*s,.0,.066*arc*(1.-2.*u));
  sprite(p,q,.025+.041*rnd(n+3.),mix(vec3(.16,.67,.94),hue(6),k),.65,1);
 }else{
  float u=fract(fest*(.087+.091*k)+a);
  p=vec3(-100.+(j-.50)*10.81+.476*sin(tau*u+n),-6.98+1.81*(k-.49),4.017+7.86*u);
  sprite(p,p,.029+.043*a,mix(hue(1),hue(4),k),sin(u*3.14159)*.715*(.69+.301*cos(4.82*fest+n)),0);
 }
}
void paperlights(int id){
 float n=float(id),k=rnd(n+174.52),a=rnd(n+.613)*tau;
 float u=fract(rnd(n*2.06)+fest*(.0115+.012*k));
 vec3 start=id<61?vec3(-94.,-42.,sea+1.5):vec3(-59.,19.,59.);
 float radius=(id<61?21.:16.)*(.45+.59*k);
 vec3 p=start+vec3(radius*cos(a)+8.8*u,.617*radius*sin(a)+.34*sin(fest*.64+n),u*(id<61?32.:22.));
 float opacity=smoothstep(.0,.065,u)*(1.-smoothstep(.72,1.,u))*(.39+.65*dusk);
 sprite(p,p+vec3(.0,.0,.17),.126+.06*k,vec3(1.,.61,.21),.94*opacity,0);
}
void foam(int id){
 float n=float(id),f=rnd(n+10.),a=rnd(n+32.);
 float s=id%2==0?-1.:1.;
 float u=fract(f+fest*.168);
 vec2 off=-ahead*(4.96+u*10.04)+s*vec2(-ahead.y,ahead.x)*(1.279+2.01*u+.804*sin(a*tau));
 vec3 p=vec3(boat.xy+off,sea+.036+.091*a*(1.-u));
 sprite(p,p+vec3(ahead*.287,.0),.045+.101*a,vec3(.81,.91,.91),.54*(1.-u)*a,1);
}

void lightHouse(int id){
 vec3 lamp=vec3(-18.695,96.5,81.83);
 float a=-.66+tau*fest/19.2;
 vec3 dir=normalize(vec3(cos(a),sin(a),-.056));
 vec3 seen=normalize(eye-lamp);
 float hot=pow(abs(dot(seen.xy,dir.xy)),57.);
 float strength=(.93*dusk+.31*rain+.038)*(1.-.53*smoothstep(.9,1.,abs(seen.z)));
 vec3 yellow=vec3(1.,.737,.339);
 if(id<3){
   float z=id==0?1.47:id==1?3.02:6.1;
   vec3 p=lamp+seen*(id==0?.1:3.487);
   sprite(p,p,z*(.91+hot*.57),mix(yellow,vec3(1.),.28),strength*(id==0?1.14:id==1?.51+hot*.84:.13+.38*hot),2);return;
 }
 if(eye.z>76.8&&distance(eye,lamp)<4.53)return;
 int part=(id-3)%48;
 float side=id<51?-1.:1.;
 if(side<0.)dir.xy=-dir.xy;
 float k=float(part)/48.;
 float u=3.62+125.*(k*k*.599+k*.401);
 float v=u+125.*((k+.01042)*1.198+.401)/48.;
 vec3 start=lamp+dir*u,finish=lamp+dir*v;
 float bright=.163*(1.-smoothstep(.0,1.,k))*(.81+.78*hot);
 sprite(start,finish,.731+.044*u,yellow,bright*strength,3);
}
void main(){
 gl_Position=vec4(-2.,-2.,2.,1.);shape=vec2(0.);tint4=vec4(.0);style=0;
 int id=gl_VertexID/6;
 if(family==6)welcome(id);
 else if(family==5)lightHouse(id);
 else if(family==0)fireworks(id);
 else if(family==1)spray(id);
 else if(family==2)theatreLights(id);
 else if(family==3)paperlights(id);
 else foam(id);
}
`
const lightsF=`#version 300 es
precision highp float;
precision highp int;
in vec2 shape;
in vec4 tint4;
flat in int style;
out vec4 frag;
void main(){
 float r=style==1||style==3?abs(shape.x):length(shape);
 float mask=style==2?exp(-4.7*r*r):style==1?(.787*exp(-6.21*r*r)+.113):(.96*exp(-6.64*r*r)+.23*exp(-1.944*r*r));
 mask*=1.-smoothstep(.67,1.,r);
 if(style==3)mask=(.37*exp(-2.64*r*r)+.49*exp(-13.31*r*r))*(1.-smoothstep(.61,1.,r))*(1.-smoothstep(.31,1.,abs(shape.y)));
 if(style==1)mask*=1.-smoothstep(.67,1.,abs(shape.y));
 frag=vec4(tint4.rgb,clamp(mask*tint4.a,0.,1.));
}`

const springFragment=uniforms+`
in vec4 paint;
in vec3 p;
in vec3 toEye;
uniform highp sampler2D frameColor,frameDepth,pondImage;
uniform vec2 mirrorWeight;
out vec4 frag;
const vec3 lampIvory=vec3(1.,.803,.566);
const float PIW=3.14159265;
float sq(float a){return a*a;}
float bell(float d){return exp(-d*d);}
float gritWave(vec2 uv){
 return .52*tint(uv)+.32*tint(uv*vec2(2.34,2.1)+2.1)+.16*tint(uv*vec2(5.94,4.18)-4.55);
}
vec3 reflectedAir(vec3 v){
 float a=smoothstep(.0,.673,v.z);
 vec3 lo=mix(vec3(.833,.867,.871),vec3(.717,.535,.445),dusk);
 vec3 hi=mix(vec3(.322,.579,.73),vec3(.099,.152,.249),dusk);
 vec3 sky=mix(lo,hi,a);
 sky=mix(sky,mix(vec3(.94,.678,.411),vec3(.313,.435,.539),a),amberSun);
 sky=mix(sky,mix(vec3(.743,.78,.784),vec3(.375,.436,.486),a),rain);
 return sky;
}
vec3 behind(vec2 uv,vec2 offset){
 if(mode==2)return mix(vec3(.273,.425,.444),vec3(.108,.171,.211),dusk);
 vec2 q=clamp(uv+offset,vec2(.001),vec2(.999));
 float d=texture(frameDepth,q).r;
 if(d+0.000006<gl_FragCoord.z)q=uv;
 return texture(frameColor,q).rgb;
}

vec3 beneath(vec2 pos,bool high,float grain,float net){
 if(poolPower<.001)return vec3(0.);
 float halo=.0,beam=.0;
 for(int n=0;n<16;n++){
   vec4 light=subLights[n];
   bool source=light.w==1.;
   if(source!=high||light.w>1.1)continue;
   vec2 off=pos-light.xy;
   vec2 inwards=source?normalize(vec2(sign(106.-light.x),.39)):normalize(vec2(106.,31.)-light.xy);
   float f=dot(off,inwards),s=abs(dot(off,vec2(-inwards.y,inwards.x)));
   float width=.122+.411*max(0.,f);
   float radius=dot(off,off);
   beam+=exp(-sq(s/width))*smoothstep(-.12,.218,f)/(1.+(source?1.48:.654)*radius);
   halo+=.53/(1.+radius*6.27)+.62*exp(-radius*65.);
 }
 return poolPower*(.89+.18*grain)*((halo+.568*beam)*lampIvory*(.602+.51*net)+beam*vec3(.079,.104,.107));
}
float poolNet(vec2 pos){
 vec2 q=vec2(pos.x*.83+pos.y*.458,pos.y*1.387-pos.x*.29);
 float a=tint(q*1.389+showtime*vec2(.19,-.47));
 float b=tint(q*2.582-showtime*vec2(.53,-.197));
 float c=abs(sin(10.32*a+4.69*b+pos.y*1.042));
 float f=abs(sin(14.73*b+1.96*a+.822*showtime));
 return .61*bell(c*4.261)+.39*bell(f*4.513);
}
vec3 pool(vec2 uv,vec3 v,float dist){
 bool high=p.z>40.;
 vec2 pos=p.xy;
 vec2 local=pos-(high?vec2(106.,57.168):vec2(106.326,35.029));
 float offset=round(clamp(local.x/.834,-1.,1.));
 if(high)local-=vec2(offset*.834,-.243+.472*abs(offset));
 vec2 q=local*(high?vec2(1.,1.):vec2(.41,1.));
 float r=length(q);
 vec2 unitDir=q/max(.025,r);
 float close=1.-smoothstep(17.,87.,dist);
 float focus=exp(-r*(high?3.43:.731));
 float channel=high?1.-smoothstep(48.25,55.7,pos.y):1.-smoothstep(24.62,29.461,pos.y);
 vec2 crossWind=vec2(.864*pos.x+.504*pos.y,.864*pos.y-.504*pos.x);
 float large=tint(crossWind*vec2(1.26,1.97)+vec2(.092,.435)*showtime);
 float chop=tint(pos*vec2(3.4,6.1)+vec2(-.283,.761)*showtime+large);
 float thread=tint(pos*vec2(6.42,1.483)+vec2(.117,1.369)*showtime+.452*chop);
 float detail=tint(crossWind*vec2(8.91,17.74)+vec2(.47,1.37)*showtime+.28*large);
 float waves=sin(r*(high?27.52:13.18)-showtime*(high?5.89:7.237)+.873*large+chop*.738);
 float phase=.458*large+.307*chop+.235*detail;
 vec2 slope=vec2(chop-.50,large-.5)*vec2(.111,.132)+vec2(thread-.5,detail-.5)*vec2(.112,.139)*(.61+.39*close);
 slope*=mix(.65,1.443,focus)+.36*rain;
 slope+=unitDir*waves*focus*(high?.128:.191);
 slope+=channel*vec2((thread-.5)*.18,.109*(phase-.5));
 if(rain>.01){
   vec2 cell=pos*2.7;
   float t=fract(grit(floor(cell))+showtime*1.458);
   vec2 delta=fract(cell)-.5;
   slope+=delta*(rain*.37*bell((length(delta)-t*.417)*25.)*(1.-t));
 }
 vec3 n=normalize(vec3(slope,1.));
 float face=clamp(dot(n,v),.0,1.);
 vec3 reflected=reflect(-v,n);
 vec2 bend=vec2(dot(n.xy,rt.xy),dot(n.xy,vec2(-rt.y,rt.x)));
 vec2 shift=bend*vec2(.094,.286)*(.76+.24*close);
 vec3 base=behind(uv,-shift*.539);
 float sunDisc=pow(max(.0,dot(reflected,lateSun())),256.);
 vec3 air=reflectedAir(reflected);
 float strength=high?mirrorWeight.y:mirrorWeight.x;
 if(mode==0&&strength>.0){
   vec2 coord=clamp(uv+shift,vec2(.002),vec2(.998));
   vec4 sampleMirror=texture(pondImage,vec2(coord.x,.5*coord.y+(high?.5:.0)));
   vec3 m=sampleMirror.rgb+(1.-sampleMirror.a)*air;
   air=mix(air,m,strength);
   sunDisc*=1.-strength*sampleMirror.a;
 }

 if(!high&&abs(reflected.y)>.046&&reflected.z>.002){
   float den=reflected.y-.123*reflected.z;
   float hit=abs(den)<.001?-1.:(35.018-pos.y)/den;
   float height=hit*reflected.z;
   float x=pos.x+hit*reflected.x-106.368;
   float cover=(1.-smoothstep(2.02,2.53,abs(x)+.063*height+phase-.45))*(1.-smoothstep(7.,19.,height));
   float strands=tint(vec2(x*8.29,height*.811+showtime*2.68+phase));
   vec3 stream=mix(vec3(.813,.851,.837),vec3(.429,.52,.56),dusk);
   stream+=poolPower*lampIvory*(.256+.183*strands)*bell((abs(x)-1.362)/1.216)*bell(height/4.18);
   if(hit>.0)air=mix(air,stream,cover*(.63+.331*strands));
 }

 float forward=clamp(face*.86+.17,0.,1.);
 vec3 absorption=mix(vec3(.47,.674,.698),vec3(.724,.835,.804),forward);
 vec3 bed=base*absorption+mix(vec3(.008,.054,.063),vec3(.011,.038,.049),dusk);
 float filigree=poolNet(pos+slope*.238);
 bed+=vec3(.912,.943,.851)*(filigree-.19)*close*(.043+.125*(1.-dusk))*(1.-.75*rain);
 bed+=.024*(phase-.46);
 float mirror=.096+(.715+.10*dusk)*pow(1.-face,3.79)+.065*bell((large-.47)*6.);
 mirror=mix(mirror,.18,channel*.36);
 vec3 c=mix(bed,air,mirror);
 c+=beneath(pos+slope*.46,high,phase,filigree)*(1.-.46*mirror);
 c+=mix(vec3(.84,.846,.723),vec3(1.,.64,.33),max(dusk,amberSun))*sunDisc*(.246+.826*thread)*(1.-rain);
 if(!high){
   vec2 storm=vec2(max(.0,abs(local.x)-1.74)*.82,local.y*1.171);
   float away=length(storm);
   float spray=gritWave(storm*3.6-unitDir*showtime*2.2);
   float fleck=tint(pos*16.75+showtime*.892+4.28*thread);
   float fringe=1.-smoothstep(.29,1.996,away+1.35*(.48-spray)+.69*(.5-fleck));
   float white=fringe*(.54+.371*fleck+.174*spray);
   white+=bell((away-1.22)*.95)*smoothstep(.735,.95,.635*spray+.27*fleck+.182*waves)*.731;
   vec3 natural=mix(vec3(.926,.947,.923),vec3(.548,.63,.664),dusk);
   c=mix(c,natural,clamp(white,.0,.94));
   c+=lampIvory*poolPower*(.154+.261*spray)*bell((abs(local.x)-1.48)/1.226)*bell((local.y+.536)/1.273);
 }else{
   float g=bell(r*3.21)*(.448+.291*thread+.261*detail);
   c=mix(c,vec3(.873,.899,.873),g);
   c+=poolPower*lampIvory*bell((abs(pos.x-106.)-1.02)/1.06)*bell((pos.y-57.17)/.95)*.186;
 }
 return c;
}

vec3 cascade(vec2 uv,vec3 v,float dist,bool mist){
 bool small=abs(p.x-106.)>5.;
 bool high=p.y>32.&&p.z>26.0;
 bool west=p.x<106.;
 float H=high?56.93:small?(west?24.622:25.03):26.55;
 float bottom=high?26.55:sea;
 float drop=max(.0,H-p.z);
 float t=sqrt(drop*.203874);
 float seconds=t-showtime;
 float frac=clamp(drop/(H-bottom),.0,1.);
 float width=small?(west?.558:.796):high?3.90:4.677;
 float center=small?(west?97.142:114.47):106.;
 float dx=p.x-center-.383*frac;
 float travel=sqrt(drop/(high?30.789:small?(west?29.619:30.02):31.93));
 float span=width*(1.-.208*sin(PIW*travel)+.293*travel*travel);
 float across=dx/max(span,.25);
 float edge=abs(across)*2.;
 float sharp=1.-smoothstep(20.,129.,dist);
 float wind=tint(vec2(p.x*1.17,t*.977-.412*showtime));
 float sx=across*width+.071*wind+.053*sin(3.12*t+2.48*p.x+2.18*showtime);
 vec2 u=vec2(sx*4.64,seconds*6.08-.073*p.y);
 float a=tint(u*.532+vec2(.0,7.23));
 float b=tint(u*vec2(2.34,1.512)+a*.92);
 float d=tint(u*vec2(5.237,2.585)+1.357*b);
 float e=tint(u*vec2(12.31,5.782)+.814*d);
 float f=tint(vec2(p.x*9.92+p.y,showtime*2.192+seconds*21.669));
 float froth=.387*a+.28*b+.212*d+.121*mix(.5,e,sharp);
 float strands=.31*b+.34*d+.21*e+.14*f;
 float dispersal=smoothstep(.25,.94,frac);
 float scattering=smoothstep(.61,.991,edge);
 float breakage=.62*gritWave(vec2(sx*1.71+.413*wind,seconds*3.18))+.38*a;
 float ragged=smoothstep(.2,2.26,drop)*(.486+.514*dispersal);
 float split=ragged*smoothstep(.557,.898,breakage+.324*scattering+.216*(.48-e));
 if(mist&&froth+.15*strands<.535)discard;
 if(!mist&&drop>.039&&(split>.797||(edge>.88&&froth<.37*(edge-.88)*11.1)))discard;
 vec2 offset=vec2(b-.5,d-.5)*vec2(.064,.029)+vec2(e-.5,a-.5)*vec2(.027,.034);
 vec3 base=behind(uv,offset*min(1.,18./max(dist,1.)));
 float shimmer=smoothstep(.594,.838,strands+.046*scattering);
 vec3 sky=reflectedAir(normalize(vec3(v.xy,abs(v.z)+.238)));
 vec3 transmission=base*vec3(.764,.892,.897)+vec3(.018,.049,.058);
 float scatter=clamp(.066+.102*frac+.462*froth+.145*scattering-.34*split,.06,.676);
 vec3 cooling=mix(vec3(.407,.52,.515),vec3(.229,.282,.323),dusk);
 vec3 body=mix(transmission,mix(cooling,sky,.232),scatter);
 vec3 foam=mix(vec3(.917,.937,.923),vec3(.636,.68,.711),dusk)*(1.-.174*rain);
 float foamPart=.037+.546*smoothstep(.34,.742,froth)+.317*shimmer+.176*dispersal+.096*scattering;
 foamPart+=ragged*(.908*(breakage-.498)+.181*smoothstep(.511,.71,strands))-.32*split;
 float bottomMist=bell((p.z-bottom)/(.582+1.997*breakage));
 float crest=bell(drop/.32);
 if(mist)foamPart=.384+.378*shimmer+.398*strands;
 vec3 c=mix(body,foam,clamp(foamPart+.417*bottomMist,.0,.986));
 c+=vec3(.147,.147,.134)*shimmer*(.47+.53*f)+.115*crest*pow(max(.0,dot(lateSun(),reflect(-v,normalize(vec3(d-.5,b-.79,.627))))),26.);
 if(poolPower>.002&&!small){

    float reach=1.-smoothstep(1.42,high?8.91:8.13,drop);
    float axis=(high?1.23:1.52)*(1.-.11*min(drop,3.));
    float ww=.431+.274*drop;
    float down=reach*bell((abs(dx)-axis)/ww)*(.638/(1.+.157*drop)+.142);
    float up=.0;
    if(high){
       float z=max(.0,p.z-bottom);
       up=bell((abs(dx)-1.35)/(.891+.235*z))*(1.-smoothstep(1.,8.27,z))/(1.+.16*z);
    }
    float glow=.612*down+.382*up;
    c+=poolPower*glow*(.43+froth*.616+.237*shimmer)*lampIvory;
 }
 return c;
}
void main(){
 int tag=int(paint.a*255.+.5);
 if(p.z<sea+.006)discard;
 vec3 observer=mode==2?vec3(eye.xy,2.*sea-eye.z):eye;
 vec3 v=normalize(observer-p);
 vec2 uv=gl_FragCoord.xy/vec2(textureSize(frameColor,0));
 float dist=length(observer-p);
 vec3 col;
 if(tag==226){
    col=pool(uv,v,dist);
    float rim=p.y-(p.z>40.?42.58:20.662);
    if(rim<1.124){
       float bend=1.-smoothstep(.0,1.12,rim);
       col=mix(col,cascade(uv,v,dist,false),bend);
    }
 }else col=cascade(uv,v,dist,tag==222);
 float fog=min(.625,1.-exp(-(.00082+.00038*amberSun)*max(.0,dist-23.)));
 col=mix(col,fogcolor(),fog);
 col=mix(col,fogcolor(),.74*rain*(1.-exp(-.0065*max(.0,dist-2.9))));
 frag=vec4(mode==0?preserve(col):col*.866,1.);
}`

function initSkyWater({gl,groups,buf,tex,check,program,scene}){
 const waterProgram=program(vmain,springFragment)
 const flow=groups.filter(q=>q.move==='flow')
 const staticLand=groups.find(q=>q.name===(DATA.lite?'F_static':'static'))
 const leftBank=groups.find(q=>q.tag==='F4'&&!q.clear&&q.tier==='far'&&q.move==='static')
 const src=new Int16Array(buf)
 const levels=[26.55,56.93]
 const indices=[[],[]]
 for(let i=staticLand.base;i<staticLand.base+staticLand.count;i+=3){
   let a=i*6
   const x=src[a],y=src[a+1],z=Math.max(src[a+2],src[a+8],src[a+14])
   if(x<6450||x>12600||y<1400||y>7350||z<2654)continue
   indices[0].push(i,i+1,i+2)
   if(z>=5692)indices[1].push(i,i+1,i+2)
 }
 const buffers=indices.map(ids=>{
   const b=gl.createBuffer()
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b)
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ids),gl.STATIC_DRAW)
   return {b,count:ids.length}
 })
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null)
 gl.activeTexture(gl.TEXTURE9)
 const mirrorWater=tex(),fbo=gl.createFramebuffer(),rbMirror=gl.createRenderbuffer()
 let W=0,H=0,weight=[0,0],eyeNow=[0,0,0]
 function setup(prog,item){
   gl.uniformMatrix4fv(prog.loc.model,false,mat(undefined,undefined,undefined,item.center))
   gl.uniform1f(prog.loc.metric,item.step)
   gl.uniform1i(prog.loc.useCopies,0)
   if(prog.loc.puppet)gl.uniform1f(prog.loc.puppet,0)
   if(prog.loc.furnishing)gl.uniform1f(prog.loc.furnishing,0)
 }
 function addCount(n){api.calls++;api.triangles+=n/3}
 function reflect({use,w,h,eye,front,right,up,f}){
   api.calls=api.triangles=0;eyeNow=eye
   const onScreen=(point,r)=>{
     let dv=sub(point,eye)
     const dot=v=>v[0]*dv[0]+v[1]*dv[1]+v[2]*dv[2]
     const z=dot(front),fx=w/h/f,fy=1/f
     return z>=-r&&abs(dot(right))<=z*fx+r*hypot(1,fx)&&abs(dot(up))<=z*fy+r*hypot(1,fy)
   }
   api.visible=onScreen([106,39,42],18.4)||onScreen([106,23,12],21.3)||onScreen([106,54,57],11.)
   api.under=onScreen([106,35,-16],41)
   let factor=min(DATA.lite?.335:.572,1040/w,800/h)
   const mw=max(2,Math.round(w*factor)),mh=max(2,Math.round(h*factor))
   gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,mirrorWater)
   if(mw!==W||mh!==H){
     W=mw;H=mh
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,mw,2*mh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
     gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirrorWater,0)
     gl.bindRenderbuffer(gl.RENDERBUFFER,rbMirror)
     gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,mw,2*mh)
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rbMirror)
     check()
   }
   weight=levels.map((z,j)=>{
      const c=j?[106,53.65,z]:[106,29.62,z]
      return api.visible&&eye[2]>z+.015&&onScreen(c,10.7)?clamp((73-norm(sub(eye,c)))/23,0,1):0
   })
   if(!weight.some(v=>v))return
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   use(scene,2)
   gl.depthFunc(gl.LESS)
   for(let j=0;j<2;j++){
     if(weight[j]<=0)continue
     gl.uniform1f(scene.loc.sea,levels[j]-.006)
     gl.viewport(0,mh*j,mw,mh)
     setup(scene,staticLand)
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[j].b)
     gl.drawElements(gl.TRIANGLES,buffers[j].count,gl.UNSIGNED_INT,0)
     addCount(buffers[j].count)
     if(leftBank){
       setup(scene,leftBank)
       gl.drawArrays(gl.TRIANGLES,leftBank.base,leftBank.count);addCount(leftBank.count)
     }
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null)
 }
 function draw(use,mode){
    if(mode==2&&!api.under||mode==0&&!api.visible)return
    use(waterProgram,mode)
    gl.uniform1i(waterProgram.loc.pondImage,9)
    gl.uniform2fv(waterProgram.loc.mirrorWeight,weight)
    for(const q of flow){
       if(q.tier&&((q.tier==='detail')!==(norm(sub(eyeNow,q.center))<47.)))continue
       setup(waterProgram,q)
       gl.drawArrays(gl.TRIANGLES,q.base,q.count)
       addCount(q.count)
    }
 }
 const api={draw,reflect,visible:false,under:false,calls:0,triangles:0}
 return api
}

const eventIds=[70,80,75,77]
const shipCams=DATA.expansion.places.AIR?.cams||[]
const aboard=new Set([71,74,75,80,97,98,182,183,187,...shipCams.slice(0,3)])
let landingStart=null,detached=false
function airshipPoint(m,a){
 return [0,1,2].map(j=>m[12+j]+m[j]*a[0]+m[4+j]*a[1]+m[8+j]*a[2])
}
function airshipFrame(t,which){
 const info=DATA.expansion.anchor,m=motionPose(info.body,t)
 const x=m[12],y=m[13],z=m[14],r=hypot(x,y)
 const outside=[x*1.224+y/r*11.51,y*1.224-x/r*11.51,z+6.8]
 if(which===0)return [outside,[x*.987,y*.987,z+3.54],34.]
 const deck=airshipPoint(m,info.relative[which-1])
 if(which===2)return [deck,airshipPoint(m,info.helm),66.]
 const target=[0.,0.,37.]
 if(landingStart!==null){
   let u=clamp((t-landingStart)/3.524,0,1)
   u=u*u*(3.-2.*u)
   const e=lerp(outside,deck,u)
   e[2]+=7.16*sin(PI*u)
   if(u>=1||t<landingStart){landingStart=null;return [deck,target,62.]}
   return [e,lerp([x*.987,y*.987,z+3.54],target,u*u),34.+28.*u]
 }
 return [deck,target,62.]
}
function lookFromSeat(eye,target,fov){
 let q=viewFrom(['',eye,target,fov*seatLook[2]])
 q.yaw+=seatLook[0];q.pitch=clamp(q.pitch+seatLook[1],-1.516,1.49)
 q.target=add(eye,mul(axes(q).front,q.dist));v=q
}
const springViews=new Set([67,68,73,74,75,82,84,85,87,90,93,94,95,98])
const nightSpots=new Set([68,73,82,85,93,69,70,71,76,77,78,80,81,83,86,90,91,92,96,99,101,106,109,110])
const loopedShip=new Set([71,80,81,83,91,99])
const isTram=new Set([74,75,97,98])
const stops=[
 [0,67,12,0],[4.3,72,2,0],[8.1,68,16,0],[12.0,75,7,0],
 [17.5,100,1,3],[21.5,101,1.29,1],[25.6,132,9,1],[28.79,115,3,1],
 [32.8,71,5,1],[36.37,80,6,1],[39.63,69,2,1],[43.5,70,13,1],
 [47.82,78,6,1],[51.25,96,10,1],[55.12,77,11.56,1]
]
let seatLook=[0,0,1],lastPanel=-1,festCine=false,displayEvent=-1
function updateRide(){
 if(track>=0||detached||!aboard.has(id))return
 if(id===182||id===183||id===187){tideLine.ride(id);return}
 const air=shipCams.indexOf(id)
 if(air>=0){lookFromSeat(...airshipFrame(festival.t,air));return}
 const ship=loopedShip.has(id)
 const m=motionPose(ship?'flotilla':'tramcar',festival.t,level)
 const relative=([x,y,z])=>[0,1,2].map(i=>m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12])
 const ref={
   71:[[6.846,-20.93,6.643],[0,0,3.26],36.2],
   74:[[-.921,10.157,.737],[0,0,-2.076],36.23],
   75:[[.22,-.113,-2.90],[3.,-2.,-3.18],72],
   80:[[-4.192,0,2.72],[5.12,0,2.87],63],
   97:[[1.52,-3.1,.915],[0,0,.03],39],
   98:[[0,0,-2.90],[5.2,0,-3.69],69]
 }[id]
 let eye=relative(ref[0]),target=relative(ref[1])
 if(id===75){
   const fac=clamp((m[13]+5)/60,0,1)
   target=lerp([106.,38.61,44.27],[106.,39.73,45.26],fac)

   eye=relative([.412-(target[1]-m[13]-.412)*.36/14.78,-.86,-2.9])
 }
 lookFromSeat(eye,target,ref[2])
}
let roomRoutes=[]
function setWalkPanel(){
 if(DATA.lite)return
 let part=region===6?1:region===8?2:region===3?3:0
 if(lastPanel!==part){
  lastPanel=part
  $('#walklabel').textContent=['进屋看看','走上栈桥','沿路走走','下车走走'][part]
  $('#rooms').classList.toggle('outside',part===1)
  $('#rooms').classList.toggle('inside',part===0)
  roomRoutes=part===0?[0,1,2,3,4,5,6,7,places05.GEARS?.walks[0],places05.MILL?.walks[0]].filter(i=>tr[i]):
             part===1?[8,9,10,11,12,13,14]:tr.map((_,i)=>i).filter(i=>part===3?tr[i].connect:i>=16&&!tr[i].connect)
  buttons('#rooms',roomRoutes.map(k=>part===0&&k>=16?places05[tr[k].district].label:tr[k].short),i=>walk(roomRoutes[i]))
 }
}
function cue(id0,previous){
 detached=false
 landingStart=previous===shipCams[0]&&id0===shipCams[1]&&!festival.held&&!refreshWait()?festival.t:null
 festival.bursts.length=0
 seatLook=[0,0,1];roomLight=0;glide=false;slidePhase=0;$('#lateral').value=0
 if(!festCine){festival.sequence=-1;festival.local=0}
 if(tideLine.modeChange())return
 if(id0>=188&&id0<192){
   const n=id0-188
   shopStage.cue(n)
   if(!holdLight&&(!solar.active||solar.preview))solar.set([20.91,25.8,29.9,47.04][n],false,true)
   return
 }
 if(id0>=177){
   if(!holdLight&&!tideLine.modeChange()&&(!solar.active||solar.preview))solar.set(({177:13.45,178:18.5,179:16.,180:25.,181:69.,182:13.55,183:15.,184:11.56,185:16.3,186:13.3,187:13.3})[id0],false,true)
   return
 }
 if(solar.preview&&id0<172&&!holdLight)light(1)
 if(id0<67)return
 if(id0>=172&&!holdLight&&!solar.active&&!festCine){solar.set(80.12,false,true);return}
 if(id0>=143){
   if(!holdLight&&!solar.active&&!festCine){light(placeOf(id0)==='REEF'?3:1);tone=dusk;wet=0}
   return
 }
 if(id0>=137){if(!holdLight&&!solar.active&&!festCine){light(1);tone=1;wet=0}return}
 if(id0>=115&&!festCine){if(id0===136)festival.t=3.35;glide=inWindow()&&!refreshWait();if(holdLight||solar.active)return;light([120,121,123,124,125].includes(id0)?0:1);tone=dusk;wet=0;return}
 if([101,106,109,110].includes(id0))festival.t=3.345
 else if(id0===77||id0===78||id0===86||id0===96)festival.t=refreshWait()?14.27:11.351
 else if([74,75,80,83,71,97,98,91,99].includes(id0))festival.t=0.
 if(!holdLight&&!solar.active&&!festCine&&(nightSpots.has(id0)||[67,68,72,73,74,75,79,84,85,87,88,89,93,94,97,98,100,102,103,104,105,107,108,111,112,113,114].includes(id0))){light(nightSpots.has(id0)?1:0);tone=dusk;wet=0}
 if(id0===67){tide=1;level=.8;dTide=null}
 if([80,71,81,83].includes(id0)){tide=1;level=.8;dTide=null}
}
function refreshWait(){return matchMedia('(prefers-reduced-motion: reduce)').matches}
function showMax(){
 if(screening.active)return screening.duration
 if(festival.sequence>=0)return 60
 if(shipCams.slice(0,3).includes(id))return DATA.expansion.anchor.period
 if(id>=100&&id<=114)return 19.2
 if(isTram.has(id))return 58
 if(loopedShip.has(id))return 104
 if([77,78,86,96].includes(id))return 16.4
 if([69,70].includes(id))return 18
 return 60
}
function tickShow(){
 if($('#festbar').hidden)return
 const a=festival.sequence>=0?festival.local:festival.t%showMax()
 $('#ftime').value=a
 $('#ftick').textContent=clock(a)
}
function concertPanel(){
 setWalkPanel();windowPanel()
 const tour=festival.sequence>=0
 $('#poolTools').hidden=tour||!(springViews.has(id)||placeOf(id)==='FALL')
 active('#poolLamps',g.poolLights)
 $('#festbar').hidden=(id<67||id>=115&&id<143||id>=177)&&!tour
 $('#fpause').textContent=festival.held?'▶':'Ⅱ'
 $('#fpause').setAttribute('aria-label',festival.held?'继续演出':'暂停演出')
 $('#autoShow').textContent=tour?'退出巡游':'看一圈 · 60 秒'
 $('#autoShow').setAttribute('aria-pressed',String(tour))
 $('#ftime').max=showMax()
 const i=(DATA.lite?[69,71,74,77]:eventIds).indexOf(id)
 active('#events',i)
 $('#northBtn').setAttribute('aria-pressed',String(id>=100&&id<=114))
 $('#laneBtn').setAttribute('aria-pressed',String(id>=131&&id<=136))
 let tip=''
 if(tour)tip='第 '+(festival.sequence+1)+' / '+stops.length+' 景　·　拖动画面停在此处'
 else if(id===shipCams[0])tip='点「落上观察台」随艇绕岛一周，约 2 分 40 秒'
 else if(id===shipCams[1])tip='已登艇 · 拖动环视，滚轮切换视角，拖进度改变航段'
 else if(id===shipCams[2])tip='迎风甲板 · 左右拖动可看船舷两侧'
 else if(id>=188&&id<192&&track<0)tip=['先取走托盘上的可颂，再看她怎么道谢。','灯亮后，看看小水手左手的纸船。','封套和唱片上，藏着一样的红印。','看他指的那条航线，再顺着目光看向窗外。'][id-188]
 else if(track<0&&tideLine.atStop())tip='点站名换个站台。可暂停、拖动时间或重看这一班车。'
 else if(id>=177&&track<0)tip=id===184||id===185?'两只邮包在半空对换，等吊臂收好就发车。':id===186||id===187?'点一下挥手按钮切换到另一边，跟窗里的伙伴打个招呼。':id===178?'转过海侧楼梯，缆车就在下一层。':id===179||id===181?'走上回廊，切换潮位，留意内环的倾角。':'点站名定位到进站前。选站台看上下车和送别。'
 else if(id>=172&&track<0)tip='点击琴身听独奏 · 切换布景看同一角度的倒影'
 else if(track>=16)tip='滚轮控制脚步，拖动环视，双击回正'
 else if(track===13)tip='沿螺旋梯登顶，滚轮控制上下，双击回正'
 else if(track===15)tip='滚轮沿街散步，拖动看窗里的生活，走到尽头可望见北岬'
 else if(track>=8)tip='滚轮沿桥移动，拖动画面看四周'
 else if(id===75||id===98)tip='单程 29 秒　·　舱内拖动环视，滚轮调视角'
 else if(id===80)tip='随船绕西港一圈　·　拖动看两舷的灯'
 else if([77,78,86,96,147].includes(id))tip=dusk?'轻点夜空放烟花，最多连发三束　·　拖动环视':'点天空切到蓝暮，放一束烟花'
 else if(id===70||id===69)tip='两盏鲸灯在台口回旋，喷泉随动作起落'
 else if(id>=100&&id<=114)tip=dusk?'灯室每 19.2 秒转一圈，夜航双束掠过北海':'点「从教堂去灯塔」走过桥，切蓝暮看灯光扫海'
 else if(id>=115&&inWindow())tip='按住 Shift 拖动平移，透过窗框看家具和后墙的视差'
 else if([68,73,82,85,93].includes(id))tip='暂停后可切换照水灯，对比同一刻的水色'
 else if(id===67)tip='西看风车和剧场，东看高低两道瀑布'
 $('#ftip').textContent=tip
 if(!detached&&aboard.has(id)&&track<0)$('#meta').textContent=tideLabels[tide]+'　·　'+skyLabel()+'　·　随行视角，拖动环视'
 tickShow()
}
function quitShow(){
 if(screening.active){endFilm();return}
 if(festival.sequence>=0){festival.sequence=-1;festival.local=0;info()}
}
function goTour(t){
 if(screening.active){scrubFilm(t);return}
 const time=clamp(t,0,59.998)
 let j=0;while(j<stops.length-1&&time>=stops[j+1][0])j++
 let [begin,k,start,atmosphere]=stops[j]
 if(DATA.lite)k=({75:74,80:83,115:128,132:131})[k]||k
 const before=festival.sequence
 festival.local=time;festival.sequence=j
 if(before!==j){
   festCine=true
   const zone=k>=115?7:6
   if(region!==zone)district(zone,false)
   camera(k);light(atmosphere)
   tone=dusk;wet=rain
   festCine=false
 }
 festival.t=start+time-begin
 const length=(stops[j+1]?.[0]||60)-begin
 const progress=(time-begin)/length
 if(inWindow()){
  applyGlide(.9*Math.sin((progress-.5)*Math.PI))
 }else if(!aboard.has(k)){
  v=viewFrom(CAMS[k])
  v.dist*=1.048-.078*progress
  v.yaw+=.057*(progress-.5)
 }else updateRide()
 invalidate()
}
function runFestival(dt){
 if(screening.active){advanceFilm();return}
 if(glide&&inWindow()&&!$('dialog[open]')){slidePhase+=dt*.56;applyGlide(Math.sin(slidePhase))}
 if(!festival.held&&!$('dialog[open]')){
  if(festival.sequence>=0){
   if(festival.local+dt>=60){goTour(59.99);quitShow()}
   else goTour(festival.local+dt)
  }else festival.t+=dt
  regional.fireworks()
  if(festival.bursts.length)festival.bursts=festival.bursts.filter(b=>festival.t-b[3]<4.82&&festival.t>=b[3])
  if(!paused||id>=67||track>=8)invalidate()
 }
}
function installShows(){
 windowInstall()
 buttons('#poolLamps',['随天色','关灯','开灯'],i=>{g.poolLights=i;info();invalidate()})
 act('#northBtn',()=>{district(6,false);camera(100)})
 if(DATA.lite)$('#laneBtn').textContent='远眺守灯街'
 act('#laneBtn',()=>{if(DATA.lite){district(7,false);camera(131)}else walk(15,!refreshWait())})
 buttons('#events',['鲸灯剧场','乘灯船','坐缆车','看烟花'],i=>{
   const k=DATA.lite?[69,71,74,77][i]:eventIds[i]
   festival.held=false;district(6,false);camera(k)
   if(i===2&&!solar.active){light(0);tone=0;wet=0}
   if(i===3)festival.t=11.39
 })
 if(DATA.lite){$('#events button:nth-child(2)').textContent='逐月灯船';$('#events button:nth-child(3)').textContent='观景缆车'}
 act('#autoShow',()=>{
  if(festival.sequence>=0)quitShow()
  else startFilm(60,true)
 })
 installFilm()
 act('#fpause',()=>{festival.held=!festival.held;info()})
 act('#restart',()=>{festival.bursts.length=0;festival.held=false;if(festival.sequence>=0)goTour(0);else festival.t=0;info()})
 $('#ftime').oninput=e=>{
   landingStart=null
   festival.bursts.length=0
   const t=Number(e.target.value)
   festival.held=true
   if(festival.sequence>=0)goTour(t);else festival.t=t
   info()
 }
}

let glide=false,slidePhase=0,roomLight=0
function inWindow(){return !DATA.lite&&((id>=115&&id<=127)||(id>=133&&id<=135))&&track<0}
function windowPanel(){
 $('#windowTools').hidden=!inWindow()||festival.sequence>=0
 $('#glideBtn').textContent=glide?'停在这里':'左右走动'
 $('#glideBtn').setAttribute('aria-pressed',String(glide))
 active('#relight',roomLight)
}
function applyGlide(amount){
 if(!inWindow())return
 const cam=CAMS[id],v0=axes(viewFrom(cam))
 const radius=(id>=121||id===116)?.306:id===117?.525:.704
 const shift=mul(v0.right,radius*amount)
 v=viewFrom(['',add(cam[1],shift),add(cam[2],mul(shift,.19)),cam[3]])
 $('#lateral').value=amount
 invalidate()
}
function windowInstall(){
 buttons('#relight',['原有灯光','屋内亮灯','关掉内灯'],i=>{roomLight=i;info()})
 act('#glideBtn',()=>{glide=!glide;info()})
 $('#lateral').oninput=e=>{glide=false;slidePhase=Math.asin(+e.target.value);applyGlide(+e.target.value);info()}
}
function releaseGlide(){if(glide){glide=false;windowPanel()}}


function canIgnite(){return festival.sequence<0&&[77,78,86,96,147].includes(id)}
function fireAt(x,y){
 if(!canIgnite())return
 const a=atlas.getBoundingClientRect(),{eye,right,up,front}=axes(v)
 const f=Math.tan(v.fov*Math.PI/360)
 const u=(2*(x-a.left)-a.width)/a.height*f,w=(1.-2*(y-a.top)/a.height)*f
 const ray=add(front,add(mul(right,u),mul(up,w)))
 if(ray[1]>=-.18||ray[2]<-.02)return
 const t=(-110.-eye[1])/ray[1]
 if(t<=0.)return
 const spot=add(eye,mul(ray,t))
 if(spot[0]<-10||spot[0]>204||spot[2]<39.5)return
 if(!dusk||rain){light(1);tone=1;wet=0}
 if(festival.bursts.length===3)festival.bursts.shift()
 festival.bursts.push([clamp(spot[0],13,190),-110.,clamp(spot[2],45,131),festival.t])
 festival.held=false;info();invalidate()
}



const bayLight=(()=>{
 const stops=[

  [0, .025,.47,.018,0,'2b6594','c3d5d8','ffe5b8','f7efdf','bcccd0','405361','ffdfa1',1.014,1.01,22,-31,1.12],
  [10,.095,.92,.075,0,'34587e','ebcfb7','ffd08b','f7cda7','d8c4ae','394d5c','ffb456',1.012,1.014,15.8,-24,1.385],
  [18,.225,.982,.242,0,'374975','e9aea0','ffa663','eca097','c9a49c','304059','ff9c4b',.99,1.022,10.1,-16,1.297],
  [27,.41,.668,.435,0,'373f6a','c4abbd','ff996a','cc95a4','ad9ba8','273851','ff8948',1.013,.983,6.17,-10,1.03],
  [38,.659,.365,.712,.025,'232e57','9199bc','fe9363','a8829d','8688a4','1d2c44','ff9458',1.023,.985,3.5,-3,.768],
  [45,.798,.159,.874,.135,'172951','7886af','e8806c','7c749a','767f9d','18293f','ffa978',1.057,1.01,.3,1,.458],
  [53,.924,.05,.963,.44,'122446','5c749c','b26772','525d81','647596','14233a','d9c1b6',1.06,1.042,-4.4,7,.312],
  [63,1,0,1,.857,'0c1b36','3c5579','654666','374d72','455e7f','0f2035','97c4fc',1.097,1.017,-10,11,.35],
  [71,1,0,1,1,'0a1832','304967','424465','2c4163','3e5773','102239','8bbff4',1.09,1.006,-15,13,.364],
  [80,1,0,1,.97,'101f39','526786','575375','48597c','4f6588','16283e','9cc8f0',1.05,.949,-19,16,.353],
  [90,1,0,1,1,'0a1835','364f74','654760','374b70','486183','12253a','93c4ff',1.087,1.026,-24,17,.405]
 ]
 const hex=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255)
 const rows=stops.map(row=>row.flatMap(v=>typeof v==='string'?hex(v):[v]))

 const slope=(a,b,j)=>(b[j]-a[j])/(b[0]-a[0])
 function tangents(A,B,C,j){
  if(A===B||B===C)return 0
  let p=slope(A,B,j),q=slope(B,C,j)
  return p*q<=0?0:2*p*q/(p+q)
 }
 function curve(keys,t){
  let i=0
  while(i+2<keys.length&&keys[i+1][0]<t)i++
  const a=keys[max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[min(keys.length-1,i+2)]
  const span=c[0]-b[0],p=clamp((t-b[0])/span,0,1),y=p*p*(3-2*p)
  return b.map((n,j)=>mix(n,c[j],y)+p*(1.-p)*span*((1.-p)*tangents(a,b,c,j)-p*tangents(b,c,d,j)))
 }
 const quick=[[0,0],[7,9],[14,18],[16.8,30],[22,38],[30,48],[37,57],[46,67],[55,77],[60,90]]
 const time=(t,duration)=>duration===60?curve(quick,t)[1]:t
 const phase=t=>t<6?'晴金':t<15?'蜜色斜阳':t<23?'杏橙':t<33?'玫瑰暮光':t<43?'紫霞':t<51?'余晖':t<59?'蓝调初夜':t<76?'星夜':t<84?'月下薄雾':'月蓝'
 const minutes=t=>17*60+6+1.97*t
 const clockAt=t=>{
  const m=Math.round(minutes(t))
  return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')
 }
 function at(t){
   t=clamp(t,0,90)
   const keys=curve(rows,t),[_,dusk,amber,windows,moon]=keys
   const [exposure,saturation,height,az,power]=keys.slice(26)
   const h=height*rad,f=az*rad,solar=[-cos(h)*cos(f),cos(h)*sin(f),sin(h)]
   const nocturne=filmEase(42,62,t)
   const lunar=unit([.531-.13*moon,-.9,.24+.163*moon])
   const longitudinal=unit([solar[0],solar[1],max(.12,solar[2])])

   const key=unit(lerp(longitudinal,[-.617,-.614,.491],nocturne))
   const rgb=(idx)=>keys.slice(idx,idx+3)
   const sky=rgb(5),opposite=rgb(8),sunset=rgb(11),cloud=rgb(14),fog=rgb(17),fill=rgb(20)
   const direct=mul(rgb(23),power)
   const warmPulse=1.-filmEase(36,49,t)
   const rim=mix(.18,.036,moon)
   const phaseLight=[...sky,...opposite,...mul(sunset,1.+.21*warmPulse),...cloud,...fog,...fill,...direct,
                     ...solar,...lunar,windows,moon,t/90,exposure,saturation,warmPulse,
                     ...mul([1.,.77,.6],rim)]
   return {key,values:V3(phaseLight),dusk,amber,windows,moon,t}
 }
 return {at,time,clockAt,minutes,phase}
})()

const solar=(()=>{
 let active=false,playing=false,auto=false,t=0,label=''
 const describe=()=>bayLight.phase(t)+' '+bayLight.clockAt(t)
 function ui(){
  $('#sunSeek').value=t
  const msg=describe()
  if(label!==msg){
    $('#sunClock').textContent=bayLight.clockAt(t)
    $('#sunClock').title=msg
    $('#sunSeek').setAttribute('aria-valuetext',msg)
    if(active&&!screening.active&&label)$('#meta').textContent=$('#meta').textContent.replace(label,msg)
    label=msg
  }
  const play=$('#sunPlay'),name=playing?'暂停':t>=89.999?'重看日落':active?'继续':'看日落'
  if(play.textContent!==name){
    play.textContent=name
    play.setAttribute('aria-pressed',String(playing))
    play.title=playing?'停在此刻':'播放日落到入夜的光影变化'
  }
 }
 function set(x,run=false,preview=false){
  auto=preview
  t=clamp(x,0,90);active=true;playing=run&&t<90
  const sky=g.lighting=bayLight.at(t),night=+(sky.dusk>=.5)
  if(night!==dusk){alignTram(night);$('#time').max=total()}
  tone=sky.dusk;golden=g.golden=sky.amber;rain=wet=0
  ui();invalidate()
 }
 function clear(){
  auto=active=playing=false;g.lighting=null;t=0;ui()
 }
 function install(){
  act('#sunPlay',()=>{
    quitShow()
    set(t>=89.999?0:t,!playing);info()
  })
  $('#sunSeek').oninput=e=>{quitShow();set(+e.target.value);info()}
  ui()
 }
 function tick(dt){if(playing&&!$('dialog[open]'))set(t+dt,true)}
 return {install,set,clear,tick,describe,get active(){return active},get preview(){return auto},get playing(){return playing},get time(){return t}}
})()

const regional=(()=>{
 const {areas,walks,crossfadeSec}=DATA.tour.soundwalk
 const index=new Map(areas.flatMap(q=>q.ids.map(i=>[i,q])))
 const at=(k,n,pos)=>{
  const route=walks[n]
  if(!route)return index.get(k)||areas[0]
  let key=route[0][1]
  for(const [fraction,name] of route)if(pos>=fraction)key=name
  return areas.find(a=>a.key===key)
 }
 const here=()=>at(id,track,track>=0?meters/tr[track].total:0)
 const beds={},heads={},lastSound={},heard=new WeakSet()
 let events=0
 let enabled=false,choice=null,bus=null,current=null,tail=null,serial=0,timer=0,failure=false,pending='',count=0,volume=.68
 const awake=()=>enabled&&!screening.active&&!document.hidden
 function ui(){
  const area=choice||here(),b=$('#walkSound')
  b.textContent=failure?'重试声音':enabled?'漫步配乐 · 开':'漫步配乐 · 关'
  b.setAttribute('aria-pressed',String(enabled))
  const solo=$('#hearPiano')
  solo.textContent=enabled?'关闭音乐':'听钢琴'
  solo.setAttribute('aria-pressed',String(enabled))
  b.title=enabled?'关闭漫步声音':'开启随地点变化的音乐和环境声'
  $('#nowPlaying').textContent=(pending?'准备中 · ':'')+area.title+' / '+area.voice
  $('#walkVolume').setAttribute('aria-valuetext',Math.round(volume*100)+'%')
  active('#areaTunes',areas.indexOf(area))
 }

 function loopBed(key,ctx,foley){
  if(beds[key])return beds[key]
  const [t,dur]=MAREE_AUDIO.cues[key],rate=foley.sampleRate
  const start=Math.round(rate*(t+.052)),len=Math.floor(rate*(dur-.104)),seam=Math.round(rate*Math.min(1.38,dur*.135))
  const size=len-seam,out=ctx.createBuffer(foley.numberOfChannels,size,rate)
  for(let c=0;c<foley.numberOfChannels;c++){
    const a=foley.getChannelData(c),b=out.getChannelData(c)
    b.set(a.subarray(start+seam,start+len))
    for(let i=0;i<seam;i++){
     const u=(i+.5)/seam*PI*.5
     b[size-seam+i]=b[size-seam+i]*cos(u)+a[start+i]*sin(u)
    }
  }
  return beds[key]=out
 }
 function fade(param,now,to,duration){

   if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now)
   else{const value=param.value;param.cancelScheduledValues(now);param.setValueAtTime(value,now)}
   const start=param.value
   for(let i=1;i<=6;i++){
    const u=i/6,s=to>start?sin(u*PI*.5):1.-cos(u*PI*.5)
    param.linearRampToValueAtTime(mix(start,to,.85*s+.15*u),now+duration*u)
   }
 }
 function finish(voice,duration){
   if(!voice||!voice.sources.length)return
   const t=voice.ctx.currentTime
   if(!voice.ended)heads[voice.key]=(t-voice.birth+voice.offset+duration)%voice.length
   voice.ended=true
   fade(voice.gain.gain,t,0,duration)
   for(const n of voice.sources)try{n.stop(t+duration+.009)}catch{}
 }
 function silence(){
   pending='';clearTimeout(timer);serial++
   finish(current,.167);finish(tail,.128);tail=current=null
 }

 function breathingSpace(ctx,track,q){
   const gap=({station:4.1,post:3.5,beacon:3.1,clock:2.74,tram:1.46,stage:1.08})[q.key]??2.33
   const b=ctx.createBuffer(track.numberOfChannels,track.length+Math.round(track.sampleRate*gap),track.sampleRate)
   for(let i=0;i<b.numberOfChannels;i++)b.copyToChannel(track.getChannelData(i),i)
   return b
 }
 function accent(v,key,amp,delay,rate=1,rest=18){
   if(!v||v.ended||!awake())return
   const ctx=v.ctx,t=ctx.currentTime+delay
   if(t-(lastSound[key]??-1e3)<rest)return
   lastSound[key]=t;events++
   const [start,dur]=MAREE_AUDIO.cues[key],node=ctx.createBufferSource(),g0=ctx.createGain()
   node.buffer=v.foley;node.playbackRate.value=rate
   node.connect(g0);g0.connect(v.gain)
   const end=t+dur/rate
   g0.gain.setValueAtTime(0,t);g0.gain.linearRampToValueAtTime(amp,t+.039)
   g0.gain.setValueAtTime(amp,end-.47);g0.gain.linearRampToValueAtTime(0,end)
   node.onended=()=>{node.disconnect();g0.disconnect();v.sources=v.sources.filter(s=>s!==node)}
   v.sources.push(node);node.start(t,start,dur)
 }
 function fireworks(){
   if(!awake()||!current||!festival.bursts.length)return
   for(const b of festival.bursts){
     const age=festival.t-b[3]
     if(age<.82||heard.has(b))continue
     heard.add(b)
     if(age<1.12)accent(current,'gold',.62,.015,.933+.093*sin(b[0]*.7),.143)
   }
 }
 function enter(q,audio){
   const {ctx,track,foley}=audio,music=breathingSpace(ctx,track,q),t=ctx.currentTime
   const d=current?crossfadeSec:.64
   if(!bus){bus=ctx.createGain();bus.gain.value=volume;bus.connect(ctx.destination)}
   finish(tail,.136);tail=current;finish(tail,d)
   const out=ctx.createGain();out.gain.value=0;out.connect(bus)
   const offset=(heads[q.key]||0)>music.duration-2.8?0:heads[q.key]||0
   const voice={ctx,foley,key:q.key,birth:t+.016,gain:out,sources:[],offset,length:music.duration,ended:false,number:++count}
   function loop(buffer,amp,pos=0,limit=0){
     const node=ctx.createBufferSource(),g0=ctx.createGain()
     node.buffer=buffer;node.loop=true;g0.gain.value=amp;node.connect(g0)
     let filter
     if(limit){
       filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=.31;filter.frequency.value=limit;g0.connect(filter);filter.connect(out)
     }else g0.connect(out)
     voice.sources.push(node)
     node.onended=()=>{
       node.disconnect();g0.disconnect();filter?.disconnect()
       voice.sources=voice.sources.filter(n=>n!==node)
       if(!voice.sources.length){out.disconnect();if(tail===voice)tail=null}
     }
     node.start(voice.birth,pos)
   }
   loop(music,1.17,offset)
   const room=['shops','abbey','clock','mill','post'].includes(q.key)
   const sea=loopBed('sea',ctx,foley)
   loop(sea,room?.051:q.key==='station'?.113:.089,(voice.birth+3.38)%sea.duration,room?751:12800)
   let bed=q.bed
   if(q.key==='shops'&&![20,48,49,188].includes(id))bed=[59,65,66,190].includes(id)?'vinyl':'sea'
   if(bed!=='sea'){
    const fx=loopBed(bed,ctx,foley)
    loop(fx,({gear:.103,wind:.076,veil:.156,oven:.067,vinyl:.066,ebb:.092})[bed],(voice.birth+2)%fx.duration)
   }
   current=voice;fade(out.gain,t,1,d)
   if(q.key==='tram')accent(voice,'tram',.16,1.121)
   if(q.key==='quay')accent(voice,'gulls',.114,1.607)
   if(q.key==='abbey'&&[102,29,34,30].includes(id))accent(voice,'bell',.059,1.227,.91)
 
 }
 function refresh(user=false){
   if(screening.active)return
   const q=here(),changed=choice!==q
   if(changed){choice=q;ui()}
   if(!awake())return
   if(!changed&&!user&&(current?.key===q.key||pending===q.key))return
   clearTimeout(timer)
   const token=++serial
   if(current?.key===q.key){pending='';ui();return}
   pending=q.key;ui()
   const load=async()=>{
    try{
     const audio=await harborAudio.walkAudio(q.key,user)
     if(token!==serial||!awake())return
     enter(q,audio);failure=false
    }catch(e){
     if(token!==serial)return
     failure=true;enabled=false;silence()
    }
    pending='';ui()
   }
   if(user||!current)load()
   else timer=setTimeout(load,195)
 }
 function choose(i){
   const q=areas[i],k=DATA.lite?q.lite:q.camera
   quitShow();district(max(0,regions.findIndex(z=>z[6].includes(k))),false);camera(k)
   if(!enabled){enabled=true;failure=false;refresh(true)}
 }
 function expand(on){
    $('#songList').hidden=!on
    $('#showTracks').textContent='12 处听景 '+(on?'－':'＋')
    $('#showTracks').setAttribute('aria-expanded',String(on))
 }
 function install(){
   act('#showTracks',()=>expand($('#songList').hidden))
   buttons('#areaTunes',areas.map(a=>a.place),choose)
   $$('#areaTunes button').forEach((b,i)=>b.title='《'+areas[i].title+'》 · '+areas[i].voice)
   act('#walkSound',()=>{
     enabled=!enabled;failure=false
     if(enabled)refresh(true)
     else silence()
     ui()
   })
   $('#walkVolume').oninput=e=>{
    volume=Number(e.target.value)/100
    if(bus)bus.gain.setTargetAtTime(volume,bus.context.currentTime,.028)
    ui()
   }
   document.addEventListener('visibilitychange',()=>{
    if(document.hidden)silence()
    else refresh()
   })
   ui()
 }
 const stats=()=>({enabled,pending,events,choice:choice?.key,key:current?.key,tail:tail?.key,count,offset:current?.offset,volume,failure})
 return {install,expand,refresh,silence,fireworks,stats,at}
})()

const harborAudio=(()=>{
 let ctx=null,master=null,seaFilter=null,buffers={},pending={},sources=[],ticket=0
 let preference=null,failed=false
 const state=()=>preference===true
 function syncUI(){
   for(const b of $$('#filmAudio,#soundShow')){
     const arm=b.id==='soundShow'&&preference===null
     b.textContent=failed?'声音不可用':b.id==='soundShow'?('原声 · '+(arm||state()?'开':'关')):state()?'声音开':'开启声音'
     b.setAttribute('aria-pressed',String(state()||arm))
     b.setAttribute('aria-label',failed?'声音无法播放':(arm||state())?'关闭电影原声':'开启电影原声')
   }
 }
 function stop(){
   ticket++
   if(ctx&&master){
     const old=master,t=ctx.currentTime
     old.gain.cancelScheduledValues(t)
     old.gain.setValueAtTime(old.gain.value,t)
     old.gain.linearRampToValueAtTime(0,t+.047)
     sources.forEach(s=>{try{s.stop(t+.055)}catch{}})
     setTimeout(()=>old.disconnect(),117)
   }
   master=null;seaFilter=null;sources=[]
 }
 function reset(){
   preference=null;syncUI()
 }
 function decode(key){
   if(!pending[key]){
     pending[key]=fetch(MAREE_AUDIO[key]).then(r=>{if(!r.ok)throw Error('声音未就绪');return r.arrayBuffer()}).then(buf=>ctx.decodeAudioData(buf)).then(decoded=>buffers[key]=decoded).catch(err=>{delete pending[key];throw err})
   }
   return pending[key]
 }
 async function open(user){
   if(!ctx){
     if(!user)return false
     ctx=new AudioContext({latencyHint:'playback'})
   }
   if(ctx.state!=='running')await ctx.resume()
   return ctx.state==='running'
 }
 const recent=[]
 async function walkAudio(area,user){
   if(!await open(user))throw Error('没有可用的声音输出')
   const key='walk-'+area
   const [track,foley]=await Promise.all([decode(key),decode('foley')])
   if(recent.includes(key))recent.splice(recent.indexOf(key),1)
   recent.unshift(key)
   while(recent.length>3){
     const drop=recent.pop()
     delete pending[drop];delete buffers[drop]
   }
   return {ctx,track,foley}
 }
 function source(key,at,span,amp,inSec,outSec,rate=1,skip=0,pan=0,hz=0){
   const track=key.startsWith('tide')||key.startsWith('walk-')
   const offset=(track?0:MAREE_AUDIO.cues[key][0])+skip
   const buffer=buffers[track?key:'foley']
   if(!buffer||at>=screening.duration)return
   const end=Math.min(at+span,screening.duration)
   const cut=Math.max(festival.local-at,0)
   const dur=Math.min(end-at-cut,buffer.duration/rate-cut-offset/rate)
   if(dur<.014)return
   let node=ctx.createBufferSource();node.buffer=buffer;node.playbackRate.value=rate
   const g=ctx.createGain(),when=ctx.currentTime+Math.max(0,at-festival.local)+.018
   const edges=[node,g];node.connect(g)
   if(screening.duration===164){

     const len=end-at,fi=min(len*.45,inSec),fo=min(len*.53,outSec)
     const env=t=>amp*min(1,t/max(.001,fi),max(0,len-t)/max(.001,fo))
     const ramp=min(dur*.33,.009)
     g.gain.setValueAtTime(0,when)
     for(const x of [cut+ramp,fi,len-fo,len]){
       if(x===cut+ramp||x>cut+ramp)g.gain.linearRampToValueAtTime(env(x),when+x-cut)
     }
   }else{
     const fadeEnd=Math.min(dur*.75,outSec)
     const fadeIn=Math.min(Math.max(.012,inSec-cut),dur*.25)
     g.gain.setValueAtTime(.0,when)
     g.gain.linearRampToValueAtTime(amp,when+fadeIn)
     g.gain.setValueAtTime(amp,when+Math.max(fadeIn,dur-fadeEnd))
     g.gain.linearRampToValueAtTime(.0,when+dur)
   }
   if(hz){
     const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=hz;f.Q.value=.26
     edges.at(-1).connect(f);edges.push(f)
   }
   if(pan&&ctx.createStereoPanner){
     const layer=ctx.createStereoPanner();layer.pan.value=pan
     edges.at(-1).connect(layer);edges.push(layer)
   }
   edges.at(-1).connect(key==='sea'?seaFilter:master)
   node.start(when,offset+cut*rate,dur*rate)
   node.onended=()=>edges.forEach(x=>x.disconnect())
   sources.push(node)
 }
 const loopScore=['tram','quay','abbey','air','clock'].map(k=>'walk-'+k)
 const crossingScore=['quay','tram','abbey','clock','air','veil'].map(k=>'walk-'+k)
 function loadScore(L){
    const tracks=L===164?[...crossingScore,'walk-beacon']:L===132?loopScore:['tide'+L]
    return Promise.all([...tracks,'foley'].map(decode))
 }
 function schedule(){
   const L=screening.duration,full=L!==60
   const cues=MAREE_AUDIO.cues

   const offsets={18.016:18.75,19.763:21.58,25.423:30.523,28.772:37.95,29.283:38.172,
     35.014:47.31,38.683:51.994,41.91:56.43,46.018:62.11}
   const play=(key,t,vol,inSec=.052,outSec=.24,rate=1,cap=100)=>{
     if(L===110&&key!=='sea'){
        t=offsets[t]??(t>=50?t+20:t)
        if(key==='pour'){rate=.94;cap=3.18}
     }
     source(key,t,Math.min(cap,cues[key][1]/rate),vol,inSec,outSec,rate)
   }
   master=ctx.createGain();master.gain.value=L===164?1.92:L===132?2.107:1.706;master.connect(ctx.destination)
   seaFilter=ctx.createBiquadFilter();seaFilter.type='lowpass';seaFilter.Q.value=.274;seaFilter.frequency.value=screening.indoor?680:13600;seaFilter.connect(master)
   if(L===164){

     const route=[0,26.781,53.27,80.336,107.26,134.]
     crossingScore.forEach((key,j)=>{
        const start=route[j],span=30.
        source(key,start,span,[.648,.687,.709,.718,.662,.708][j],
               j?route[j-1]+span-start:.877,j===5?2.023:start+span-route[j+1])
     })
     source('walk-beacon',154.38,9.57,.595,2.214,1.63,1,20.33)
     for(let t=0;t<161;t+=20.35)play('sea',t,.073,t?2.25:.735,t+22.6>=L?2.61:2.25)
     play('gulls',.24,.17,.45,.53,.938)
     play('tram',3.044,.18,.082,.85,.966)
     for(const a of [1.18,8.897,18.241,50.761,57.669,96.834,103.17,115.077,150.418,154.271])
       play('walla',a,a===18.241?.129:.156,.45,.954,.94+.063*cos(a))
     for(const a of [8.167,18.309,50.63,61.261,100.217,120.591,125.867,149.581])
       play('gear',a,.09,.261,.334,.839+.133*cos(a),1.61)
     for(const a of [19.062,62.08,95.975])play('tram',a,.136,.065,1.25,.91+.071*cos(a))
     for(const [p,len]of [[20.5,29.4],[63.411,34.5],[126.64,21.2]]){
        for(let i=0;i<len-1.;i+=5.17)
          source('wind',p+i,min(len-i,6.956),.058,1.416,1.685,.44,.38,-.09,363)
     }
     play('paper',22.21,.196,.11,.571,1.143)
     play('paper',47.889,.096,.14,.375,1.39,1.591)
     play('bell',49.434,.196,.112,1.187,.932)
     play('wind',73.273,.163,.74,1.24,.828)
     play('gulls',88.79,.119,.182,1.61,.776)
     play('wind',106.161,.065,.829,1.142,.911)
     play('gulls',112.913,.126,.28,.78,1.07)
     play('crystal',119.371,.207,.031,1.14,1.113)
     play('wind',129.36,.127,.42,.92,.924)
     play('veil',135.611,.11,1.052,1.061,.812)
     play('crystal',148.337,.229,.025,.921,.953)
     play('paper',155.062,.135,.196,.694,1.18)
     play('veil',155.59,.082,1.161,2.73,.934)
     play('bell',160.203,.164,.082,1.844,.889)

     const path=DATA.cast.journeys
     for(const [at,side,size] of path.steps||[]){
        const inside=at>11.52&&at<103.23||at>121.88&&at<151.161
        const skip=[.51,.695,.88,1.065,1.255,1.435][Math.floor(at*17)%6]
        const pitch=(inside?.89:.714)+.033*side+.055*sin(at*9.77)
        source('walk',at-.017/pitch,.151/pitch,.091*size,.008,.092,pitch,skip-.017,.092*side,inside?1768:891)
        if(!inside)source('paper',at-.041,.141,.029*size,.025,.058,.776,.553,.083*side,2170)
     }
     for(const at of path.shutters||[35.435,141.135]){
       source('gear',at-.009,.058,.161,.003,.024,2.567,.707,-.09)
       source('gear',at+.052,.071,.135,.003,.041,2.153,.588,-.084)
       source('paper',at+.097,.276,.079,.011,.12,1.245,.743,-.05,3614)
     }
     filter();return
   }
   if(L===132){

     loopScore.forEach((k,j)=>source(k,j*25.5,30.,[.723,.657,.684,.703,.681][j],j?4.5:.53,j===4?1.5:4.5))
     for(let t=0;t<L;t+=20.35)play('sea',t,.061,t?2.25:.61,t+22.6>=L?1.36:2.25)
     for(let [a,b] of [[1.235,5.39],[86.39,5.76]])play('gear',a,.114,.217,.68,1.01,b)
     for(let a of [8.186,22.653,39.372,53.675,69.526,94.559,117.112]){
       play('tram',a,.144,.23,.966,.945+.08*sin(a))
     }
     play('gulls',.26,.157,.279,.64,1.042)
     play('walla',18.617,.155,.54,.823,1.019)
     play('bell',35.84,.201,.09,1.047,.986)
     play('wind',46.474,.143,.526,.941,1.079)
     play('bell',64.232,.22,.17,.867,.854)
     play('wind',72.762,.14,.482,.898,.913)
     play('veil',80.106,.113,.529,1.098)
     play('gear',102.513,.077,.534,.891,.841)
     play('walla',109.295,.143,.718,.749,1.1)
     play('gulls',124.81,.142,.165,.732,.869)
     filter();return
   }
   source('tide'+L,0,L,.783,.08,.65)
   for(let t=0;t<L;t+=20.35)play('sea',t,.078,t?2.25:.63,t+22.6>=L?2.01:2.25)

   if(typeof DATA!=='undefined'&&DATA.cast){
     const scale=full?1:14/18.18
     play('cup',.614*scale,.212,.04,.16,.936)
     play('walk',2.294*scale,.134,.155,.48,.761)
     play('gulls',3.835*scale,.203,.31,.76,1.09)
     play('tram',9.13*scale,.242,.18,.587)
     play('walla',12.315*scale,.199,.54,1.04,.995,4.797*scale)
     play('clap',14.107*scale,.197,.124,.38,1.001)
     play('clap',14.543*scale,.136,.231,.39,.845)
     if(full){
       play('oven',18.016,.151,.781,.945)
       play('paper',19.763,.204,.22,.37,1.19,2.24)
       play('crystal',25.423,.161,.031,.67,1.027)
       play('vinyl',28.772,.115,.38,.437,1,3.128)
       play('stylus',29.283,.101,.325,.656,.934,2.85)
     }
     play('paper',full?35.014:14.843,.091,.38,.36,.923,2.09)
     play('gear',full?38.683:18.589,.201,.353,.378,1,3.485)
     play('wind',full?41.91:22.06,.191,.625,.792,.972,full?4.578:5.77)
     play('pour',full?46.018:28.023,.2,.126,.438,1.164,full?2.351:2.044)
     play('walla',full?52.117:33.07,.133,1.11,.96,1.169,full?4.522:3.727)
     play('clap',full?54.446:34.741,.201,.21,.4,.869)
     play('clap',full?54.985:35.091,.164,.281,.494,1.056)
   }else{
     play('gulls',.68,.164)
     play('tram',full?13.227:10.23,.204)
     if(full){play('oven',18.09,.142,.26,.72);play('vinyl',24.27,.146,.38,.53,1,3.86)}
     play('gear',full?32.33:17.286,.181,.37,.61,1,full?5.66:4.581)
     play('wind',full?38.01:22.,.203,.63,.76)
   }
   play('veil',full?60.87:40.161,.166,.519,1.13,1,full?6.29:5.81)
   play('gold',full?64.38:43.626,.791,.012,1.12,1.,4)
   play('gold',full?65.34:44.56,.677,.01,1.24,.846,4.9)
   const shift=full?67.:46.
   for(let j=0;j<3;j++)play('bell',shift-.29+j*.993,.201-j*.014,.031,.863,[1.,.944,.873][j])
   play('ebb',shift+.782,.157,.85,1.022)
   if(full)play('wind',80.62,.087,.53,1.234,.81)
   filter()
 }
 function filter(){
   if(!ctx||!seaFilter)return
   const indoor=screening.indoor
   seaFilter.frequency.setTargetAtTime(indoor?680:13600,ctx.currentTime,.182)
 }
 async function sync(user=false){
   stop()
   if(!state()||!screening.active||festival.held||document.hidden)return
   const id=ticket
   try{
     if(!await open(user))return
     await loadScore(screening.duration)

     while(id===ticket&&screening.active&&!festival.held&&screening.origin===null)
       await new Promise(resolve=>requestAnimationFrame(resolve))
     if(id===ticket&&ctx.state==='running'&&screening.active&&!festival.held)schedule()
   }catch{
     if(id===ticket){failed=true;preference=false;stop();syncUI()}
   }
 }
 function start(user){if(user&&preference===null)preference=true;syncUI();sync(user)}
 function toggle(){preference=preference===null?screening.active:!preference;failed=false;syncUI();sync(true)}
 return {start,stop,toggle,sync,filter,state,reset,syncUI,walkAudio,stats:()=>({contexts:ctx?1:0,state:ctx?.state||'off',tracks:sources.length,cached:recent.slice(),filter:seaFilter?.frequency.value})}
})()

const screening={active:false,duration:90,origin:0,last:-1,indoor:false,shots:[],saved:null}
const filmEase=(a,b,t)=>{let p=clamp((t-a)/(b-a),0,1);return p*p*(3-2*p)}
const timedShots=L=>L===164?journeyFilm.chapters:L===132?loopFilm.chapters:(DATA.lite?DATA.tour.baseShots:DATA.tour.shots).filter(s=>L!==60||s.in60s).map((s,i)=>({
 ...s,k:Number(s.id.slice(-2)),begin:L===110?director.chapters[i]:L===90?s.startSec:s.quickStart,end:L===110?director.chapters[i+1]:L===90?s.endSec:s.quickEnd
}))


function dolly(raw){
 const dof=raw.map(([t,p,target,f])=>{
   const ray=sub(target,p)
   return [t,...p,atan2(ray[0],ray[1]),atan2(ray[2],hypot(ray[0],ray[1])),Math.log(tan(f*rad*.5)),norm(ray)]
 })
 for(let i=1;i<dof.length;i++)dof[i][4]+=2*PI*Math.round((dof[i-1][4]-dof[i][4])/(2*PI))
 const velocity=dof.map((q,i)=>{
   const a=dof[max(0,i-1)],b=dof[min(i+1,dof.length-1)]
   return q.map((v,j)=>{
     let m=(b[j]-a[j])/(b[0]-a[0])
     if(q===a||q===b)return m
     const left=(q[j]-a[j])/(q[0]-a[0]),right=(b[j]-q[j])/(b[0]-q[0])
     if(left*right<=0)return 0
     return Math.sign(m)*min(abs(m),2.1*abs(left),2.1*abs(right))
   })
 })
 return t=>{
   let i=0
   while(i+2<dof.length&&t>dof[i+1][0])i++
   const a=dof[i],b=dof[i+1],dt=b[0]-a[0],u=(t-a[0])/dt
   const p=a.map((v,j)=>{
     if(u<=0)return v+velocity[i][j]*max(-.46,t-a[0])
     if(u>=1)return b[j]+velocity[i+1][j]*min(.46,t-b[0])
     return mix(v,b[j],u*u*(3-2*u))+dt*u*(1-u)*((1-u)*velocity[i][j]-u*velocity[i+1][j])
   })
   const eye=p.slice(1,4),yaw=p[4],pitch=p[5]
   const look=[sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch)]
   return [eye,add(eye,mul(look,max(.54,p[7]))),2*Math.atan(Math.exp(p[6]))/rad]
 }
}
function joinLens(a,b,x){
 const eye=lerp(a[0],b[0],x)
 const q=sub(a[1],a[0]),r=sub(b[1],b[0])
 const look=unit(lerp(unit(q),unit(r),x))
 return [eye,add(eye,mul(look,mix(norm(q),norm(r),x))),mix(a[2],b[2],x)]
}
const filmPaths=(()=>{
 const c=DATA.tour.controls
 return {
  reef:dolly([[0,[-17.27,-139.41,4.071],[-20.18,-124.1,5.54],60],
   [2.52,[-16.196,-132.36,4.753],[-17.866,-122.86,5.526],59],
   [4.81,[-15.431,-125.716,5.226],[-14.367,-114.96,6.513],56],
   [6.72,[-14.61,-119.11,6.19],[-8.08,-66.06,17.37],53],
   [8.42,[-13.16,-112.63,7.35],[0.,2.,37.75],50.5],
   [9.68,[-10.32,-101.72,10.59],[.84,-8.91,33.71],48.9],
   [11.16,[-6.128,-76.62,15.39],[3.731,-26.31,22.976],44.86],
   [12.48,[-3.44,-55.14,19.96],[.44,-30.7,19.51],40.2],
   [13.66,[-7.1,-48.02,22.443],[-6.892,-32.,19.355],36.5],
   [14.95,[-13.,-45.,22.58],[-12.,-32.7,20.1],35.9]]),
  shops:[
   dolly([[0,[-23.18,-28.43,4.8],[-23.14,-24.9,4.58],67],[.39,[-23.18,-25.35,4.8],[-21.1,-23,4.5],68],
    [.59,[-22.36,-24.88,4.8],[-19.72,-23.073,4.41],64],[1,[-20.32,-24.96,4.8],CAMS[49][2],54]]),
   dolly([[0,[-42.68,-16.75,4.8],[-46.51,-16.9,4.54],63],[.57,[-45.688,-16.75,4.8],[-46.72,-19.55,4.36],65],
    [.74,[-46.31,-16.95,4.8],[-46.13,-19.26,4.27],61],[1,[-46.555,-17.695,4.8],CAMS[61][2],49]]),
   dolly([[0,[-42.49,1.57,4.8],[-45.227,1.08,4.45],61],[.33,[-43.71,1.474,4.8],[-45.184,.573,4.498],58],
    [.62,[-44.537,1.673,4.8],[-45.011,.868,4.435],55.6],
    [.787,[-45.096,1.779,4.8],[-45.069,.748,4.361],54.1],[1,[-45.712,1.485,4.8],CAMS[66][2],49]])],
  book:dolly([[28,[-5.941,-9.8,59.611],[-6.061,-13.89,59.354],67],
    [29.76,[-5.953,-11.76,59.68],[-6.01,-15.366,59.424],64],
    [31,[-6.082,-12.736,59.838],[-5.94,-14.85,60.078],61],
    [32.03,[-6.257,-13.361,60.225],[-6.03,-14.99,60.626],56]]),
  cogs:dolly([[32.03,[-1.624,15.745,75.696],[-1.047,10.478,78.414],65],
    [34.71,[-.274,15.672,75.9],[-.066,10.577,79.065],61],
    [36.47,[.422,15.297,76.418],[.50,10.606,79.54],55],
    [38,[.874,15.05,76.803],[2.139,10.148,79.111],50]]),
  beacon:dolly([[38,[1.22,96.75,82.687],[-18.695,96.5,81.14],43],
    [39.31,[-3.81,101.62,82.731],[-18.695,96.5,81.14],45],
    [40.15,[-10.72,106.058,83.22],[-21.34,95.23,80.656],48],
    [40.86,[-21.24,106.,84.706],[-56.,68.34,75.19],50],
    [42.04,[-50.4,86.52,82.74],[-98.68,37.74,59.86],48],
    [43.26,[-72.927,57.061,75.7],[-104.386,35.314,60.22],45],
    [44.42,[-85.184,30.37,67.48],[-104.691,34.03,62.32],46],
    [45.12,[-92.111,21.44,65.157],[-104.91,33.93,63.70],46],
    [45.72,[-99.8,17.4,64.47],[-105.,33.821,64.49],46],
    [46.1,[-103.2,17.1,64.313],[-105.,33.821,64.87],45]]),
  aroundMill:dolly([[45.72,[-99.8,17.4,64.47],[-105.,33.821,64.49],46],
    [46.54,[-108.31,17.18,64.165],[-105.,33.82,64.273],46.62],
    [47.62,[-118.18,20.12,61.755],[-104.597,33.321,59.911],49.38],
    [48.47,[-123.259,19.276,58.96],[-99.28,22.376,39.512],54.077],
    [49.22,[-124.714,14.689,53.17],[-99.92,-10.53,8.238],55.21],
    [50.26,[-123.839,6.357,43.36],[-100.06,-11.07,7.41],53.56],
    [51.188,[-122.11,-8.63,26.78],[-100,-10.97,6.76],49]]),
  playhouse:dolly([[45.72,[-105.69,38.381,61.42],[-105.05,35.73,61.13],54],
    [46.59,[-105.28,38.036,61.267],[-104.916,35.86,61.112],48.1],
    [47.1,[-105.098,37.864,61.338],[-104.883,35.77,61.192],49.812],
    [47.626,[-104.942,37.791,61.911],[-104.961,34.545,62.116],59.87],
    [48.08,[-104.916,36.79,62.294],[-105.,34.65,62.365],62],
    [48.58,[-104.724,33.339,62.324],[-105.,24.375,60.021],59],
    [49.14,[-106.826,25.21,59.364],[-107.,11.65,49.035],56],
    [49.97,[-113.743,10.92,47.77],[-100.06,-11.11,7.91],55],
    [51.188,[-122.11,-8.63,26.78],[-100,-10.97,6.76],49],
    [52.91,[-112.18,-24.88,12.9],[-100,-9.4,7.37],47.75],
    [54.32,[-99.362,-24.3,9.68],[-100,-7.6,7.92],48.4],
    [55.71,[-90.477,-24.77,7.96],[-99.91,-9.46,7.476],48.74],
    [57,[-85.698,-27.348,7.42],[-99.91,-14.176,8.008],51.4]]),
  valley:dolly([[57,[80.813,-19.16,89.4],[111,5.31,86.8],35.49],
    [58.1,[86.64,-23.43,86.411],[111.012,8.62,85.514],37.1],
    [58.67,[90.264,-24.22,82.917],[110.82,12.01,80.47],41.32],
    [59.17,[91.672,-22.55,76.281],[110.34,19.6,61.031],48.3],
    [59.72,[89.732,-14.133,68.799],[107.13,23.1,39.51],52.76],
    [60.36,[86.91,1.85,49.956],[108.05,20.15,16.63],55.47],
    [61.14,[91.21,15.1,22.92],[109.48,14.92,3.41],55],
    [62.05,[99.32,18.7,10.42],[107.861,12.791,3.656],56],
    [62.47,[103.31,17.51,6.07],[107.912,10.735,3.15],58],
    [62.97,[104.57,16.46,4.13],[108.293,9.391,3.839],59],
    [63.381,[105.855,15.526,3.655],[108.695,10.643,3.706],55],
    [63.961,[107.338,14.399,3.61],[108.786,10.127,3.738],50],
    [64.497,[107.486,13.289,3.515],[109.313,9.049,4.104],49],
    [65.473,[107.398,12.604,3.416],[109.602,8.437,4.327],50],
    [66.377,[107.451,12.157,3.363],[109.605,8.12,4.375],51],
    [67.37,[107.63,11.94,3.427],[109.69,8.055,4.455],52]]),
  arch:dolly(c.arch),
  coda:dolly([...c.piano,
    [81.74,[80.506,-69.052,5.389],[98.375,-60.245,2.631],33.242],
    [82.79,[89.15,-88.265,8.082],[96.74,-57.056,3.727],35.96],
    [84.17,[99.25,-116.336,23.414],[58.44,-30.221,13.813],38.647],
    [85.76,[104.7,-159.58,56.18],[6.84,-8.768,31.215],40.633],
    [87.645,[96.3,-203.321,92.7],[.2,-15.26,28.181],38.86],
    [89.67,[91.126,-219.633,105.79],[0,-17.946,27.021],38.03],
    [90,...CAMS[0].slice(1,4)],[90.5,...CAMS[0].slice(1,4)]]),
  quickHome:dolly([[55,[65.33,-147.52,45.15],[0,-7.9,35.6],42.432],[56.621,[76.29,-176.74,73.6],[0,-11,32.1],40.57],
    [58.932,[89.627,-215.186,103.586],[0,-17.61,27.4],38.24],[60,...CAMS[0].slice(1,4)],[60.5,...CAMS[0].slice(1,4)]]),
 }
})()
function slight(k,u,r=.041){
 const q=viewFrom(CAMS[k]);q.yaw+=r*(u-.5);q.dist*=1.+r*(1.-2.*u)
 return [axes(q).eye,q.target,q.fov]
}
function reelTram(t){
 const s=travel(sec,false).s,p=sample(s)
 const d=unit(sub(sample(s+2.76),sample(s-2.76)))
 const u=clamp((t-12.6)/5.4,0,1)
 const off=add(mul([-d[1],d[0],0],13.067+1.4*cos(PI*u)),mul(d,3.93*cos(2.12*u)))
 const e=add(add(p,off),[0,0,4.92-1.35*u])
 const q=add(p,[0.,0.,1.824])
 return joinLens(filmPaths.reef(t),[e,q,36.3+2.02*filmEase(15.41,18.21,t)],filmEase(12.24,14.178,t))
}


const filmUnits=DATA.lite?DATA.tour.cinematography.baseUnits:DATA.tour.cinematography.units
function reelBounds(t){
 let list=filmUnits[screening.duration],i=0
 while(i+1<list.length&&t>=list[i+1][0])i++
 return list[i][1]
}
function filmFrame(shot,seconds,section=reelBounds(seconds)){
 if(screening.duration===164)return journeyFilm.frame(seconds)
 if(screening.duration===132)return loopFilm.frame(seconds)
 const long=screening.duration===110,full=screening.duration!==60,L=full?90:60
 let pose,inside=false,shotId=shot.cam,halo=0,h=2.4,drizzle=0
 const a=filmPaths,s=long?director.original(seconds):seconds
 festival.roomBeat=long?director.action(seconds):null
 let t=full?s:s*9/7
 const clock=bayLight.time(s,L)
 festival.t=clock+7.;festival.bursts=[];festival.active=false
 sec=13.24+.964444*(clock-9.)
 if(!DATA.lite&&section<=7){
   const b=opening07.frame(section,s,L)
   t=b.u;inside=b.inside;h=b.h;shotId=b.shotId;pose=long?(section===7?director.west(seconds):director.opening(seconds)):b.pose
   sec=t+6.21;festival.t=t+7.
 }else if(section===1){
   sec=13.24+.964444*(t-9.)
   shotId=t<9?148:14
   h=mix(2.4,.8,filmEase(9.,13.86,t))
   pose=t<12.?a.reef(t):reelTram(t)
 }else if(section<=4){
   const i=section-2,u=(s-18)*.3-i
   h=.8;inside=!DATA.lite
   shotId=(DATA.lite?[20,12,58]:[49,61,66])[i]
   pose=DATA.lite?slight(shotId,u,.11):a.shops[i](mix(u,filmEase(0,1,u),.65))
 }else if(section<=6){
   t=full?s:28+(s-14)*1.25
   h=mix(.8,2.4,filmEase(29.1,37.1,t))
   inside=!DATA.lite;shotId=section===5?(DATA.lite?15:31):(DATA.lite?8:153)
   if(section===5)pose=DATA.lite?slight(15,(t-28)/4.03,-.11):a.book(t)
   else pose=DATA.lite?slight(8,(t-32.03)/5.97,.168):a.cogs(t)
 }else if(section===7){
   t=full?s:38+(s-22)*1.25
   shotId=t<41.68?106:72
   pose=a.beacon(t)
   festival.t=t+7.
 }else if(section===8){
   t=full?(DATA.lite?s:45.72+(s-46.29)*11.28/10.71):45.72+(s-28.176)*(11.28/8.824)
   inside=t<48.35&&!DATA.lite;shotId=inside?158:t<49?72:69
   festival.t=t+7.
   if(DATA.lite&&t<51.188){
     pose=joinLens(a.aroundMill(t),a.playhouse(t),filmEase(50.051,51.188,t))
   }else pose=a.playhouse(t)
 }else if(section===9){
   t=full?s:57+(s-37)*10/9
   shotId=t<59.95?168:147
   festival.t=140.5+t-57.
   pose=a.valley(t)
   if(t>62.8){
    festival.active=true
    const speed=full?1.:10/9
    const f1=140.5+speed*(full?7.38:6.626)-.82,f2=140.5+speed*(full?8.34:7.56)-.82
    festival.bursts=[[119,-82,31.94,f1],[145.55,-94,50.63,f2]]
   }
 }else if(section===10){
   const u=(s-(full?67:46))/(full?10:9)
   h=mix(2.4,-4.2,filmEase(0,.312,u))
   const walk=u+.063*filmEase(.31,.657,u)-.063*filmEase(.722,1,u)
   const visit=u+.106*filmEase(.314,.776,u)-.075*filmEase(.812,1.052,u)
   pose=DATA.lite?a.arch(walk):opening07.letters(visit);inside=(DATA.lite?walk:visit)>.82
   shotId=walk<.315?163:walk<.46?164:walk<.574?165:walk<.83?167:DATA.lite?3:54
 }else{
   if(full){
     shotId=t<84?172:0
     pose=DATA.lite?a.coda(s):opening07.recital(s)
     drizzle=.134*filmEase(76.56,78.88,t)*(1.-filmEase(81.23,84.75,t))
   }else{shotId=0;pose=a.quickHome(s)}
   sec=16.7+s-L
   festival.t=22.+s-L
 }
 festival.castTime=full?s:section<=7||section===9?t:section===10?67+(s-46)*10/9:clock
 return {pose,inside,halo,h,drizzle,shotId,clock,section}
}

function filmDissolve(t){
 const prior=$('#filmBridge')
 const units=filmUnits[screening.duration]
 for(const [i,[at,n,d]] of units.entries()){
  if(!d||t<at-d*.5||t>=at+d*.5)continue
  projectFilm(t,true,units[i-1][1])
  draw()
  if(prior.width!==atlas.width||prior.height!==atlas.height){prior.width=atlas.width;prior.height=atlas.height}
  prior.getContext('2d',{alpha:false}).drawImage(atlas,0,0)
  const alpha=1.-filmEase(at-d*.5,at+d*.5,t)
  prior.style.opacity=String(alpha)
  return {n,halo:n>1&&n<=5?.072*sin(PI*alpha):0}
 }
 prior.style.opacity='0'
 return {n:reelBounds(t),halo:0}
}
function filmCamera(p,k){
 const aspect=atlas.clientWidth/max(1,atlas.clientHeight)
 if(aspect>=1.687)return viewFrom(['',...p])
 let [eye,focus,angle]=p
 const center=filmEase(1.26,.52,aspect)
 if(k===9&&(DATA.lite||eye[0]<91||-eye[1]>72))focus=lerp(focus,[98.44,-60.11,2.42],center*(1.-filmEase(84.,112.,-eye[1])))

 const beat=festival.roomBeat||null
 const frame=beat?filmEase(.2,1.86,beat.local)*(1.-filmEase(6.22,7.73,beat.local)):0
 const clock=festival.castTime
 const shop=screening.duration===164?.82:screening.duration===132?(1.-filmEase(.6,2.9,abs(festival.local-112.31))):!DATA.lite?max(frame,filmEase(17.4,19.44,clock)*(1.-filmEase(30.58,32.31,clock)),filmEase(45.12,46.37,clock)*(1.-filmEase(47.98,49.34,clock))):0
 const face=filmEase(4.04,.73,clock)
 const span=max(1.17,1.606*shop,1.56*face)
 const factor=max(1,span/max(aspect,.406))
 const fov=min(k===9?74:114,2*Math.atan(tan(angle*rad*.5)*factor)/rad)
 return viewFrom(['',eye,focus,fov])
}

function harborCredit(t,seconds){
 const title=$('#reelTitle')
 if(!title.dataset.painted){
   const c=title.getContext('2d')
   c.save();c.scale(2,2)
   c.shadowColor='rgba(2,12,30,.91)';c.shadowBlur=12;c.shadowOffsetY=3
   c.strokeStyle='#ffdfa2';c.fillStyle='#ffebbf'
   c.save();c.translate(48,74)
   for(const r of [26,31]){
     c.beginPath();c.arc(0,0,r,0,2*PI);c.lineWidth=r===31?.79:1.58;c.stroke()
   }
   c.shadowBlur=0
   for(let i=0;i<32;i++){
     c.save();c.rotate(i*PI/16)
     c.beginPath();c.moveTo(0,-28);c.lineTo(0,i%4?-30:-35);c.lineWidth=.925;c.stroke()
     if(i%4===0){
        const r=i%8===0?39:20
        c.beginPath();c.moveTo(0,-r);c.lineTo(5,0);c.lineTo(-5,0);c.fill()
     }
     c.restore()
   }
   c.fillStyle='#334c57';c.beginPath();c.arc(0,0,4.9,0,2*PI);c.fill()
   c.restore()
   c.fillStyle='#fff8e7';c.font='normal 61px "Noto Serif SC","Songti SC",STSong,SimSun,serif'
   c.letterSpacing='10.6px';c.fillText('潮汐的一昼夜',108,82)
   c.fillStyle='#ffedc6';c.font='normal 19px Georgia,serif'
   c.letterSpacing='6.25px';c.fillText('UN JOUR DE MARÉE',113,126)
   c.fillStyle='#ffeabe';c.fillRect(423,119,102,1)
   c.restore();title.dataset.painted='1'
 }
 const local=DATA.lite?t:seconds!==60?t:t*(18.18/14)
 const amount=DATA.lite?filmEase(0,.62,t)*(1-filmEase(3.71,4.84,t)):filmEase(5.04,5.974,local)*(1.-filmEase(8.236,9.093,local))
 title.style.opacity=String(amount)
 return local
}
function projectFilm(t,bridge=false,section=null){
 const a=screening,d=a.duration,shots=a.shots
 t=clamp(t,0,d)
 let j=0;while(j+1<shots.length&&t>=shots[j].end)j++
 const s=shots[j]
 const pass=bridge?{n:section??reelBounds(t),halo:0}:filmDissolve(t)
 const p=filmFrame(s,t,pass.n)
 festival.local=t;festival.sequence=j
 elapsed=t+4.8;id=p.shotId
 g.lighting=bayLight.at(p.clock)
 tone=g.lighting.dusk;dusk=+(tone>=.5);golden=g.golden=g.lighting.amber;rain=0;wet=p.drizzle
 level=p.h;dTide=null
 tide=ts.reduce((k,h,i)=>abs(h-level)<abs(ts[k]-level)?i:k,0)
 v=filmCamera(p.pose,s.k)
 if(bridge)return
 if(a.indoor!==p.inside){a.indoor=p.inside;harborAudio.filter()}
 if(a.last!==j){
  a.last=j
  $('#verse').textContent=s.caption
  $('#waypoint').textContent=DATA.lite&&s.k===3?'水巷港门 · 沿街橱窗':DATA.lite&&s.k===4?'潮音阁 · 玻璃橘园与钟楼':s.subCaption
  $('#reelNum').textContent=String(j+1).padStart(2,'0')
 }
 if(s.k===8)$('#waypoint').textContent=(tide===3&&level< -4.19?'大退潮 −4.20 m':'退潮中 '+point(level,2)+' m')+' · 珊瑚拱廊与旧邮局'
 const hero=d===132||d===164?0:harborCredit(t,d)
 if(d===164)$('#reelTitle').style.opacity='0'
 if(d===132){$('#reelTitle').style.opacity='0';loopFilm.paint(t)}
 const subtitle=d===164?journeyFilm.alpha(t,s):d===132?loopFilm.alpha(t,s):s.k===1&&!DATA.lite?filmEase(1.318,1.953,hero)*(1.-filmEase(4.71,5.24,hero)):filmEase(0,.559,t-s.begin)*filmEase(0,.438,s.end-t)
 $('#subtitles').style.opacity=String(subtitle*(d===110?director.title(t):1))
 $('#warmCut').style.opacity=String(pass.halo)
 $('#filmSeek').value=t
 $('#filmClock').textContent=clock(t)+' / '+clock(d)
 invalidate()
}


function filmButtons(){
 const a=screening
 $('#filmPause').textContent=festival.held?'▶':'Ⅱ'
 $('#filmPause').setAttribute('aria-label',festival.held?'继续导览':'暂停导览')
 const riding=a.duration===132||a.duration===164
 document.body.dataset.reel=String(a.duration)
 $('#cutLen').textContent=riding?'亲自乘车':'换 '+director.cycle(a.duration)+' 秒'
 $('#cutLen').title=riding?'从这一刻换成实时乘车':'切换时长'
 $('#loopMark').hidden=a.duration!==132
 $('#filmSeek').max=a.duration
}
function startFilm(L,user=false,t=null){
 if(DATA.lite&&L===164){L=132;t=null}
 if(DATA.lite&&L===132){tideLine.board(182,t===null?null:loopFilm.time(t),true);return}
 if(DATA.lite&&L===110){L=90;if(t!==null)t=director.original(t)}
 const a=screening
 if(!a.active){
  a.saved={cinema:g.cinema,paused,held:festival.held,fx:festival.active,scroll:window.scrollY}
  if(festival.sequence>=0)quitShow()
  regional.silence();stopRoute();releaseGlide();landingStart=null;followPose=null;roomLight=0;seatLook=[0,0,1];labels=way=false
  $('#overlay').replaceChildren();$('#points').replaceChildren();pinState=''
  paused=true;g.cinema=1
  delete document.body.dataset.back
  document.body.dataset.film='1';$('#cinematic').hidden=false
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
 }
 a.duration=L;a.shots=timedShots(L);a.active=true;a.last=-1
 festival.film=true;festival.held=t!==null||(!user&&refreshWait())||document.hidden
 filmButtons();projectFilm(t||0)

 a.origin=null;a.preroll=2
 harborAudio.start(user)
}
function pauseFilm(force){
 const a=screening
 if(!a.active)return
 festival.held=typeof force==='boolean'?force:!festival.held
 if(!festival.held&&festival.local>=a.duration-.002)projectFilm(0)
 a.origin=performance.now()*.001-festival.local
 filmButtons();harborAudio.sync(true)
}
function scrubFilm(t){
 if(!screening.active)return
 if(!festival.held)pauseFilm(true)
 projectFilm(t)
}
function swapReel(){
 const a=screening,s=a.shots[festival.sequence],u=(festival.local-s.begin)/(s.end-s.begin)
 if(a.duration===132||a.duration===164){
    const t=sec,hold=festival.held
    endFilm();tideLine.rejoin(t,hold)
    return
 }
 const prior=a.duration,at=festival.local
 a.duration=director.cycle(prior);a.shots=timedShots(a.duration)
 const next=a.shots.find(f=>f.k>=s.k)
 a.last=-1;filmButtons()
 projectFilm(prior===110?director.original(at):next.begin+(next.k===s.k?u*(next.end-next.begin):0))
 a.origin=performance.now()*.001-festival.local
 harborAudio.sync(true)
}
function endFilm(completed=false){
 const a=screening
 if(!a.active)return

 if(g.cast)g.cast.offset=completed?0:(festival.roomBeat?.time??festival.castTime??festival.local)-elapsed
 if(a.duration===132||a.duration===164)festival.cableStamp=null
 a.active=false;a.last=-1;a.indoor=false;a.bridge=''
 $('#filmBridge').width=1;$('#filmBridge').height=1
 harborAudio.stop()
 festival.film=false;festival.active=a.saved.fx;festival.held=a.saved.held
 festival.local=0;festival.sequence=-1;festival.bursts.length=0

 paused=a.saved.paused;solar.set(g.lighting.t)
 if(!completed){g.cinema=a.saved.cinema;detached=aboard.has(id)}
 else if(a.duration===132){detached=false;id=182}
 else if(a.duration===164){detached=true;id=73}
 else{detached=false;id=0;v=viewFrom(CAMS[0]);tide=0;level=ts[0]}
 $('#film').setAttribute('aria-pressed',String(!!g.cinema))
 $('#cinematic').hidden=true;delete document.body.dataset.film;delete document.body.dataset.reel
 document.body.dataset.back='1'
 if($('#cinematic').contains(document.activeElement))document.activeElement.blur()
 window.scrollTo(0,a.saved.scroll)
 if(completed&&a.duration===132)tideLine.rejoin(0,a.saved.paused||refreshWait())
 else district(max(0,regions.findIndex(r=>r[6].includes(id))),false)
 harborAudio.syncUI();invalidate()
}
function advanceFilm(){
 if(festival.held||!screening.active)return
 const now=performance.now()*.001
 if(screening.origin===null){

   if(screening.preroll>0){screening.preroll--;return}
   screening.origin=now-festival.local
 }
 const t=now-screening.origin
 projectFilm(t)
 if(t>=screening.duration)endFilm(true)
}
function installFilm(){
 $('#watch110').hidden=!!DATA.lite
 $('#watchJourney').hidden=!!DATA.lite
 act('#watchJourney',()=>startFilm(164,true))
 act('#watchLoop',()=>startFilm(132,true))
 act('#watch110',()=>startFilm(110,true))
 act('#watch90',()=>startFilm(90,true))
 act('#soundShow',()=>harborAudio.toggle())
 act('#filmAudio',()=>harborAudio.toggle())
 act('#filmPause',()=>pauseFilm())
 act('#filmExit',()=>endFilm())
 act('#cutLen',swapReel)
 $('#filmSeek').oninput=e=>scrubFilm(Number(e.target.value))
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&screening.active)pauseFilm(true)})
 window.addEventListener('resize',()=>{if(screening.active)projectFilm(festival.local)})
 harborAudio.syncUI()
}


const opening07=(()=>{
 const A=(t,p,yaw,pitch,f,r=8)=>[t,p,add(p,mul([sin(rad*yaw)*cos(rad*pitch),cos(rad*yaw)*cos(rad*pitch),sin(rad*pitch)],r)),f]
 const quay=[
  [0,[-12.91,-123.285,4.883],[-12.324,-122.999,4.687],21.44],
  [.685,[-12.971,-123.389,4.843],[-12.303,-123.074,4.732],28.5],
  [1.563,[-13.128,-123.658,4.888],[-12.37,-123.376,4.931],49.2],
  [2.35,[-13.393,-124.323,4.97],[-12.541,-123.796,4.966],51.1],
  [3.24,[-14.026,-125.715,4.902],[-13.196,-124.625,4.852],48.5],
  [4.14,[-14.857,-126.985,4.824],[-14.026,-125.38,4.808],49.96],
  A(4.907,[-15.89,-127.69,4.75],18,10.1,54,5.1),
  A(5.75,[-16.71,-126.4,6.195],13.55,12.1,55,51),
  [6.82,[-15.55,-118.26,9.46],[.2,0.,37.99],51.1],
  [7.8,[-12.1,-103.444,13.38],[-.3,3.,38.71],49.1],
  [8.86,[-7.63,-76.28,17.05],[1.4,-9.62,32.32],46.1],
  [9.84,[-3.1,-51.9,19.01],[.18,-29.13,20.47],40.48],
  [10.59,[-2.77,-41.22,19.68],[-2.944,-32.21,19.12],35.7],
  [11.36,[-2.59,-38.488,19.68],[-5.66,-32.64,19.29],34.45],
  A(11.844,[-1.834,-39.313,17.783],-48,-12.4,42.04),
  A(12.51,[-.152,-42.04,12.76],-78,-39,57),
  A(13.163,[.643,-43.712,7.329],-87,-22.11,55),
  [13.876,[-1.627,-43.587,5.058],[-7.47,-43.381,4.35],47.6],
  [14.66,[-4.72,-43.31,4.571],[-7.298,-43.35,4.515],44.8],
  [15.375,[-5.542,-43.768,4.755],[-7.225,-43.317,4.593],46.7],
  A(16.141,[-5.067,-39.131,5.86],-74.02,-7.725,56.423),
  A(17.067,[-10.203,-38.32,6.541],-47.68,-7.04,54.8,14),
  [18.05,[-17.187,-34.964,5.278],[-21.211,-25.415,5.18],52.75],
  [18.83,[-20.103,-29.932,4.875],[-20.98,-24.022,4.656],56.84]
 ]
 const ateliers=[
  [19.439,[-20.994,-26.842,4.847],[-21.35,-24.064,4.575],53.67],
  [20.269,[-21.363,-25.673,4.724],[-21.448,-23.983,4.534],48.208],
  [20.919,[-21.846,-25.499,4.699],[-21.469,-24.063,4.504],51.1],
  A(21.359,[-22.873,-25.387,4.813],11.6,-6.507,53.9,2.6),
  A(22.012,[-24.506,-25.491,4.878],-19.26,-1.343,56.268,5),
  A(22.249,[-25.867,-25.162,5.196],-31.2,-.137,56.76,6),
  A(22.74,[-29.529,-22.328,7.829],-54.01,-3.729,56.33),
  A(23.504,[-39.4,-20.902,6.222],-65.74,-13.41,53.49),
  A(23.859,[-42.593,-19.49,5.719],-56.81,-14.035,57.48),
  [24.197,[-43.18,-17.13,5.088],[-46.851,-16.89,4.547],62.01],
  [24.501,[-44.319,-16.749,4.778],[-47.316,-17.655,4.649],62.3],
  [25.08,[-46.014,-16.927,4.731],[-47.075,-18.96,4.525],54.62],
  [25.786,[-46.554,-17.391,4.652],[-46.895,-19.018,4.482],46.39],
  [26.437,[-46.703,-16.99,4.781],[-47.262,-19.051,4.567],49.83],
  A(27.096,[-46.916,-15.48,5.012],-144,-7.26,55.66),
  A(27.654,[-47.334,-10.635,5.615],-103,-7.46,61.881),
  A(28.254,[-45.684,-5.618,5.957],-65.66,-11.07,60.69),
  A(28.954,[-43.224,-1.755,4.988],-50.62,-9.6,53.483),
  [29.487,[-43.942,-.203,4.835],[-45.928,.835,4.539],49.71],
  [29.865,[-44.424,-.115,4.772],[-45.912,.856,4.53],48.871],
  A(30.281,[-44.486,.268,4.765],-70.32,-8.33,53.04,1.64),
  A(30.865,[-43.553,1.27,4.871],-103.,-11.54,59.8,2.126),
  A(31.507,[-42.317,1.744,5.127],-141.63,-5.14,59.644,3.41),
  A(31.909,[-41.47,1.373,6.767],178.04,3.32,56.52,6),
  A(32.275,[-40.4,-.6,11.38],143.179,22.4,54.751),
  A(32.956,[-36.257,-10.964,29.819],94,33,54.1),
  [33.81,[-22.495,-13.938,56.507],[-6.04,-13.161,61.2],53.8],
  [34.476,[-12.49,-12.789,59.703],[-6.04,-12.848,59.687],58.5],
  [35.126,[-8.29,-12.887,59.503],[-6.05,-13.479,59.202],55.479],
  [35.94,[-7.26,-13.072,59.267],[-6.03,-13.789,59.102],44.83],
  [36.519,[-6.45,-12.471,59.166],[-6.017,-13.839,59.066],49.13],
  [36.898,[-5.945,-11.29,59.342],[-5.945,-13.92,59.24],56.95],
  A(37.122,[-5.98,-9.57,59.46],179,-8.04,59.316,3.36),
  A(37.375,[-6.246,-7.16,60.3],172,-12.,60.94),
  A(37.751,[-11.,-4.65,64.187],140,2.81,61.335,12),
  A(38.13,[-15.95,2.36,71.55],95,14.,58.72,18),
  A(38.453,[-14.22,10.37,74.397],68,9.41,59.315,16),
  A(38.825,[-9.05,15.645,74.883],80,-2.0,62.94,6),
  A(39.082,[-6.91,16.125,74.639],90,-2.,64.15,3),
  A(39.276,[-5.128,16.158,74.554],96.4,6.3,62.63,2.18),
  A(39.385,[-4.118,16.058,74.655],105.03,9.264,61.05,3.4),
  A(39.56,[-2.945,15.628,75.168],122.18,5.565,56.,4),
  [39.905,[-1.17,14.611,75.58],[.494,11.959,75.511],48.19],
  [40.461,[.06,13.916,75.676],[.494,11.959,75.511],43.72],
  [41.16,[-.48,14.678,75.93],[-.286,11.25,77.129],52.79],
   [41.926,[-.194,15.037,76.74],[-1.478,10.59,78.525],50.74],
   [42.4,[-.152,14.996,76.958],[-1.576,10.65,78.603],49.38]
 ]

 const route=dolly(quay.concat(ateliers))

 const coastKeys=[
   [41.58,[1.744,95.6,82.804],[-18.695,96.5,81.14],43.05],
   [42.23,[-1.146,99.096,82.55],[-18.695,96.5,81.14],44],
   [43.023,[-11.487,105.967,83.34],[-21.34,95.23,80.656],48],
   [43.46,[-24.26,105.014,84.521],[-56.,68.34,75.19],50.69],
   [44.104,[-52.4,86.52,82.01],[-98.68,37.74,59.86],48],
   [44.73,[-77.639,60.172,73.687],[-104.386,35.314,60.22],48],
   [45.216,[-92.246,48.499,66.359],[-104.71,37.683,61.79],48.57],
   [45.648,[-99.137,42.819,63.134],[-104.61,37.248,61.232],50.6],
   [45.984,[-102.383,39.26,61.852],[-105.041,36.246,61.074],58.6],
   [46.255,[-103.864,38.302,61.477],[-104.952,36.47,61.094],59.09],
   [46.799,[-104.878,38.069,61.224],[-104.873,35.958,61.052],48.8],
   [47.326,[-105.012,37.905,61.235],[-104.891,36.035,61.048],49.487],
   [47.99,[-104.966,37.821,61.893],[-104.97,34.55,62.108],59.675],
   [48.522,[-104.916,36.79,62.294],[-105.,34.65,62.365],62],
   [49.004,[-104.724,33.339,62.324],[-105.,24.375,60.021],59],
   [49.537,[-106.826,25.21,59.364],[-107.,11.65,49.035],56],
   [50.325,[-113.743,10.92,47.77],[-100.06,-11.11,7.91],55],
   [51.48,[-122.11,-8.63,26.78],[-100,-10.97,6.76],49],
   [53.05,[-112.18,-24.88,12.9],[-100,-9.4,7.37],47.75],
   [54.208,[-100.778,-16.51,6.65],[-99.87,-9.006,5.887],44.98],
   [54.91,[-97.48,-15.51,6.316],[-99.52,-9.292,5.641],43.677],
   [55.684,[-93.707,-18.69,7.579],[-99.62,-8.759,6.417],46.6],
   [57,[-89.328,-19.128,8.0],[-99.21,-9.41,7.014],49.17]
 ]
 const coast=dolly(coastKeys)
 const letters=dolly([...DATA.tour.controls.arch.slice(0,9),
    [.928,[2.612,-87.791,-2.55],[.621,-85.791,-2.765],62.21],
    [.969,[1.673,-86.317,-2.572],[.552,-85.775,-2.807],56.8],
    [.992,[1.498,-86.055,-2.683],[.561,-85.75,-2.842],49.82],
    [1.018,[1.156,-85.952,-2.777],[.71,-85.493,-3.074],43.86],
    [1.06,[1.135,-85.881,-2.889],[.763,-85.538,-3.16],46.92]
 ])
 const recital=dolly([
    [76.61,[81.47,-72.681,4.339],[98.247,-60.26,2.45],32.1],
    [77.6,[87.913,-69.13,4.043],[98.32,-59.88,2.67],35.78],
    [78.44,[94.649,-64.842,3.959],[97.854,-59.788,3.312],41.4],
    [79.19,[97.038,-61.481,3.888],[97.46,-59.866,3.535],43.26],
    [79.748,[97.432,-61.107,3.792],[97.402,-59.866,3.554],41.76],
    [80.287,[97.277,-61.983,3.753],[97.59,-59.94,3.414],44.4],
    [81.08,[94.79,-68.526,4.18],[98.22,-60.244,2.686],39.364],
    [81.966,[91.199,-77.134,5.276],[98.377,-60.219,2.624],32.85],
    [82.926,[93.195,-90.644,8.575],[96.74,-57.056,3.727],35.96],
    [84.17,[99.25,-116.336,23.414],[58.44,-30.221,13.813],38.647],
    [85.76,[104.7,-159.58,56.18],[6.84,-8.768,31.215],40.633],
    [87.645,[96.3,-203.321,92.7],[.2,-15.26,28.181],38.86],
    [89.67,[91.126,-219.633,105.79],[0,-17.946,27.021],38.03],
    [90,...CAMS[0].slice(1,4)],[90.5,...CAMS[0].slice(1,4)]
 ])
 function frame(n,t,L){
   const full=L===90
   let u=full?t:n===1?(18.18/14)*t:n===5?34.22+(t-14)*(7.78/8):t<28.176?42+(t-22)*(4.29/6.176):46.29+(t-28.176)*10.71/8.824
   let h=mix(2.4,.8,filmEase(9.,13.86,u))
   if(u>31)h=mix(.8,2.4,filmEase(31.1,40.13,u))
   let inside=(u>=19.44&&u<=21.974)||(u>=24.46&&u<=27.1)||(u>=29.754&&u<=30.992)||(u>=35.06&&u<=37.13)||(u>=39.28&&u<=42.29&&n!==7)||(n===7&&u>46.047&&u<48.864)
   let shotId=u<6?149:u<9?148:u<12.45?14:u<17?4:u<22.3?49:u<27.7?61:u<31.8?66:n!==7?u<38.6?31:153:u<44.69?106:u<46.1?72:u<48.68?158:u<49.18?72:69
   const pose=n===7?coast(u):route(u)
   return {u,inside,h,shotId,pose}
 }
 function focus(cast,eye,front){
   const t=cast.act.time,s=(a,b)=>filmEase(a,b,t)
   const site=p=>max(.203,front[0]*(p[0]-eye[0])+front[1]*(p[1]-eye[1])+front[2]*(p[2]-eye[2]))
   const see=(id,part='head',at=[0,-.052,1.55])=>site(cast.actorPoint(id,part,at))
   if(t<5.82){
     const face=see('redscarf')
     const two=mix(see('pc_barista'),face,.54)
     const target=mix(see('redscarf','item',[0,0,.024]),mix(two,face,s(1.75,2.678)),s(.827,1.736))
     return [target,(10.7-6.1*s(.51,1.653))*(1.-s(3.7,5.82))]
   }
   if(t<12.42)return [site([-4.64,-32.,19.26]),3.92*s(9.275,10.53)*(1.-s(11.529,12.337))]
   if(t<16.01)return [site([-7.228,-43.314,4.586]),3.552*s(12.923,14.148)*(1.-s(15.127,16.01))]
   for(const [on,hold,release,out,p,k] of [
     [18.36,19.75,20.96,21.982,[-21.426,-24.,4.45],5.73],
     [24.126,25.04,26.358,27.281,[-46.899,-19.052,4.548],5.319],
     [28.954,29.538,30.147,31.489,[-45.851,.912,4.48],4.453],
     [34.65,35.817,36.528,37.16,[-6.069,-13.8,59.239],5.87],
     [39.257,39.924,40.669,41.49,[.44,11.963,75.423],4.884],
     [46.195,46.748,47.556,48.37,[-104.89,36.285,60.911],5.376],
     [75.01,75.88,77.16,77.42,[.682,-85.567,-3.003],4.54],
     [78.28,79.082,80.27,81.301,[97.374,-59.897,3.521],5.067]
   ])if(t>on&&t<out&&hypot(...sub(eye,p))<9)return [site(p),k*s(on,hold)*(1.-s(release,out))]
   return [1,0]
 }
 return {frame,route,quay,ateliers,focus,coast,coastKeys,letters,recital}
})()


async function castCompany(gl,program,many,sceneVAO){
 const data=DATA.cast
 if(!data)return null
 const inflate=async bytes=>new Response(new Blob([atlasBytes(bytes)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
 const [geom,baked]=await Promise.all([inflate(data.geo),inflate(data.clips)])
 const geo=new Uint8Array(geom),poses=new Int16Array(baked)
 const N=data.bones.length,people=data.actors,O=N*12,stride=O+4
 const buf=new ArrayBuffer(data.total*48),view=new Uint8Array(buf),shorts=new Uint16Array(buf)
 let offset=0
 const flash=new Map()
 for(const [i,a] of people.entries()){
   const [base,n]=a.mesh
   a.first=offset/16
   a.size=n*3
   for(let j=0;j<n;j++){
     const q=(base+j)*32,b=geo[q+31]
     for(let k=0;k<3;k++,offset+=16){
       const o=q+6*k,r=q+22+3*k
       for(let s=0;s<6;s++)view[offset+s]=geo[o+s]
       for(let s=0;s<4;s++)view[offset+6+s]=geo[q+18+s]
       for(let s=0;s<3;s++)view[offset+10+s]=geo[r+s]
       view[offset+13]=b
       shorts[(offset+14)>>1]=i
     }
   }
   a.pt=[...a.pos];a.row=i*stride
   a.limit=a.action==='en_keys'?O:12*(1+data.bones.indexOf('loop'))
   flash.set(a.id,a)
 }
 if(offset!==buf.byteLength)throw Error('人物几何长度不一致')
 const vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 const vbo=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW)
 gl.vertexAttribPointer(0,3,gl.SHORT,false,16,0)
 gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,6)
 gl.vertexAttribPointer(2,3,gl.BYTE,true,16,10)
 gl.vertexAttribIPointer(3,1,gl.UNSIGNED_BYTE,16,13)
 gl.vertexAttribIPointer(4,1,gl.UNSIGNED_SHORT,16,14)
 for(let i=0;i<5;i++)gl.enableVertexAttribArray(i)
 gl.bindVertexArray(sceneVAO)
 const palette=new Float32Array(people.length*stride)
 const atlas=gl.createTexture()
 function bind(){
   gl.activeTexture(gl.TEXTURE12)
   gl.bindTexture(gl.TEXTURE_2D,atlas)
 }
 bind()
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,N*3+1,people.length)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 gl.activeTexture(gl.TEXTURE0)
 const vert=uniforms+`
 layout(location=0) in vec3 point;
 layout(location=1) in vec4 rigColour;
 layout(location=2) in vec3 basis;
 layout(location=3) in uint bone;
 layout(location=4) in uint row;
 uniform highp sampler2D joints;
 uniform float units;
 out vec3 p;
 out vec3 nm,rest;
 flat out vec4 ink;
 void main(){
   ivec2 b=ivec2(3*int(bone),int(row));
   mat3x4 m=mat3x4(texelFetch(joints,b,0),texelFetch(joints,b+ivec2(1,0),0),texelFetch(joints,b+ivec2(2,0),0));
   p=vec4(point*units,1.)*m;
   nm=vec4(basis,0.)*m;
   ink=rigColour;rest=point*units;
   if(bone==3u&&rigColour.a<.9)ink.a=5./255.;
   if(mode==3){gl_Position=vec4(portraitSpace(p),1.);return;}
   if(mode==1)gl_Position=vec4(shadeCoord(p),1.);
   else gl_Position=view(mode==2?vec3(p.xy,2.*sea-p.z):p);
 }`
 const colour=uniforms+`
 in vec3 p,nm,rest;
 flat in vec4 ink;
 uniform highp sampler2DShadow shadowMap;
 uniform vec3 showLamp[2];
 out vec4 frag;
 float occlude(vec3 n){
    vec3 s=shadeCoord(p+.057*n)*.5+.5;
    if(any(lessThan(s,vec3(.001)))||any(greaterThan(s,vec3(.999))))return 1.;
    s.z-=.00013;
    vec2 d=vec2(.462)/vec2(textureSize(shadowMap,0));
    return .25*(texture(shadowMap,s+vec3(d,0.))+texture(shadowMap,s+vec3(-d,0.))+texture(shadowMap,s+vec3(d.x,-d.y,0.))+texture(shadowMap,s+vec3(-d.x,d.y,0.)));
 }
 void main(){
    if(mode==2&&p.z<sea)discard;
    vec3 target=mode==2?vec3(eye.xy,2.*sea-eye.z):eye;
    vec3 v=normalize(target-p);
    vec3 face=cross(dFdx(p),dFdy(p));
    vec3 n=dot(nm,nm)<.01?normalize(face):normalize(nm);
    if(dot(n,v)<0.)n=-n;
    int k=int(ink.a*255.+.5);
    bool skin=k==1;
    float wel=.5+.5*n.z;
    float dst=length(target-p);
    float seeing=occlude(n);
    float edge=pow(1.-clamp(dot(n,v),0.,1.),2.6);
    float daylight=clamp(dot(n,sun)*.81+.208,0.,1.);
    vec3 ambient=scriptedLight>.5?skyKey[5]:mix(vec3(.262,.326,.403),vec3(.072,.108,.171),dusk);
    vec3 direct=scriptedLight>.5?skyKey[6]:mix(vec3(1.23,.957,.683),vec3(.286,.228,.216),dusk);
    float airy=scriptedLight>.5?skyKey[9].x:dusk;
    bool room=covered(p)||(p.z>73.8&&p.z<82.5&&length(p.xy-vec2(0,12))<6.)||
            (length(p.xy-vec2(-105.,33.8))<5.7&&p.z>59.);
    vec3 light=ambient*(.73+.682*wel)+mix(vec3(.166,.117,.079),vec3(.039,.044,.061),dusk)*(1.1-.4*wel);
    light+=direct*seeing*daylight*(1.-.79*rain)*.935;
    float faceFill=(skin?.166:k==2?.123:.043);
    light+=vec3(1.,.778,.554)*faceFill*(.45+dot(v,n)*.38)*(1.-dusk*.507);
    if(room){
       vec3 task=normalize(vec3(.56,-.42,.7));
       if(p.x< -41.)task=normalize(vec3(.85,.13,.54));
       if(p.z>57.&&p.x> -36.)task=normalize(vec3(-.19,-.51,.84));
       float fill=max(-.45,dot(n,task));
       vec3 warm=vec3(.98,.623,.327)*(.29+.363*fill);
       light+=warm*(.98+.433*airy)+vec3(.034,.055,.09);
       light+=vec3(.151,.089,.047)*edge;
    }else{
       light+=vec3(1.,.658,.355)*(.109+.15*wel)*airy;
       if(p.y< -121.&&p.y> -128.&&p.x< -9.2&&p.x> -15.4)light+=vec3(.061,.044,.021);
       if(p.y< -41.&&p.y> -46.&&p.x< -4.&&p.x> -9.)light+=vec3(.13,.075,.031);
    }
    if(p.x< -91.&&p.x> -109.&&p.y< -4.7&&p.y> -18.){
       light+=vec3(.069,.083,.124)*(.57+.39*wel);
       for(int i=0;i<2;i++){
         vec3 q=showLamp[i]-p;
         float d=dot(q,q)+.026;
         float k=max(.0,dot(n,q*inversesqrt(d)));
         light+=vec3(.96,.53,.225)*(.72*k+.21)/(1.+5.94*d);
       }
    }
    if(p.z<.0&&p.y< -85.&&p.y> -90.)light+=vec3(.22,.137,.073)*(.57+.41*dot(n,normalize(vec3(-1.,-.23,.72))));
    if(p.x>96.&&p.x<100.&&p.y> -62.&&p.y< -58.)light+=vec3(.138,.086,.041)*(1.+dot(n,normalize(vec3(.22,-.26,.76))));
    vec3 lantern=p-workLamp.xyz;
    bool atGlass=abs(lantern.x)<1.66&&abs(lantern.y)<1.66&&abs(lantern.z)<1.4&&workLamp.w>=0.&&(p.x< -44.||p.x>104.);
    if(atGlass)light+=wickLight(p,n)*(skin?2.57:1.52);
    if(p.x>104.&&p.x<112.&&p.y>8.&&p.y<14.&&p.z<5.){
       light+=vec3(.056,.092,.156)*(.58+wel);
       light+=flareLight(n)*(.764+2.14*edge);
    }
    float trace=portraitShade(p,n);
    float m=portraitPivot.w*(1.-smoothstep(3.1,4.05,length(p-portraitPivot.xyz)));
    float key=m*clamp(dot(n,portraitL),0.,1.);
    light*=1.-vec3(.46,.435,.36)*trace;
    light+=vec3(.19,.124,.079)*key*(1.-trace);
    light+=vec3(.021,.044,.085)*m*edge;

    vec3 windowL=normalize(vec3(-.34,-.81,.55));
    if(p.x< -40.)windowL=normalize(p.z>55.?vec3(.03,-.87,.51):p.y< -9.?vec3(-.937,.13,.32):vec3(.526,.793,.37));
    float window=clamp(dot(n,windowL)+.14,0.,1.);
    float form=clamp(.5+.5*dot(n,portraitL),0.,1.);
    float theatre=m*(room?1.:.68);
    light*=1.-theatre*vec3(.185,.167,.134)*(1.-.5*key);
    light+=theatre*vec3(.121,.214,.315)*window*(.53+.57*edge)*(1.-.25*trace);
    light+=theatre*vec3(.198,.123,.052)*key*(1.-trace);
    vec3 rgb=ink.rgb*sqrt(max(vec3(.008),light));
    rgb+=edge*(.085+.25*seeing)*direct*smoothstep(-.41,.64,dot(n,sun));
    rgb+=vec3(.015,.019,.024);
    if(k==0&&m>.02){

       vec2 uv=vec2(rest.x+.731*rest.y,rest.z-.193*rest.x+.47*rest.y);
       vec2 span=fwidth(uv);
       vec2 a=uv*vec2(1943.,1492.);
       float weave=sin(a.x)*sin(a.y)+.37*sin(1.57*a.y+.42*a.x);
       float fade=m*(1.-smoothstep(.00055,.00278,max(span.x,span.y)));
       rgb*=1.+weave*.047*fade;
       rgb+=vec3(.033,.027,.024)*pow(1.-max(dot(v,n),.0),2.44)*key;
    }
    if(k==2){
       rgb=mix(rgb,ink.rgb*vec3(.977,.95,.948),.544);
       float gloss=pow(max(0.,dot(n,normalize(portraitL+v))),77.);
       rgb+=m*vec3(.24,.215,.188)*gloss;
    }
    if(k==5){

       vec3 halfKey=normalize(portraitL+v);
       float band=pow(max(0.,dot(n,halfKey)),14.);
       float shine=pow(max(0.,dot(n,normalize(windowL+v))),28.);
       float angle=atan(rest.x,.014-rest.y)+.773*(rest.z-1.45);
       float strand=.8+.13*sin(133.*angle)+.07*sin(239.*angle+1.571);
       rgb+=m*strand*(vec3(.172,.114,.067)*band+vec3(.12,.15,.196)*shine)*(1.-trace*.52);
       rgb+=m*edge*(.027+.085*window)*vec3(.96,.746,.47);
    }
    if(k==255)rgb=ink.rgb*vec3(1.59,1.46,1.23);
    if(atGlass&&dot(lantern,lantern)<.0192&&ink.g>ink.r*1.025&&ink.b>ink.r*1.03){

       vec3 ray=normalize(lantern);
       float core=pow(max(.0,dot(ray,v)),3.76);
       float fall=exp(-85.*lantern.z*lantern.z);
       float facing=pow(max(.0,dot(ray,v)),.588);
       vec3 tracer=reflect(-v,normalize(mix(n,ray,.61)));
       float line=pow(max(.0,1.-abs(tracer.x-.31*tracer.z+.48)),47.)*max(.0,tracer.z);
       vec3 trans=vec3(.833,.955,.856)*facing*.446+vec3(1.55,.774,.198)*core;
       rgb*=k==255?.42:.709;
       rgb+=vec3(.446,.63,.668)*line+trans*fall*workLamp.w;
    }
    if(k==3||k==4)rgb+=pow(max(0.,dot(n,normalize(v+sun))),k==4?17.:45.)*(k==4?.055:.20)*direct*seeing;
    if(k==3&&m>.02){
       vec3 beam=normalize(portraitL+v);
       float fleck=pow(max(0.,dot(n,beam)),64.);
       float broad=pow(max(0.,dot(n,beam)),13.);
       rgb+=m*(1.-trace)*vec3(1.,.903,.72)*(.246*fleck+.029*broad);
    }
    if(skin){
       rgb+=vec3(.039,.004,.002)*(1.-seeing);

       float l=dot(rgb,vec3(.35,.52,.13));
       float shoulder=smoothstep(.58,1.176,l);
       rgb*=mix(vec3(1.01,.989,.985),vec3(.782,.728,.704),shoulder);
       rgb=mix(rgb,ink.rgb*vec3(.90,.863,.84),.062);
       if(theatre>.002){
          vec2 uv=(vec2(abs(rest.x),rest.z)-vec2(.056,1.523))/vec2(.026,.017);
          float cheek=exp(-dot(uv,uv))*smoothstep(.035,.063,-rest.y);
          vec2 pock=(vec2(abs(rest.x),rest.z)-vec2(.037,1.563))/vec2(.022,.014);
          float socket=exp(-dot(pock,pock))*smoothstep(.064,.078,-rest.y);
          float fres=pow(1.-max(0.,dot(n,v)),1.77);
          vec3 lobe=normalize(v+portraitL);
          float soft=pow(max(0.,dot(n,lobe)),25.);
          rgb*=1.-.086*theatre*socket;
          rgb+=theatre*(vec3(.038,-.022,-.019)*cheek+vec3(.041,.012,.004)*(fres+.383*(1.-form))+
                vec3(.078,.054,.037)*soft*(1.-.82*trace));
       }
    }
    rgb=mix(rgb,fogcolor(),min(.52,1.-exp(-.00144*max(0.,dst-22.))));
    frag=vec4(preserve(rgb),1.);
 }`
 const players=program(vert,colour),shadow=program(vert,'#version 300 es\nprecision highp float;void main(){}')
 const contacts=program(uniforms+`
 uniform highp sampler2D joints;
 out vec2 pos;
 out float alpha;
 void main(){
    int shoe=gl_InstanceID%2,id=gl_InstanceID/2;
    vec3 axis=vec3(texelFetch(joints,ivec2(0,id),0).x,texelFetch(joints,ivec2(1,id),0).x,texelFetch(joints,ivec2(2,id),0).x);
    vec2 quad[6]=vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(1.,1.),vec2(-1.,-1.),vec2(1.,1.),vec2(-1.,1.));
    vec4 center=texelFetch(joints,ivec2(textureSize(joints,0).x-1,id),0);
    pos=quad[gl_VertexID];
    if(center.w<0.){
      int bone=shoe==0?${3*data.bones.indexOf('footR')}:${3*data.bones.indexOf('footL')};
      vec4 sole=vec4((shoe==0?-.097:.097)+.122*pos.x,-.06+.211*pos.y,.007,1.);
      vec3 p=vec3(dot(sole,texelFetch(joints,ivec2(bone,id),0)),
                  dot(sole,texelFetch(joints,ivec2(bone+1,id),0)),
                  dot(sole,texelFetch(joints,ivec2(bone+2,id),0)));
      gl_Position=view(p);alpha=1.23*(shoe==0?center.x:center.y);
    }else{
      vec3 p=center.xyz+vec3((pos.x*axis.xy+pos.y*axis.yx*vec2(-1.,1.))*.53,.009);
      gl_Position=shoe==0?view(p):vec4(2.,2.,2.,1.);alpha=center.w;
    }
 }`,`#version 300 es
 precision highp float;
 in vec2 pos;in float alpha;
 out vec4 frag;
 void main(){
    float d=dot(pos,pos);
    frag=vec4(.038,.026,.042,alpha*.409*(1.-smoothstep(.0,1.,d))*exp(-2.66*d));
 }`)

 const mist=program(uniforms+`
 uniform vec3 origin;
 uniform vec4 tempo;
 out vec2 loc;out vec2 curls;out float strength;
 float noise1(float p){return fract(sin(p*87.731+31.)*4567.367);}
 void main(){
   float flight=float(gl_VertexID/6),seed=noise1(flight);
   float u=fract(tempo.x*tempo.y+flight*.054+.021*seed);
   float theta=flight*1.72+tempo.x*.837;
   vec2 q[6]=vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(1.,1.),vec2(-1.,-1.),vec2(1.,1.),vec2(-1.,1.));
   loc=q[gl_VertexID%6];curls=vec2(tempo.x*.62+theta,seed+u*5.);
   strength=tempo.w*smoothstep(0.,.146,u)*(1.-smoothstep(.24,.997,u))*(.65+.39*seed);
   vec2 fade=.021*vec2(sin(theta),cos(2.19*theta))+.031*u*vec2(sin(5.4*u+tempo.x*3.05),cos(6.1*u-tempo.x*2.67));
   float r=.015+.042*pow(u,.76);
   vec3 pos=origin+tempo.z*(vec3(fade+vec2(-.062,.011)*u*u,.013+u*.239)+rt*loc.x*r+up*loc.y*(.025+r*.89));
   gl_Position=view(pos);
 }`,`#version 300 es
 precision highp float;
 in vec2 loc;in vec2 curls;in float strength;
 out vec4 frag;
 void main(){
   vec2 v=loc;
   v.x+=.126*sin(curls.x+v.y*4.7)+.112*cos(v.y*3.7+curls.y);
   float k=pow(max(0.,1.-dot(v,v)),2.3);
   frag=vec4(.948,.923,.856,strength*k);
 }`)
 function wisps(use,eye){
   let bound=false
   function run(x,y,z,s,f,amount){
     if(hypot(eye[0]-x,eye[1]-y,eye[2]-z)>6.92)return
     if(!bound){
      use(mist,0);gl.enable(gl.BLEND);gl.depthMask(false)
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);bound=true
     }
     gl.uniform3f(mist.loc.origin,x,y,z)
     gl.uniform4f(mist.loc.tempo,act.time,f,s,amount)
     gl.drawArrays(gl.TRIANGLES,0,18*6);act.calls++;act.triangles+=36
   }
   if(!flash.get('redscarf').veiled)run(...actorPoint('redscarf','item',[0,0,.064]),1,.595,.233)
   run(...actorPoint('cr_boulanger','handL',[-.023,-.182301,.765]),1.29,.53,.098)
   run(-104.873,36.399,60.706,.896,.523,.127)
   if(bound){gl.disable(gl.BLEND);gl.depthMask(true)}
 }
 const ranges=new Int32Array(people.length),counts=new Int32Array(people.length)
 const act={calls:0,triangles:0,visible:0}
 function actorPoint(id,bone,p){
   const a=flash.get(id)
   if(!a)return [0,0,-35]
   const base=a.row+data.bones.indexOf(bone)*12
   return [0,4,8].map(r=>palette[base+r]*p[0]+palette[base+r+1]*p[1]+palette[base+r+2]*p[2]+palette[base+r+3])
 }
 function update(t,s,level,railSecond=0,dusk=false){
  const duet=!festival.film&&act.duet
  act.time=duet?duet.clock:t;act.calls=act.triangles=act.visible=0
  const coach=matrix({move:'tram'},s,level,t)
  act.coach=coach
  for(let k=0;k<people.length;k++){
   const a=people[k]
   const [base,count,rate]=a.motion
   let u=(festival.film&&screening.duration===110&&a.room?director.actorTime(a,t):t)+a.phase
   if(duet&&a.room&&duet.actions.includes(a.action))u=duet.clock+a.phase
   if(a.railCue){
     const [i,event,offset]=a.railCue
     const table=dusk?rail.evening:rail.trips,L=table.at(-1).end
     const v=((railSecond-table[i][event]+offset)%L+L)%L
     u=v<8?v:8+((v-8)*a.waitTurns*8/(L-8))%8
   }
   const rider=a.rider!=null?travellers.state(a.rider,railSecond,dusk,coach):null
   let [x,y,z]=a.pos,phi=a.yaw
   if(rider){u=rider.u;x=rider.x;y=rider.y;z=rider.z;phi=rider.yaw}
   a.at=u
   if(a.keys){
     const m=a.keys.length,tr=((u*24)%m+m)%m,i=Math.floor(tr),d=tr-i,aa=a.keys[i],b=a.keys[(i+1)%m]
     x=mix(aa[0],b[0],d);y=mix(aa[1],b[1],d);z=mix(aa[2],b[2],d)
     phi=aa[3]+d*(b[3]-aa[3]-360*Math.round((b[3]-aa[3])/360))
   }
   const h=sin(phi*rad)*a.scale,j=cos(phi*rad)*a.scale
   let ax=j,ay=-h,az=0,bx=h,by=j,bz=0,cx=0,cy=0,cz=a.scale
   if(a.tram||rider?.m){
     const m=rider?rider.m:coach
     ax=m[0]*j+m[4]*h;ay=m[4]*j-m[0]*h;az=m[8]*a.scale
     bx=m[1]*j+m[5]*h;by=m[5]*j-m[1]*h;bz=m[9]*a.scale
     cx=m[2]*j+m[6]*h;cy=m[6]*j-m[2]*h;cz=m[10]*a.scale
     const r=x,v=y
     x=m[12]+m[0]*r+m[4]*v+m[8]*z
     y=m[13]+m[1]*r+m[5]*v+m[9]*z
     z=m[14]+m[2]*r+m[6]*v+m[10]*z
   }
   a.veiled=rider?rider.hidden:a.lowtide?level>=-3.84:a.id==='redscarf'&&level< -3.84
   a.pt[0]=x;a.pt[1]=y;a.pt[2]=z+(a.role==='gull'?0:.89*a.scale)
   const f=((u*rate)%count+count)%count,b=Math.floor(f),v=(f-b)/8192,w=1./8192-v
   const p0=base+O*b,p1=base+O*((b+1)%count)
   const o=a.row
   for(let r=0;r<a.limit;r+=12)for(let n=0;n<4;n++){
     const i=p0+r+n,l=p1+r+n,m=o+r+n
     const X=w*poses[i]+v*poses[l],Y=w*poses[i+4]+v*poses[l+4],Z=w*poses[i+8]+v*poses[l+8]
     palette[m]=ax*X+ay*Y+az*Z+(n===3?x:0)
     palette[m+4]=bx*X+by*Y+bz*Z+(n===3?y:0)
     palette[m+8]=cx*X+cy*Y+cz*Z+(n===3?z:0)
   }
   const end=o+O
   palette[end]=x;palette[end+1]=y;palette[end+2]=z
   if(rider&&!a.veiled){
     palette[end]=rider.right;palette[end+1]=rider.left;palette[end+3]=-1.
     continue
   }
   palette[end+3]=a.veiled||a.tram||a.role==='gull'||a.action==='cr_ink'||a.action==='mc_page'||a.action==='en_keys'?0.:1.
  }
  function lantern(id){
    const glass=flash.get(id)
    if(!glass?.wick)return null
    const w=glass.wick,u=(glass.at*24%w.length+w.length)%w.length,j=Math.floor(u)
    return [...actorPoint(id,'loop',[0,0,0]),mix(w[j],w[(j+1)%w.length],u-j)]
  }
  act.lamp=lantern('cr_glassworker')
  act.portable=lantern('cw_parent')
  bind()
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N*3+1,people.length,gl.RGBA,gl.FLOAT,palette)
  gl.activeTexture(gl.TEXTURE0)
 }

 const sets=[
  [[-12.62,-123.18,4.68],[-.71,-.217,.66],6.85],
  [[-7.12,-43.377,4.41],[.72,-.41,.62],7.33],
  [[-21.466,-24.05,4.46],[.83,-.18,.52],6.31],
  [[-47.103,-18.975,4.49],[.703,.43,.615],5.78],
  [[-45.994,.886,4.475],[.88,-.32,.596],6.01],
  [[-6.119,-13.87,59.16],[.83,-.47,.49],6.23],
  [[.472,11.937,75.38],[-.59,.341,.63],7.14],
  [[-104.916,36.379,61.07],[-.65,.32,.67],6.49],
  [[-99.717,-9.66,5.07],[-.61,-.39,.66],13.9],
  [[108.431,10.857,3.63],[-.34,.757,.61],5.63],
  [[.54,-85.769,-2.862],[-.48,-.69,.57],6.28],
  [[97.349,-59.823,3.54],[.67,-.31,.55],8.25],
  [[47.516,-9.408,28.71],[.171,-.886,.425],5.59],
  [[81.994,-7.51,42.778],[-.66,.214,.717],5.247],
  [[12.162,-26.6,17.913],[.83,.45,.39],4.59]
 ]
 function portrait(eye,sun,water){
    function closeUp(center,key,weight=1.){
       const l=unit(key),x=unit(cross(l,[0,0,1])),y=cross(l,x)
       return {x,y,l,c:[...center,weight]}
    }

    const m=act.coach
    if(festival.film&&screening.duration===164){
       const t=festival.local,look=journeyFilm.pose(t)
       const center=lerp(eye,look[1],.67)
       const car=(t<8?travellers.trainAt(3):m)
       const dir=[0,1,2].map(i=>.382*car[i]+.718*car[i+4]+.685*car[i+8])
       const outside=lerp([.676,-.429,.676],[.59,.502,.57],filmEase(116.,126.,t))
       const light=lerp(dir,outside,filmEase(100.83,105.802,t))
       return closeUp(center,light,.861)
    }
    if(!festival.film&&m){
       const center=[m[12],m[13],m[14]+1.66]
       const distance=norm(sub(eye,center))
       if(distance<6.6){
         const dir=[0,1,2].map(i=>.382*m[i]+.718*m[i+4]+.685*m[i+8])
         return closeUp(lerp(center,eye,.562),dir,.816*clamp((6.6-distance)*.56,0,1))
       }
    }
    for(const [center,key,radius] of sets){
       const d=norm(sub(eye,center))
       if(d>radius||center[2]<0&&water>=-3.84)continue
       const l=unit(key),x=unit(cross(l,[0,0,1])),y=cross(l,x)
       const strength=clamp((radius-d)/(radius*.398),0,1)
       return {x,y,l,c:[...center,strength*strength*(3.-2.*strength)]}
    }
    return null
 }
 function draw(use,mode,eye,front,right,up,f,aspect,water){
   let n=0
   const fy=1/f,fx=aspect/f,sy=hypot(1,fy),sx=hypot(1,fx)
   for(const a of people){
     if(a.veiled)continue
     const p=a.pt
     const x=p[0]-eye[0],y=p[1]-eye[1],z=(mode===2?2*water-p[2]:p[2])-eye[2]
     const dist=x*x+y*y+z*z
     const radius=1.495*a.scale
     if(mode!==1&&mode!==3){
       const dot=d=>d[0]*x+d[1]*y+d[2]*z
       const Z=dot(front)
       if(Z< -radius||abs(dot(right))>Z*fx+sx*radius||abs(dot(up))>Z*fy+sy*radius)continue
       if(mode===2&&p[2]+radius<water)continue
     }
     if(a.room&&dist>1700||dist>(mode===3?390:mode===1?2500:mode===2?4400:17956))continue
     if(mode===0)act.visible++
     if(n&&ranges[n-1]+counts[n-1]===a.first)counts[n-1]+=a.size
     else{ranges[n]=a.first;counts[n]=a.size;n++}
     act.triangles+=a.size/3
   }
   if(!n)return
   gl.bindVertexArray(vao)
   if(!mode){
     use(contacts,mode)
     gl.uniform1i(contacts.loc.joints,12)
     gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
     gl.drawArraysInstanced(gl.TRIANGLES,0,6,people.length*2)
     gl.disable(gl.BLEND);gl.depthMask(true)
     act.calls++;act.triangles+=4*people.length
   }
   const p=mode===1||mode===3?shadow:players
   use(p,mode);gl.uniform1i(p.loc.joints,12);gl.uniform1f(p.loc.units,data.pitch)
   if(mode!==1&&mode!==3){
     gl.uniform3fv(p.loc['showLamp[0]'],[...actorPoint('st_light','item',[0,0,.428]),...actorPoint('st_moon','item',[0,0,.428])])
   }
   if(many){
     many.multiDrawArraysWEBGL(gl.TRIANGLES,ranges,0,counts,0,n)
     act.calls++
   }else{
     for(let i=0;i<n;i++)gl.drawArrays(gl.TRIANGLES,ranges[i],counts[i])
     act.calls+=n
   }
   gl.bindVertexArray(sceneVAO)
   if(!mode)wisps(use,eye)
 }
 return {act,update,draw,portrait,actorPoint,people}
}

const tideLine=(()=>{
 const chase=182,roof=183,stop6=178,stop7=179,hub=181
 const names=['港口','柠檬','钟亭','海雾','南门','风铃渡','星潮仪']
 const modes=DATA.lite?[chase,roof,9]:[chase,roof,17,9]
 const activeCam=k=>k>=177&&k<=187||k===17||k===9
 const onBoard=k=>k===chase||k===roof||k===17||k===187
 const timetable=()=>dusk?rail.evening:rail.trips
 const routeKey=(name)=>tr.findIndex(r=>r.connect===name)
 const stops=rail.stations
 const heightAt=z=>37-(z-16.5)*.785
 const left=10,end=281,X=s=>left+(end-left)*s/rail.length
 let current=-2,ready=false,modeOverride=false,watch=-1,windowSeat=false
 const available=()=>!DATA.lite&&DATA.doorways?.length===stops.length
 function atStop(){return watch>=0&&id===chase&&track<0&&!screening.active&&!detached}

 const windows=[
   [[.417,-.952,2.11],[.222,-2.704,1.41],49.4],
   [[-.429,-1.018,2.044],[-.452,-2.754,1.266],49.7],
   [[.386,-.974,2.138],[.594,-2.581,1.312],52.8],
   [[.377,.981,2.062],[.073,2.653,1.497],48.6],
   [[.391,.954,2.1],[.284,2.763,1.327],50.1],
   [[1.282,.963,2.061],[1.242,2.551,1.425],48.2],
   [[.462,-.988,2.061],[.877,-2.987,1.376],48.1]
 ]
 function throughGlass(j,s){
   const [p,a,d]=windows[j],m=matrix({move:'tram'},s,level)
   const place=([x,y,z])=>[0,1,2].map(i=>m[12+i]+x*m[i]+y*m[4+i]+z*m[8+i])
   const aspect=max(.47,atlas.clientWidth/max(1,atlas.clientHeight))
   const fov=min(94.,2*Math.atan(tan(.5*d*rad)*max(1,1.169/aspect))/rad)
   return [place(p),place(a),fov]
 }
 function center(){seatLook=[0,0,1];invalidate()}
 function platformPose(j){
   const [from,to,degrees]=DATA.doorways[j],m=travellers.trainAt(j)
   const point=([x,y,z])=>[0,1,2].map(i=>m[12+i]+x*m[i]+y*m[4+i]+z*m[8+i])
   const ratio=max(.47,atlas.clientWidth/max(1,atlas.clientHeight))
   const angle=min(111.,2*Math.atan(tan(.5*degrees*rad)*max(1,1.495/ratio))/rad)

   const raw=sec-timetable()[j].start,t=raw-total()*Math.round(raw/total())
   const motion=filmEase(.61,4.28,t)*(1.-filmEase(6.275,9.31,t))
   const target=to.slice()
   target[0]-=motion*[.922,1.14,.287,1.154,.226,1.219,.552][j]
   target[2]+=motion*[.017,.089,.031,.115,.08,.108,.061][j]
   return [point(from),point(target),angle+motion*[3.2,3.5,1.1,2.94,1.04,3.46,1.63][j]]
 }
 function platform(j=null,stamp=null,peeking=atStop()&&windowSeat){
   if(!available()){board();return}
   const now=travel(sec,dusk)
   if(j===null)j=now.moving?now.leg.next:now.leg.station
   j=(j+stops.length)%stops.length
   newAngle(chase);watch=j;windowSeat=peeking
   const leg=timetable()[j]

   const t=leg.start+(stamp===null?-2.7:clamp(+stamp,-total(),total()))
   sec=(t%total()+total())%total();paused=stamp!==null||refreshWait();speed=1
   if(!holdLight&&(!solar.active||solar.preview))solar.set([12.91,16.34,11.3,10.751,15.3,19.44,14.117][j],false,true)
   current=-2;info()
 }
 function cueLink(){
   const delta=sec-timetable()[watch].start
   const offset=delta-Math.round(delta/total())*total()
   return (windowSeat?'#GOODBYE-':'#PLATFORM-')+(watch+1)+'-'+offset.toFixed(3)
 }
 function formatSpeed(u){return u.speed>.02?(u.speed*3.6).toFixed(1)+' km/h':'停靠 '+Math.max(1,Math.ceil(u.remain))+' 秒'}
 function ridePose(n,s){

   if(n===chase){
     const path=rail.chase,m=(s/rail.length)*(path.length-1),i=clamp(Math.floor(m),0,path.length-2),p=lerp(path[i],path[i+1],m-i)
     return [p.slice(0,3),p.slice(3,6),p[6]]
   }
   const m=matrix({move:'tram'},s,level)
   const place=(x,y,z)=>[0,1,2].map(i=>m[12+i]+x*m[i]+y*m[4+i]+z*m[8+i])
   if(n===187){
     const q=matrix({move:'tram'},rail.instrument,level)
     const local=p=>[0,4,8].map(i=>q[i]*(p[0]-q[12])+q[i+1]*(p[1]-q[13])+q[i+2]*(p[2]-q[14]))
     const [,a,b,angle]=CAMS[n]
     const aspect=atlas.clientWidth/max(1,atlas.clientHeight)
     return [place(...local(a)),place(...local(b)),min(104.,2*Math.atan(tan(angle*rad*.5)*max(1,1.432/max(aspect,.49)))/rad)]
   }
   const eye=place(-.223,-.181,4.482)
   const aim=add(sample(s+13.54),[0,0,3.422])
   return [eye,aim,68.]
 }
 function ride(k){
    const u=travel(sec,dusk),[eye,aim,fov]=atStop()?(windowSeat?throughGlass(watch,u.s):platformPose(watch)):ridePose(k,u.s)
    lookFromSeat(eye,aim,fov)
 }
 function resize(){
   if(id!==9)return
   const ratio=max(.32,atlas.clientWidth/max(1,atlas.clientHeight))
   const cam=CAMS[9]
   v.fov=2*Math.atan(tan(cam[3]*rad/2)*clamp(1.365/ratio,1,3.3))/rad
 }
 function aim(k,previous,oldSec,wasPaused){
   watch=-1;windowSeat=false
   if(modeOverride){
     sec=oldSec;paused=wasPaused
   }else if(k>=184&&k<=187){
     const st=timetable()[k===184?0:k===185?5:6]
     sec=st.start+(k>=186?.904:.059);paused=refreshWait();speed=1
   }else if(k>=177&&k<=183){
     const clock=[236.47,213.16,272.64,233.917,271.4,232.81,181.74][k-177]
     sec=clock+(dusk?10:0)
     paused=k<182||refreshWait()
   }
   if(k===9)resize()
 }
 function newAngle(k){
   const t=sec,p=paused
   modeOverride=true
   try{quitShow();district(3,false);camera(k)}
   finally{modeOverride=false}
   sec=t;paused=p
   if(k===9){way=true;labels=false;resize()}
   info()
 }
 function board(k=chase,time=null,fromPort=false){
   quitShow();district(3,false);camera(k)
   if(!holdLight&&(!solar.active||solar.preview))solar.set(13.55,false,true)
   if(time!==null){sec=clamp(Number(time),0,total()-.001);paused=true}
   else {sec=(fromPort?10.4:k===roof?181.74:232.81)+(dusk&&!fromPort?10:0);paused=refreshWait()}
   info()
 }

 function rejoin(t,held){
   sec=(t%total()+total())%total();paused=held;speed=1
   newAngle(chase)
 }
 function vignette(k,stamp=null){
   if(DATA.lite){board();return}
   quitShow();district(3,false);camera(k)
   if(stamp!==null){sec=clamp(stamp,0,total()-.001);paused=true}
   info()
 }
 function reverse(){
   const stop=timetable()[6],near=sec>=stop.start-1.8&&sec<stop.start+5.96
   if(id===186||id===187){
     const other=id===186?187:186
     if(near)newAngle(other)
     else vignette(other)
   }else vignette(186)
 }
 function screen(){
   if(!ready)return
   const open=activeCam(id)||region===3||way
   const panel=$('#timetable')
   if(open!==panel.classList.contains('travelOpen')){
     panel.classList.toggle('travelOpen',open)
     $(open?'#rideDock':'#rideBase').append(panel)
   }
   $('#board28').hidden=open
   $('#travel28').hidden=!open
   $('#transferLinks').hidden=!open||DATA.lite
   $('#railVignettes').hidden=!open||DATA.lite
   active('#railVignettes',id>=184?min(2,id-184):-1)
   $('#wavePost').textContent=id===186?'换到车厢':id===187?'换到站台':'隔窗挥手'
   $('#enterCable').hidden=track!==routeKey('cable')||DATA.lite
   $('#walkStation').hidden=!$('#enterCable').hidden
   const standing=atStop()
   $('#current').toggleAttribute('data-platform',standing)
   active('#railViews',standing?modes.length:modes.indexOf(id))
   $('#platformControls').hidden=!open||!standing
   if(standing){
     $('#nextPlatform').textContent='下一站　'+names[(watch+1)%stops.length]+' →'
     $('#seeFriends').textContent=windowSeat?'回站台':'看窗外'
     $('#seeFriends').setAttribute('aria-pressed',String(windowSeat))
     $('#spot').textContent=stops[watch].name+(windowSeat?' · 隔窗送别':' · 站台')
   }
   $('#railRoute').textContent=Math.round(rail.length)+' 米 · '+(dusk?'蓝暮':'环行')+' '+clock(total())
   if(track<0&&onBoard(id)){
     $('#kicker').textContent=standing?'28　/　站台 '+(watch+1)+' · 7':'28　/　潮风环线'
     $('#meta').textContent=skyLabel()+(standing?'　·　点站名看下一班车':'　·　拖动环视，双击回正')
   }
 }
 function advance(u){
   if(!ready||$('#travel28').hidden)return
   const p=sample(u.s)
   $('#profileTrain').setAttribute('cx',X(u.s).toFixed(2));$('#profileTrain').setAttribute('cy',heightAt(p[2]).toFixed(2))
   $('#altitude28').textContent='轨面 '+p[2].toFixed(1)+' m　·　'+formatSpeed(u)
   const pick=atStop()?watch:u.moving?u.leg.next:u.leg.station
   if(pick!==current){
     current=pick;active('#stopList',pick)
   }
   if(onBoard(id)&&track<0&&!atStop())$('#spot').textContent=CAMS[id][0]+'　·　'+u.name
 }
 function choose(j){
   if(atStop()){platform(j);return}
   if((!onBoard(id)&&id!==9)||id===187)newAngle(chase)
   const a=timetable(),q=a[j]
   sec=(q.start-2.356+total())%total();paused=refreshWait();info()
 }
 function connect(name){
   const ix=routeKey(name)
   if(DATA.lite||ix<0)return
   quitShow();walk(ix,!refreshWait())

   paused=false;speed=1
   if(name==='cable')festival.cableStamp=cableTime()
   info()
 }
 function cableTime(){return (58.-.01-(tr[track].total-meters)/1.067+58.)%58.}
 function sync(){
   festival.cableStamp=track>=0&&tr[track].connect==='cable'?cableTime():null
   if(track<0&&(onBoard(id)||id===178||id===185||id===9||id===179)){
     festival.cableStamp=DATA.lite?sec-timetable()[5].start-22.543:travellers.stamp(sec,dusk)
   }
 }
 function install(){
   if(!rail.closed)return
   ready=true
   const views=modes.map(n=>({9:'全线',17:'车厢',182:'伴飞',183:'车顶'})[n])
   if(available())views.push('站台')
   buttons('#railViews',views,i=>i===modes.length?platform():newAngle(modes[i]))
   if(available())$('#railViews').lastElementChild.title='到站台看上下车与送别'
   act('#seeFriends',()=>{windowSeat=!windowSeat;center();info()})
   act('#againPlatform',()=>platform(watch))
   act('#nextPlatform',()=>platform(watch+1))
   buttons('#stopList',names,choose)
   $$('#stopList button').forEach((b,i)=>{
     b.title='前往'+stops[i].name;b.setAttribute('aria-label',b.title)
   })
   let a='',b=''
   for(let i=0;i<rail.points.length;i+=8){
     const s=rail.length*i/(rail.points.length-1),p=X(s).toFixed(2)+' '+heightAt(rail.points[i][2]).toFixed(2)
     if(s<=rail.upLength)a+=(i?' L':'M')+p
     else b+=' L'+p
   }
   const mount=' '+X(rail.upLength)+' '+heightAt(54)
   a+=' L'+mount;b='M'+mount+b+' L'+end+' '+heightAt(16.5)
   $('#lineProfile').innerHTML='<path d="'+a+'" fill="none" stroke="#b47733" stroke-width="1.7"/><path d="'+b+'" fill="none" stroke="#36726e" stroke-width="1.7"/>'+
    stops.concat(stops[0]).map((s,j)=>'<circle cx="'+(j===7?end:X(s.s))+'" cy="'+heightAt(s.xyz[2])+'" r="2.47" fill="#fcf8ed" stroke="#386464" stroke-width="1.25"/>').join('')+
    '<circle id="profileTrain" r="4.28" fill="#dc8031" stroke="#fff3df" stroke-width="1.8"/>'
   act('#portPost',()=>vignette(184))
   act('#airPost',()=>vignette(185))
   act('#wavePost',reverse)
   act('#board28',()=>board())
   act('#depart28',()=>{board(chase,null,true);speed=1;info()})
   act('#walkStation',()=>connect('cable'))
   act('#enterCable',()=>{district(6,false);camera(75);festival.t=0.;festival.held=false;info()})
   act('#walkDial',()=>connect('dial'))
   atlas.addEventListener('dblclick',()=>{
     if(atStop())center()
     else if(onBoard(id)&&track<0)newAngle(id)
   })
 }
 return {install,screen,advance,board,rejoin,platform,platformPose,throughGlass,center,atStop,cueLink,vignette,aim,ride,resize,ridePose,connect,sync,choose,onBoard,modeChange:()=>modeOverride}
})()


function mailMatrix(name,s,sec,dusk){
 const X=-1.266,Y=2.160,Z=5.540,R=1.584,CAR=3.372,COUNTER=4.435,REST=3.982,HIGH=4.880
 const COUPLER=.430,HEAD=5.473,LINK=.907
 const table=dusk?rail.evening:rail.trips,period=table.at(-1).end
 const t=sec<0?(sec%period+period)%period:sec%period
 const elapsed=n=>{
  const q=table[n-1]
  return clamp((t-q.start)/(q.depart-q.start),0,1)
 }
 const station=(x,y,z,pitch=0,yaw=0)=>{
  const a=mount.frame
  const u=atan2(a[1],a[0])+yaw,c=cos(u),d=sin(u),b=cos(pitch),k=sin(pitch)
  const m=mat([c*b,d*b,-k],[-d,c,0],[c*k,d*k,b],
   [a[12]+a[0]*x+a[4]*y,a[13]+a[1]*x+a[5]*y,a[14]+z])
  if(parked)mount.fixed[name]=m
  return m
 }
 const car=()=>{
  const m=matrix({move:'tram'},s,0)
  for(let i=0;i<3;i++)m[12+i]+=m[i]*X+m[4+i]*(Y-R)+m[8+i]*CAR
  return m
 }
 const packet=name==='mailRed'||name==='mailBlue',red=name==='mailRed'
 let n,side,part
 if(packet){
  const port=elapsed(1),east=elapsed(6)
  if(port>=.31&&port<=.81)n=1
  else if(east>=.31&&east<=.81)n=6
  else{
   if(red!==(port>.81&&east<.31))return car()
   n=red?(t<100?1:6):(port<.31||t>=280?1:6)
   part='Tray'
  }
  side=red===(n===1)?-1:1
 }else{
  n=+name[4];part=name.slice(5)
  side=part[0]==='A'?-1:1
 }

 const cache=mailMatrix.mounts||(mailMatrix.mounts=[])
 const mount=cache[n]||(cache[n]={frame:matrix({move:'tram'},table[n-1].s,0),fixed:{}})
 const u=elapsed(n),parked=!packet&&(u===0||u===1)
 if(parked&&mount.fixed[name])return mount.fixed[name]
 const ease=(a,b)=>{
  const v=clamp((u-a)/(b-a),0,1)
  return v*v*(3-2*v)
 }
 if(part==='Tray'){
  const tray=REST+(COUNTER-REST)*(ease(.079,.179)-ease(.854,.935))
  return station(X,Y+R,tray,0,packet?-side*PI:0)
 }
 const hand=part?.endsWith('L')?-1:1
 if(part?.startsWith('Door')){
  const doors=ease(.002,.076)-ease(.94,.999)
  return station(X+hand*(.170+.344*doors),Y+R,4.373)
 }
 const turn=PI*(.5-.5*ease(.071,.19)+ease(.46,.66)-.5*ease(.90,.98))
 if(part==='Arm')return station(X,Y,Z,0,turn)
 const pick=ease(.19,.31)-ease(.34,.46),land=ease(.66,.78)-ease(.81,.90)
 const a=side<0?CAR:COUNTER,b=side<0?COUNTER:CAR
 const x=X-side*R*sin(turn),y=Y+side*R*cos(turn),z=HIGH-(HIGH-a)*pick-(HIGH-b)*land
 if(packet)return station(x,y,z,0,turn-(side>0?PI:0))
 if(part.slice(1)==='Grip')return station(x,y,z+COUPLER,0,turn)
 if(part.slice(1)==='Lift'){

  const m=station(x,y,z+COUPLER,0,turn)
  m[10]=HEAD-z-COUPLER
  return m
 }
 if(part.slice(1).startsWith('Jaw')){
  const hold=ease(.31,.34)-ease(.78,.81),k=hand*(.171-.060*hold)
  return station(x+k*cos(turn),y+k*sin(turn),z+COUPLER,0,turn)
 }
 const i=+part.at(-1),drop=(HEAD-z-COUPLER)*.5,pitch=Math.asin(drop/LINK)*(i%2?-1:1)
 return station(x,y,HEAD-(Math.floor(i/2)+.5)*drop,pitch,turn)
}


function doorMatrix(name,s,sec,dusk){
 const M=matrix({move:'tram'},s,0),legs=dusk?rail.evening:rail.trips
 const period=legs[legs.length-1].end
 if(name[2]==='g'){

  const k=name[3]==='f'?1:-1,v=travel(sec,dusk).speed
  const angle=Math.atan2(-.032,.045)+2.18-.218*Math.min(20,3.6*v)
  const c=Math.cos(angle),sn=Math.sin(angle),r=1-c,w=Math.hypot(.921,.39)
  const x=-k*.921/w,z=.39/w
  for(let i=0;i<3;i++){
   const a=M[i],b=M[i+4],d=M[i+8],proj=r*(x*a+z*d)
   M[i]=c*a+sn*z*b+proj*x
   M[i+4]=c*b+sn*(x*d-z*a)
   M[i+8]=c*d-sn*x*b+proj*z
   M[i+12]+=(a-M[i])*k*3.751-(b-M[i+4])*k*.045+(d-M[i+8])*1.746
  }
  return M
 }
 if(name[2]==='w'){
  const x=name[3]==='f'?1.59:-1.59,z=.347
  const turns=Math.round(8*rail.length/(2*Math.PI*z))/8
  const lap=Math.floor(sec/period)%4
  const angle=(turns*(s/rail.length+lap)%1)*2*Math.PI
  const c=Math.cos(angle),r=Math.sin(angle)

  for(let i=0;i<3;i++){
   const a=M[i],b=M[8+i]
   M[i]=c*a-r*b
   M[8+i]=r*a+c*b
   M[12+i]+=(a-M[i])*x+(b-M[8+i])*z
  }
  return M
 }
 const t=sec<0?(sec%period+period)%period:sec%period
 const stop=legs.find(q=>q.end>t)
 if(!stop||t<=stop.start+.36||t>=stop.depart-.42||Math.abs(stop.s-s)>.015)return M
 const side=name[4]==='l'?1:-1
 if(side!==[-1,-1,-1,1,1,1,-1][stop.station])return M
 const front=name[3]==='f',wing=name[5]==='p'?1:-1
 const lag=name[3]==='r'? .075:0
 const u=Math.min(1,(t-stop.start-.36-lag)/(1.42-lag),(stop.depart-t-.42-lag)/(1.58-lag))
 if(u<=0)return M
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 if(name[2]==='s'){
  const k=Number(name[5]),a=.06+.089*k,b=.766+.083*k
  const draw=side*[.826,.560,.294][k]*ease((u-a)/(b-a))
  for(let i=0;i<3;i++)M[12+i]+=M[4+i]*draw
  return M
 }
 if(name[2]==='h'){
  const slide=wing*.0155*ease(u/.096)*(1-ease((u-.346)/.116))
  for(let i=0;i<3;i++)M[12+i]+=M[i]*slide
  return M
 }
 const x=(front?2.94:-2.94)+wing*.434,y=side*1.214
 const draw=side*.1175*ease((u-.064)/.264)
 const angle=-side*wing*(86.5*Math.PI/180)*ease((u-.32)/.68)
 const c=Math.cos(angle),r=Math.sin(angle)
 for(let i=0;i<3;i++){
  const a=M[i],b=M[4+i]
  M[i]=c*a+r*b
  M[4+i]=c*b-r*a
  M[12+i]+=(a-M[i])*x+(b-M[4+i])*y+M[4+i]*draw
 }
 return M
}


const director=(()=>{
 const edits=[
   [19.33,21.93,3.48],[24.46,27.1,3.70],[29.32,30.95,4.62],
   [34.87,37.04,1.4],[39.35,41.92,1.32],[46.09,48.52,5.48]
 ]
 const chapters=[0,9,18.18,43.49,56.52,68.68,77,87,97,104,110]
 const rooms=[

  [19.22,25.41,22.107,20.483,['cr_bread','cr_wrap']],
  [27.48,34.394,30.926,25.798,['cr_lamp','cr_wonder']],
  [36.04,42.949,39.496,29.956,['cr_vinyl','cr_sleeve']],
  [46.376,50.53,48.431,36.05,['cr_ink']],
  [52.378,56.84,54.023,40.21,['cr_ratchet']],
  [60.477,68.93,64.118,47.07,['mc_foam','mc_page']]
 ]
 function original(t){
   let shift=0.
   for(const [a,b,d] of edits){
      const x=t-shift,span=b-a+d
      if(x<=a)return x
      if(x<b+d){

        const r=.296,y=x-a,f=u=>u*u*u/(r*r)*(1.-.5*u/r)
        const steady=y<r?f(y):y>span-r?span-r-f(span-y):y-.5*r
        return x-d*steady/(span-r)
      }
      shift+=d
   }
   return t-shift
 }
 function extended(s){
    if(s<=edits[0][0])return s
    if(s>=48.52)return s+20.
    let a=s,b=s+20.
    for(let n=0;n<24;n++){const m=(a+b)/2;if(original(m)<s)a=m;else b=m}
    return (a+b)*.5
 }
 const bread=[
   [19.439,[-20.994,-26.842,4.847],[-21.35,-24.064,4.575],53.67],
   [20.213,[-21.181,-25.887,4.732],[-21.438,-23.973,4.56],45.12],
   [20.805,[-21.237,-25.453,4.675],[-21.384,-24.04,4.538],45.8],
   [21.42,[-21.234,-25.174,4.632],[-21.368,-24.19,4.537],44.2],
   [21.941,[-21.365,-25.119,4.59],[-21.519,-24.197,4.566],45.5],
   [22.553,[-21.538,-25.172,4.547],[-21.638,-24.176,4.533],46.6],
   [23.082,[-21.593,-25.268,4.666],[-21.498,-23.998,4.547],43.19],
   [23.735,[-21.711,-25.306,4.681],[-21.486,-23.978,4.579],42.33],
   [24.18,[-21.922,-25.393,4.712],[-21.422,-23.977,4.562],45.8],
   [24.78,[-22.804,-25.407,4.789],[-21.878,-23.521,4.51],51.6]
 ]
 const glass=[
   [28.066,[-44.604,-16.778,4.773],[-47.164,-17.966,4.602],60.67],
   [28.949,[-46.011,-17.093,4.723],[-46.978,-19.053,4.478],49.8],
   [29.671,[-46.492,-17.492,4.628],[-46.977,-19.066,4.475],43.89],
   [30.281,[-46.694,-17.732,4.558],[-46.889,-19.006,4.527],41.6],
   [30.76,[-46.762,-17.84,4.517],[-46.861,-18.982,4.541],40.8],
   [31.341,[-46.861,-17.726,4.575],[-46.873,-19.042,4.547],42.7],
   [32.028,[-46.972,-17.624,4.594],[-46.862,-19.068,4.527],41.9],
   [32.755,[-47.026,-17.621,4.56],[-46.852,-19.032,4.403],42.31],
   [33.218,[-47.105,-17.463,4.611],[-46.799,-19.015,4.408],45.917],
   [33.74,[-47.093,-16.896,4.763],[-46.911,-19.042,4.54],48.69]
 ]
 const record=[
   [36.667,[-43.942,-.203,4.835],[-45.928,.835,4.539],49.71],
   [37.47,[-44.429,-.098,4.723],[-45.923,.805,4.531],43.715],
   [38.12,[-44.628,-.047,4.625],[-45.642,.832,4.455],39.45],
   [38.653,[-44.879,-.093,4.637],[-46.105,.778,4.541],46.8],
   [39.298,[-45.147,-.101,4.675],[-46.206,.647,4.592],49.63],
   [39.91,[-45.338,-.098,4.71],[-46.353,.581,4.627],51.56],
   [40.582,[-45.509,-.076,4.746],[-46.463,.549,4.663],52.1],
   [41.328,[-45.558,-.063,4.767],[-46.483,.541,4.68],51.05],
   [41.793,[-45.151,-.041,4.812],[-46.362,.649,4.594],52.39],
   [42.219,[-44.32,.364,4.796],[-46.018,.891,4.51],54.39]
 ]
 const coffee=[
   [60.775,[-103.864,38.302,61.477],[-104.952,36.47,61.094],59.09],
   [61.519,[-104.457,37.99,61.416],[-105.048,35.973,61.045],48.9],
   [62.067,[-104.918,37.668,61.476],[-105.004,35.936,60.961],47.7],
   [62.678,[-104.979,37.481,61.582],[-105.093,35.951,60.929],45.2],
   [63.241,[-105.045,36.98,61.608],[-105.477,35.898,61.137],38.4],
   [63.47,[-105.119,37.061,61.619],[-105.457,35.848,61.145],38.1],
   [64.153,[-105.117,37.675,61.518],[-105.047,35.941,61.072],46.9],
   [64.963,[-105.04,37.774,61.493],[-105.017,35.91,61.039],45.51],
   [65.752,[-104.862,37.819,61.381],[-104.953,35.87,61.135],44.5],
   [66.59,[-104.762,37.87,61.372],[-104.864,35.832,61.157],46.52],
   [67.283,[-104.751,37.914,61.62],[-104.891,35.784,61.388],50.68],
   [68.012,[-104.933,37.716,61.977],[-104.967,34.531,62.104],58.25]
 ]
 function remount(path,patches){
    const clips=path.filter(([t])=>!patches.some(([l,h])=>l<=t&&t<=h)).map(([t,...p])=>[extended(t),...p])
    return dolly(clips.concat(...patches.map(p=>p[2])).sort((a,b)=>a[0]-b[0]))
 }
 const opening=remount(opening07.quay.concat(opening07.ateliers),[[19.438,21.4,bread],[24.5,26.48,glass],[29.487,30.36,record]])
 const west=remount(opening07.coastKeys,[[46.25,48.15,coffee]])
 const schedule=new Map(rooms.flatMap(r=>r[4].map(k=>[k,r])))
 function actorTime(actor,t){
   const q=schedule.get(actor.action)
   return q?festival.local-q[2]+q[3]:t
 }
 function action(t){
   const q=rooms.find(([i,j])=>t>=i&&t<=j)
   return q&&{actions:q[4],time:q[3]+t-q[2],local:4+t-q[2],slot:rooms.indexOf(q)}
 }
 function aperture(cast,eye,front){
   const p=festival.roomBeat
   if(!p||!festival.film)return
   const t=p.local
   const depth=pos=>max(.26,sub(pos,eye).reduce((s,q,i)=>s+q*front[i],0))
   const read=(id,k='head',w=[.004,-.073,1.553])=>depth(cast.actorPoint(id,k,w))
   const ease=(a,b)=>filmEase(a,b,t)
   let u,g=3.17
   if(p.slot===0){
     const turn=ease(4.47,5.04)
     u=mix(mix(read('cr_boulanger'),read('cr_helper'),.47),depth([-21.54,-24.21,4.36]),ease(2.45,3.16)*(1-turn))
     g+=1.64*ease(2.09,3.12)*(1-turn)
   }else if(p.slot===1){
     const faces=mix(read('cr_glassworker'),read('cr_lightguest'),.47)
     u=mix(faces,read('cr_glassworker','loop',[0,0,.015]),.89*ease(2.21,3.25)*(1-ease(3.85,4.55)))
     g+=1.56*ease(2.26,3.16)*(1-ease(4.04,4.89))
   }else if(p.slot===2){
     u=mix(depth([-45.631,.798,4.467]),read('cr_tuner'),ease(2.878,3.547))
     u=mix(u,read('cr_customer'),.478*ease(3.985,4.844));g=3.951-2.526*ease(3.964,4.846)
   }else if(p.slot===5){
     const faces=mix(read('mc_traveller'),read('mc_barista'),.492)
     u=mix(faces,depth([-105.459,35.86,61.117]),.98*ease(2.493,2.964)*(1-ease(3.285,4.054)))
     g+=1.845*ease(2.437,2.923)*(1-ease(3.214,3.948))
   }else return
   const [a,b]=rooms[p.slot]
   return [u,g*filmEase(a,a+.527,festival.local)*(1.-filmEase(b-.587,b,festival.local))]
 }
 function title(t){

   return (1.-filmEase(20.029,20.774,t)+filmEase(43.18,43.75,t))*(1.-filmEase(60.27,61.733,t)+filmEase(68.387,69.114,t))
 }
 function cycle(L){return DATA.lite?150-L:L===110?90:L===90?60:110}
 return {original,extended,actorTime,action,aperture,opening,west,title,cycle,chapters,rooms}
})()

const loopFilm=(()=>{
 const L=132,arrivals=[0,20,36.8,50.9,66.1,84.6,110.2,L],leaving=[8.5,23,39.8,54,70,95,117.4]
 const marks=rail.trips.flatMap((row,i)=>[[arrivals[i],row.start],[leaving[i],row.depart]]).concat([[L,rail.trips.at(-1).end]])
 const slopes=marks.map(([t,x],i)=>{
   if(!i||i===marks.length-1)return 1.35
   const [a,b]=marks[i-1],[c,d]=marks[i+1]
   const p=(x-b)/(t-a),q=(d-x)/(c-t)
   return 2*p*q/(p+q)
 })
 function time(t){
   t=clamp(t,0,L)
   let i=0
   while(i+2<marks.length&&marks[i+1][0]<t)i++
   const [a,b]=marks[i],[c,d]=marks[i+1],u=(t-a)/(c-a)
   return mix(b,d,u*u*(3.-2.*u))+(c-a)*u*(1.-u)*((1.-u)*slopes[i]-u*slopes[i+1])
 }
 const segments=[
  [0,'一袋信的环岛旅程','港口总站　·　28 号潮风环线'],
  [10.44,'黄车沿着白崖，爬上第一排屋檐。','南岸　·　蜜石拱桥'],
  [18.985,'越过喷泉，蓝邮包在晨光里晃了晃。','柠檬喷泉站　·　海拔 24.5 米'],
  [33.629,'穿过山腹，就是那座老钟亭。','半山钟亭荒站　·　海拔 36 米'],
  [48.364,'高过屋脊，低过钟声。','海雾观景站　·　海拔 44 米'],
  [63.892,'山顶的车站，藏着一条下海的路。','修道院南门站　·　海拔 54 米'],
  [82.681,'蓝邮包留下，红邮包跟车下山。','风铃渡换乘站　·　可换乘天泉缆车'],
  [95.96,'绕着星潮仪，两圈下到海湾。','东湾　·　空中双螺旋'],
  [108.121,'窗边有一只小手，先认出了朋友。','星潮仪站　·　海拔 27 米'],
  [125.65,'回到出发的月台，下一袋信已经到了。','港口总站　·　全程 868 米']
 ]
 const chapters=segments.map(([begin,caption,subCaption],i)=>({
    begin,caption,subCaption,k:20+i,cam:182,end:segments[i+1]?.[0]||L
 }))
 const travelAt=t=>travel(time(t),false)
 const chief=t=>tideLine.ridePose(182,travelAt(t).s)
 const high=t=>[t,...chief(t)]
 const port=dolly([
   high(0),[1.417,[16.92,-44.033,23.67],[10.412,-30.446,19.615],32.94],
   [3.08,[12.995,-38.178,23.418],[11.216,-31.6,21.02],34.161],
   [4.791,[9.663,-36.798,23.54],[11.544,-31.924,21.348],37.33],
   [6.429,[6.628,-36.212,23.351],[11.217,-31.896,20.915],36.75],
   [7.69,[5.361,-37.403,23.58],[10.987,-31.285,20.433],37.18],
   [8.493,[6.146,-40.726,23.49],[10.246,-30.807,19.932],38.14],
   [9.725,[11.115,-48.529,22.832],[7.855,-30.178,18.898],38.44],high(11.22),high(12.691)
 ])
 const lift=dolly([
   high(81.86),high(83.39),
   [84.715,[79.063,8.43,51.454],[80.126,-4.176,43.731],42.62],
   [86.086,[78.034,4.458,50.214],[81.143,-4.448,44.93],37.827],
   [87.697,[76.135,-.743,48.511],[81.65,-3.971,45.584],33.32],
   [89.964,[75.341,-6.051,49.052],[82.039,-3.836,46.34],31.457],
   [91.744,[75.681,-9.003,48.756],[81.949,-3.786,45.672],30.91],
   [93.11,[75.998,-8.334,49.636],[81.482,-4.187,44.935],36.55],
   [94.386,[76.53,-2.704,51.313],[80.633,-5.611,43.901],49.84],
   [95.708,[77.244,6.72,52.313],[80.04,-5.85,43.776],47.72],high(96.806),high(97.516)
 ])

 const reveal=dolly([
    high(96.52),high(96.91),
    [97.635,[102.31,-23.342,58.99],[72.168,-16.693,39.558],47.143],
    [98.493,[98.313,-49.91,59.07],[64.703,-16.672,36.4],45.376],
    [99.374,[73.187,-62.789,55.596],[59.131,-17.014,36.452],44.057],
    [100.119,[55.153,-46.219,47.688],[50.047,-15.06,38.942],41.073],
    high(100.68),high(101.38)
 ])
 const wave=dolly([
    high(107.312),high(108.25),
    [108.997,[54.942,-26.015,31.977],[45.59,-13.395,28.854],44.21],
    [109.624,[55.237,-18.568,31.37],[46.355,-11.499,28.852],41.18],
    [110.334,[53.393,-12.357,29.245],[46.881,-10.325,28.732],43.58],
    [110.966,[50.532,-10.896,28.746],[46.494,-9.714,28.704],43.769],
    [111.772,[49.665,-8.68,28.448],[46.485,-9.627,28.567],34.367],
    [112.43,[49.636,-8.506,28.346],[46.49,-9.564,28.633],30.413],
    [113.064,[49.628,-8.447,28.387],[46.448,-9.541,28.675],30.235],
    [113.81,[49.862,-8.997,28.792],[46.64,-9.627,28.658],38.191],
    [114.511,[50.984,-11.349,29.063],[46.102,-10.575,28.663],44.661],
    [115.471,[51.841,-14.84,29.647],[45.937,-10.861,28.759],44.232],
    [116.7,[50.612,-19.911,30.036],[45.53,-10.525,29.037],41.369],
    high(118.1),high(119.6)
 ])
 function pose(t){
   let cam=chief(t)
   for(const [path,a,b,c,d]of [[port,0,.72,9.5,11.22],[lift,82.646,84.28,95.22,96.806],[reveal,96.816,97.499,100.096,100.78],[wave,108.195,108.942,116.824,118.081]]){
     if(t>=a&&t<=d){
        const gain=filmEase(a,b,t)*(1.-filmEase(c,d,t))
        cam=joinLens(cam,path(t),gain)
        break
     }
   }

   for(let n=1;n<=4;n++){
     const g=filmEase(arrivals[n]-.8,arrivals[n]+1.83,t)*(1.-filmEase(leaving[n]-.56,leaving[n]+1.142,t))
     if(g>0){

        const w=filmEase(arrivals[n]-.53,leaving[n]+.55,t)
        const right=unit(cross(sub(cam[1],cam[0]),[0,0,1]))
        const step=g*(2*w-1)*(n===1?.973:n===3?-.526:.615)
        cam[0]=add(cam[0],add(mul(right,step),[0,0,.189*g*(1.-2*w)]))
        cam[1]=add(cam[1],mul(right,-.354*step))
        cam[2]-=(n===1?6.756:3.77)*g
     }
   }
   return cam
 }
 function frame(t){
    sec=time(t)
    festival.t=t+5.283;festival.castTime=t+3.731;festival.active=false;festival.bursts=[];festival.roomBeat=null
    festival.cableStamp=travellers.stamp(sec,false)
    const clock=7.664+16.372*filmEase(5,127,t)-3.735*filmEase(76,88,t)+6.07*filmEase(111,130,t)
    const h=2.4-1.6*filmEase(48.7,90.71,t)
    return {pose:pose(t),inside:false,halo:0,h,drizzle:0,shotId:182,clock,section:28}
 }
 function focus(t,eye,front){
    const strength=filmEase(110.7,111.471,t)*(1.-filmEase(113.215,114.29,t))
    if(strength<=0)return [1,0]
    const p=sub([46.652,-9.527,28.736],eye)
    return [max(.55,p.reduce((s,q,i)=>s+q*front[i],0)),2.32*strength]
 }
 function alpha(t,shot){
    const d=t-shot.begin
    return filmEase(0,.61,d)*(1.-filmEase(shot.k===28?2.252:4.273,shot.k===28?2.913:5.226,d))
 }
 const roundStops=rail.stations.map(v=>v.s/rail.length).concat(1.)
 function paint(t){
    const canvas=$('#loopMark')
    const ctx=canvas.getContext('2d')
    const trip=travelAt(t),dist=t>=132?rail.length:trip.s
    const k=dist/rail.length,z=sample(dist)[2]
    ctx.save()
    ctx.clearRect(0,0,880,148)
    ctx.scale(2,2)
    ctx.shadowColor='rgba(5,17,32,.9)';ctx.shadowBlur=6
    ctx.textBaseline='middle';ctx.fillStyle='#ffe4a2'
    ctx.font='italic 19px Georgia';ctx.fillText('Nº 28',10,25)
    ctx.fillStyle='#fff9e3';ctx.font='normal 17px "Microsoft YaHei", sans-serif';ctx.letterSpacing='1px'
    ctx.fillText('潮风环线',80,25)
    ctx.textAlign='right';ctx.font='normal 20px Georgia';ctx.letterSpacing='.8px'
    ctx.fillText(Math.round(dist)+' / 868 m',308,25)
    ctx.font='normal 17px Georgia';ctx.fillStyle='#ffe4a2';ctx.fillText('↑ '+z.toFixed(1)+' m',423,25)
    ctx.lineWidth=1.86;ctx.lineCap='round'
    const X=u=>14+404*u
    for(const [u,c]of [[1.,'rgba(230,233,213,.51)'],[k,'#f7ce7d']]){
       ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(14,54);ctx.lineTo(X(u),54);ctx.stroke()
    }
    for(const u of roundStops){
      ctx.beginPath();ctx.arc(X(u),54,3.52,0,2*PI)
      ctx.fillStyle=u<=k+.001?'#ffda99':'#375363';ctx.fill()
      ctx.strokeStyle=u<=k+.001?'#ffe3a4':'#f6ecd4';ctx.lineWidth=1.54;ctx.stroke()
    }
    ctx.beginPath();ctx.arc(X(k),54,6.27,0,2*PI)
    ctx.fillStyle='#d3802f';ctx.fill();ctx.lineWidth=2.06;ctx.strokeStyle='#fff1c7';ctx.stroke()
    ctx.restore()
 }
 return {chapters,frame,pose,time,travelAt,focus,paint,alpha}
})()

const travellers=(()=>{
 const a=DATA.cast?.journeys,stations=[]
 let circuit=0
 function trainAt(i){
   return stations[i]||(stations[i]=matrix({move:'tram'},rail.stations[i].s,0))
 }
 function next(){circuit=(circuit+1)%8}
 function at(places,u){
    const f=24*u,i=Math.floor(f),k=f-i
    const l=places[i],r=places[Math.min(i+1,places.length-1)]
    return [mix(l[0],r[0],k),mix(l[1],r[1],k),mix(l[2],r[2],k),l[3]+k*(r[3]-l[3]-360*Math.round((r[3]-l[3])/360)),
      mix(l[4]??1,r[4]??1,k),mix(l[5]??1,r[5]??1,k)]
 }
 function state(j,raw,dusk,train){
    const legs=dusk?rail.evening:rail.trips,L=legs.at(-1).end
    const lap=Math.floor(raw/L)+(festival.film?0:circuit),sec=raw-L*Math.floor(raw/L)
    if(j===8){
      const t=sec-legs[3].start+8,u=t<0?176+((t%8+8)%8):t<=166.5?t:166.5+(t-166.5)%8
      let [x,y,z,yaw,right,left]=at(a.hero,u),m=t<8?trainAt(3):t<a.arrive+2?train:trainAt(5)
      const cable=t-a.dock
      if(cable>=0&&cable<29){
        m=motionPose('tramcar',cable)
        x=-x;y=10-y;z-=2.05;yaw-=180
      }else if(cable>=29){
        m=null;[x,y,z,yaw]=[80+y,55-x,58.95+z,yaw-90]
      }

      const clock=festival.cableStamp??festival.t
      const away=abs(cable-clock-58*Math.round((cable-clock)/58))>.3
      return {u,x,y,z,yaw,m,right,left,inside:cable>-.68&&cable<29.2||t>12.82&&t<a.arrive+2.63,hidden:away&&cable>-1.28&&cable<29.99}
    }
    const i=((j+lap)%8+8)%8,k=(i+1)%8,b=i<7?legs[i].start+a.starts[i]:-999,d=k<7?legs[k].start-1:L-1
    let p,m,u,inside=false
    if(i<7&&sec<b){
       u=(sec+j*.953)%8;p=a.wait[i];m=trainAt(i)
    }else if(i<7&&sec<b+5.244){
       u=a.on+6*i+(sec-b);p=at(a.guest,u);m=train;inside=sec-b>2.11
    }else if(sec<d){
       u=8+(sec+j*.741)%8;p=a.stay;m=train;inside=true
    }else if(sec<d+10.623){
       u=a.off+(k%7)*11+sec-d;p=at(a.guest,u);m=sec<d+1?train:trainAt(k%7);inside=sec-d<3.42
    }else{
       u=(sec+j*.953)%8;p=a.wait[k];m=trainAt(k)
    }
    const [x,y,z,yaw]=p
    return {u,x,y,z,yaw,m,right:p[4]??1,left:p[5]??1,inside,hidden:false}
 }
 function stamp(sec,dusk){
    const legs=dusk?rail.evening:rail.trips
    return sec-legs[3].start+8-a.dock
 }
 return {state,stamp,next,at,trainAt}
})()

const journeyFilm=(()=>{
 const points=DATA.cast?.journeys
 const markers=[
  [0,'去风铃渡','海雾观景站　·　潮风 28 号'],
  [9.84,'',''],
  [20.04,'',''],
  [32.21,'',''],
  [44.63,'',''],
  [50.1,'修道院南门','海拔 54 米　·　环线最高站'],
  [62.68,'',''],
  [78.92,'',''],
  [96.04,'风铃渡','下车后沿海侧台阶换乘'],
  [107.07,'',''],
  [119.53,'浮光 03','开往天泉廊'],
  [133.72,'',''],
  [150.58,'天泉廊','海拔 56.5 米　·　悬瀑上游']
 ]
 const chapters=markers.map(([begin,caption,subCaption],j)=>({k:29,begin,caption,subCaption,end:markers[j+1]?.[0]??164}))
 const glide=DATA.journeyLens?dolly(DATA.journeyLens):null
 const time=t=>points.epoch+clamp(t,0,164)
 function pose(t){
    const [eye,target,fov]=glide(t),cable=t>=points.dock
    const m=cable?motionPose('tramcar',min(29,t-points.dock)):t<8?travellers.trainAt(3):
       t>=points.arrive?travellers.trainAt(5):matrix({move:'tram'},travel(time(t),false).s,0)
    function world([x,y,z]){
      if(cable){x=-x;y=10-y;z-=2.05}
      return [0,1,2].map(i=>m[12+i]+m[i]*x+m[4+i]*y+m[8+i]*z)
    }
    return [world(eye),world(target),fov]
 }
 function frame(t){
    sec=time(t)
    festival.t=t+4.117;festival.castTime=t+2.329;festival.active=false;festival.bursts=[];festival.roomBeat=null
    festival.cableStamp=t-points.dock

    const clock=8.314+10.3*filmEase(0,106,t)+6.43*filmEase(94,164,t)
    const inside=t>15.121&&t<103.51||t>123.7&&t<151.835
    return {pose:pose(t),inside,halo:0,h:1.46-.72*filmEase(0,164,t),drizzle:0,
        shotId:t<103.5?182:t<123.7?178:t<152?75:73,clock,section:29}
 }
 function focus(t,eye,front){
    const look=pose(t)
    const pulse=(a,b,c,d)=>filmEase(a,b,t)*(1.-filmEase(c,d,t))
    const close=1.14*pulse(.06,1.81,6.63,7.85)+1.17*pulse(17.,19.4,38.,41.)+
       .95*pulse(43.71,47.68,49.47,51.57)+.89*pulse(55.1,57.4,60.95,62.87)+
       .91*pulse(91.57,94.18,99.57,101.87)+.96*pulse(124.6,125.9,145.81,147.95)
    return [max(.55,norm(sub(look[1],look[0]))),close]
 }
 function alpha(t,s){
    if(!s.caption)return 0
    const d=t-s.begin
    return filmEase(0,.816,d)*(1.-filmEase(3.65,4.82,d))
 }
 return {chapters,frame,pose,time,focus,alpha}
})()

const ts=[2.4,.8,-1.6,-4.2],tideLabels=['满潮','平潮','低潮','大退潮']
const atlas=$('#world'),outer=$('#stage')
const overview=['全','全岛总览','从南岸石坪到海燕尖塔','长堤收住视线，黄电车横穿白崖，四面潮钟从白石廊顶升起。切到大退潮，堤下会多出一条街。','在北崖看风车和岩层，沿潮线看碎浪。去群岛可以搭缆车、登船，或到观星台放烟花。','',[0,1,137,138,139,140,141,142,9,10]]
const regions=[overview,...Z]
const places05=DATA.expansion.places
const placeOf=k=>Object.keys(places05).find(code=>places05[code].cams.includes(k))
const dryOnly=k=>[3,28,32,43,53,54,55].includes(k)||(placeOf(k)==='CORAL'&&CAMS[k][1][2]<2.8)
const sight05=Object.keys(places05).filter(code=>!DATA.lite||!['GEARS','MILL'].includes(code))
let focus05=''
function nearPanel(){
 const code=placeOf(id)||'FALL'
 const on=region===8
 $('#nearby').hidden=!on
 $('#wharf').hidden=code!=='STATION'
 if(code==='STATION')active('#setOptions',Number(g.wharfDressed))
 $('#cams').hidden=on
 if(!on)return
 if(focus05!==code){
   focus05=code
   let ids=places05[code].cams
   buttons('#focus05',ids.map(k=>CAMS[k][0].split(' · ').at(-1)),i=>camera(ids[i]))
 }
 active('#places05',sight05.indexOf(code))
 active('#focus05',places05[code].cams.indexOf(id))
}
if(DATA.lite){
 const lowSet=new Set([0,1,2,3,4,5,6,8,9,10,11,12,13,14,15,16,18,20,21,22,23,27,29,30,34,35,36,38,43,45,47,58,64,67,68,69,70,71,72,73,74,76,77,78,79,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,128,129,130,131,136,137,138,139,140,141,142,177,178,179,180,181,182,183])
 for(const z of regions)z[6]=z[6].filter(i=>lowSet.has(i)||sight05.includes(placeOf(i)))
}
let track=-1,meters=0,look=[0,0],walking=false
function stopRoute(){
 track=-1;walking=false;look=[0,0];meters=0
}
function walk(i,play=true){
 if(!tr[i]||DATA.lite)return
 const r=tr[i],n=regions.findIndex(z=>z[6].includes(r.cam))
 district(max(n,0),false);camera(r.cam)
 track=i;walking=play;walkpose();info()
 $('#along').max=r.total
}
function scrub(x){
 if(track<0)return
 meters=clamp(x,0,tr[track].total);walking=false;walkpose();info()
}
function play(){
 if(track<0)return
 if(meters>=tr[track].total-.01)meters=0
 walking=!walking;walkpose();info()
}
function walkInfo(){
 $('#strollbar').hidden=track<0
 active('#rooms',roomRoutes.indexOf(track))
 if(track<0)return
 const r=tr[track]
 $('#kicker').textContent='漫步 '+String(track+1).padStart(2,'0')+'　/　'+regions[region][0]+' 区'
 $('#spot').textContent=r.label
 $('#meta').textContent=tideLabels[tide]+'　·　'+skyLabel()+(window.innerWidth<=800?'　·　拖动画面环视，滑动进度条前后走':'　·　拖动环视，滚轮前后走')
 active('#cams',-1)
 $('#walkPlay').textContent=walking?'Ⅱ':'▶'
 $('#walkPlay').setAttribute('aria-label',walking?'暂停脚步':meters>=r.total-.01?'重新漫步':'继续漫步')
}
function walkControls(){
 if(DATA.lite){$('#toFull').hidden=false;$('#rooms').hidden=true;$('#eyeheight').textContent='轻量版 · 远景';return}
 setWalkPanel()
 act('#walkPlay',play)
 act('#exitWalk',()=>camera(id))
 $('#along').oninput=e=>scrub(+e.target.value)
 atlas.ondblclick=()=>{if(track>=0){look=[0,0];walkpose();invalidate()}}
}

let region=0,id=0,v=viewFrom(CAMS[0]),tide=1,level=.8,dusk=0,tone=0,sec=15.6,paused=false,speed=1,labels=false,way=false
let rain=0,wet=0,golden=0,holdLight=false
const paletteNames=['原色','蜜石','陶红','青石']
function setFinish(n){
 g.paletteId=n;active('#finishes',n);invalidate()
}
function bridgeView(i){
 quitShow();district(0,false);camera(137+i)
}
const skyLabel=()=>solar.active?solar.describe():rain?'细雨':dusk?'蓝暮':golden?'斜阳':'晴昼'
let g,pulses=0,stale=true,blend=null,stamp=0,elapsed=0,projected=null,dTide=null
const markNames=['长堤与旧街','水巷港门','白崖电车','白石回廊','潮汐钟楼','云岛灯会']
const marks=[[1,-90,2],[19,-42,10],[32,-9,31],[-16,5,62],[0,12,91.6],[104,34,44]]
const point=(x,f=1)=>(x>0?'+':'')+x.toFixed(f).replace('-','−')
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const total=()=>Math.round((dusk?rail.evening:rail.trips).at(-1).end)
function act(sel,fn){$(sel).addEventListener('click',fn)}
function buttons(where,items,handler){
 const host=$(where);host.replaceChildren()
 items.forEach((x,i)=>{const n=document.createElement('button');n.textContent=x;n.type='button';n.onclick=()=>handler(i);host.append(n)})
}
function active(where,i){$$(where+' button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))}
function link(href,label){
 const a=document.createElement('a');a.href=href;a.target='_blank';a.rel='noopener';a.textContent=label;$('#jump').append(a)
}
function invalidate(){stale=true}

const shopStage=(()=>{
 const labels=['面包店','玻璃坊','唱片铺','风车书咖']
 const names=['BREAD','GLASS','RECORD','CAFE'],details=[3.63,3.34,3.91,2.64]
 const slates=['跟拍可颂','跟拍船灯','跟拍红印','跟拍航图']
 const slots=[0,1,2,5],meet=[5.65,5.01,5.25,4.33],begin=[17.71,26.32,35.351,59.714]
 const duet={actions:[],clock:0}
 let index=-1,current=0,frozen=false,half=false,bar


 const inserts=[

   [[.62,2.92,4.15,5.54],[-21.57,-24.90,4.585],[-21.472,-24.848,4.679],
      [-21.334,-24.108,4.437],[-21.583,-24.038,4.489],24.7],
   [[.45,2.63,3.74,4.94],[-47.125,-17.98,4.315],[-47.262,-18.019,4.337],
      [-46.734,-19.005,4.425],[-46.744,-19.012,4.47],43.2],
   [[.52,2.89,3.96,5.21],[-45.922,-.094,4.713],[-46.066,-.063,4.674],
      [-47.22,.287,4.588],[-47.192,.278,4.58],32.2],
   [[.08,1.92,2.915,4.323],[-105.047,37.09,61.858],[-105.212,36.977,61.791],
      [-105.30,36.052,61.049],[-105.341,36.032,61.016],23.4]
 ]
 let follow=false,blend=null,manual=false
 function framing(i,t,on,aspect){
    const cam=CAMS[188+i],[[a,b,c,d],x,y,p,q,angle]=inserts[i]
    const smooth=(u,w)=>{const z=clamp((t-u)/(w-u),0,1);return z*z*(3-2*z)}
    const k=on?smooth(a,b)*(1-smooth(c,d)):0,drift=smooth(b-.47,c+.51)
    const eye=lerp(cam[1],lerp(x,y,drift),k),aim=lerp(cam[2],lerp(p,q,drift),k)
    if(i===0)aim[2]+=.07*k*sin(Math.PI*drift) // 跟随可颂从烤盘向纸袋划过的小弧线

    const fit=(a,w)=>min(tan(55.5*rad),tan(a*rad*.5)*max(1,w/max(.46,aspect)))
    const open=fit(cam[3],1.593),detail=fit(angle,1.26)
    return viewFrom(['',eye,aim,2*Math.atan(open*Math.pow(detail/open,k))/rad])
 }
 function compose(dt=0){
    if(manual||!playing())return
    const pose=framing(index,current,follow,atlas.clientWidth/max(1,atlas.clientHeight))
    if(!blend){v=pose;return}
    const u=min(1,blend.u+=dt/.84),f=u*u*(3-2*u),o=blend.from
    const a=pose.yaw-o.yaw
    const eye=lerp(axes(o).eye,axes(pose).eye,f)
    v={yaw:o.yaw+atan2(sin(a),cos(a))*f,pitch:mix(o.pitch,pose.pitch,f),dist:mix(o.dist,pose.dist,f),
       target:pose.target,fov:mix(o.fov,pose.fov,f)}
    v.target=add(eye,mul(axes(v).front,v.dist))
    if(u>=1){blend=null;v=pose}
    invalidate()
 }
 function followDetail(){
    manual=false;follow=!follow
    blend={from:v,u:0}
    if(follow)frozen=false
    controls();invalidate()
 }
 function manualView(){
    if(!playing()||manual)return
    manual=true;blend=null;follow=false;controls()
 }
 function playing(){return !!bar&&id===188+index&&index>=0&&track<0&&!screening.active&&festival.sequence<0}
 function set(t){
    current=clamp(t,0,8);bar.value=current
    const q=director.rooms[slots[index]]
    duet.actions=q[4];duet.clock=q[3]-4+current
    invalidate()
 }
 function controls(){
    $('#pairHold').textContent=frozen?'▶':'Ⅱ'
    $('#pairHold').setAttribute('aria-label',frozen?'继续人物动作':'暂停人物动作')
    $('#pairTitle').setAttribute('aria-pressed',String(follow))
    $('#pairSlow').setAttribute('aria-pressed',String(half))
 }
 function cue(n){
    if(!bar)return
    index=n;frozen=refreshWait();manual=follow=false;blend=null
    $('#pairTitle').textContent=slates[index]
    set(frozen?meet[n]:.36)
    controls()
 }
 function choose(n,at,tracking=false){
    quitShow()
    district(n===3?8:2,false);camera(188+n)
    follow=tracking
    if(at!=null)seek(+at)
    else if(tracking){
       set(frozen?details[index]:0)
       compose();controls()
    }
 }
 function cueLink(){
    return '#'+names[index]+(follow?'-FOLLOW':'')+'-'+current.toFixed(3)
 }
 function screen(){
    if(!bar)return
    const on=playing()
    if(!on){index=-1;follow=false;blend=null}
    $('#pairTools').hidden=!on
    active('#pairSpots',index)
    g.cast.act.duet=on?duet:null
 }
 function tick(dt){
    if(!playing()||$('dialog[open]'))return
    if(!frozen)set((current+dt*(half?.5:1)*(follow?2/3:1))%8)
    if(blend||follow&&!frozen)compose(dt)
 }
 function seek(t){frozen=true;set(t);blend=null;compose();controls()}
 function toggle(){frozen=!frozen;controls();invalidate()}
 function install(){
    if(DATA.lite||!g.cast)return
    bar=$('#pairSeek')
    $('#pairRooms').hidden=false
    buttons('#pairSpots',labels,i=>choose(i))
    act('#pairTitle',followDetail)
    act('#pairHold',toggle)
    act('#pairSlow',()=>{half=!half;controls()})
    act('#pairMeet',()=>{manual=false;seek(meet[index])})
    act('#pairRoll',()=>{const from=begin[index];startFilm(110,true);projectFilm(from)})
    bar.oninput=()=>seek(+bar.value)
 }
 return {install,cue,choose,playing,screen,tick,toggle,manualView,cueLink,names,resize:()=>compose()}
})()
function info(){
 let c=regions[region]
 active('#zones',region);active('#water',tide);active('#light',solar.active?-1:rain?2:golden?3:dusk)
 active('#stoneViews',id-137)
 active('#cams',c[6].indexOf(id));$('#route').setAttribute('aria-pressed',String(way));$('#labelBtn').setAttribute('aria-pressed',String(labels))
 $('#kicker').textContent='机位 '+String(id).padStart(2,'0')+'　/　'+(region?c[0]+' 区':'全岛')
 $('#spot').textContent=CAMS[id][0]
 $('#meta').textContent=tideLabels[tide]+'　·　'+skyLabel()+'　·　'+(way?'轨迹透视叠显':matchMedia('(pointer:coarse)').matches?'双指缩放 · 拖动环视':'拖动环视 · 滚轮缩放')
 $('#pause').textContent=paused?'▶':'Ⅱ'
 $('#pause').setAttribute('aria-label',paused?'播放电车':'暂停电车')
 $('#speed').textContent=speed+'×'
 $('#time').max=total();concertPanel();walkInfo();nearPanel();tideLine.screen();shopStage.screen();regional.refresh()
 invalidate()
}
function district(n,choose=true){
 region=n
 let c=regions[n]
 $('#areaMini').textContent=c[2]
 $('#place').textContent=c[1]
 $('#lead').textContent=c[3];$('#ask').textContent=c[4]
 buttons('#cams',c[6].map(x=>CAMS[x][0]),i=>camera(c[6][i]))
 $('#jump').replaceChildren()
 link('index.html','图览入口 ↗')
 link('index.html#houses','漫步路线 ↗')
 link('quay.html#cam=0&weather=0&scale=0','40 米小港 ↗')
 if(n===7)link('windows.html','42 间室内图鉴 ↗')
 link(DATA.lite?'island.html#H':'lite.html#H',DATA.lite?'全岛细模':'轻量看景')
 if(choose)camera(c[6][0]);else info()
}
function framePavilion(){
 const w=atlas.clientWidth/max(1,atlas.clientHeight)
 v.fov=2*Math.atan(tan(CAMS[172][3]*.5*rad)*clamp(1.713/w,1.,2.135))/rad
}
function camera(k){
 stopRoute()
 if(DATA.lite&&k>=115&&k<128)k=128
 if(DATA.lite&&!regions.some(z=>z[6].includes(k)))k=regions[region][6][0]
 const previous=id,oldSec=sec,wasPaused=paused
 id=k;v=viewFrom(CAMS[k]);way=k===9;cue(k,previous)
 if(k>=184&&k!==187){
   const aspect=atlas.clientWidth/max(1,atlas.clientHeight)
   const span=k>=188?1.593:k===186?1.438:1.22
   v.fov=min(111.,2*Math.atan(tan(v.fov*rad*.5)*max(1,span/max(aspect,.46)))/rad)
 }
 if(k===172)framePavilion()
 followPose=null
 if([3,7,8,9].includes(k)||k>=11)labels=false
 if(k>=143&&!tideLine.modeChange()){tide=CAMS[k][4];level=ts[tide];dTide=null}
 if(k>=137&&k<143)sec=k>=140?40.6:17
 if(k===5)sec=dusk?108:98
 if([0,1,4,10,14,17].includes(k))sec=17
 if([14,17,18,19].includes(k))paused=true
 if(k===18)sec=66
 if(k===19)sec=84.5
 if(k===33){sec=76;paused=true}
 tideLine.aim(k,previous,oldSec,wasPaused)
 if(dryOnly(k)){tide=3;level=-4.2;dTide=null}
 if([1,2,4,10,12,13,20,24,27,35].includes(k))waterLevel(CAMS[k][4])
 if(k!==3&&axes(v).eye[2]<level+.3){level=ts[tide];dTide=null}
 info()
}
function waterLevel(i){
 if((dryOnly(id)&&i!==3)||(!dryOnly(id)&&!aboard.has(id)&&axes(v).eye[2]<ts[i]+.22)){stopRoute();id=placeOf(id)==='CORAL'?163:2;v=viewFrom(CAMS[id]);if(id===2&&region!==1)district(1,false)}
 if(i!==tide||ts[i]!==level){
  tide=i;dTide={from:level,to:ts[i],t:0}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){level=ts[i];dTide=null}
 }
 info()
}
function alignTram(i){
 const t=travel(sec,!!dusk),a=dusk?rail.evening:rail.trips,b=i?rail.evening:rail.trips
 let k=a.findIndex(x=>sec<x.end);if(k<0)k=0
 sec=clamp(t.moving?b[k].depart+sec-a[k].depart:b[k].start+sec-a[k].start,0,b.at(-1).end-.001)
 dusk=i
}
function light(i){
 solar.clear()
 golden=Number(i===3);g.golden=golden
 rain=Number(i===2);if(rain||golden)i=0
 alignTram(i);info()
}
function project(p){
 const {eye,front,right,up,f}=projected,s=sub(p,eye)
 const prod=q=>s[0]*q[0]+s[1]*q[1]+s[2]*q[2],d=prod(front)
 if(d<.18)return null
 let x=atlas.clientWidth/2+prod(right)*atlas.clientHeight*f/(d*2)
 let y=atlas.clientHeight/2-prod(up)*atlas.clientHeight*f/(d*2)
 return [x,y]
}
let pinState='',trainMarker=null
function annotations(tr){
 const svg=$('#overlay'),pins=$('#points'),w=atlas.clientWidth,h=atlas.clientHeight
 if(!labels&&!way){
   if(pinState||pins.childElementCount||svg.childElementCount){
     pins.replaceChildren();svg.replaceChildren();pinState='';trainMarker=null
   }
   return
 }
 const state=JSON.stringify([way,labels,w,h,v])

 const placeTrain=()=>{
   if(!trainMarker)return
   const p=project(sample(tr.s))
   trainMarker.setAttribute('transform',p?'translate('+p[0]+' '+p[1]+')':'translate(-100 -100)')
 }
 if(state===pinState){placeTrain();return}
 pinState=state;pins.replaceChildren();trainMarker=null
 const trace=[]
 let svgText='',leaders=''
 if(way){
  const unit=clamp(min(w/1200,h/720),.68,1.54)
  let d='',restart=true
  function point(p){
    if(!p){restart=true;return}
    if(p[0]>0&&p[0]<w&&p[1]>0&&p[1]<h)trace.push(p)
    d+=(restart?'M':'L')+p[0].toFixed(1)+','+p[1].toFixed(1);restart=false
  }
  for(let i=0;i<rail.points.length-1;i+=4)point(project(rail.points[i]))
  point(project(rail.points.at(-1)))
  svgText='<path d="'+d+'" fill="none" stroke="#143639" stroke-width="'+(5.1*unit)+'" opacity=".79"/><path d="'+d+'" fill="none" stroke="#ffda77" stroke-width="'+(2.53*unit)+'"/>'

  const occupied=[]
  for(const s of [31,65,144,196,247,281,352,397,468,514,588,645,692,750,798,834]){
    const p=project(sample(s)),a=project(sample(s-.48)),b=project(sample(s+.48))
    if(!p||!a||!b||p[0]<4||p[1]<4||p[0]>w-4||p[1]>h-4)continue
    if(occupied.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<42*unit))continue
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0])/rad
    occupied.push(p)
    svgText+='<path d="M9 0 -6 -5 -3 0 -6 5Z" transform="translate('+p[0]+' '+p[1]+')rotate('+angle+')scale('+unit+')" fill="#fff2bc" stroke="#12363a" stroke-linejoin="round" stroke-width="1.45"/>'
  }
  svgText+='<g id="railCarSpot"><circle r="'+(8.1*unit)+'" fill="#173138b8"/><circle r="'+(5.84*unit)+'" fill="#ec622e" stroke="#fffbe5" stroke-width="'+(2.4*unit)+'"/></g>'
 }
 svg.innerHTML=svgText
 trainMarker=way?svg.querySelector('#railCarSpot'):null
 placeTrain()
 const chosen=way?rail.stations.map(s=>s.xyz):marks
 let occupied=[],cords=[]
 const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 for(let j=chosen.length-1;j>=0;j--){
   let p=project(chosen[j]);if(!p||p[0]<3||p[0]>w-3||p[1]<22||p[1]>h-4)continue
   const n=document.createElement('button')
   n.className=way?'pin onLine':'pin'
   if(way){
     const name=rail.stations[j].name
     const short=['港口','柠檬','钟亭','海雾','南门','风铃渡','星潮仪'][j]
     n.textContent=(j+1)+' '+(w<604?short:name)
     n.title='定位到'+name;n.setAttribute('aria-label','第'+(j+1)+'站，'+n.title)
   }else n.textContent=Z[j][0]+' '+markNames[j]
   n.onclick=()=>{
    if(way){
     const a=dusk?rail.evening:rail.trips
     sec=a[j].start+.04;paused=true;info()
    }else district(j+1)
   }
   pins.append(n)
   let hw=n.offsetWidth*.5,hh=n.offsetHeight
   let x=clamp(p[0],hw+6,w-hw-6),y=min(h-36,p[1]-6)
   if(way){

     const preferred=w<604&&j===4?[0,-2.3]:[[0,1],[-1,0],[-1,1],[-1,0],[1,0],[1,0],[1,0]][j]
     let best=Infinity
     const pad=clamp(w*.014,9,30),need=max(4,pad*.43)
     for(const [u,t] of [preferred,[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,-1],[1,1],[-1,1],[0,-2.3],[0,2.3],[1,-2.3],[-1,2.3]]){
       const cx=clamp(p[0]+u*(hw+pad),hw+5,w-hw-5)
       const cy=clamp(p[1]+t*(hh*.5+pad)+hh*.5,hh+6,h-7)
       let score=Math.hypot(cx-p[0],cy-hh*.5-p[1])*.05+(u===preferred[0]&&t===preferred[1]?0:w<423&&(j===4||j===2)?200:9)
       if(occupied.some(q=>abs(cx-q.x)<q.hw+hw+5&&abs(cy-q.y)<hh+5))score+=1e5
       const edge=[clamp(p[0],cx-hw+1,cx+hw-1),clamp(p[1],cy-hh+1,cy-1)]
       if(cords.some(([a,b])=>side(a,b,p)*side(a,b,edge)<0&&side(p,edge,a)*side(p,edge,b)<0))score+=1000
       for(let k=0;k<trace.length;k+=2){
         const q=trace[k]
         if(abs(cx-q[0])<hw+need&&abs(cy-hh*.5-q[1])<hh*.5+need)score+=1.65
       }
       if(score<best){x=cx;y=cy;best=score}
     }
     const join=[clamp(p[0],x-hw+1,x+hw-1),clamp(p[1],y-hh+1,y-1)]
     cords.push([p,join])
     const cord='M'+p[0]+','+p[1]+'L'+join[0]+','+join[1]
     leaders+='<path d="'+cord+'" stroke="#1a3539" stroke-width="3.35"/><path d="'+cord+'" stroke="#ffeabc" stroke-width="1.5"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+clamp(w*.0037,3.3,6.8)+'" fill="#11363b" stroke="#ffedbe" stroke-width="2"/>'
   }else if(j===4)y+=52
   for(let r=0;!way&&r<5;r++){
    let hit=occupied.find(q=>abs(x-q.x)<q.hw+hw+4&&abs(y-q.y)<hh+4)
    if(!hit)break
    y=hit.y-(hh+6)
   }
   if(y<hh+4){n.remove();continue}
   n.style.left=x+'px';n.style.top=y+'px';occupied.push({x,y,hw})
 }
 if(trainMarker&&leaders)trainMarker.insertAdjacentHTML('beforebegin',leaders)
}
let followPose=null
function followCab(){

 let now=matrix({move:'tram'},travel(sec,!!dusk).s,level)
 if(!followPose)followPose=matrix({move:'tram'},travel(17,false).s,level)
 let prev=followPose,from=axes(v).eye
 function update(p){
  let q=sub(p,[prev[12],prev[13],prev[14]])
  let local=[0,4,8].map(i=>prev[i]*q[0]+prev[i+1]*q[1]+prev[i+2]*q[2])
  return [0,1,2].map(i=>now[i+12]+now[i]*local[0]+now[i+4]*local[1]+now[i+8]*local[2])
 }
 if(now.some((x,i)=>x!==prev[i]))v=viewFrom(['',update(from),update(v.target),v.fov])
 followPose=now
}
function draw(){
 if(track>=0){
  walkpose();regional.refresh();$('#along').value=meters;$('#distance').textContent=meters.toFixed(2)+' m'
 }
 if(id===17&&!screening.active)followCab()
 if(!screening.active)tideLine.sync()
 if(!screening.active){updateRide();tickShow()}
 g.localRoom=inWindow()?[...CAMS[id][2],roomLight]:[0,0,0,0]
 const fixedLine=screening.active&&(screening.duration===164||screening.duration===132)
 const tr=g.render(v,level,tone,sec,elapsed,fixedLine?false:dusk,wet)
 window.lastDraw=tr
 projected=axes(v)
 if(screening.active){stale=false;return}
 $('#compass svg').style.transform='rotate('+(-v.yaw/rad)+'deg)'
 $('#leg').innerHTML='<b>'+tr.name+'</b><span>'+clock(sec)+' / '+clock(total())+'</span>'
 $('#time').value=sec;$('#height').textContent=point(level,2)+' m'
 annotations(tr);tideLine.advance(tr);stale=false
}
function frame(t){
 const dt=min(.16,(t-stamp)/1000)
 if((stale||dt>=.032)&&!document.hidden){
  stamp=t;runFestival(dt)
  if(screening.active){if(stale)draw();requestAnimationFrame(frame);return}
  shopStage.tick(dt)
  if(!paused&&!$('dialog[open]')){elapsed+=dt;if(sec+speed*dt>=total())travellers.next();sec=(sec+speed*dt)%total();stale=true}
  if(track>=0&&walking&&!$('dialog[open]')){
   meters=min(tr[track].total,meters+dt*1.067)
   if(meters>=tr[track].total){walking=false;walkInfo()}
   stale=true
  }
  if(dTide){
    dTide.t=min(1,dTide.t+dt/1.8)
    const k=dTide.t
    if(k===1){level=dTide.to;dTide=null}
    else level=mix(dTide.from,dTide.to,k*k*(3-2*k))
    stale=true
  }
  solar.tick(dt)
  if(!solar.active&&tone!==dusk){tone=clamp(tone+(dusk?dt:-dt)*2.5,0,1);stale=true}
  if(wet!==rain){wet=clamp(wet+(rain?dt:-dt)*1.5,0,1);stale=true}
  if(stale)draw()
 }
 requestAnimationFrame(frame)
}

function hitKeys(x,y){
 if(id<172||id>176||screening.active||festival.sequence>=0)return false
 const b=atlas.getBoundingClientRect(),{front,right,up,eye,f}=axes(v)
 const ray=add(front,add(mul(right,(2*(x-b.left)-b.width)/(b.height*f)),mul(up,(b.height-2*(y-b.top))/(b.height*f))))
 const ox=98.44-.326*cos(.833)-.662*sin(.833),oy=-60.11-.326*sin(.833)+.662*cos(.833)
 const c=cos(.833-1.087),s=sin(.833-1.087),local=p=>[p[0]*c+p[1]*s,p[1]*c-p[0]*s,p[2]]
 const a=local(sub(eye,[ox,oy,2.57])),d=local(ray)
 const pad=min(.425,norm(a)*16/(b.height*f))
 let lo=.03,hi=80
 for(let i=0;i<3;i++){
   const left=[-.193,-.78,.44][i]-pad,right=[1.961,.78,1.552][i]+pad
   if(abs(d[i])<1e-6){if(a[i]<left||a[i]>right)return false;continue}
   const u=(left-a[i])/d[i],w=(right-a[i])/d[i]
   lo=max(lo,min(u,w));hi=min(hi,max(u,w))
 }
 return hi>=lo
}
function manip(){
 let pts=new Map(),last=null
 const mid=()=>{let q=[...pts.values()];return q.length===1?[...q[0],0]:[...lerp(q[0],q[1],.5),norm(sub(q[0],q[1]))]}
 const move=(x,y)=>{
  shopStage.manualView()
  const {right,up}=axes(v),r=2*v.dist*tan(v.fov*rad/2)/atlas.clientHeight
  v.target=add(v.target,add(mul(right,-x*r),mul(up,y*r)))
 }
 function rotate(dx,dy){
  shopStage.manualView()
  if(track<0&&!detached&&aboard.has(id)){seatLook[0]+=dx*.006;seatLook[1]=clamp(seatLook[1]+dy*.004,-1.68,1.68);return}
  v.yaw+=dx*.006;v.pitch=clamp(v.pitch+dy*.004,-1.14,1.5707)
 }
 const zoom=k=>{shopStage.manualView();if(track<0&&!detached&&aboard.has(id)){seatLook[2]=clamp(seatLook[2]*k,.56,1.38);return}v.dist=clamp(v.dist*k,shopStage.playing()?.46:1.15,452)}
 function rails(){
  let eye=axes(v).eye
  if(eye[2]<level+.24)v.target[2]+=level+.24-eye[2]
  invalidate()
 }
 atlas.oncontextmenu=e=>e.preventDefault()
 let ignite=null
 atlas.onpointerdown=e=>{
  if(pts.size>=2)return
  ignite=(!pts.size&&e.button===0&&!e.shiftKey&&!screening.active&&(canIgnite()||hitKeys(e.clientX,e.clientY)))?[e.pointerId,e.clientX,e.clientY,id>=172]:null
  releaseGlide();quitShow()
  pts.set(e.pointerId,[e.clientX,e.clientY]);last=mid();atlas.setPointerCapture(e.pointerId)
 }
 atlas.onpointermove=e=>{
  if(!pts.has(e.pointerId)||!last)return
  pts.set(e.pointerId,[e.clientX,e.clientY])
  if(ignite&&Math.hypot(e.clientX-ignite[1],e.clientY-ignite[2])>6)ignite=null
  const p=mid(),dx=p[0]-last[0],dy=p[1]-last[1]
  if(track>=0){
    if(pts.size===2&&last[2]>4)scrub(meters+(p[2]-last[2])*.013)
    else{look[0]+=dx*.006;look[1]=clamp(look[1]+dy*.004,-1.42,1.42);walkpose()}
  }else if(pts.size===2||e.shiftKey||(e.buttons&6)){
    if(!detached&&aboard.has(id))rotate(dx,dy);else move(dx,dy)
    if(p[2]>4&&last[2]>4)zoom(last[2]/p[2])
  }else rotate(dx,dy)
  last=p;rails()
 }
 atlas.onpointercancel=atlas.onlostpointercapture=atlas.onpointerup=e=>{
  if(ignite&&ignite[0]===e.pointerId&&e.type==='pointerup'&&Math.hypot(e.clientX-ignite[1],e.clientY-ignite[2])<=6){
    if(ignite[3])$('#hearPiano').click()
    else fireAt(e.clientX,e.clientY)
  }
  ignite=null;pts.delete(e.pointerId);last=pts.size?mid():null
 }
 atlas.onwheel=e=>{e.preventDefault();releaseGlide();quitShow();if(track>=0)return scrub(meters-clamp(e.deltaY,-160,160)*.004);zoom(Math.exp(clamp(e.deltaY,-160,160)*.00145));rails()}
 window.addEventListener('keydown',e=>{
  if(screening.active&&e.key==='Escape'){e.preventDefault();endFilm();return}
  if(screening.active&&e.key===' '&&!e.target.closest('button')){e.preventDefault();pauseFilm();return}
  if($('dialog[open]')||e.target.closest('button,a,input,textarea')||e.altKey||e.metaKey||e.ctrlKey)return
  const [dx,dy]=({ArrowLeft:[-13,0],ArrowRight:[13,0],ArrowUp:[0,15],ArrowDown:[0,-15]})[e.key]||[0,0]
  if(track>=0){
   if(dy)scrub(meters+Math.sign(dy)*.165)
   else if(dx){look[0]+=dx*.009;walkpose();invalidate()}
   else if(e.key===' ')play()
   else if(e.key==='Escape')camera(id)
   else if(e.key==='0')walk(track)
   else return
   e.preventDefault();return
  }
  if(glide&&(dx||dy||'+=-'.includes(e.key)))releaseGlide()
  if(festival.sequence>=0&&e.key===' '){e.preventDefault();festival.held=!festival.held;info();return}
  if(festival.sequence>=0&&(dx||dy||'0+=-'.includes(e.key)||e.key==='Escape'))quitShow()
  if(dx||dy){e.preventDefault();rotate(dx,dy)}
  else if(['+','='].includes(e.key))zoom(.88)
  else if(e.key==='-')zoom(1.13)
  else if(e.key===' '&&shopStage.playing()){e.preventDefault();shopStage.toggle()}
  else if(e.key===' '){e.preventDefault();paused=!paused;info()}
  else if(e.key==='0')camera(id)
  else return
  rails()
 })
}
function download(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function notes(){
 let infoString=''
 function update(){
  $('#text').textContent=infoString+'\n'+($('#idea').value.trim()||'')
  $('#notice').textContent=''
 }
 act('#addnote',()=>{
  let c=regions[region]
  const tr=travel(sec,!!dusk)
  $('#noteTitle').textContent=c[1]+' · '+CAMS[id][0]
  $('#prompt').textContent=c[4]
  let fmt=(a)=>a.map(x=>x.toFixed(2)).join(', ')
  infoString='潮汐圣山　'+(region?c[0]+' 区':'总图')+'　'+(tideLine.atStop()?$('#spot').textContent:CAMS[id][0])+' #'+id+'\n'+tideLabels[tide]+' '+point(level,2)+' m / '+skyLabel()+' / '+paletteNames[g.paletteId]+' / '+(g.cinema?'电影光影':'基础光照')+' / 电车 '+sec.toFixed(2)+' s，'+tr.name+'\n眼点 ['+fmt(axes(v).eye)+'] → ['+fmt(v.target)+']，垂直视角 '+v.fov+'°'
  if(tideLine.atStop()){
   $('#noteTitle').textContent=$('#spot').textContent
   infoString+='\n重看这个站台　https://478201622.github.io/mont-maree/island.html'+tideLine.cueLink()
  }
  else if(shopStage.playing())infoString+='\n重看这段人物动作　https://478201622.github.io/mont-maree/island.html'+shopStage.cueLink()
  else if(id>=67)infoString+='\n灯会进度 '+festival.t.toFixed(2)+' s'+(festival.sequence>=0?'，导览 '+festival.local.toFixed(2)+' s':'')
  if(track>=0){
   $('#noteTitle').textContent=c[1]+' · '+DATA.walks[track].label
   infoString+='\n漫步 '+DATA.walks[track].label+'，距离起点 '+meters.toFixed(3)+' m，转向 '+fmt(look)+' rad'
   const turn=Math.atan2(sin(look[0]),cos(look[0]))/rad
   infoString+='\n重看这一步　https://478201622.github.io/mont-maree/island.html#WALK-'+[track+1,meters.toFixed(3),(look[1]/rad).toFixed(3),turn.toFixed(3)].join('-')
  }
  if($('#idea').dataset.camera!==String(id))$('#idea').value=''
  $('#idea').dataset.camera=id;update()
  $('#edit').showModal()
 })
 $('#idea').oninput=update
 act('#copy',async()=>{
  const t=$('#text').textContent
  try{
   await navigator.clipboard.writeText(t)
   $('#notice').textContent='已复制。可与朋友分享此处的风景。'
  }catch{
   const r=document.createRange();r.selectNodeContents($('#text'))
   const s=window.getSelection();s.removeAllRanges();s.addRange(r)
   $('#notice').textContent='已选中。按 Ctrl + C 复制，或保存为文本。'
  }
 })
 act('#save',()=>download(new Blob(['\uFEFF'+$('#text').textContent],{type:'text/plain;charset=utf-8'}),'圣山手记_'+CAMS[id][0]+'.txt'))
 act('#shot',()=>atlas.toBlob(b=>download(b,'浮桥大港_'+CAMS[id][0]+'_'+tideLabels[tide]+'.png')))
 act('#help',()=>$('#guide').showModal())
}
async function start(){
 g=await graphics(atlas,message=>{$('#load span').textContent=message})
 regional.install();solar.install();installShows();walkControls();tideLine.install();shopStage.install()
 buttons('#setOptions',['留白','候船时分'],i=>{g.wharfDressed=!!i;nearPanel();invalidate()})
 act('#hearPiano',()=>$('#walkSound').click())
 buttons('#places05',sight05.map(code=>places05[code].label),i=>camera(places05[sight05[i]].cams[0]))
 buttons('#zones',['总图','A','B','C','D','E','群岛','街窗','新景'],i=>district(i))
 $$('#zones button').forEach((el,i)=>{el.title=regions[i][1];el.setAttribute('aria-label',(i?regions[i][0]+' ':'')+regions[i][1])})
 buttons('#water',tideLabels,i=>{quitShow();waterLevel(i)});buttons('#light',['晴昼','蓝暮','细雨','斜阳'],i=>{quitShow();light(i)})
 buttons('#finishes',paletteNames,i=>{setFinish(i)})
 buttons('#stoneViews',['南港','半山','西岸','北崖','潮线','街基'],i=>bridgeView(i))
 setFinish(1)
 act('#film',()=>{g.cinema=1-g.cinema;$('#film').setAttribute('aria-pressed',String(!!g.cinema));invalidate()})
 act('#holdLight',()=>{holdLight=!holdLight;$('#holdLight').setAttribute('aria-pressed',String(holdLight))})
 act('#route',()=>{quitShow();way=!way;labels=false;if(way){stopRoute();id=9;v=viewFrom(CAMS[9]);tideLine.resize()}info()})
 act('#labelBtn',()=>{quitShow();labels=!labels;way=false;if(labels&&v.dist<34){stopRoute();id=0;v=viewFrom(CAMS[0])}info()})
 act('#pause',()=>{paused=!paused;info()})
 act('#reset',()=>track>=0?walk(track):tideLine.atStop()?tideLine.center():camera(id))
 act('#speed',()=>{speed=speed===1?4:speed===4?12:1;info()})
 $('#time').oninput=e=>{sec=+e.target.value;paused=true;info()}
 paused=refreshWait();festival.held=paused
 const locationView=()=>{
  const hash=location.hash.substring(1).toUpperCase()
  if(screening.active)endFilm()
  const reel=hash.match(/^(SHOW|FILM|FILM90|FILM60|FILM110|STORY|CIRCLE|JOURNEY)(?:-(\d+(?:\.\d+)?))?$/)
  const special=hash==='FEST'
  district(('ABCDEFGH'.includes(hash)&&hash.length===1)?'ABCDEFGH'.indexOf(hash)+1:0)
  if(reel){startFilm(reel[1]==='JOURNEY'?164:reel[1]==='CIRCLE'?132:['STORY','FILM110'].includes(reel[1])?110:['SHOW','FILM60'].includes(reel[1])?60:90,false,reel[2]===undefined?null:Number(reel[2]));return}
  const sceneShop=hash.match(/^(BREAD|GLASS|RECORD|CAFE)(-FOLLOW)?(?:-(\d+(?:\.\d+)?))?$/)
  if(sceneShop&&!DATA.lite){
    const k=shopStage.names.indexOf(sceneShop[1])
    shopStage.choose(k,sceneShop[3],!!sceneShop[2]);return
  }
  const stand=hash.match(/^(PLATFORM|GOODBYE)(?:-([1-7])(?:-(-?\d+(?:\.\d+)?))?)?$/)
  if(stand){tideLine.platform(+(stand[2]||1)-1,stand[3]===undefined?null:Number(stand[3]),stand[1]==='GOODBYE');return}
  const scene28=hash.match(/^(POST|LIFT|WAVE|WINDOW28)(?:-(\d+(?:\.\d+)?))?$/)
  if(scene28){tideLine.vignette(({POST:184,LIFT:185,WAVE:186,WINDOW28:187})[scene28[1]],scene28[2]===undefined?null:+scene28[2]);return}
  const railView=hash.match(/^(LOOP|ROOF|R28)(?:-(\d+(?:\.\d+)?))?$/)
  if(railView){tideLine.board(railView[1]==='ROOF'?183:182,railView[2]===undefined?null:+railView[2],railView[1]==='R28');return}
  if(hash==='CABLE'||hash==='DIAL'){if(!DATA.lite)tideLine.connect(hash==='CABLE'?'cable':'dial');else tideLine.board();return}
  if(hash==='MUSIC'){regional.expand(true);$('#showTracks').scrollIntoView({block:'nearest'});return}
  const sun=hash.match(/^TIME(?:-(\d+(?:\.\d+)?))?(?:-(\d{1,3}))?$/)
  if(sun){
    const k=Number(sun[2]||0)
    if(CAMS[k]){district(max(0,regions.findIndex(z=>z[6].includes(k))),false);camera(k)}
    solar.set(Number(sun[1]||0),!sun[1]&&!refreshWait());info();return
  }
  if(['RF-13','RF13'].includes(hash)&&shipCams[1]){district(8,false);camera(shipCams[1]);return}
  if(hash==='CORAL-HIGH'){
   district(8,false);camera(places05.CORAL.cams[0])
   dTide=null;tide=0;level=ts[0];info();invalidate();return
  }
  if(sight05.includes(hash)){district(8,false);camera(places05[hash].cams[0]);return}
  const art=hash.match(/^P([0-3])(?:-(137|138|139|140|141|142))?(?:-(SUN|DAY|DUSK|RAIN))?$/)
  if(art){
   setFinish(Number(art[1]));bridgeView(art[2]?Number(art[2])-137:0)
   light(({SUN:3,DAY:0,RAIN:2,DUSK:1})[art[3]]??1)
   tone=dusk;wet=rain;return
  }
  const movie=hash.match(/^(SUN|DAY|RAIN|DUSK)([0-9]{1,3})$/)
  if(movie&&CAMS[+movie[2]]){
   const k=+movie[2]
   district(max(0,regions.findIndex(x=>x[6].includes(k))),false);camera(k)
   light({SUN:3,DAY:0,RAIN:2,DUSK:1}[movie[1]])
   tone=dusk;wet=rain;return
  }
  if(hash==='NORTH'){district(6,false);camera(100);return}
  if(special){festival.held=refreshWait();goTour(0);return}
  const found=hash.match(/^([A-H])?([0-9]{1,3})$/)
  if(found&&CAMS[+found[2]]){
   let n=found[1]?'ABCDEFGH'.indexOf(found[1])+1:regions.findIndex(x=>x[6].includes(+found[2]))
   district(max(0,n),false);camera(+found[2])
  }

  const door=hash.match(/^WALK-(\d{1,2})(?:-(\d+(?:\.\d+)?)(?:-(-?\d{1,3}(?:\.\d+)?)(?:-(-?\d{1,3}(?:\.\d+)?))?)?)?$/)
  if(door&&!DATA.lite&&tr[+door[1]-1]){
   walk(+door[1]-1,door[2]===undefined&&!refreshWait())
   if(door[2]!==undefined){
    look=[Number(door[4]||0)*rad,clamp(Number(door[3]||0)*rad,-1.42,1.42)]
    scrub(Number(door[2]))
   }
   return
  }
  const trip=hash.match(/^W([0-9]{1,2})$/)
  if(trip)walk(+trip[1],!refreshWait())
 }
 locationView();window.addEventListener('hashchange',locationView)
 notes();manip()
 window.addEventListener('resize',()=>{if(!screening.active&&id===172&&track<0)framePavilion();if(!screening.active&&id===9)tideLine.resize();shopStage.resize();invalidate()})
 atlas.addEventListener('webglcontextlost',()=>{$('#load').hidden=false;$('#load span').textContent='图形设备暂时不可用，请刷新后再试。'})
 draw();$('#load').hidden=true;document.body.dataset.ready='1'
 requestAnimationFrame(frame)
}
start().catch(e=>{$('#load span').textContent='请用开启 WebGL 2 的新版 Chrome 或 Edge 打开。'+e.message;console.error(e.stack)})
}
