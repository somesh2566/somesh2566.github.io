import{t as e}from"./lab.astro_astro_type_script_index_0_lang.2lND2NxK.js";var t={"terrace-lanterns":{pivot:.32,focus:.45,cx:.55,haze:[.86,.92,.98],hazeAmt:.07,strength:1},"room-wine-view":{pivot:.42,focus:.75,cx:.4,haze:[.9,.92,.94],hazeAmt:.06,strength:.95},"terrace-sea-tables":{pivot:.4,focus:.7,cx:.5,haze:[.9,.93,.97],hazeAmt:.06,strength:.9}},n={pivot:.4,focus:.6,cx:.5,haze:[.9,.92,.95],hazeAmt:.05,strength:.9},r=1.5,i=1200,a=800,o=.03,ee=.6,s=.02,c=2600,te=.8,l=`#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = P[gl_VertexID];
  vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`,u=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uF0, uB0, uD0, uF1, uB1, uD1;
uniform vec2 uC0, uC1;       // view centre in photo uv, per scene
uniform vec2 uHalf;          // half of the visible photo, in uv
uniform vec2 uOff;           // parallax offset (photo uv per unit of depth)
uniform float uZoom;
uniform vec2 uPiv;           // pivot depth, scene 0 / 1
uniform vec2 uFocus;         // resting depth-of-field focus, scene 0 / 1
uniform vec2 uFocusUv;       // where the pointer is (screen 0..1); focus pulls to the depth there
uniform float uFocusMix;     // 0 = resting focus, 1 = focus under the pointer
uniform int uSteps;
uniform float uDof;
uniform float uBaseLod;
uniform float uBackLod;      // log2(front width / back width)
uniform vec4 uHaze0, uHaze1; // linear rgb + amount
uniform float uMix;          // 1 = only scene 0
uniform float uDepthView;
uniform vec2 uTexel;

// The source point that lands on screen point p when it sits at depth t.
vec2 srcAt(vec2 p, vec2 c, float piv, float t) {
  float k = t - piv;
  return (p - uOff * k + c * (uZoom * k)) / (1.0 + uZoom * k);
}

vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }

vec4 scene(sampler2D F, sampler2D B, sampler2D D, vec2 c, float piv, float rest, vec4 haze) {
  vec2 p = c + (vUv - 0.5) * 2.0 * uHalf;
  // A blurred depth sample (mip 4) under the pointer gives a calm focus pull without any CPU read-back.
  float focus = mix(rest, textureLod(D, c + (uFocusUv - 0.5) * 2.0 * uHalf, 4.0).r, uFocusMix);
  // March from the nearest possible depth to the farthest; the first surface met wins (correct occlusion).
  float t = 1.0;
  float tPrev = 1.0;
  float d = textureLod(D, srcAt(p, c, piv, t), 0.0).r;
  if (d < t) {
    float dt = 1.0 / float(uSteps);
    for (int i = 1; i <= 64; i++) {
      tPrev = t;
      t = max(0.0, 1.0 - float(i) * dt);
      d = textureLod(D, srcAt(p, c, piv, t), 0.0).r;
      if (d >= t || i >= uSteps) break;
    }
    float lo = t, hi = tPrev;
    for (int j = 0; j < 6; j++) {
      float m = 0.5 * (lo + hi);
      if (textureLod(D, srcAt(p, c, piv, m), 0.0).r >= m) lo = m; else hi = m;
    }
    t = lo;
  }
  vec2 x = srcAt(p, c, piv, t);
  float df = textureLod(D, x, 0.0).r;

  // How much this spot is being stretched: det(I + disp * grad(depth)). Above ~1.3 we are looking into a gap.
  vec2 e = uTexel * 1.5;
  vec2 g = vec2(
    textureLod(D, x + vec2(e.x, 0.0), 0.0).r - textureLod(D, x - vec2(e.x, 0.0), 0.0).r,
    textureLod(D, x + vec2(0.0, e.y), 0.0).r - textureLod(D, x - vec2(0.0, e.y), 0.0).r
  ) / (2.0 * e);
  vec2 disp = uOff + (x - c) * uZoom;
  float w = smoothstep(1.5, 2.5, 1.0 + dot(disp, g));

  vec3 col = toLin(textureLod(F, x, uBaseLod + min(abs(df - focus) * uDof, 0.6)).rgb);
  float dOut = df;
  if (w > 0.001) {
    // Fill the gap with the painted-in background layer, placed at its own (far) depth.
    vec2 xb = x;
    float db = df;
    for (int k = 0; k < 4; k++) { db = textureLod(D, xb, 0.0).g; xb = srcAt(p, c, piv, db); }
    vec3 cb = toLin(textureLod(B, xb, max(0.0, uBaseLod - uBackLod) + min(abs(db - focus) * uDof, 0.6)).rgb);
    col = mix(col, cb, w);
    dOut = mix(df, db, w);
  }
  float far = 1.0 - dOut;
  col = mix(col, haze.rgb, haze.a * far * far * far);
  return vec4(col, dOut);
}

