// GLSL shaders for planets, clouds, atmospheres, rings, the sun and the sky.
// Everything is computed in each object's own local space, so it stays precise
// even far from the centre of the system.

// 3D simplex noise by Ian McEwan and Stefan Gustavson (Ashima Arts), MIT licence.
export const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
// Fractal noise. 'oct' may be fractional: the last octave fades in smoothly.
float fbm(vec3 p, float oct){
  float a=0.5, s=0.0, n=0.0;
  for(int i=0;i<14;i++){
    float w=clamp(oct-float(i),0.0,1.0);
    if(w<=0.0) break;
    s+=a*w*snoise(p); n+=a*w;
    p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5;
  }
  return s/max(n,1e-4);
}
float ridged(vec3 p, float oct){
  float a=0.5, s=0.0, n=0.0;
  for(int i=0;i<12;i++){
    float w=clamp(oct-float(i),0.0,1.0);
    if(w<=0.0) break;
    float r=1.0-abs(snoise(p));
    s+=a*w*r*r; n+=a*w;
    p=p*2.07+vec3(5.1,1.3,7.7); a*=0.5;
  }
  return s/max(n,1e-4);
}
`;

const LOCAL_VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vPos;
void main(){
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  #include <logdepthbuf_vertex>
}
`;

export const planetShader = {
  vertexShader: LOCAL_VERT,
  fragmentShader: /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uSunDir;
uniform vec3 uCam;
uniform float uR;
uniform int uType;      // 0 rocky, 1 gas giant, 2 lava
uniform vec3 uSeed;
uniform float uFreq;
uniform float uSea;
uniform float uCaps;
uniform vec3 uC0, uC1, uC2, uC3, uC4, uC5;
uniform vec3 uGlow;
uniform float uTime;
varying vec3 vPos;
${NOISE}
vec3 bumpN(vec3 N, vec3 pos, float h){
  vec3 dpx=dFdx(pos), dpy=dFdy(pos);
  float dhx=dFdx(h), dhy=dFdy(h);
  vec3 r1=cross(dpy,N), r2=cross(N,dpx);
  float det=dot(dpx,r1);
  vec3 g=sign(det)*(dhx*r1+dhy*r2);
  return normalize(abs(det)*N - g);
}
void main(){
  #include <logdepthbuf_fragment>
  vec3 n = normalize(vPos);
  vec3 p = n*uFreq + uSeed;
  float dist = max(length(uCam - vPos), 1.0);
  float oct = clamp(5.0 + log2(uR*1.5/dist), 5.0, 11.0);
  vec3 L = normalize(uSunDir);
  vec3 V = normalize(uCam - vPos);
  vec3 col; vec3 N = n; float spec = 0.0; vec3 emit = vec3(0.0);

  if(uType == 1){
    float warp = fbm(p*vec3(1.2,4.0,1.2), 5.0);
    float lat = n.y + warp*0.10;
    float b = sin(lat*uFreq*5.0)*0.5+0.5;
    float b2 = sin(lat*uFreq*11.0+1.3)*0.5+0.5;
    col = mix(uC0, uC1, b);
    col = mix(col, uC2, b2*0.55);
    float fine = fbm(vec3(p.x*1.5, lat*36.0, p.z*1.5), oct-2.0);
    col = mix(col, uC3, smoothstep(0.1, 0.7, fine)*0.4);
    vec3 sc = normalize(vec3(0.62,-0.33,0.71));
    float sd = distance(n, sc) + fbm(p*4.0, 4.0)*0.025;
    float storm = smoothstep(0.17, 0.06, sd);
    float swirl = sin(sd*120.0 + fbm(p*6.0,3.0)*4.0)*0.5+0.5;
    col = mix(col, mix(uC4, uC4*1.25, swirl), storm*0.9);
  } else {
    float cont = fbm(p*0.6, 5.0);
    float det = fbm(p*2.0, oct);
    float rid = ridged(p*1.3, oct-3.0);
    float h = cont*0.75 + det*0.3 + rid*0.2*smoothstep(0.0, 0.3, cont+0.1) - 0.08;
    if(h < uSea){
      float dd = smoothstep(uSea-0.3, uSea, h);
      col = mix(uC0, uC1, dd*dd);
      spec = 1.0;
      if(uType == 2){
        float flow = fbm(p*3.0 + vec3(uTime*0.01), 4.0);
        emit = uGlow * (0.5 + 0.5*flow) * (0.25 + 0.75*dd);
        spec = 0.0;
      }
    } else {
      float t = clamp((h-uSea)/0.6, 0.0, 1.0);
      col = mix(uC2, uC3, smoothstep(0.0, 0.05, t));
      col = mix(col, uC4, smoothstep(0.22, 0.5, t));
      col = mix(col, uC5, smoothstep(0.58, 0.85, t));
      col *= 0.82 + 0.36*(fbm(p*9.0, 2.0)*0.5+0.5);
      N = bumpN(n, vPos, (h-uSea)*uR*0.035);
      if(uType == 2){
        float crack = pow(1.0-abs(snoise(p*3.5)), 14.0);
        emit += uGlow*crack*1.2*(1.0 - smoothstep(0.0, 0.3, t));
      }
    }
    if(uCaps > 0.0){
      float cap = smoothstep(uCaps, uCaps+0.07, abs(n.y) + fbm(p*2.0, 4.0)*0.12);
      col = mix(col, vec3(0.92,0.95,1.0), cap);
      spec *= 1.0-cap;
    }
  }
  float term = smoothstep(-0.08, 0.18, dot(n, L));
  float diff = clamp(dot(N, L), 0.0, 1.0) * term;
  vec3 Hh = normalize(L + V);
  float sp = spec * pow(max(dot(n, Hh), 0.0), 160.0) * 0.55 * term;
  vec3 c = col*(diff*1.15 + 0.02) + vec3(1.0,0.95,0.85)*sp + emit;
  gl_FragColor = vec4(c, 1.0);
}
`,
};

export const cloudShader = {
  vertexShader: LOCAL_VERT,
  fragmentShader: /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uSunDir;
uniform vec3 uCam;
uniform vec3 uColor;
uniform vec3 uSeed;
uniform float uCover;
uniform float uFreq;
uniform float uR;
varying vec3 vPos;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  vec3 n = normalize(vPos);
  float dist = max(length(uCam - vPos), 1.0);
  float oct = clamp(3.5 + log2(uR*1.5/dist), 3.5, 8.0);
  float big = fbm(n*uFreq*0.35 + uSeed*2.0, 3.0);
  float c = fbm(n*uFreq + uSeed, oct) + big*0.6;
  float a = smoothstep(uCover, uCover+0.28, c);
  a *= smoothstep(0.0, uR*0.006, dist);  // thin out right next to the camera
  if(a < 0.01) discard;
  float lit = smoothstep(-0.15, 0.3, dot(n, normalize(uSunDir)));
  vec3 col = uColor*(lit*0.95 + 0.03);
  a *= 0.93;
  gl_FragColor = vec4(col*a, a);
}
`,
};

