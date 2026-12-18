import{t as e}from"./lab.astro_astro_type_script_index_0_lang.2lND2NxK.js";var t=`attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0., 1.); }`,n=`precision highp float;
uniform sampler2D uTex; uniform float uAspect; uniform vec2 uCover; uniform float uTime; uniform vec3 uDrops[10];
uniform vec2 uMouse; uniform float uHover; varying vec2 vUv;
void main(){
  vec2 uv = vUv; vec2 disp = vec2(0.0); float lit = 0.0;
  for (int i = 0; i < 10; i++) {
    vec3 d = uDrops[i];
    float age = uTime - d.z;
    if (age < 0.0 || age > 3.2) continue;
    vec2 p = uv - d.xy; p.x *= uAspect;
    float dist = length(p);
    float front = age * 0.34;
    float t=(dist-front)*10.0;float ring=exp(-t*t);
    float fade = exp(-age * 1.3);
    float wave = sin((dist - front) * 64.0) * ring * fade;
    disp += normalize(p + 0.00001) * wave * 0.017;
    lit += max(wave, 0.0) * fade;
  }
  vec2 m = uv - uMouse; m.x *= uAspect;
  float md = length(m);
  float hw = uHover * (1.0-smoothstep(0.0, 0.26, md)) * sin(md * 34.0 - uTime * 4.0);
  disp += normalize(m + 0.00001) * hw * 0.01;
  disp.x /= uAspect;
  vec2 tuv = 0.5 + (clamp(uv + disp, 0.001, 0.999) - 0.5) * uCover;
  vec3 c = texture2D(uTex, tuv).rgb;
  // a soft sheen on the crests, like sun on moving water
  c+=vec3(.65,.92,1.)*(lit*.16+max(hw,0.)*.08);
  gl_FragColor = vec4(c, 1.0);
}`;async function r(r,i){if(i.reduced)return;let a=r.querySelector(`.liq`),o=r.querySelector(`.liq-photo`),s=r.querySelector(`.liq-canvas`);o.loading=`eager`,o.complete&&o.naturalWidth||await new Promise((e,t)=>{o.addEventListener(`load`,()=>e(),{once:!0}),o.addEventListener(`error`,()=>t(Error(`photo failed`)),{once:!0})});try{await o.decode()}catch{}let c=s.getContext(`webgl`,{antialias:!1,premultipliedAlpha:!1,preserveDrawingBuffer:!1});if(!c)return;let l=(e,t)=>{let n=c.createShader(e);if(c.shaderSource(n,t),c.compileShader(n),!c.getShaderParameter(n,c.COMPILE_STATUS))throw Error(c.getShaderInfoLog(n)||`shader`);return n},u=c.createProgram();if(c.attachShader(u,l(c.VERTEX_SHADER,t)),c.attachShader(u,l(c.FRAGMENT_SHADER,n)),c.linkProgram(u),!c.getProgramParameter(u,c.LINK_STATUS))return;c.useProgram(u);let d=c.createBuffer();c.bindBuffer(c.ARRAY_BUFFER,d),c.bufferData(c.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),c.STATIC_DRAW);let f=c.getAttribLocation(u,`p`);c.enableVertexAttribArray(f),c.vertexAttribPointer(f,2,c.FLOAT,!1,0,0);let p=c.createTexture();c.bindTexture(c.TEXTURE_2D,p),c.pixelStorei(c.UNPACK_FLIP_Y_WEBGL,!0),c.texImage2D(c.TEXTURE_2D,0,c.RGB,c.RGB,c.UNSIGNED_BYTE,o),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE);let m=o.naturalWidth/Math.max(1,o.naturalHeight),h=e=>c.getUniformLocation(u,e),g=h(`uAspect`),_=h(`uCover`),v=h(`uTime`),y=h(`uDrops`),b=h(`uMouse`),x=h(`uHover`),S=new Float32Array(30).fill(-10),C=0,w=performance.now(),T=()=>(performance.now()-w)/1e3,E={x:.5,y:.5},D=0,O=0,k=0,A=-1,j=-1,M=()=>{c.uniform1f(v,T()),c.uniform3fv(y,S),c.uniform2f(b,E.x,E.y),c.uniform1f(x,D),c.drawArrays(c.TRIANGLE_STRIP,0,4)},N=()=>{let e=s.getBoundingClientRect(),t=Math.min(window.devicePixelRatio||1,2);s.width=Math.max(1,Math.round(e.width*t)),s.height=Math.max(1,Math.round(e.height*t)),c.viewport(0,0,s.width,s.height);let n=e.width/Math.max(1,e.height);c.uniform1f(g,n),n>m?c.uniform2f(_,1,m/n):c.uniform2f(_,n/m,1),M()},P=0,F=!0,I=()=>{let e=T();for(let t=0;t<10;t++)if(e-S[t*3+2]<3.2)return!0;return D>.01||O>0},L=()=>{D+=(O-D)*.06,M(),P=F&&I()?requestAnimationFrame(L):0},R=()=>{!P&&F&&(P=requestAnimationFrame(L))},z=(e,t)=>{S[C*3]=e,S[C*3+1]=t,S[C*3+2]=T(),C=(C+1)%10,R()},B=e=>{let t=s.getBoundingClientRect();return{x:(e.clientX-t.left)/t.width,y:1-(e.clientY-t.top)/t.height}};a.addEventListener(`pointermove`,e=>{let t=B(e);E.x=t.x,E.y=t.y,e.pointerType===`mouse`&&(O=1);let n=performance.now();Math.hypot(t.x-A,t.y-j)>.08&&n-k>140&&(z(t.x,t.y),k=n,A=t.x,j=t.y),R()}),a.addEventListener(`pointerleave`,()=>{O=0,R()}),a.addEventListener(`pointerdown`,e=>{let t=B(e);z(t.x,t.y)}),a.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),z(.3+Math.random()*.4,.35+Math.random()*.4))}),a.addEventListener(`focus`,()=>z(.5,.55)),new ResizeObserver(N).observe(s),e(a,e=>{F=e,e&&R()}),s.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),cancelAnimationFrame(P),P=0,s.classList.remove(`ready`)}),N(),s.classList.add(`ready`),i.still||setTimeout(()=>{if(!i.still)z(.62,.58)},400)}export{r as init};