vec3 toSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec4 a = scene(uF0, uB0, uD0, uC0, uPiv.x, uFocus.x, uHaze0);
  if (uMix < 0.999) {
    vec4 b = scene(uF1, uB1, uD1, uC1, uPiv.y, uFocus.y, uHaze1);
    a = mix(b, a, uMix);
  }
  vec3 photo = toSrgb(a.rgb);
  vec3 depthMap = vec3(pow(a.a, 0.85));
  outColor = vec4(mix(photo, depthMap, uDepthView), 1.0);
}`,d=(e,t,n)=>Math.min(n,Math.max(t,e)),f=e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4,p=(e,t,n,r)=>e+(t-e)*(1-Math.exp(-n*r));async function m(m,h){let ne=m.querySelector(`.dp`),g=m.querySelector(`.dp-stage`),_=m.querySelector(`.dp-canvas`),v=m.querySelector(`.dp-poster`);if(!ne||!g||!_||!v)return;let re=m.querySelector(`.dp-note`),ie=m.querySelector(`.dp-title`),ae=m.querySelector(`.dp-author`),oe=m.querySelector(`.dp-hint`),se=Array.from(m.querySelectorAll(`.dp-thumb`)),ce=m.querySelector(`.dp-toggle`),y=m.querySelector(`.dp-tilt`),b=JSON.parse(ne.dataset.shots||`[]`);if(!b.length)return;let x=e=>{oe&&(oe.textContent=e)},le=()=>{_.classList.remove(`is-live`),_.tabIndex=-1,v?.removeAttribute(`aria-hidden`),re&&(re.hidden=!1),ne.classList.add(`is-flat`),x(``)},S=_.getContext(`webgl2`,{antialias:!1,alpha:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!0,powerPreference:`high-performance`});if(!S){le();return}let ue=S.getExtension(`WEBGL_debug_renderer_info`),de=ue?String(S.getParameter(ue.UNMASKED_RENDERER_WEBGL)):``,C=/swiftshader|llvmpipe|software|basic render/i.test(de),fe=navigator,pe=C||(fe.hardwareConcurrency??8)<=4||(fe.deviceMemory??8)<=4,me=C?1:pe||h.coarse?1.5:2,he=C?.5:1,ge=(e,t)=>{let n=S.createShader(e);if(S.shaderSource(n,t),S.compileShader(n),!S.getShaderParameter(n,S.COMPILE_STATUS))throw Error(S.getShaderInfoLog(n)||`shader`);return n},w=S.createProgram();try{if(S.attachShader(w,ge(S.VERTEX_SHADER,l)),S.attachShader(w,ge(S.FRAGMENT_SHADER,u)),S.linkProgram(w),!S.getProgramParameter(w,S.LINK_STATUS))throw Error(S.getProgramInfoLog(w)||`link`)}catch(e){console.warn(`[lab] depth shader`,e),le();return}S.useProgram(w);let _e=S.createVertexArray();S.bindVertexArray(_e);let T={};for(let e of[`uF0`,`uB0`,`uD0`,`uF1`,`uB1`,`uD1`,`uC0`,`uC1`,`uHalf`,`uOff`,`uZoom`,`uPiv`,`uFocus`,`uFocusUv`,`uFocusMix`,`uSteps`,`uDof`,`uBaseLod`,`uBackLod`,`uHaze0`,`uHaze1`,`uMix`,`uDepthView`,`uTexel`])T[e]=S.getUniformLocation(w,e);[`uF0`,`uB0`,`uD0`,`uF1`,`uB1`,`uD1`].forEach((e,t)=>S.uniform1i(T[e],t)),S.uniform2f(T.uTexel,1/i,1/a),S.uniform1f(T.uDof,te);let ve=async e=>{let t=await fetch(e);if(!t.ok)throw Error(`${t.status} ${e}`);return createImageBitmap(await t.blob(),{premultiplyAlpha:`none`,colorSpaceConversion:`none`})},ye=(e,t)=>{let n=S.createTexture();return S.bindTexture(S.TEXTURE_2D,n),S.pixelStorei(S.UNPACK_FLIP_Y_WEBGL,!1),S.pixelStorei(S.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),S.pixelStorei(S.UNPACK_COLORSPACE_CONVERSION_WEBGL,S.NONE),S.texImage2D(S.TEXTURE_2D,0,S.RGBA8,S.RGBA,S.UNSIGNED_BYTE,e),S.texParameteri(S.TEXTURE_2D,S.TEXTURE_WRAP_S,S.CLAMP_TO_EDGE),S.texParameteri(S.TEXTURE_2D,S.TEXTURE_WRAP_T,S.CLAMP_TO_EDGE),S.texParameteri(S.TEXTURE_2D,S.TEXTURE_MAG_FILTER,S.LINEAR),t&&!C?(S.generateMipmap(S.TEXTURE_2D),S.texParameteri(S.TEXTURE_2D,S.TEXTURE_MIN_FILTER,S.LINEAR_MIPMAP_LINEAR)):S.texParameteri(S.TEXTURE_2D,S.TEXTURE_MIN_FILTER,S.LINEAR),n},be=e=>{let t=b[e].name,n=g.getBoundingClientRect(),i=Math.min(window.devicePixelRatio||1,me),a=Math.max(n.width,n.height*r)*i>1e3||!n.width,o=v.currentSrc.match(RegExp(`/lab/depth/${t}-(900|1800)\\.webp`));return[`/lab/depth/${t}-${o?o[1]:a?1800:900}.webp`,`/lab/depth/${t}-back.webp`,`/lab/depth/${t}-depth.webp`]},xe=new Set,Se=e=>{xe.has(e)||(xe.add(e),be(e).forEach(t=>fetch(t).then(e=>e.blob()).catch(()=>xe.delete(e))))},E=new Map,Ce=e=>{S.deleteTexture(e.front),S.deleteTexture(e.back),S.deleteTexture(e.depth),E.delete(e.i)},we=e=>{let r=E.get(e);if(!r){let i=b[e].name;r=Promise.all(be(e).map(ve)).then(([r,a,o])=>{let ee={i:e,look:t[i]??n,front:ye(r,!0),back:ye(a,!0),depth:ye(o,!0),frontW:r.width};return r.close(),a.close(),o.close(),ee}),r.catch(()=>E.delete(e)),E.set(e,r)}return r},D=null,O=null,k=1,A=0,j=0,M={x:0,y:0},N={x:0,y:0},P=0,F={x:.5,y:.5,tx:.5,ty:.5},I=0,L=-1e9,R=!1,z=0,Te=!1,B=0,V=0,Ee=0,H=0,U=16.7,W=!1,G={hw:.5,hh:.5,c0x:.5,c0y:.5,c1x:.5,c1y:.5,baseLod:0},De=(e,t,n,r,i)=>({x:d(e.cx,t+r,1-t-r),y:d(.5,n+i,1-n-i)}),Oe=()=>{let e=_.width||1,t=e/(_.height||1),i=1,a=1;t>r?a=r/t:i=t/r;let c=D?.look??n,te=Math.max(c.pivot,1-c.pivot),l=(o*c.strength+s*.5)*te+.002,u=(o*ee*r*c.strength+s*.5)*te+.002,d=Math.min((1-2*l)/i,(1-2*u)/a,1),f=i;i*=d,a*=d,G.hw=i/2,G.hh=a/2;let p=De(c,G.hw,G.hh,l,u);if(G.c0x=p.x,G.c0y=p.y,O){let e=De(O.look,G.hw,G.hh,l,u);G.c1x=e.x,G.c1y=e.y}let m=D?.frontW??1800;G.baseLod=Math.max(0,Math.log2(m*i/e)-.4),v.style.objectPosition=f<.999?`${((p.x-f/2)/(1-f)*100).toFixed(2)}% 50%`:`50% 50%`,v.style.transform=`scale(${(1/d).toFixed(4)})`},ke=()=>{let e=g.getBoundingClientRect(),t=Math.min(window.devicePixelRatio||1,me)*he,n=Math.max(2,Math.round(e.width*t)),r=Math.max(2,Math.round(e.height*t));(n!==_.width||r!==_.height)&&(_.width=n,_.height=r,S.viewport(0,0,n,r)),Oe(),$()},Ae=(e,t)=>{S.activeTexture(S.TEXTURE0+t),S.bindTexture(S.TEXTURE_2D,e.front),S.activeTexture(S.TEXTURE0+t+1),S.bindTexture(S.TEXTURE_2D,e.back),S.activeTexture(S.TEXTURE0+t+2),S.bindTexture(S.TEXTURE_2D,e.depth)},je=e=>[f(e.haze[0]),f(e.haze[1]),f(e.haze[2]),e.hazeAmt],Me=()=>{if(!D)return;let e=D.look,t=-N.x*o*e.strength,n=-N.y*o*ee*r*e.strength,a=Math.hypot(t,n/r)*i+P*i*.5,s=d(Math.ceil(a*.6)+4,6,C?18:40);Ae(D,0),Ae(O??D,3),S.uniform2f(T.uC0,G.c0x,G.c0y),S.uniform2f(T.uC1,O?G.c1x:G.c0x,O?G.c1y:G.c0y),S.uniform2f(T.uHalf,G.hw,G.hh),S.uniform2f(T.uOff,t,n),S.uniform1f(T.uZoom,P),S.uniform2f(T.uPiv,e.pivot,(O??D).look.pivot),S.uniform2f(T.uFocus,e.focus,(O??D).look.focus),S.uniform2f(T.uFocusUv,F.x,F.y),S.uniform1f(T.uFocusMix,I),S.uniform1i(T.uSteps,s),S.uniform1f(T.uBaseLod,G.baseLod),S.uniform1f(T.uBackLod,Math.log2(D.frontW/i)),S.uniform4f(T.uHaze0,...je(e)),S.uniform4f(T.uHaze1,...je((O??D).look));let c=k*k*(3-2*k);S.uniform1f(T.uMix,O?c:1),S.uniform1f(T.uDepthView,A*A*(3-2*A)),S.drawArrays(S.TRIANGLES,0,3)},K={on:!1,x:0,y:0,bx:0,by:0,has:!1},Ne=!1,Pe=e=>!h.reduced&&!h.still&&!C&&!K.on&&!q&&!Ne&&e-L>c,Fe=(e,t)=>{F.tx=e,F.ty=t,R=!0},q=!1,J=-1,Y={x:0,y:0,tx:0,ty:0},Ie=e=>{let t=_.getBoundingClientRect();return{x:(e.clientX-t.left)/t.width,y:(e.clientY-t.top)/t.height,w:t.width,h:t.height}},X=!h.coarse&&!h.reduced;X||_.classList.add(`is-drag`),_.addEventListener(`pointerdown`,e=>{X&&e.pointerType===`mouse`||(q=!0,J=e.pointerId,Y.x=e.clientX,Y.y=e.clientY,Y.tx=M.x,Y.ty=M.y,e.pointerType===`mouse`&&_.setPointerCapture(e.pointerId),L=performance.now(),$())}),_.addEventListener(`pointermove`,e=>{let t=Ie(e);q&&e.pointerId===J?(M.x=d(Y.tx-(e.clientX-Y.x)/(t.w*.4),-1,1),M.y=d(Y.ty-(e.clientY-Y.y)/(t.h*.4),-1,1),L=performance.now(),$()):X&&e.pointerType!==`touch`&&(Ne=!0,M.x=d(t.x*2-1,-1,1),M.y=d(t.y*2-1,-1,1),Fe(t.x,t.y),L=performance.now(),$())});let Le=e=>{e.pointerId===J&&(q=!1,J=-1,L=performance.now(),$())};_.addEventListener(`pointerup`,Le),_.addEventListener(`pointercancel`,Le),_.addEventListener(`pointerleave`,e=>{X&&e.pointerType!==`touch`&&!q&&(Ne=!1,M.x=0,M.y=0,R=!1,L=performance.now(),$())}),_.addEventListener(`keydown`,e=>{let t=.25,n=!0;e.key===`ArrowLeft`?M.x=d(M.x-t,-1,1):e.key===`ArrowRight`?M.x=d(M.x+t,-1,1):e.key===`ArrowUp`?M.y=d(M.y-t,-1,1):e.key===`ArrowDown`?M.y=d(M.y+t,-1,1):e.key===`Home`||e.key===`Escape`?(M.x=0,M.y=0):n=!1,n&&(e.preventDefault(),L=performance.now()+4e3,$())});let Z=window.DeviceOrientationEvent,Re=!!Z&&typeof Z.requestPermission==`function`,ze=e=>{if(e.beta==null||e.gamma==null)return;let t=(screen.orientation?.angle??0)%360,n=e.gamma,r=e.beta;t===90?(n=e.beta,r=-e.gamma):t===270||t===-90?(n=-e.beta,r=e.gamma):t===180&&(n=-n,r=-r),K.has||=(K.bx=n,K.by=r,!0),K.x=n,K.y=r,K.on||(K.on=!0,x(`Tilt your phone to look around, or drag across the photo.`),y&&(y.hidden=!0)),$()},Be=()=>window.addEventListener(`deviceorientation`,ze);h.coarse&&Z&&(h.reduced||Be(),(Re||h.reduced)&&y&&(y.hidden=!1,y.addEventListener(`click`,async()=>{try{(Re?await Z.requestPermission():`granted`)===`granted`?(Be(),y.hidden=!0,x(`Tilt your phone to look around, or drag across the photo.`)):x(`Phone tilt is off, so drag across the photo instead.`)}catch{x(`Phone tilt is not available here, so drag across the photo instead.`)}}))),x(h.coarse?Re||h.reduced?`Drag across the photo to look around, or turn on phone tilt.`:`Drag across the photo to look around.`:h.reduced?`Drag across the photo, or focus it and use the arrow keys, to look around.`:`Move your pointer across the photo, or focus it and use the arrow keys.`);let Q=0,Ve=async e=>{if(e===Q&&D)return;Q=e,se.forEach((t,n)=>t.setAttribute(`aria-pressed`,n===e?`true`:`false`));let t=b[e];ie&&(ie.textContent=`${t.caption}.`),ae&&(ae.textContent=t.author),_.setAttribute(`aria-label`,`${t.caption}, shown in 3D. Move the pointer over it, drag it, or use the arrow keys to look around.`),v.alt=t.alt;let n;try{n=await we(e)}catch(e){console.warn(`[lab] depth photo`,e);return}W||Q!==e||(D&&D!==n&&(O&&O!==n&&O!==D&&Ce(O),O=D,k=0,v.removeAttribute(`srcset`),v.src=`/lab/depth/${b[e].name}-${n.frontW>=1800?1800:900}.webp`),D=n,Oe(),$())};se.forEach((e,t)=>{e.addEventListener(`click`,()=>Ve(t)),e.addEventListener(`pointerenter`,()=>Se(t)),e.addEventListener(`focus`,()=>Se(t))}),ce?.addEventListener(`click`,()=>{j=+!j,ce.setAttribute(`aria-pressed`,j?`true`:`false`),ce.textContent=j?`Show the photograph`:`Show the depth map`,$()});let He=(e,t)=>{K.on&&(K.bx=p(K.bx,K.x,.25,e),K.by=p(K.by,K.y,.25,e),M.x=d(-(K.x-K.bx)/16,-1,1),M.y=d((K.y-K.by)/16,-1,1));let n=5,r=0;Pe(t)&&(z+=e,M.x=.62*Math.sin(z*.31),M.y=.38*Math.sin(z*.19+1.1),r=s*(.5+.5*Math.sin(z*.13-1.2)),n=1.6,R=!1),N.x=p(N.x,M.x,n,e),N.y=p(N.y,M.y,n,e),P=p(P,r,1.2,e),F.x=p(F.x,F.tx,3,e),F.y=p(F.y,F.ty,3,e),I=p(I,+!!R,2,e),A=h.reduced?j:d(A+Math.sign(j-A)*e/.7,0,1),O&&(k=d(k+e/(h.reduced?.25:.8),0,1),k>=1&&(O!==D&&Ce(O),O=null,Oe()))},Ue=e=>!Pe(e)&&!K.on&&Math.abs(N.x-M.x)<1e-4&&Math.abs(N.y-M.y)<1e-4&&P<1e-4&&Math.abs(F.x-F.tx)<.001&&Math.abs(F.y-F.ty)<.001&&Math.abs(I-+!!R)<.001&&A===j&&!O,We=e=>{if(B=0,!Te||document.hidden||W)return;let t=Math.min(.2,V?(e-V)/1e3:1/60);V&&D&&!O?(++H>45&&(U+=(Math.min(e-V,40)-U)*.05),H>120&&U>26&&he>.55&&(he*=.8,H=0,U=16.7,ke())):H=0,V=e,He(t,e),Me(),D&&!_.classList.contains(`is-live`)&&(_.classList.add(`is-live`),_.tabIndex=0,v?.setAttribute(`aria-hidden`,`true`)),Ee++,Ue(e)?V=0:B||=requestAnimationFrame(We)};function $(){!B&&Te&&!document.hidden&&!W&&(B=requestAnimationFrame(We))}_.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),W=!0,le()}),document.addEventListener(`visibilitychange`,()=>{V=0,$()}),new ResizeObserver(ke).observe(g),e(g,e=>{Te=e,V=0,e&&$()}),_.__depthFrames=()=>Ee,ke(),v.complete&&v.currentSrc||(v.loading=`eager`,await new Promise(e=>{v.addEventListener(`load`,()=>e(),{once:!0}),v.addEventListener(`error`,()=>e(),{once:!0}),setTimeout(e,2500)})),await Ve(0)}export{m as init};