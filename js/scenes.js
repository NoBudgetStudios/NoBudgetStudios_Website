/* Real-time 3D scenes, drawn with plain WebGL2: the Mechanis Obscura lock and the Vox Ultima corridor.
   games.js runs the rules. If a browser can't draw these, the simple picture versions stay in place. */
(function () {
  const VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
  const HEAD = `#version 300 es
precision highp float;precision highp int;out vec4 O;uniform vec2 R;uniform float T;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.13+7.)*.28+vn(p*4.4+3.)*.17;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
  const POST = HEAD + `uniform sampler2D S;uniform float vhs,glow,noise,white,shake;
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 tap(vec2 u){return textureLod(S,u,0.).rgb;}
vec3 smoothTap(vec2 u){vec2 px=1./vec2(textureSize(S,0));vec3 m=tap(u);
  float a=lum(aces(tap(u+px*vec2(-.5,-.5)))),b=lum(aces(tap(u+px*vec2(.5,-.5)))),c=lum(aces(tap(u+px*vec2(-.5,.5)))),d=lum(aces(tap(u+px*vec2(.5,.5)))),e=lum(aces(m));
  float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<.05)return m;
  vec2 g=vec2((c+d)-(a+b),(a+c)-(b+d));g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));
  g=clamp(g/(min(abs(g.x),abs(g.y))+.02),-6.,6.)*px;return .5*(tap(u-g*.17)+tap(u+g*.17))*.5+.25*(tap(u-g*.5)+tap(u+g*.5));}
void main(){vec2 u=gl_FragCoord.xy/R,c=u-.5;float t=floor(T*24.)/24.;
  if(vhs>0.){float band=smoothstep(.06,0.,abs(fract(u.y+T*.07)-.5))*(.25+noise);u.x+=vhs*(vn(vec2(u.y*260.,t*40.))-.5)*(.0012+.007*band+.003*noise*noise);u.y+=shake*(h1(t)-.5)*.012;}
  float ca=(.0012+.004*vhs*noise)*(.4+dot(c,c)*4.);
  vec3 col=smoothTap(u);col.r=mix(col.r,tap(u+c*ca*3.+vec2(ca,0)).r,.85);col.b=mix(col.b,tap(u-c*ca*3.-vec2(ca,0)).b,.85);
  vec3 b=textureLod(S,u,2.5).rgb*.3+textureLod(S,u,4.).rgb*.3+textureLod(S,u,5.5).rgb*.25+textureLod(S,u,7.).rgb*.15;
  col=mix(col,b,glow);
  col=aces(col*1.1);
  col*=1.-dot(c,c)*(vhs>0.?1.15:.95);
  if(vhs>0.){col*=.95+.05*sin(gl_FragCoord.y*2.1);col=mix(vec3(lum(col)),col,.9);}
  col+=(h2(gl_FragCoord.xy+fract(t)*91.)-.5)*(vhs>0.?.07+.05*noise:.028);
  col=mix(col,vec3(1.,.985,.93),white);
  O=vec4(pow(max(col,0.),vec3(.95)),1.);}`;

  /* ------------------------------------------------ The lock */
  const LOCK = HEAD + `uniform vec3 ang;uniform vec2 tilt;uniform vec2 lamp;uniform vec3 lit;uniform float open,hover,blink,lit0;uniform float g[6];uniform vec4 G[6];uniform vec3 G2[6];uniform int NG,NR,NI;uniform vec2 look;uniform sampler2D face;