// Single-scattering style atmosphere. Works from outside and from inside the shell.
export const atmosphereShader = {
  vertexShader: LOCAL_VERT,
  fragmentShader: /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uSunDir;
uniform vec3 uCam;
uniform vec3 uColor;
uniform vec3 uSunset;
uniform float uRp;
uniform float uRa;
uniform float uDensity;
varying vec3 vPos;
vec2 sph(vec3 ro, vec3 rd, float r){
  float b = dot(ro, rd);
  float c = dot(ro, ro) - r*r;
  float d = b*b - c;
  if(d < 0.0) return vec2(1e20, -1e20);
  d = sqrt(d);
  return vec2(-b-d, -b+d);
}
void main(){
  #include <logdepthbuf_fragment>
  vec3 ro = uCam;
  vec3 rd = normalize(vPos - uCam);
  vec2 ta = sph(ro, rd, uRa);
  if(ta.x > ta.y) discard;
  float t0 = max(ta.x, 0.0), t1 = ta.y;
  vec2 tp = sph(ro, rd, uRp);
  bool ground = tp.x < tp.y && tp.x > 0.0;
  if(ground) t1 = min(t1, tp.x);
  if(t1 <= t0) discard;
  float thick = uRa - uRp;
  float H = thick*0.28;
  vec3 L = normalize(uSunDir);
  const int N = 12;
  float ds = (t1 - t0)/float(N);
  float od = 0.0, litAcc = 0.0;
  vec3 sum = vec3(0.0);
  for(int i=0;i<N;i++){
    vec3 s = ro + rd*(t0 + ds*(float(i)+0.5));
    float r = length(s);
    float dens = exp(-max(r-uRp, 0.0)/H);
    float sc = dot(s/r, L);
    float lit = smoothstep(-0.1, 0.18, sc);
    vec3 tint = mix(uSunset, uColor, smoothstep(0.0, 0.2, sc));
    float d = dens*ds/thick;
    od += d;
    sum += d*lit*tint*exp(-od*0.5);
    litAcc += d*lit;
  }
  float mu = dot(rd, L);
  float phase = 0.7*(1.0 + mu*mu) + pow(max(mu, 0.0), 16.0)*1.6;
  vec3 col = 1.0 - exp(-sum*uDensity*phase*1.3);
  float avgLit = litAcc/max(od, 1e-5);
  float a = (1.0 - exp(-od*od*uDensity*0.9 - od*uDensity*0.12)) * mix(0.05, 1.0, avgLit);
  // Keep the ground visible through the haze when flying low.
  if(ground) { float k = mix(1.0, 0.72, step(length(uCam), uRa)); a *= k; col *= k; }
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
}
`,
};

export const ringShader = {
  vertexShader: LOCAL_VERT,
  fragmentShader: /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uSunDir;
uniform float uInner;
uniform float uOuter;
uniform float uRp;
uniform vec3 uColA;
uniform vec3 uColB;
varying vec3 vPos;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  float r = length(vPos.xy);
  float t = (r - uInner)/(uOuter - uInner);
  if(t < 0.0 || t > 1.0) discard;
  float bands = fbm(vec3(t*18.0, 0.0, 0.0), 6.0)*0.5+0.5;
  float fine = snoise(vec3(t*140.0, 1.0, 0.0))*0.5+0.5;
  float gap = smoothstep(0.44, 0.46, t)*(1.0-smoothstep(0.49, 0.51, t));
  float a = (0.25 + bands*0.75)*(0.7 + fine*0.3)*(1.0-gap*0.92);
  a *= smoothstep(0.0, 0.04, t)*(1.0-smoothstep(0.9, 1.0, t));
  vec3 col = mix(uColA, uColB, bands);
  // planet shadow on the rings
  vec3 L = normalize(uSunDir);
  float b = dot(vPos, L);
  float c = dot(vPos, vPos) - uRp*uRp;
  float shadow = (b < 0.0 && b*b - c > 0.0) ? 0.12 : 1.0;
  col *= shadow*0.95 + 0.03;
  a *= 0.85;
  gl_FragColor = vec4(col*a, a);
}
`,
};

