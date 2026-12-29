// Every flat or see-through effect in one draw call: dots, glows, stars, puffs, rings, warning lanes, swing arcs, circles.
// One instanced quad with a "kind" per instance; colours are plain sRGB hex values from the game, not tone-mapped.
import { THREE } from './models.js';

export const DOT = 0, GLOW = 1, STAR = 2, PUFF = 3, RING = 4, LANE = 5, DISC = 6, GAP = 7, DASH = 8, SWING = 9, RUNE = 10, CRACK = 11, SHADE = 12, FLAME = 13, BEAM = 14, FEATHER = 15, SWIRL = 16, WEB = 17, HIT = 18, SECTOR = 19;
const VS = `
attribute vec4 aPos;attribute vec4 aSize;attribute vec4 aCol;attribute vec4 aDat;varying vec2 vUv;varying vec4 vC;varying vec4 vD;varying float vK;varying vec2 vS;
void main(){vUv=uv*2.-1.;vC=aCol;vD=aDat;vK=aSize.w;vS=aSize.xy;float c=cos(aPos.w),s=sin(aPos.w);vec2 q=vUv*aSize.xy;q=vec2(q.x*c-q.y*s,q.x*s+q.y*c);
 vec4 mv;if(aSize.z>.5)mv=viewMatrix*vec4(aPos.xyz+vec3(q.x,0.,-q.y),1.);else{mv=viewMatrix*vec4(aPos.xyz,1.);mv.xy+=q;}
 gl_Position=projectionMatrix*mv;}`;