#define PI 3.14159265
float ex(float d,float z,float h,float r){vec2 w=vec2(d+r,abs(z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
float M;// material of the nearest thing
// A gear: teeth on the rim, spokes inside
float gear(vec3 p,float r,float n,float a,float h,float sp){float l=length(p.xy);if(l>r+.25||abs(p.z)>h+.25)return max(max(l-r-.12,abs(p.z)-h-.04),.1);
  float t=atan(p.y,p.x)-a;float d=l-r-.045*clamp(cos(t*n)*2.2,-1.,1.);
  float s=2.*PI/sp,q=mod(t+s*.5,s)-s*.5;float win=max(abs(l-r*.52)-r*.27,.055*r+.022-abs(sin(q)*l));d=max(d,-win);d=max(d,.07*r-l);
  float z=p.z;float lip=smoothstep(.02,.0,abs(l-r*.86)-.012)*.018;return ex(d,z,h-lip,.014);}
float ring(vec3 p,float ri,float ro,float a,float n,float k){
  float l0=length(p.xy);
  // Opening: eight wedges slide apart
  float o=clamp(open*1.6-k*.22,0.,1.);o=o*o*(3.-2.*o);float wedge=-1.;
  if(o>0.){float s=PI*.25,b=atan(p.y,p.x),id=floor(b/s)+.5;vec2 e=vec2(cos(id*s),sin(id*s));p.xy-=e*o*2.6;p.z-=o*.25;float across=abs(dot(p.xy,vec2(-e.y,e.x))),along=dot(p.xy,e);wedge=across*cos(s*.5)-along*sin(s*.5);wedge+=.01*o;}
  float l=length(p.xy);if(o==0.&&(l0>ro+.3||l0<ri-.3||abs(p.z)>.4))return max(max(max(l0-ro-.12,ri-l0-.05),abs(p.z)-.2),.1);
  p.xy=rot(a)*p.xy;float t=atan(p.x,p.y);float mid=(ri+ro)*.5,w=(ro-ri)*.5;
  float R1=ro+(n>0.?.05*clamp(cos(t*n)*2.2,-1.,1.):0.);float d=max(l-R1,ri-l);
  float s=PI*.25,q=mod(t,s)-s*.5;                       // slots sit between the eight stops
  float slot=length(vec2(max(abs(q)*mid-.13*mid,0.),l-mid))-w*.30;d=max(d,-slot);
  float z=p.z;float groove=smoothstep(.012,.004,abs(abs(l-mid)-w*.78))*.012+smoothstep(.010,.003,abs(abs(q)-s*.5)*l)*smoothstep(w*.72,w*.7,abs(l-mid))*step(w*.5,abs(l-mid))*.012;
  float r=ex(d,z,.075-groove,.016);
  float q2=mod(t+s*.5,s)-s*.5;float up=step(abs(t),s*.5);
  vec3 b=vec3(sin(q2)*l,cos(q2)*l-mid,z-.075);
  if(up>.5){float col=length(vec2(length(b.xy)-w*.42,b.z))-.022;r=min(r,col);float bulb=length(b*vec3(1.,1.,1.25))-w*.36;if(bulb<r){r=bulb;M=10.+k;}}
  else{float sc=ex(length(b.xy)-w*.19,b.z,.022,.010);sc=max(sc,-max(abs(b.x+b.y*.3)-.007,.012-b.z));r=min(r,sc);}
  return o>0.?max(r,wedge):r;}
float map(vec3 p){M=1.;
  float d=1e5,e,m=1.;
  for(int i=0;i<NR;i++){float k=float(i);M=2.+k;e=ring(p-vec3(0,0,.09*k),i==0?1.13:i==1?.71:.36,i==0?1.55:i==1?1.09:.67,i==0?ang.x:i==1?ang.y:ang.z,i==0?48.:0.,k);if(e<d){d=e;m=M;}}
  // the eye
  float os=open*open;vec3 q=p-vec3(0,-3.5*os,.13-1.2*open);float l=length(q);
  if(l<.6){e=l-.285;if(e<d){d=e;m=5.;}float a=mix(.95,-.06,blink);float sh=abs(l-.312)-.012;vec3 v=q;v.yz=rot(-a)*q.yz;vec3 y=q;y.yz=rot(a)*q.yz;e=max(sh,-v.y);e=min(e,max(sh,y.y));if(e<d){d=e;m=6.;}
    e=length(vec2(length(q.xy)-.335,q.z+.02))-.028;if(e<d){d=e;m=6.;}}else d=min(d,l-.45);
  // gears driven by the outer ring
  for(int i=0;i<NG;i++){e=gear(p-G[i].xyz,G[i].w,G2[i].x,g[i],.072,G2[i].y);if(e<d){d=e;m=G2[i].z;}}
  // the wall with its round shaft, and the rim around it
  l=length(p.xy);vec2 pn=abs(mod(p.xy+vec2(.0,.6),vec2(1.5,2.4))-vec2(.75,1.2))-vec2(.56,.98);float bev=smoothstep(.10,.0,max(pn.x,pn.y))*.05;
  e=max(p.z+.62-bev,1.71-l);e*=.9;if(e<d){d=e;m=1.;}
  e=ex(abs(l-1.66)-.07,p.z+.56,.07,.02);if(e<d){d=e;m=9.;}
  float rib=.05*smoothstep(.3,.1,abs(mod(p.z,.6)-.3));e=max(1.66-l-rib,p.z+.62);if(e<d){d=e;m=9.;}
  M=m;return d*.72;}
vec3 env(vec3 r){float a=smoothstep(.12,.0,abs(r.x*.8+r.y*.35-.42))*smoothstep(-.4,.5,r.z+.4),b=smoothstep(.09,.0,abs(r.y-.62-r.x*.15));
  float lines=.65+.35*smoothstep(.0,.1,abs(fract(r.x*5.+r.y*2.)-.5)-.12);
  return vec3(.035,.018,.012)+vec3(1.,.72,.42)*a*1.5*lines+vec3(1.,.82,.6)*b*1.1*lines+vec3(.9,.06,.03)*.55*smoothstep(-.15,-.85,r.y)+vec3(.07,.09,.13)*smoothstep(.2,1.,-r.x);}
vec3 lampPos(int i){float a=i==0?ang.x:i==1?ang.y:ang.z,r=i==0?1.34:i==1?.9:.515;return vec3(sin(a)*r,cos(a)*r,.24+.09*float(i));}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;float asp=R.x/R.y;float zoom=min(1.,asp/1.02);
  vec3 ro=vec3(tilt*vec2(1.25,.95),mix(5.85,3.0,smoothstep(.25,1.,open))/zoom);ro.y-=.24*(1.-open);
  vec3 f=normalize(vec3(tilt*vec2(.18,.14)-vec2(0.,.25*(1.-open)),0.)-ro),r=normalize(cross(f,vec3(0,1,0))),up=cross(r,f);vec3 rd=normalize(u.x*r+u.y*up+2.55*f);
  float t=max((ro.z-1.0)/-rd.z,0.),m=0.,ts=.04,sh=1.,oc=0.,os=1.,h0=0.,mx=1.;int st=0,c=0;vec3 hp=vec3(0),n=vec3(0),ld=vec3(0,0,1),L0=vec3(lamp,1.9);
  for(int i=0;i<NI;i++){ // first find the surface, then its slope, its crevices and its shadow
    vec3 k=c==0?vec3(1,-1,-1):c==1?vec3(-1,-1,1):c==2?vec3(-1,1,-1):vec3(1);float ee=.0012+.0006*t;h0=.045*float((c+1)*(c+1))*.55;
    vec3 q=st==0?ro+rd*t:st==1?hp+k*ee:st==2?hp+n*h0:hp+n*.012+ld*ts;float d=map(q);
    if(st==0){if(d<.00045*t){hp=q;m=M;st=1;c=0;}else{t+=d;if(t>14.||i>96)break;}}
    else if(st==1){n+=k*d;if(++c>3){n=normalize(n);st=2;c=0;}}
    else if(st==2){oc+=(h0-d/.72)*os;os*=.62;if(++c>3){st=3;ld=L0-hp;mx=length(ld);ld/=mx;if(dot(n,ld)<=0.){sh=0.;break;}}}
    else{d/=.72;sh=min(sh,10.*d/ts);ts+=clamp(d*.8,.03,.22);if(sh<.01||ts>mx||++c>26)break;}}
  bool hit=st>0;sh=clamp(sh,0.,1.);
  vec3 p=ro+rd*t,col=vec3(0);
  float bt=(ro.z+2.6)/-rd.z;vec3 bp=ro+rd*bt;             // whoever waits at the end of the shaft
  if(!hit||bt<t){float k=length(bp.xy);vec2 fu=(bp.xy*vec2(1,1)+vec2(0,-.0))/3.7+.5;vec3 im=texture(face,clamp(fu,0.,1.)).rgb;im*=im*1.15;im+=.004;float on=smoothstep(.3,.95,open);col=im*(.03+2.1*on)*smoothstep(1.95,1.2,k);col+=vec3(.5,.02,.01)*.05*(1.-on);}
  else{vec3 alb=vec3(.55,.33,.13);float ro_=.32,me=1.;vec3 em=vec3(0);
    vec2 tp=p.xy;int ri=m<2.5?0:m<3.5?1:2;if(m>1.5&&m<4.5){float a=ri==0?ang.x:ri==1?ang.y:ang.z;tp=rot(a)*p.xy;}
    float wear=fbm(tp*5.+m*7.),fine=vn(vec2(length(tp)*140.,atan(tp.y,tp.x)*3.))*.6+vn(tp*60.)*.4;
    if(m<1.5){float gr=fbm(vec2(p.x*9.,p.y*.9)+3.)*.7+vn(vec2(p.x*60.,p.y*3.))*.3;alb=mix(vec3(.085,.016,.010),vec3(.20,.045,.022),gr);ro_=.42;me=0.;}
    else if(m<2.5)alb=vec3(.62,.39,.15);else if(m<3.5)alb=vec3(.40,.215,.115);else if(m<4.5)alb=vec3(.66,.45,.20);
    else if(m<5.5){vec3 q=normalize(p-vec3(0,-3.5*open*open,.13-1.2*open));vec3 gz=normalize(vec3(look,1.));float a=acos(clamp(dot(q,gz),-1.,1.));vec3 tx=normalize(cross(vec3(0,1,0),gz)),ty=cross(gz,tx);float an=atan(dot(q,ty),dot(q,tx));
      float iris=smoothstep(.62,.56,a)*smoothstep(.20,.26,a),fib=.45+.75*vn(vec2(an*22.,a*9.))+.4*vn(vec2(an*60.,3.));alb=vec3(.006);ro_=.08;me=0.;
      vec3 ic=mix(vec3(1.,.13,.03),vec3(1.,.72,.34),lit0);em=ic*iris*fib*1.35*(.7+.3*smoothstep(.55,.25,a))+ic*.9*smoothstep(.035,.0,abs(a-.60));}
    else if(m<6.5)alb=vec3(.52,.30,.12);else if(m<7.5)alb=vec3(.60,.37,.15);else if(m<8.5)alb=vec3(.43,.25,.14);else if(m<9.5)alb=vec3(.17,.105,.065);
    else{int i=int(m-9.5);float on=i==0?lit.x:i==1?lit.y:lit.z;vec3 c=mix(vec3(1.,.05,.02),vec3(1.,.78,.42),on);float fr=max(dot(n,-rd),0.);em=c*(1.1+3.4*pow(fr,3.))*(on>.5?1.25:.95+.12*sin(T*3.+float(i)));alb=vec3(.02);ro_=.08;me=0.;}
    float ao=clamp(1.-3.6*oc,0.,1.);if(me>.5){float grime=smoothstep(.35,.75,wear);alb=mix(alb,alb*vec3(.45,.46,.42),grime*.55);alb=mix(alb*vec3(.32,.26,.22),alb,smoothstep(.35,.95,ao));ro_=mix(.24,.55,grime)+.10*fine;n=normalize(n+vec3(vn(tp*38.)-.5,vn(tp*38.+9.)-.5,0.)*.055);}
    if(m>1.5&&m<4.5&&abs(hover-float(ri))<.5)alb*=1.5;
    vec3 v=-rd;vec3 F0=mix(vec3(.04),alb,me);float nv=max(dot(n,v),.02);
    float dist=length(L0-p);float nl=max(dot(n,ld),0.);
    vec3 h=normalize(ld+v);float nh=max(dot(n,h),0.),a2=ro_*ro_;a2*=a2;float D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.));vec3 Fr=F0+(1.-F0)*pow(1.-max(dot(h,v),0.),5.);
    vec3 key=vec3(1.,.80,.56)*23./(1.+dist*dist*1.0);col+=(alb*(1.-me)*.9+alb*me*.10+Fr*min(D,30.)*.25)*key*nl*sh;
    vec3 rf=reflect(rd,n);vec3 F=F0+(max(vec3(1.-ro_),F0)-F0)*pow(1.-nv,5.);col+=env(normalize(rf+n*ro_*.35))*F*ao*mix(1.35,.55,ro_)*1.25;col+=alb*vec3(.30,.21,.16)*ao*(1.-me*.55);
    for(int i=0;i<3;i++){vec3 q=lampPos(i)-p;float d2=dot(q,q);q/=sqrt(d2);float on=i==0?lit.x:i==1?lit.y:lit.z;vec3 c=mix(vec3(1.,.05,.02),vec3(1.,.70,.34),on)*(1.-smoothstep(0.,.35,open));float s=max(dot(n,q),0.);vec3 hh=normalize(q+v);col+=c*(alb*s*.5+F0*pow(max(dot(n,hh),0.),24.)*1.1)*.17/(d2+.035)*ao;}
    float on=smoothstep(.2,.9,open);if(on>0.){vec3 q=vec3(0,.4,-1.8)-p;float d2=dot(q,q);col+=alb*vec3(1.,.55,.22)*max(dot(n,normalize(q)),0.)*5.*on/(1.+d2*1.6);}
    col+=em;col*=mix(1.,.55,smoothstep(5.,8.5,t*zoom));}
  // dust in the lantern beam
  float du=0.;for(int i=0;i<2;i++){float z=1.1+float(i)*.7;vec3 q=ro+rd*((ro.z-z)/-rd.z);vec2 c=q.xy*3.2+vec2(T*.05,-T*.08+float(i)*4.),id=floor(c);vec2 o=vec2(h2(id),h2(id+7.))*.7+.15;du+=smoothstep(.035,.0,length(fract(c)-o))*step(.62,h2(id+3.))*(.5+.5*sin(T+h2(id)*20.))/(1.+3.*dot(q.xy-lamp,q.xy-lamp));}
  col+=vec3(1.,.75,.45)*du*.5;
  O=vec4(min(col*1.15,vec3(24.)),1.);}`;

  /* ------------------------------------------------ The corridor */
  const VOX = HEAD + `uniform float Z,EX,HZ,OP,LU,RED,fov;uniform float L[6];uniform int NM,NB;uniform vec3 look,bob;uniform sampler2D wall,walln,carpet,ceil_,exit_,hears;
