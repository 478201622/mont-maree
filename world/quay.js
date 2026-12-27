async function enterMaree(DATA,PAYLOAD,MAREE_AUDIO){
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

const canvas=$('#world'),labels=['晴昼','蓝暮','细雨'],ts=[2.4,.8,-1.6,-4.2],tides=['满潮','平潮','低潮','大退潮']
let v=viewFrom(CAMS[0]),id=0,weather=0,tide=1,level=.8,tone=0,rain=0,sec=1.2,scalePerson=true
let track=-1,meters=0,look=[0,0],walking=false,rate=1,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let stamp=0,g,dirty=true,stats=null
function group(sel,titles,handler){
 const el=$(sel)
 for(let [i,s]of titles.entries()){
  let b=document.createElement('button');b.textContent=s;b.setAttribute('aria-label',s);b.onclick=()=>handler(i);b.dataset.i=String(i+1).padStart(2,'0');el.append(b)
 }
}
function active(sel,n){$$(sel+' button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))}
function update(){
 active('#weather',weather);active('#cams',track<0?id:-1);active('#water',tide);active('#walks',track)
 $('#scale').setAttribute('aria-pressed',String(scalePerson))
 $('#pause').textContent=paused?'继续':'暂停'
 $('#play').textContent=walking?'Ⅱ':'▶'
 $('#pace').textContent=rate+'×'
 $('#kicker').textContent=track<0?'VIEW　/　'+String(1+id).padStart(2,'0'):'WALK　/　0'+(track+1)
 $('#viewname').textContent=track<0?CAMS[id][0]:tr[track].label
 $('#legend').textContent=labels[weather]+'　·　'+tides[tide]+'　·　'+(track<0?'拖动环视，滚轮缩放':'按住画面环视，松开保留朝向')
 $('#tip').textContent=track<0?'选路线后自动前行。拖动进度条可随时停留，拖动画面环视。':(window.innerWidth<=900?'拖动进度条前后走，点左侧按钮暂停或继续。选择机位可退出漫步。':'空格暂停，方向键前后走。双击画面恢复朝向，选机位退出漫步。')
 $('#path').max=tr[max(0,track)].total
 dirty=true
}
function camera(i){
 id=i;track=-1;meters=0;walking=false;v=viewFrom(CAMS[id]);look=[0,0]
 if(axes(v).eye[2]<ts[tide]+.24){tide=CAMS[id][4];level=ts[tide]}
 update()
}
function atmosphere(i){weather=i;update()}
function waterLevel(i){
 if(axes(v).eye[2]<ts[i]+.23&&track<0)camera(0)
 tide=i;update()
}
function walk(i,play=true){
 track=i;meters=0;walking=play;paused=false;look=[0,0];walkpose();update()
}
function scrub(x){if(track<0)walk(0,false);meters=clamp(x,0,tr[track].total);walking=false;walkpose();update()}
function play(){
 if(track<0)return walk(0)
 if(meters>=tr[track].total-.01)meters=0
 walking=!walking
 if(walking)paused=false
 walkpose();update()
}
function draw(){
 if(track>=0)walkpose()
 const aspect=canvas.clientWidth/canvas.clientHeight
 const adjusted=aspect<1.38?{...v,fov:min(101,2*Math.atan(tan(v.fov*rad*.5)*(1.38/max(.59,aspect))**(track>=0?.29:(id===0||id===9?.88:.5)))/rad)}:v
 stats=g.render(adjusted,level,tone,17,sec,false,rain,scalePerson)
 $('.nautical svg').style.transform='rotate('+(-v.yaw/rad)+'deg)'
 $('#height').textContent=(level>=0?'+':'−')+abs(level).toFixed(2)+' m'
 $('#path').value=meters
 $('#distance').textContent=track<0?'':meters.toFixed(1)+' / '+tr[track].total.toFixed(1)+' m'
 dirty=false
}
function frame(t){
 const delta=min((t-stamp)*.001,.14)
 if(!document.hidden&&(delta>=.031||dirty)){
  stamp=t
  if(!paused){
   sec+=delta
   if(track>=0&&walking){
    meters=min(tr[track].total,meters+delta*rate*1.39)
    if(meters>=tr[track].total){walking=false;update()}
   }
   dirty=true
  }
  const step=(x,y,v)=>{if(x===y)return x;dirty=true;return x+Math.sign(y-x)*min(abs(y-x),delta*v)}
  level=step(level,ts[tide],2.18);tone=step(tone,+!!(weather===1),1.66);rain=step(rain,+(weather===2),1.38)
  if(dirty)draw()
 }
 requestAnimationFrame(frame)
}
function bind(){
 const pointers=new Map()
 const current=()=>{let pts=[...pointers.values()];return pts.length===1?[...pts[0],0]:[...lerp(pts[0],pts[1],.5),norm(sub(pts[0],pts[1]))]}
 let prev
 const zoom=d=>{if(track>=0)return;v.dist=clamp(v.dist*Math.exp(d),.23,92);dirty=true}
 const turn=(x,y)=>{
  if(track>=0){look=[look[0]+x,clamp(look[1]+y,-1.31,1.31)]}
  else{v.yaw-=x;v.pitch=clamp(v.pitch-y,-1.24,1.544)}
  dirty=true
 }
 canvas.onpointerdown=e=>{
  if(pointers.size>=2)return
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);prev=current();canvas.focus({preventScroll:true})
 }
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  const a=current(),dx=a[0]-prev[0],dy=a[1]-prev[1]
  if(track<0&&(pointers.size===2||e.shiftKey||e.buttons===2)){
   const {right,up,f}=axes(v),k=v.dist*2/(canvas.clientHeight*f)
   v.target=add(v.target,add(mul(right,-dx*k),mul(up,dy*k)))
   if(prev[2]&&a[2])zoom(Math.log(prev[2]/a[2]))
   dirty=true
  }else turn(dx*.005,-dy*.005)
  prev=a
 }
 canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);if(pointers.size)prev=current()}
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onwheel=e=>{e.preventDefault();if(track>=0)scrub(meters-e.deltaY*.003);else zoom(clamp(e.deltaY,-300,300)*.0014)}
 canvas.ondblclick=()=>{if(track<0)camera(id);else{look=[0,0];dirty=true}}
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT'||(e.code==='Space'&&e.target.tagName==='BUTTON'))return
  const k=e.code
  if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Escape'].includes(k))e.preventDefault()
  if(k==='Space'){if(track<0)$('#pause').click();else play()}
  if(k==='Escape')camera(id)
  if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(k)){
   let s=k==='ArrowUp'||k==='KeyW'?1:-1
   if(track>=0)scrub(meters+s*.25);else zoom(-s*.084)
  }
  if(k==='ArrowLeft'||k==='KeyA')turn(-.078,0)
  if(k==='ArrowRight'||k==='KeyD')turn(.078,0)
 })
 $('#path').oninput=e=>scrub(+e.target.value)
 $('#play').onclick=play
 $('#pace').onclick=()=>{rate=rate===1?2:rate===2?.5:1;update()}
 $('#pause').onclick=()=>{paused=!paused;if(track>=0)walking=!paused&&meters<tr[track].total;update()}
 $('#home').onclick=()=>{if(track===-1)camera(id);else walk(track,false)}
 $('#scale').onclick=()=>{scalePerson=!scalePerson;update()}
 $('#snap').onclick=()=>canvas.toBlob(blob=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='小港_'+$('#viewname').textContent+'_'+labels[weather]+'_'+tides[tide]+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)})
 window.addEventListener('resize',()=>dirty=true)
 canvas.addEventListener('webglcontextlost',()=>{$('#wait').hidden=false;$('#wait span').textContent='显卡设备暂时不可用，请刷新页面。'})
}
async function start(){
 g=await graphics(canvas)
 group('#cams',CAMS.map(c=>c[0]),camera);group('#water',tides,waterLevel);group('#weather',labels,atmosphere)
 group('#walks',tr.map(x=>x.short),i=>walk(i))
 bind()
 let opts=new URLSearchParams(location.hash.slice(1)),cam=+opts.get('cam')
 if([0,1,2].includes(+opts.get('weather')))weather=+opts.get('weather')
 tone=Number(weather===1);rain=Number(weather===2)
 if(opts.get('scale')==='0')scalePerson=false
 camera(CAMS[cam]?cam:0)
 if(opts.has('walk')&&tr[+opts.get('walk')])walk(+opts.get('walk'))
 draw();$('#wait').hidden=true;document.body.dataset.ready='1';requestAnimationFrame(frame)
}
start().catch(e=>{console.error(e.stack);$('#wait span').textContent='请在启用 WebGL 2 的 Chrome 或 Edge 中打开。'+e.message})
}