const FS = `
precision highp float;varying vec2 vUv;varying vec4 vC;varying vec4 vD;varying float vK;varying vec2 vS;uniform float uT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
#define TAU 6.2831853
void main(){vec2 u=vUv;float r=length(u),a=0.,add=0.;vec3 c=vC.rgb;int k=int(vK+.5);float fw=fwidth(r)*1.2;float an=atan(u.y,u.x);
 if(k==0){a=1.-smoothstep(.86-fw,.86,r);c=mix(c*.45,c,1.-smoothstep(.55,.62+fw,r));c=mix(c,vec3(1.),.45*(1.-smoothstep(.0,.3,length(u-vec2(-.25,.28)))));}
 else if(k==1){a=pow(max(0.,1.-r),1.8);add=1.;}
 else if(k==2){float f=abs(cos(an*2.));float s=mix(.22,1.,pow(f,3.));a=1.-smoothstep(s-.12,s,r);c=mix(c,vec3(1.),.7*(1.-smoothstep(0.,.45,r)));add=.6;}
 else if(k==3){float n=.78+.14*sin(an*3.+vD.x*7.)+.08*sin(an*5.-vD.x*11.);a=1.-smoothstep(n-.05-fw,n,r);vec2 l=u-vec2(-.18,.24);float sh=smoothstep(.95,.35,length(l));c=mix(c*.62,mix(c,vec3(1.),.22),floor(sh*3.+.5)/3.);}
 else if(k==4){float w=vD.x;float o=smoothstep(1.,1.-fw*2.,r);float i=smoothstep(1.-w-fw*2.,1.-w,r);a=o*i;a=max(a,.28*o*smoothstep(1.-w*4.,1.,r));add=vD.y;c=mix(c,vec3(1.),.35*o*smoothstep(1.-w*.6,1.-w*.4,r));}
 else if(k==5){vec2 p=u*.5+.5;float g=vD.x,L=vS.y*2.;float ed=1.-smoothstep(0.,.05/vS.x,1.-abs(u.x));float ch=smoothstep(.42,.5,abs(fract((p.y*L-abs(u.x)*vS.x*1.2-uT*3.)*.7)-.5)*1.);float fill=step(p.y,g);a=.16+.3*fill*(.6+.4*ch)+.15*ch+ed*.75;a*=smoothstep(0.,.02,p.y)*(1.-smoothstep(.9,1.,p.y)*.7);}
 else if(k==6){float g=vD.x;a=(1.-smoothstep(1.-fw,1.,r))*(.16+.34*(1.-smoothstep(g-fw,g,r)));a=max(a,.85*smoothstep(1.-.07-fw,1.-.07,r)*(1.-smoothstep(1.-fw,1.,r)));}
 else if(k==7){float d=abs(mod(an-vD.x+TAU*.5,TAU)-TAU*.5);float da=step(.42,fract(an*8./TAU*4.+uT*.4));float g=smoothstep(.40,.44,d);a=g*da*smoothstep(1.-.035-fw,1.-.035,r)*(1.-smoothstep(1.-fw,1.,r));a=max(a,g*.12*smoothstep(.75,1.,r)*(1.-smoothstep(1.-fw,1.,r)));}
 else if(k==8){vec2 p=u*.5+.5;a=step(.4,fract(p.y*vS.y*2.*vD.y-uT*2.))*(1.-smoothstep(.6,1.,abs(u.x)))*step(p.y,vD.x);}
 else if(k==9){float half_=vD.x,pr=vD.y;float d=(mod(an+TAU*.5,TAU)-TAU*.5);float x=(d+half_)/(2.*half_);x=vD.z>0.?1.-x:x;float tail=clamp((x-(pr-.75))/.75,0.,1.)*step(x,pr);float body=smoothstep(mix(.98,.5,tail),mix(1.,.62,tail)+.02,r)*(1.-smoothstep(.96,1.,r));a=body*tail*step(0.,x)*step(x,1.)*vD.w;c=mix(c,vec3(1.),smoothstep(.72,.95,r)*tail);add=.55;}
 else if(k==10){float t=uT*vD.x;float l1=smoothstep(.02+fw,.02,abs(r-.94)),l2=smoothstep(.012+fw,.012,abs(r-.74)),l3=smoothstep(.012+fw,.012,abs(r-.36));float a2=an+t;float tick=step(.72,fract(a2/TAU*24.))*step(.78,r)*step(r,.9)*step(.3,h21(vec2(floor(a2/TAU*24.),3.)));vec2 q=mat2(cos(-t),-sin(-t),sin(-t),cos(-t))*u;float st=0.;for(int i=0;i<3;i++){float b=float(i)*TAU/6.;float e=abs(dot(q,vec2(cos(b),sin(b))))-.37;st=max(st,smoothstep(.012+fw,.012,abs(e))*step(r,.74));}a=max(max(l1,l2),max(l3,max(tick*.8,st*.7)));a+=.12*(1.-smoothstep(.0,1.,r));add=.85;}
 else if(k==11){float n=9.;float sec=an/TAU*n+vD.x*3.;float id=floor(sec);float jag=(ns(vec2(r*9.,id*7.+vD.x*13.))-.5)*.5;float d=abs(fract(sec)-.5+jag)*r*TAU/n;float len=.55+.45*h21(vec2(id,vD.x));a=(1.-smoothstep(.018,.03+fw,d-.03*(1.-r)))*step(r,len);a=max(a,.35*(1.-smoothstep(.0,.8,r)));a*=.9;}
 else if(k==12){a=1.-smoothstep(.35,1.,r);}
 else if(k==13){vec2 p=vec2(u.x,u.y*.5+.5);float n=ns(vec2(p.x*2.5+vD.x*9.,p.y*2.-uT*3.2+vD.x*5.));float w=(1.-p.y)*(.35+.65*smoothstep(0.,.25,p.y))*.95;float f=w-abs(p.x+(n-.5)*.7*p.y)*1.15;a=smoothstep(0.,.08,f);c=mix(c,vec3(1.,.93,.6),smoothstep(.12,.42,f));c=mix(vC.rgb*.85,c,smoothstep(0.,.2,f));add=.35;}
 else if(k==14){float x=abs(u.x);float y=u.y*.5+.5;a=pow(1.-x,1.6)*mix(1.,.15,y)*smoothstep(0.,.04,y);a*=.75+.25*ns(vec2(u.x*6.+uT,y*5.-uT*2.));add=.9;}
 else if(k==15){float x=u.x*.5+.5;float w=.75*sin(min(1.,x*1.35)*3.1416*.72+.35)*(1.-pow(x,6.));float d=abs(u.y-.25*sin(x*2.6)+.12)/max(.02,w);a=(1.-smoothstep(.82,1.,d))*(1.-.8*x);c=mix(vec3(1.),c,smoothstep(.0,.8,d));add=.7;}
 else if(k==16){float s=an+log(max(r,.02))*3.-uT*4.*vD.x;float b=smoothstep(.2,.9,sin(s*3.)*.5+.5);a=(1.-smoothstep(.82,1.,r))*(.45+.55*b);c=mix(c*.35,c,b);c=mix(vec3(.05,.01,.1),c,smoothstep(.05,.6,r));}
 else if(k==18){float q=an/TAU*9.+vD.x*5.,id=floor(q),t=abs(fract(q)-.5)*2.;float L=.62+.38*h21(vec2(id,vD.x+1.));float e=mix(L,.34,pow(t,.55));a=1.-smoothstep(e-fw,e,r);float in_=e-.13;c=mix(vec3(.13,.05,.16),mix(c,vec3(1.),1.-smoothstep(in_*.45,in_*.8,r)),1.-smoothstep(in_-fw,in_,r));}
 else if(k==19){float d=abs(an),h=vD.y;float in_=(1.-smoothstep(h-fw,h,d))*(1.-smoothstep(1.-fw,1.,r));float ed=max(smoothstep(.93-fw,.93,r),smoothstep(.055,.03,(h-d)*r));a=in_*max(.16+.34*(1.-smoothstep(vD.x-fw,vD.x,r)),.85*ed);}
 else{float s=0.;for(int i=0;i<6;i++){float b=float(i)*TAU/6.+vD.x;float d=abs(mod(an-b+TAU*.5,TAU)-TAU*.5)*r+sin(r*9.+float(i))*.05;s=max(s,1.-smoothstep(.05,.08+fw,d));}a=s*(1.-smoothstep(.8,1.,r));a=max(a,smoothstep(.05+fw,.05,abs(r-.72+.05*sin(an*7.))));c*=.7+.5*r;}
 a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(c*a,a*(1.-add));}`;