#define PI 3.14159265
const float H=2.8,END=28.;const vec3 WARM=vec3(1.,.90,.66);
float bx(vec3 ro,vec3 inv,vec3 c,vec3 h,out vec3 n){vec3 a=(c-ro)*inv,k=abs(inv)*h,t1=a-k,t2=a+k;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);if(tn>tf||tn<0.)return 1e5;n=-sign(inv)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);return tn;}
float hall(vec3 ro,vec3 rd,out vec3 n,out float id){vec3 inv=1./(rd+vec3(1e-5));vec3 lo=vec3(-6.5,0,-7),hi=vec3(6.5,H,END);vec3 tb=max((lo-ro)*inv,(hi-ro)*inv);float t=min(min(tb.x,tb.y),tb.z);n=-sign(rd)*vec3(step(tb.x,min(tb.y,tb.z)),step(tb.y,min(tb.x,tb.z)),step(tb.z,min(tb.x,tb.y)));id=abs(n.y)>.5?(n.y>0.?1.:2.):(n.z<-.5?4.:3.);
  for(int k=0;k<6;k++)for(int s=0;s<2;s++){vec3 m;float d=bx(ro,inv,vec3(s==0?-2.35:2.35,1.4,float(k)*5.),vec3(.5,1.5,.5),m);if(d<t){t=d;n=m;id=5.+float(k)*.1+float(s)*.05;}}return t;}
