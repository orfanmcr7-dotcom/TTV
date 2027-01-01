// The flower: about ninety petals, each one a sheet bent in the vertex shader. `bloom` (0 to 1)
// takes it from a closed bud to fully open; `shed` lets the outer petals go.
import { createGL, program, grid, fit, perspective, mul, translate, rotX, rotY, scale, rng } from './gl.js';

const VS = `
layout(location=0) in vec2 a;
layout(location=1) in vec4 iA; // angle, rank 0..1, seed, length
layout(location=2) in vec4 iB; // width, closed tilt, open tilt, curl
layout(location=3) in vec4 iC; // base radius, lift, ruffle, fall order
uniform mat4 uVP, uM; uniform float uBloom, uTime, uShed;
out vec3 vN, vP; out vec2 vUV; out float vRank, vSeed, vOpen, vFade;
float hash(float n){ return fract(sin(n*91.345)*47453.5453); }
mat3 rotYm(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rotAx(vec3 k, float a){ float c=cos(a), s=sin(a), t=1.-c; return mat3(t*k.x*k.x+c,t*k.x*k.y+s*k.z,t*k.x*k.z-s*k.y, t*k.x*k.y-s*k.z,t*k.y*k.y+c,t*k.y*k.z+s*k.x, t*k.x*k.z+s*k.y,t*k.y*k.z-s*k.x,t*k.z*k.z+c); }
vec3 petal(vec2 q, float open){
  float u=q.x*2.-1., v=q.y, rank=iA.y, seed=iA.z;
  float L=iA.w, W=iB.x;
  v=1.-pow(1.-v,1.7);                         // more of the mesh where the rim turns
  // a narrow claw opening into a broad round petal
  float c=.56, top=clamp((v-c)/(1.-c),0.,1.);
  float prof=mix(.34,1.,smoothstep(0.,c+.06,v))*pow(max(1.-pow(top,2.5),0.),.52);
  float len=L*(1.+.09*sin(u*3.+seed*30.)*v*(1.-v));
  // the spine: tilt grows along the petal, then the tip rolls back
  float tilt=mix(iB.y,iB.z,open), r=0., y=0.;
  float bend=mix(-.55,-.72,rank)*(1.-open)+mix(-.95,-.15,rank)*open;
  float roll=iB.w*open;
  for(int i=0;i<8;i++){ float t=(float(i)+.5)/8.*v; float th=tilt+bend*(t-.35)+roll*t*t*t*t; r+=sin(th)*len*v/8.; y+=cos(th)*len*v/8.; }
  float thEnd=tilt+bend*(v-.35)+roll*v*v*v*v;
  // the cross-section wraps round the heart: tight in the bud, relaxed when open
  float wrap=mix(1.5,.95-.42*rank,open);
  float half_=W*prof;
  float ang=u*wrap;
  float x=sin(ang)/wrap*half_;
  float d=(1.-cos(ang))/wrap*half_;
  // ruffled rim
  float edge=smoothstep(.45,1.,v)*(.35+.65*abs(u));
  float ruf=iC.z*mix(.35,1.,open)*edge*(sin(u*5.3+seed*40.)*.6+sin(u*11.+seed*87.)*.28+.35*sin(v*9.+seed*20.))*min(prof*1.6,1.);
  vec3 nrm=vec3(0.,sin(thEnd)*-1.,cos(thEnd));
  vec3 p=vec3(x, y, r);
  p+= -vec3(0.,-sin(thEnd),cos(thEnd))*d + vec3(0.,-sin(thEnd),cos(thEnd))*ruf*W;
  p.z+=mix(iC.x*.55,iC.x,open); p.y+=iC.y*mix(1.15,1.,open);
  // a breath of movement at the rim
  p.xyz+=.008*vec3(sin(uTime*.7+seed*30.),sin(uTime*.9+seed*19.),cos(uTime*.6+seed*11.))*v*v;
  return p;
}
void main(){
  float delay=(1.-iA.y)*.34;                  // outer petals open first
  float open=smoothstep(0.,1.,clamp((uBloom-delay)/(1.-.34),0.,1.));
  float e=.012;
  vec3 p=petal(a,open); vec2 b=vec2(a.x,clamp(a.y,.03,.9)); vec3 pu=petal(b+vec2(e,0.),open)-petal(b-vec2(e,0.),open), pv=petal(b+vec2(0.,e),open)-petal(b-vec2(0.,e),open);
  vec3 n=normalize(cross(pu,pv)+1e-6);
  mat3 R=rotYm(iA.x); p=R*p; n=R*n;
  // shedding: a petal tips, lets go and drifts down, turning as it falls
  float f=clamp(uShed*1.9-iC.w*1.2,0.,1.); vFade=1.;
  if(f>0.){
    float g=f*f; vec3 pivot=R*vec3(0.,.1,iC.x+iA.w*.55); vec3 k=normalize(vec3(hash(iA.z)-.5,.35,hash(iA.z+2.)-.5));
    mat3 T=rotAx(k, g*5.2*(hash(iA.z+4.)>.5?1.:-1.)); p=T*(p-pivot)+pivot; n=T*n;
    p+=vec3(sin(f*5.+iA.z*20.)*.5*f+cos(iA.x)*0., -g*4.6, 0.)+normalize(vec3(sin(iA.x),0.,cos(iA.x)))*f*1.1;
    vFade=1.-smoothstep(.8,1.,f);
  }
  vec4 w=uM*vec4(p,1.); vP=w.xyz; vN=mat3(uM)*n; vUV=a; vRank=iA.y; vSeed=iA.z; vOpen=open;
  gl_Position=uVP*w;
}`;