const CC = {};
// '#rrggbb' or 'rgba(...)' -> [r, g, b, a] in 0-1
export function rgb(c) { return CC[c] ||= (() => { if (typeof c === 'number') return [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, 1]; if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; } const m = c.match(/[\d.]+/g).map(Number); return [m[0] / 255, m[1] / 255, m[2] / 255, m[3] ?? 1]; })(); }
export class Quads {
  constructor(cap = 1600, order = 5) {
    const q = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); this.d = new Float32Array(cap * 16); const b = this.b = new THREE.InstancedInterleavedBuffer(this.d, 16); b.setUsage(THREE.DynamicDrawUsage);
    ['aPos', 'aSize', 'aCol', 'aDat'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); this.U = { uT: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.cap = cap; this.n = 0; }
  begin(T) { this.n = 0; this.U.uT.value = T; }
  // kind, position, half width, half height, colour, alpha, options: flat, rot, dat a-d
  add(kind, x, y, z, w, h, col, alpha = 1, flat = 0, rot = 0, a = 0, b = 0, c = 0, d = 0) { if (this.n >= this.cap) return; const o = this.n++ * 16, D = this.d, C = typeof col === 'object' ? col : rgb(col); D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = rot; D[o + 4] = w; D[o + 5] = h; D[o + 6] = flat; D[o + 7] = kind; D[o + 8] = C[0]; D[o + 9] = C[1]; D[o + 10] = C[2]; D[o + 11] = alpha * C[3]; D[o + 12] = a; D[o + 13] = b; D[o + 14] = c; D[o + 15] = d; }
  end() { this.g.instanceCount = this.n; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, this.n * 16); this.b.needsUpdate = true; this.mesh.visible = this.n > 0; }
}