float blocked(vec3 p,vec3 l,float mx){vec3 inv=1./(l+vec3(1e-5)),n;float k0=floor(p.z/5.);for(int k=-1;k<3;k++)for(int s=0;s<2;s++){if(bx(p,inv,vec3(s==0?-2.35:2.35,1.4,(k0+float(k))*5.),vec3(.5,1.5,.5),n)<mx&&k0+float(k)>-.5&&k0+float(k)<5.5)return 0.;}return 1.;}
// ---- the Hollow
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,c=b-a;float h=clamp(dot(q,c)/dot(c,c),0.,1.);return length(q-c*h)-mix(r1,r2,h);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float mm;
float hollow(vec3 p){p.y+=LU*.36;p.z+=LU*.20*p.y;float s=p.x<0.?-1.:1.;float walk=sin(T*1.1+s)*.03*(1.-LU);vec3 q=vec3(abs(p.x),p.yz);
  vec3 rb=(p-vec3(0,1.64,0))/vec3(.15,.27,.12);float d=(length(rb)-1.)*.12+.007*sin(p.y*75.)*smoothstep(.02,-.05,p.z);
  d=sm(d,cap(p,vec3(0,1.42,.02),vec3(0,1.06,0),.05,.045),.08);d=sm(d,(length((p-vec3(0,1.02,0))/vec3(.12,.09,.08))-1.)*.08,.06);d=sm(d,cap(p,vec3(0,1.86,0),vec3(0,2.16,-.02),.035,.024),.07);
  if(p.y>1.13)d=min(d,p.y-1.05);else{
  vec3 kn=vec3(.13,.56,-.08+walk),ft=vec3(.10,.05,walk*2.);d=sm(d,cap(q,vec3(.075,1.0,0),kn,.05,.028),.05);d=sm(d,cap(q,kn,ft,.034,.018),.03);d=min(d,cap(q,ft,ft+vec3(.03,-.03,-.17),.022,.012));}
  vec3 sh=vec3(.16,1.80,0),el=mix(vec3(.30,1.30,.06),vec3(.50,1.52,-.30),LU),ha=mix(vec3(.27+walk*.6,.82,-.06),vec3(.40,1.74,-.80),LU);
  d=sm(d,cap(q,sh,el,.050,.026),.06);d=sm(d,cap(q,el,ha,.030,.016),.03);
  if(length(q-ha)>.5)d=min(d,length(q-ha)-.40);else{vec3 fd=mix(vec3(0,-1,0),normalize(vec3(-.12,.12,-1.)),LU);for(int i=0;i<4;i++){float o=float(i)-1.5;vec3 k=ha+fd*.13+vec3(o*.045,LU*.05*abs(o),(1.-LU)*o*.03);d=min(d,cap(q,ha,k,.013,.010));d=min(d,cap(q,k,k+fd*.17+vec3(o*.02,-.05*LU,0.),.010,.003));}}
  mm=1.;if(p.y<1.80)return min(d,1.90-p.y);
  vec3 e=q-vec3(.012,2.15,-.02);float a=.16+OP*.62;e.xy=rot(-a)*e.xy;e.yz=rot(-.15)*e.yz;float y=e.y;float wd=.135*smoothstep(-.05,.12,y)*(1.-.75*smoothstep(.16,.46,y))+.012;float th=.085*smoothstep(-.04,.08,y)*(1.-.6*smoothstep(.1,.45,y))+.01;
  vec3 pe=vec3((e.x-wd*.75)/wd,(y-.205)/.265,e.z/th);float petal=(length(pe)-1.)*.05+.010*sin(e.x*48.+y*31.)*sin(y*55.+e.z*40.);
  float inner=smoothstep(.03,.0,e.x);petal+=.02*inner*OP*abs(sin(y*95.));if(petal<d-.005)mm=2.;d=sm(d,petal,.02);
  vec3 co=p-vec3(0,2.27,-.055-.05*OP);float core=length(co*vec3(1.,.85,1.))-(.035+.040*OP)-.007*sin(co.x*70.+sin(co.y*40.)*1.5)*sin(co.y*52.);if(core<d&&OP>.05){d=core;mm=3.;}
  return d;}
float march(vec3 ro,vec3 rd,float mx,out vec3 n){if(HZ<-50.)return 1e5;vec3 o=ro-vec3(0,0,HZ),inv=1./(rd+vec3(1e-5)),dum;vec3 bc=vec3(0,1.33,-.25),h=vec3(.85,1.36,1.1);vec3 a=(bc-o)*inv,k=abs(inv)*h;float tn=max(max(max(a.x-k.x,a.y-k.y),a.z-k.z),.02),tf=min(min(a.x+k.x,a.y+k.y),a.z+k.z);if(tn>tf)return 1e5;float t=tn;
  int c=-1;float keep=0.;vec3 p=vec3(0);n=vec3(0);
  for(int i=0;i<NM;i++){vec3 k=c==0?vec3(1,-1,-1):c==1?vec3(-1,-1,1):c==2?vec3(-1,1,-1):vec3(1);float d=hollow(c<0?o+rd*t:p+k*.0018);
    if(c>=0){n+=k*d;if(++c>3){n=normalize(n);mm=keep;return t<mx?t:1e5;}}
    else if(d<.0007*t+.0004){p=o+rd*t;keep=mm;c=0;}else{t+=d*.75;if(t>min(tf,mx)||i>74)break;}}return 1e5;}
vec3 lp(int i){return vec3(0,H-.02,2.5+float(i)*5.);}
vec3 light(vec3 p,vec3 n,float j){vec3 s=vec3(0);float amb=0.;for(int i=0;i<6;i++){if(L[i]<.004)continue;vec3 q=lp(i)+vec3((j-.5)*1.1,0,(fract(j*7.31)-.5)*1.1)-p;float d2=dot(q,q),d=sqrt(d2);q/=d;float nl=max(dot(n,q),0.)*max(q.y,0.);amb+=L[i]/(1.+d2*.16);float k=L[i]*nl*3.6/(d2*.55+.5);if(k>.012)k*=blocked(p+n*.02,q,d-.05);s+=WARM*k;}
  s+=vec3(.95,.72,.34)*amb*.21*(n.y<-.5?1.05:1.);
  vec3 q=vec3(0,1.25,END-.15)-p;float d2=dot(q,q);s+=vec3(1.,.97,.86)*EX*(max(dot(n,normalize(q)),0.)*7.+.8)/(d2+1.2)*(d2<120.?blocked(p+n*.02,normalize(q),sqrt(d2)):.6);
  if(RED>.004){vec3 r=vec3(0,2.45,HZ+1.1)-p;float e2=dot(r,r);s+=vec3(1.,.035,.02)*RED*(max(dot(n,normalize(r)),0.)*4.2+.35)/(e2+.35);}
  return s;}