export const sunShader = {
  vertexShader: LOCAL_VERT,
  fragmentShader: /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uCam;
uniform float uTime;
varying vec3 vPos;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  vec3 n = normalize(vPos);
  vec3 V = normalize(uCam - vPos);
  float g = fbm(n*6.0 + vec3(0.0, uTime*0.02, 0.0), 6.0)*0.5+0.5;
  float spots = smoothstep(0.62, 0.7, fbm(n*2.0 + vec3(uTime*0.005), 4.0)*0.5+0.5);
  float limb = pow(max(dot(n, V), 0.0), 0.45);
  vec3 col = mix(vec3(1.0,0.55,0.15), vec3(1.0,0.96,0.82), g);
  col *= mix(0.55, 1.25, limb)*(1.0 - spots*0.45);
  gl_FragColor = vec4(col*1.15, 1.0);
}
`,
};

// The far background: nebula clouds and a faint galactic band, drawn on a huge sphere.
export const skyShader = {
  vertexShader: LOCAL_VERT,
  fragmentShader: /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 vPos;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  vec3 d = normalize(vPos);
  vec3 bandAxis = normalize(vec3(0.25, 1.0, 0.15));
  float band = exp(-pow(dot(d, bandAxis)*3.2, 2.0));
  float n1 = fbm(d*2.2 + vec3(3.1,1.2,7.0), 7.0)*0.5+0.5;
  float n2 = fbm(d*4.5 + vec3(8.0,2.0,1.0), 6.0)*0.5+0.5;
  float dust = smoothstep(0.45, 0.75, fbm(d*7.0 + vec3(1.0,5.0,2.0), 5.0)*0.5+0.5);
  vec3 col = vec3(0.0);
  col += vec3(0.20,0.24,0.40)*band*n1*0.55;
  col += vec3(0.55,0.42,0.30)*pow(band, 3.0)*n2*0.25;
  float neb1 = smoothstep(0.55, 0.95, n1)*smoothstep(0.3, 0.9, n2);
  col += vec3(0.45,0.10,0.35)*neb1*0.35;
  float neb2 = smoothstep(0.6, 1.0, fbm(d*1.6 + vec3(11.0,4.0,2.0), 6.0)*0.5+0.5);
  col += vec3(0.05,0.25,0.35)*neb2*0.4;
  col *= 1.0 - dust*band*0.6;
  gl_FragColor = vec4(col*0.6, 1.0);
}
`,
};
