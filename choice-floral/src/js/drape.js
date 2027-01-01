// Two silk panels on a track. `open` 0 is closed across the stage, 1 is gathered right off to the sides.
import { createGL, program, grid, fit, perspective, mul, translate } from './gl.js';

const VS = `
layout(location=0) in vec2 a;
uniform mat4 uVP; uniform vec2 uHalf; uniform float uSide, uOpen, uTime, uWind;
out vec3 vN, vP; out vec2 vUV; out float vFold;
float fold(float s, float y){                       // pleats: broad ones, then the small ones between
  float q=s*6.28318;
  float f=sin(q*9.+sin(q*2.3+uSide)*.9+sin(y*1.3+uSide*2.)*.18);
  f=sign(f)*pow(abs(f),.82);
  return f*.62+sin(q*17.+1.7+uSide*3.)*.2+sin(q*4.+.4)*.28;
}
vec3 cloth(vec2 q){
  float s=q.x, y=q.y;                               // s: 0 outer edge, 1 leading edge; y: 0 hem, 1 track
  float full=uHalf.x*1.1;
  // the lower part lags behind the track, so the hem swings as it opens
  float lag=uOpen*(1.-.16*(1.-y)*(1.-uOpen)*sin(uOpen*3.14159));
  float w=mix(full,full*.17,lag);
  // a soft tie-back curve once it is gathered
  float waist=.16*smoothstep(.15,.9,uOpen)*exp(-pow((y-.42)/.2,2.));
  w*=1.-waist*1.6*s;
  float amp=mix(.075,.15,uOpen)*(.72+.28*(1.-y));
  float sway=uWind*(1.-y)*(.05*sin(uTime*.55+s*3.+uSide)+.025*sin(uTime*.93+s*9.+y*4.));
  float f=fold(s,y);
  float x=-full+s*w+sway*.5+amp*.22*cos(s*56.5);
  float z=f*amp+sway+.05*sin(y*3.+s*4.)*(1.-y);
  // it breaks slightly where it meets the floor
  float hem=smoothstep(.1,0.,y); z+=hem*.09*(.5+.5*f);
  return vec3(x*uSide, mix(-uHalf.y*1.12,uHalf.y*1.14,y), z);
}
void main(){
  vec2 e=vec2(.0016,.004);
  vec3 p=cloth(a), du=cloth(a+vec2(e.x,0.))-cloth(a-vec2(e.x,0.)), dv=cloth(a+vec2(0.,e.y))-cloth(a-vec2(0.,e.y));
  vN=normalize(cross(du,dv)*uSide); vP=p; vUV=a; vFold=fold(a.x,a.y); gl_Position=uVP*vec4(p,1.);
}`;
const FS = `
in vec3 vN, vP; in vec2 vUV; in float vFold; uniform vec3 uEye, uLo, uHi; uniform float uOpen; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
void main(){
  vec3 V=normalize(uEye-vP), N=normalize(vN); if(N.z<0.) N=-N;
  vec3 L=normalize(vec3(-.35,.75,.9)), L2=normalize(vec3(.85,.1,.45));
  float d=smoothstep(-.35,1.,dot(N,L)), d2=clamp(dot(N,L2),0.,1.);
  vec3 H=normalize(L+V);
  float sat=pow(max(dot(N,H),0.),14.)*.34+pow(max(dot(N,H),0.),70.)*.16;         // satin
  float graz=pow(1.-abs(dot(N,V)),2.2);
  float ao=smoothstep(-1.05,.55,vFold);                                         // deep in the pleat is dark
  float top=mix(.74,1.,smoothstep(1.02,.55,vUV.y))*mix(.82,1.,smoothstep(0.,.3,vUV.y));
  float thread=.985+.03*h(floor(vec2(vP.x*420.,vP.y*60.)));
  vec3 c=mix(uLo,uHi,clamp(d*.82+d2*.18,0.,1.)*mix(.34,1.,ao));
  c+=vec3(1.,.94,.84)*sat*ao+uHi*graz*.1*ao; c*=top*thread;
  c=mix(c,1.-exp(-c*1.4),.4);
  float lead=smoothstep(1.,.985,vUV.x);
  o=vec4(c*mix(.7,1.,lead),1.);
}`;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export function createDrapes(canvas, { lo = '#a07a55', hi = '#fdf1de' } = {}) {
  let lost = false;
  const gl = createGL(canvas, { onLost: () => { lost = true; canvas.hidden = true; } });
  if (!gl) return null;
  const prog = program(gl, VS, FS), g = grid(gl, 320, 48), vao = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ibo); gl.bindVertexArray(null);
  const A = hex(lo), B = hex(hi);
  return {
    draw({ open = 0, time = 0, wind = 1 }) {
      if (lost) return;
      const [W, H] = fit(canvas), asp = W / H, dist = 5, fov = 0.44, hh = Math.tan(fov / 2) * dist;
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      if (open >= 1) return;
      gl.useProgram(prog.p); gl.bindVertexArray(vao);
      gl.uniformMatrix4fv(prog.u('uVP'), false, mul(perspective(fov, asp, 0.1, 20), translate(0, 0, -dist)));
      gl.uniform2f(prog.u('uHalf'), hh * asp, hh); gl.uniform1f(prog.u('uTime'), time); gl.uniform1f(prog.u('uWind'), wind); gl.uniform1f(prog.u('uOpen'), open);
      gl.uniform3f(prog.u('uEye'), 0, 0, dist); gl.uniform3fv(prog.u('uLo'), A); gl.uniform3fv(prog.u('uHi'), B);
      for (const side of [1, -1]) { gl.uniform1f(prog.u('uSide'), side); gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0); }
    },
  };
}