bool glowing;
vec3 surface(vec3 p,inout vec3 n,float id,vec3 rd,float t,out float wet){wet=0.;glowing=false;float cs=max(abs(dot(n,rd)),.06);float lod=log2(max(1024./2.8*t*1.15/R.y/sqrt(cs),1.));vec3 alb;float ao=1.;
  if(id<1.5){vec2 c=p.xz/2.6;alb=pow(textureLod(carpet,c,lod).rgb,vec3(2.2))*.95;float w=smoothstep(.56,.70,fbm(p.xz*.62+4.));wet=w;alb*=1.-.55*w;ao*=1.-.45*exp(-max(6.5-abs(p.x),0.)*3.);vec2 h=abs(vec2(abs(p.x)-2.35,mod(p.z+2.5,5.)-2.5))-.5;ao*=1.-.55*exp(-max(max(h.x,h.y),0.)*4.);
    if(HZ>-50.)ao*=1.-.75*exp(-dot(p.xz-vec2(0,HZ),p.xz-vec2(0,HZ))*7.);}
  else if(id<2.5){alb=pow(textureLod(ceil_,p.xz/3.+vec2(.1,.0),lod).rgb,vec3(2.2))*.82;vec2 gg=abs(fract(p.xz/.6+vec2(.1,0)*5.+.5)-.5);alb*=.72+.28*smoothstep(.0,.03,min(gg.x,gg.y));float dots=vn(p.xz*55.);alb*=.8+.3*dots;
    vec2 h=abs(vec2(abs(p.x)-2.35,mod(p.z+2.5,5.)-2.5))-.5;ao*=1.-.5*exp(-max(max(h.x,h.y),0.)*4.);
    float k=floor(p.z/5.);vec2 q=abs(vec2(p.x,p.z-(k*5.+2.5)));if(k>=0.&&k<5.5&&max(q.x,q.y)<.66){int i=int(k);float e=smoothstep(.60,.585,max(q.x,q.y));glowing=true;float tube=.72+.28*(exp(-pow((q.x-.26)*7.,2.)));return mix(vec3(.25)*L[i],vec3(1.,.95,.80)*7.5*tube*L[i]+vec3(.03),e);}}
  else{vec2 c=abs(n.x)>.5?vec2(p.z,p.y):vec2(p.x,p.y);if(id>=5.)c.x+=id*3.7;vec2 w=c/2.8;alb=pow(textureLod(wall,w,lod).rgb,vec3(2.2))*1.05;vec3 b=textureLod(walln,w,lod).xyz*2.-1.;vec3 tx=abs(n.x)>.5?vec3(0,0,1):vec3(1,0,0);n=normalize(n+tx*b.x*.9+vec3(0,1,0)*b.y*.9);
    if(id>5.&&id<5.2&&n.z<-.5&&id>5.12){vec2 g=(vec2(p.x-2.35,p.y-1.62)/vec2(.92,.46)+.5);if(all(greaterThan(g,vec2(0)))&&all(lessThan(g,vec2(1))))alb=mix(alb,vec3(.16,.006,.004),textureLod(hears,g,max(lod-1.5,0.)).r*.95);}
    if(p.y<.13){alb=vec3(.045,.018,.010);if(p.y>.115)alb*=2.;}
    ao*=1.-.5*exp(-p.y*3.5);ao*=1.-.4*exp(-(H-p.y)*4.);
    if(id>3.5&&id<4.5){vec2 q=vec2(abs(p.x),p.y);if(q.x<.62&&q.y<2.2){glowing=true;return vec3(1.,.97,.87)*(2.2+7.5*EX);}if(q.x<.72&&q.y<2.3)alb=vec3(.09,.035,.018);vec2 g=vec2(p.x/.62+.5,(p.y-2.38)/.30);if(all(greaterThan(g,vec2(0)))&&all(lessThan(g,vec2(1)))){glowing=true;vec3 e=pow(textureLod(exit_,g,max(lod-1.,0.)).rgb,vec3(2.2));return e*vec3(1.9,1.2,1.1)*(.6+.8*EX);}}}
  return alb*ao;}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;float j=h2(gl_FragCoord.xy+fract(T*13.7)*71.);
  vec3 ro=vec3(bob.x,1.58+bob.y,Z);vec3 rd=normalize(vec3(u,fov));rd.xy=rot(bob.z)*rd.xy;rd.yz=rot(look.y)*rd.yz;rd.xz=rot(look.x)*rd.xz;
  vec3 col=vec3(0),o=ro,dir=rd;float t=0.,far=0.,k=1.;
  for(int b=0;b<NB;b++){ // the view itself, then what the wet floor mirrors
    vec3 n,hn,add=vec3(0),alb;float id,wet=0.,d=hall(o,dir,n,id),dh=march(o,dir,d,hn);bool him=dh<d,glow_=false;if(him){d=dh;n=hn;}vec3 p=o+dir*d;float mt=mm;
    if(him){float skin=.6+.8*vn(p.xy*42.)*vn(p.zy*23.+2.);
      if(mt>2.5){float ve=vn(p.xy*70.+vn(p.xy*24.)*5.);float fc=max(dot(n,-dir),0.);alb=vec3(.30,.006,.006)*(.35+ve);add=vec3(.75,.014,.010)*(.10+.75*pow(fc,2.5)*ve)+vec3(1.,.5,.45)*pow(max(dot(reflect(dir,n),normalize(vec3(.2,.9,-.4))),0.),26.);}
      else{alb=vec3(.013,.011,.011)*skin;for(int i=0;i<6;i++){vec3 q=lp(i)-p;float d2=dot(q,q);add+=WARM*L[i]*pow(max(dot(reflect(dir,n),normalize(q)),0.),22.)*skin*1.3/(1.+d2*.35);}
        float rim=pow(1.-max(dot(n,-dir),0.),3.);add+=vec3(1.,.05,.03)*RED*rim*.5;if(OP>.1){vec3 c=vec3(0,2.27-.36*LU,HZ-.1-.4*LU)-p;add+=vec3(.9,.03,.02)*OP*.02/(dot(c,c)+.012)*max(dot(n,normalize(c)),0.);}}}
    else{alb=surface(p,n,id,dir,far+d,wet);glow_=glowing;}
    col+=k*(glow_?alb:alb*light(p,n,j)+add);if(b==0)t=d;far+=d;
    if(wet<.01||b>0)break;
    vec3 nn=normalize(vec3((vn(p.xz*26.)-.5)*.07,1.,(vn(p.xz*26.+8.)-.5)*.07));k=wet*(.05+.75*pow(1.-max(dot(nn,-dir),0.),4.));dir=reflect(dir,nn);o=p+nn*.01;}
  // haze: light scattered along the view
  vec3 fog=vec3(0);for(int i=0;i<7;i++){float pw=i<6?L[i]*.028:EX*.05;if(pw<.0002)continue;vec3 l=i<6?lp(i)-vec3(0,.12,0):vec3(0,1.3,END-.2);vec3 q=ro-l;float b=dot(rd,q),c=dot(q,q),s=1./sqrt(max(c-b*b,.02));fog+=WARM*pw*s*(atan((t+b)*s)-atan(b*s));}
  if(RED>.004){vec3 q=ro-vec3(0,2.4,HZ+1.1);float b=dot(rd,q),c=dot(q,q),s=1./sqrt(max(c-b*b,.05));fog+=vec3(1.,.03,.02)*RED*.05*s*(atan((t+b)*s)-atan(b*s));}
  col=col*exp(-t*.012)+fog;
  O=vec4(min(col*1.5,vec3(20.)),1.);}`;

  /* ------------------------------------------------ The street that never ends (360 degree views rendered inside Convergence) */
  const TOWN = HEAD + `uniform float yaw,pitch,fov,E,stop,hot,calm;uniform int K;uniform vec3 door;uniform vec4 G[6],GB[6];uniform vec3 LG[72],EY[6];uniform sampler2D hull;uniform sampler2D day0,day1,day2,other0,other1,other2,mask0,mask1,mask2;