const FS = `
in vec3 vN, vP; in vec2 vUV; in float vRank, vSeed, vOpen, vFade;
uniform vec3 uEye, uDeep, uMid, uTip; uniform float uGain;
out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 V=normalize(uEye-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N;
  float u=vUV.x*2.-1., v=vUV.y;
  // fine veins that fan out from the claw
  float vein=noise(vec2(u/(.25+v)*9.+vSeed*50.,v*3.))*.6+noise(vec2(u/(.25+v)*26.+vSeed*9.,v*5.))*.4;
  N=normalize(N+(vein-.5)*.16*vec3(1.,0.,.4));
  vec3 L=normalize(vec3(-.5,.8,.85)), L2=normalize(vec3(.95,.1,.2));
  float d=dot(N,L), wrap=smoothstep(-.55,1.,d);
  float back=pow(clamp(-d*.6+.4,0.,1.),1.5);                        // light coming through the petal
  float fill=clamp(dot(N,L2)*.5+.5,0.,1.);
  float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
  // petals shade each other: deep in the cup it is darker and warmer
  float cup=smoothstep(-.02,.7,v);
  float ao=mix(.3,1.,cup)*mix(.74+.26*v,1.,vRank);
  vec3 col=mix(uDeep,uMid,smoothstep(-.05,.5,v+vein*.1)); col=mix(col,uTip,smoothstep(.3,.95,v+.14*abs(u)));
  col=mix(col,mix(uDeep,uMid,.55),(1.-vRank)*.42*(1.-v*.6)); col*=.96+.08*vein; col*=.95+.1*h(vec2(vSeed,2.));
  vec3 shade=col*vec3(.56,.40,.30)+uDeep*.05;                       // shadow stays warm, never grey
  float light=clamp(wrap*.9+fill*.1,0.,1.)*mix(.42,1.,ao);
  vec3 H=normalize(L+V); float spec=pow(max(dot(N,H),0.),22.)*.07;
  vec3 lit=mix(shade*.82,col*1.1,light)*mix(.55,1.,ao)+mix(uDeep,uMid,.55)*back*.34*ao+vec3(1.,.93,.82)*(fres*.1*cup+spec*ao);
  lit*=uGain; lit=mix(lit,1.-exp(-lit*1.3),.5);                    // soft shoulder so ivory keeps its detail
  o=vec4(pow(lit,vec3(.98)),1.)*vFade;
}`;

const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.6);

export function createFlower(canvas, { petals = 92, seed = 7, deep = '#a8653f', mid = '#e7c6a0', tip = '#fbf3e6', gain = 1.1 } = {}) {
  let lost = false;
  const gl = createGL(canvas, { onLost: () => { lost = true; canvas.hidden = true; } });
  if (!gl) return null;
  const prog = program(gl, VS, FS), g = grid(gl, 18, 20), R = rng(seed);
  const A = new Float32Array(petals * 12);
  for (let i = 0; i < petals; i++) {
    const t = (i + 0.5) / petals, j = () => R() - 0.5, k = i * 12;
    A[k] = i * 2.39996 + j() * 0.35; A[k + 1] = t; A[k + 2] = R();
    A[k + 3] = (0.5 + 0.78 * t ** 0.75) * (1 + j() * 0.12);            // length
    A[k + 4] = (0.3 + 0.48 * t ** 0.8) * (1 + j() * 0.14);             // width
    A[k + 5] = -0.02 + 0.3 * t + j() * 0.05;                            // closed tilt
    A[k + 6] = 0.06 + 1.5 * t ** 1.18 + j() * 0.16;                     // open tilt
    A[k + 7] = 0.25 + 1.35 * t * t + j() * 0.3;                         // tip roll
    A[k + 8] = 0.015 + 0.24 * t; A[k + 9] = 0.16 * (1 - t) - 0.06 * t; A[k + 10] = 0.05 + 0.07 * R(); A[k + 11] = (1 - t) * 0.9 + R() * 0.35;
  }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW);
  for (let n = 0; n < 3; n++) { gl.enableVertexAttribArray(n + 1); gl.vertexAttribPointer(n + 1, 4, gl.FLOAT, false, 48, n * 16); gl.vertexAttribDivisor(n + 1, 1); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ibo); gl.bindVertexArray(null);
  const D = hex(deep), M = hex(mid), T = hex(tip);
  return {
    /** x, y move the flower in screen fractions; tilt is how far it leans toward the viewer. */
    draw({ bloom = 1, time = 0, spin = 0, tilt = 0.95, x = 0, y = 0, size = 1, shed = 0 }) {
      if (lost) return;
      const [W, H] = fit(canvas), asp = W / H, dist = 6, fov = 0.62, hh = Math.tan(fov / 2) * dist;
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog.p); gl.bindVertexArray(vao);
      const model = mul(translate(x * hh * asp, y * hh, 0), mul(rotX(tilt), mul(rotY(spin), mul(scale(size), translate(0, -0.34, 0)))));
      gl.uniformMatrix4fv(prog.u('uVP'), false, mul(perspective(fov, asp, 0.1, 40), translate(0, 0, -dist)));
      gl.uniformMatrix4fv(prog.u('uM'), false, model);
      gl.uniform1f(prog.u('uBloom'), bloom); gl.uniform1f(prog.u('uTime'), time); gl.uniform1f(prog.u('uShed'), shed); gl.uniform1f(prog.u('uGain'), gain);
      gl.uniform3f(prog.u('uEye'), 0, 0, dist); gl.uniform3fv(prog.u('uDeep'), D); gl.uniform3fv(prog.u('uMid'), M); gl.uniform3fv(prog.u('uTip'), T);
      gl.drawElementsInstanced(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0, petals);
    },
  };
}