#define PI 3.14159265
vec3 day(vec2 u){return K==0?textureLod(day0,u,0.).rgb:K==1?textureLod(day1,u,0.).rgb:textureLod(day2,u,0.).rgb;}
vec3 other(vec2 u){return K==0?textureLod(other0,u,0.).rgb:K==1?textureLod(other1,u,0.).rgb:textureLod(other2,u,0.).rgb;}
float sky(vec2 u){return K==0?textureLod(mask0,u,0.).r:K==1?textureLod(mask1,u,0.).r:textureLod(mask2,u,0.).r;}
// ---- The giant strider, box by box as in the game (metres): a long hull with a mast and a hanging cage, a head with one red eye, four folding legs. Its front is -Z.
const int HN=10;
const vec3 HC[10]=vec3[10](vec3(0),vec3(0,8,2),vec3(0,22,10),vec3(0,43,10),vec3(0,44.5,10),vec3(-5,-12.5,-5.7),vec3(0,-15,-5.7),vec3(4,-13,-5.7),vec3(0,-13,5.3),vec3(0,-23.5,5.25));
const vec3 HH[10]=vec3[10](vec3(9,6,22),vec3(3,2,16),vec3(2,12,2),vec3(.5,9,.5),vec3(6,.5,.4),vec3(.3,6.5,.3),vec3(.3,9,.3),vec3(.3,7,.3),vec3(.3,7,.3),vec3(2.5,3.5,1.75));
vec3 yR(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c-v.z*s,v.y,v.x*s+v.z*c);}  // into a frame turned by a
vec3 xR(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);}
float bt,thin;vec3 bn,bp;float bm;
bool bx(vec3 o,vec3 d,vec3 c,vec3 h){h=max(h,vec3(thin));vec3 inv=1./(d+vec3(1e-6)),a=(c-o)*inv,k=abs(inv)*h,t1=a-k,t2=a+k;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);if(tn>tf||tn<0.||tn>=bt)return false;bt=tn;bn=-sign(inv)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);bp=o+d*tn;return true;}
// A leg part hangs from a to b: a square column with a joint block at its end
void leg(vec3 o,vec3 d,vec3 a,vec3 b,float w,float e){vec3 m=(a+b)*.5,q=m-o;float l=length(a-b);vec3 y=(a-b)/l,z=normalize(vec3(0,0,1)-y*y.z),x=cross(y,z);vec3 c=cross(q,d);mat3 M=mat3(x,y,z);vec3 lo=(o-b)*M,ld=d*M;
  bool h=bx(lo,ld,vec3(0,l*.5,0),vec3(w,l*.5,w));h=bx(lo,ld,vec3(0,.25,0),vec3(e,1.75,e))||h;if(h){bn=M*bn;bm=0.;bp+=vec3(0,a.y,0);}}
float giants(vec3 rd,float pix,out vec3 N,out vec3 P,out vec3 L,out float m,out int who){bt=1e5;who=-1;vec3 eye=vec3(0,1.6,0);
  for(int i=0;i<6;i++){vec3 ps=vec3(G[i].x,0,G[i].y);float fl=length(rd.xz);vec2 dh=rd.xz/max(fl,1e-4);float al=dot(ps.xz,dh);if(al<0.||abs(ps.x*dh.y-ps.z*dh.x)>56.)continue;thin=al*pix*.5;
    vec3 o=yR(eye-ps,G[i].z),d=yR(rd,G[i].z);float was=bt;
    vec3 c=vec3(0,G[i].w,0),ho=xR(o-c,GB[i].x),hd=xR(d,GB[i].x);bool h=false;
    for(int k=0;k<HN;k++)if(bx(ho,hd,HC[k],HH[k])){h=true;bm=k==9?3.:0.;}
    if(h)bn=xR(bn,-GB[i].x);
    vec3 eo=xR(yR(ho-vec3(0,0,-21),GB[i].y),GB[i].z),ed=xR(yR(hd,GB[i].y),GB[i].z);bool e=bx(eo,ed,vec3(0,.25,-5.),vec3(5,3.75,5));if(e)bm=0.;
    float op=GB[i].w;if(bx(eo,ed,vec3(0,.5,-10.05),vec3(1.6+2.7*op,1.+1.75*op,.2))){bm=2.;e=true;}
    if(e)bn=xR(yR(xR(bn,-GB[i].z),-GB[i].y),-GB[i].x);
    for(int k=0;k<4;k++){int j=i*12+k*3;leg(o,d,LG[j],LG[j+1],1.6,2.6);leg(o,d,LG[j+1],LG[j+2],1.2,4.);}
    if(bt<was){who=i;N=yR(bn,-G[i].z);P=bp;L=bn;m=bm;}}
  return bt;}
float wrapA(float a){return mod(a+PI,2.*PI)-PI;}
void main(){float px=max(1.,floor(R.y/330.));vec2 fc=(floor(gl_FragCoord.xy/px)+.5)*px;vec2 u=(fc*2.-R)/R.y;
  float t=floor(T*15.)/15.;
  // rows of the picture slip while the light changes
  float ch=4.*E*(1.-E);u.x+=ch*(1.-calm)*(h2(vec2(floor(fc.y/px/7.),t))-.5)*.16*step(.72,h2(vec2(floor(fc.y/px/7.),t+3.)));
  vec3 rd=normalize(vec3(u,fov));rd.yz=rot(pitch)*rd.yz;float a=atan(rd.x,rd.z)+yaw,p=asin(clamp(rd.y,-1.,1.));vec2 q=vec2(fract(a/(2.*PI)+.5),p/PI+.5);
  float isSky=smoothstep(.35,.65,sky(q));vec2 sun=vec2(15.,22.)*PI/180.;float cy=.49;vec2 fs=vec2(wrapA(a-sun.x)*cos(p),p-cy);float r=length(fs);
  // the shadow arrives tile by tile, from the sun outward
  vec2 tile=floor(q*vec2(96.,48.));float th=h2(tile+3.)*.42+smoothstep(0.,PI,abs(wrapA(a-sun.x)))*.5;float k=step(th+.02,E*1.0);
  vec3 D=day(q),N=other(q);D*=D*1.45;N*=N; // to light
  // ---- afternoon
  float gray=dot(D,vec3(.3,.6,.1));D=mix(D,vec3(gray)*vec3(1.12,.95,.62),.30)*mix(1.,.72,1.-isSky);
  // ---- the other one
  float pulse=.85+.15*sin(T*2.1);N*=vec3(1.5,1.35,1.6);
  vec3 S=mix(vec3(.030,.006,.035),vec3(.20,.018,.022),exp(-max(p,0.)*3.4));float neb=fbm(vec2(a*2.2+T*.01,p*3.4)+fbm(vec2(a*3.,p*4.)-T*.013)*1.6);S+=vec3(.34,.05,.16)*pow(neb,3.)*.9;
  S+=N*1.15;S+=vec3(.9,.75,.6)*step(.9965,h2(floor(vec2(a,p)*170.)))*step(.05,p)*.6;N=mix(N,S,isSky);
  // corona round the covered sun
  float ray=.6+.4*sin(atan(fs.y,fs.x)*9.+T*.3)*sin(atan(fs.y,fs.x)*5.-T*.17);float cor=(.0042/(r*r+.0022)+.028/(r+.05)*ray)*pulse;N+=vec3(1.,.27,.10)*cor*mix(.10,1.,isSky)*(1.+.5*stop);
  float dd=length(vec2(wrapA(a-door.x)*cos(p),p-door.y));N+=vec3(.05,.16,.5)*exp(-dd*dd/(door.z*door.z)*1.1)*(.35+.65*hot)*pulse;
  // ---- the giants, standing in the haze behind the roofs
  vec3 W=vec3(sin(a)*cos(p),sin(p),cos(a)*cos(p));
  float over=smoothstep(.12,.55,stop);if(max(isSky,over)>.01){vec3 n,lp,ln;float m;int w;float pix=px*2./(R.y*fov);float d=giants(W,pix,n,lp,ln,m,w);
    float fr=w==0?max(isSky,over):isSky; // in the end it steps out in front of the houses
    if(w>=0&&fr>.01){vec3 an=abs(ln);vec2 uv=(an.x>.6?lp.zy:an.y>.6?lp.xz:lp.xy)/6.;float tx=textureLod(hull,uv,log2(max(32./6.*d*pix*1.2,1.))).r;tx*=tx;
      vec3 sd=normalize(vec3(sin(sun.x),.55,cos(sun.x)));float up=.5+.5*n.y,lit=max(dot(n,sd),0.),side=.5+.5*dot(n,vec3(cos(sun.x),0,-sin(sun.x)));
      vec3 b=vec3(.165,.135,.120)*(.25+4.2*tx)*(.34+.30*up+.34*side+1.5*lit);float vis=mix(.84,.34,smoothstep(150.,430.,d));if(w==0)vis=max(vis,.84);
      if(m>1.5&&m<2.5)b=vec3(1.1,.10,.04);D=mix(D,mix(b,b+D*.10,.5),vis*fr);
      vec3 q=vec3(.007,.003,.008)+vec3(.55,.07,.035)*tx*(1.3*lit+.10*side+.05*up)*(.5+.5*pulse)+vec3(.085,.022,.070)*tx*(.35+.65*side+.5*up);float open=GB[w].w;
      if(m>2.5)q+=vec3(.9,.16,.03)*.35*pulse;
      if(m>1.5&&m<2.5){vec2 e=(lp.xy-vec2(0,.5))/vec2(1.6+2.7*open,1.+1.75*open);float r2=length(e*vec2(1.55,1.));float iris=smoothstep(.98,.80,r2)*(.45+.55*vn(vec2(atan(e.y,e.x)*9.,r2*5.)));float pup=smoothstep(.06,-.06,max(abs(e.x)-.10*(1.-e.y*e.y),abs(e.y)-.86));
        q=mix(vec3(1.,.05,.02)*3.,(vec3(.42,.05,.02)+vec3(1.5,.34,.05)*iris*2.6)*(1.-pup*.97),smoothstep(.25,.7,open))*pulse;}
      N=mix(N,mix(S,q,mix(1.,.72,smoothstep(190.,430.,d))),fr);}
    // every eye glows through the haze
    for(int i=0;i<6;i++){vec2 e=vec2(wrapA(a-EY[i].x)*cos(p),p-EY[i].y);float r2=dot(e,e);N+=vec3(1.,.07,.025)*EY[i].z*(.00030/(r2+.00012)+.0012/(e.y*e.y*26.+abs(e.x)*.35+.012)*exp(-abs(e.x)*9.)*.5)*(i==0?max(isSky,over):isSky)*pulse;}}
  vec3 col=mix(D,N,k);
  col+=ch*(1.-calm)*vec3(1.,.25,.1)*step(.93,h2(tile+floor(t*9.)))*.35*step(abs(E-th),.12);
  // dust, drifting and unlit
  for(int i=0;i<2;i++){vec2 c=vec2(a*(9.+4.*float(i)),p*(9.+4.*float(i)))+vec2(T*.10,-T*.06*(1.+float(i)));vec2 id=floor(c);float m=step(.80,h2(id+5.*float(i)))*step(length(fract(c)-.2-.6*vec2(h2(id+1.),h2(id+2.))),.022);col=mix(col,mix(vec3(.9,.62,.3),vec3(.8,.1,.12),k),m*.55);}
  // fifteen-bit colour with the console's dither pattern
  ivec2 b=ivec2(fc/px)&3;int bi=((b.x^b.y)&1)*8+(b.y&1)*4+(((b.x^b.y)>>1)&1)*2+((b.y>>1)&1);float di=(float(bi)+.5)/16.-.5;
  vec3 c=sqrt(max(col,0.));c=floor(c*31.+di+.5)/31.;O=vec4(min(c*c,vec3(12.)),1.);}`;

  /* ------------------------------------------------ The fire behind the Sanctum Ignis logo (black is see-through) */
  const FIRE = HEAD + `uniform float cx;
void main(){vec2 u=gl_FragCoord.xy/R;float as=R.x/R.y;vec2 p=vec2((u.x-cx)*as,u.y);
  vec2 q=vec2(p.x*2.3,p.y*1.35-T*.62);float w1=fbm(q*1.1+vec2(0.,-T*.25)),w2=fbm(q*1.1+vec2(5.2,1.3-T*.3));
  vec2 k=q+vec2(w1-.5,(w2-.5)*.7)*1.35;float n=fbm(k*1.5),f=1.-abs(2.*fbm(k*2.6+3.)-1.);
  float d=abs(p.x)/(as*.52),top=.95-.62*pow(d,1.25);                       // an arch, highest behind the cross
  float h=p.y/max(top,.05);float a=n*.72+pow(f,3.)*.55-h*.62-.10;a*=smoothstep(1.,.62,d)*smoothstep(.02,.34,p.y);
  float t=clamp(a*2.6,0.,1.6);vec3 c=vec3(1.35,.22,.035)*smoothstep(0.,.45,t)*t+vec3(1.,.55,.12)*smoothstep(.45,1.,t)*.9+vec3(1.,.85,.5)*smoothstep(1.,1.5,t)*.7;
  // sparks
  for(int i=0;i<3;i++){float s=float(i);vec2 g=vec2(p.x*9.+sin(p.y*5.+s*2.+T)*.35,p.y*6.-T*(1.1+.35*s))+s*7.3;vec2 id=floor(g),o=fract(g)-.5-.35*(vec2(h2(id),h2(id+9.))-.5);float on=step(.90,h2(id+2.7));c+=vec3(1.6,.55,.12)*on*smoothstep(.09,0.,length(o*vec2(1.,.6)))*(1.-u.y)*smoothstep(1.,.5,d);}
  O=vec4(c*smoothstep(1.,.80,u.y),1.);}`;

  /* ------------------------------------------------ Shared renderer */
  function stage(canvas, frag, opt) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
    if (!gl) return null;
    opt.onstart && opt.onstart();
    const S = { u: {}, post: {}, live: false, ready: false, q: opt.quality || 1, fps: 0, frames: 0 };
    const par = gl.getExtension("KHR_parallel_shader_compile"), half = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    const build = fs => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); return p; };
    const progs = [build(frag), build(POST)]; let loc = [], W = 0, H = 0, w = 0, h = 0, raf = 0, last = 0, slow = 0, dead = false, seen = false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(), fb = gl.createFramebuffer();
    const names = Object.keys(opt.textures || {}), maps = names.map(() => gl.createTexture());
    const loads = names.map((n, i) => new Promise((ok, no) => {
      const im = new Image(); im.onerror = no; im.src = opt.textures[n];
      im.onload = () => { try {
        gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, maps[i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); ok();
      } catch (e) { no(e); } };
    }));
    const compiled = new Promise(ok => { const look = () => !par || progs.every(p => gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) ? ok() : setTimeout(look, 60); look(); });
    const fail = e => { dead = true; S.live = false; cancelAnimationFrame(raf); canvas.remove(); opt.onfail && opt.onfail(e); };
    Promise.all([compiled, ...loads]).then(() => {
      for (const p of progs) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]) || gl.getProgramInfoLog(p) || "shader");
      loc = progs.map(p => { const o = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace("[0]", ""); o[k] = [gl.getUniformLocation(p, a.name), a.type, a.size]; } return o; });
      S.ready = true; S.live = true; opt.onready && opt.onready(); wake();
    }).catch(fail);
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); fail(e); });
    function size() {
      const d = Math.min(devicePixelRatio || 1, 1.5), cw = Math.max(1, Math.round(canvas.clientWidth * d)), ch = Math.max(1, Math.round(canvas.clientHeight * d));
      if (cw !== W || ch !== H) { W = canvas.width = cw; H = canvas.height = ch; }
      const cap = Math.min(1, Math.sqrt(opt.pixels / (W * H))) * S.q, a = Math.max(1, Math.round(W * cap)), b = Math.max(1, Math.round(H * cap));
      if (a !== w || b !== h) {
        w = a; h = b; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
        half ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      }
    }
    const put = (l, vals) => { for (const k in vals) { const e = l[k]; if (!e) continue; const v = vals[k]; e[1] === gl.SAMPLER_2D || e[1] === gl.INT ? gl.uniform1i(e[0], v) : e[1] === gl.FLOAT_VEC4 ? gl.uniform4fv(e[0], v) : e[1] === gl.FLOAT ? (e[2] > 1 ? gl.uniform1fv(e[0], v) : gl.uniform1f(e[0], v)) : e[1] === gl.FLOAT_VEC2 ? gl.uniform2fv(e[0], v) : gl.uniform3fv(e[0], v); } };
    function draw(time) {
      size(); names.forEach((n, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, maps[i]); S.u[n] = i + 1; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(progs[0]); put(loc[0], { ...S.u, R: [w, h], T: time }); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(progs[1]); put(loc[1], { vhs: 0, glow: .1, noise: 0, white: 0, shake: 0, ...S.post, S: 0, R: [W, H], T: time }); gl.drawArrays(gl.TRIANGLES, 0, 3); S.frames++;
    }
    let clock = 0;
    function frame(now) {
      raf = 0; if (dead || !S.ready || !seen) return; const real = now - last, dt = Math.min(.05, real / 1000 || .016); last = now;
      if (real > 0 && real < 200) { S.fps = S.fps * .95 + 50 / real; slow = real > 26 ? slow + 1 : Math.max(0, slow - .5); if (slow > 24 && S.q > .4) { S.q *= .82; slow = 0; } } // slower machines get fewer pixels, not fewer frames
      if (window.Motion.on) clock += dt;
      const busy = opt.tick(dt, clock); draw(clock); if (busy || window.Motion.on) wake();
    }
    function wake() { if (!raf && seen && S.ready && !dead) raf = requestAnimationFrame(frame); }
    S.wake = wake; S.res = () => [w, h, W, H];
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) { last = performance.now(); wake(); } }).observe(canvas);
    new ResizeObserver(wake).observe(canvas); window.Motion.subs.push(wake);
    return S;
  }
  // Start a scene shortly before it scrolls into view
  function near(el, go) { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "2000px 0px" }); io.observe(el); }
  window.Scenes = { stage, near, LOCK, VOX, TOWN, FIRE };
})();
