import{F as e,G as t,N as n,at as r,c as i,d as a,dt as o,f as s,ft as ee,m as c,n as te,nt as ne,ot as re,pt as l,q as u,r as d,rt as f,s as ie,t as ae,v as oe,x as p}from"./RoomEnvironment.BHomRB26.js";var se=1780694,m=`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`,h=`
  uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uFadeIn; uniform float uFadeOut;
  varying vec2 vUv;
  void main() {
    float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
    float core = pow(clamp(across, 0.0, 1.0), 2.2);
    float along = smoothstep(0.0, uFadeIn, vUv.x) * (1.0 - smoothstep(1.0 - uFadeOut, 1.0, vUv.x));
    float shimmer = 0.88 + 0.12 * sin(vUv.x * 40.0 - uTime * 2.0);
    gl_FragColor = vec4(uColor * core * shimmer, core * along * uOpacity);
  }
`;function g(e,t,n,r){return new l({vertexShader:m,fragmentShader:h,uniforms:{uColor:{value:new s(e)},uOpacity:{value:t},uTime:{value:0},uFadeIn:{value:n},uFadeOut:{value:r}},transparent:!0,depthWrite:!1,blending:2,side:2})}function _(e){return()=>(e=e*16807%0x7fffffff,(e-1)/0x7ffffffe)}function v(h,v){let y=new URLSearchParams(location.search).has(`prism-still`),ce=y||window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,b=new d({canvas:h,antialias:!0,powerPreference:`high-performance`});b.setPixelRatio(Math.min(window.devicePixelRatio,1.75)),b.toneMapping=4,b.toneMappingExposure=1.1,b.outputColorSpace=o;let x=new ee;x.background=new s(se);let S=new te(b);x.environment=S.fromScene(new ae,0).texture;let C=new ne(32,1,.1,100);C.position.set(0,0,11);let w=new p;x.add(w);let T=new c(1.55,1.55,2.2,3,1,!1),le=new u({color:0xc4ccff,metalness:0,roughness:0,transmission:1,thickness:1.5,specularIntensity:1,specularColor:new s(0xffffff),ior:1.52,dispersion:9,iridescence:.35,iridescenceIOR:1.3,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.65,attenuationColor:new s(9412095),attenuationDistance:2.2}),E=new t(T,le);E.rotation.set(-Math.PI/2,0,0);let D=new p;D.add(E),w.add(D);let O=new t(new f(30,18),new l({vertexShader:m,fragmentShader:`
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - vec2(0.62, 0.52);
          p.x *= 1.7;
          float d = length(p);
          vec3 klein = vec3(0.106, 0.169, 0.839);
          vec3 hot = vec3(0.33, 0.42, 1.0);
          vec3 deep = vec3(0.043, 0.075, 0.40);
          vec3 c = mix(hot, klein, smoothstep(0.0, 0.28, d));
          c = mix(c, deep, smoothstep(0.35, 0.9, d) * 0.55);
          gl_FragColor = vec4(c, 1.0);
        }
      `,depthWrite:!1}));O.position.z=-6,x.add(O);let ue=new e(new oe(T),new n({color:0xffffff,transparent:!0,opacity:.7}));E.add(ue);let de=g(0xffffff,1,.6,.02),k=new f(2.6,.16);k.translate(-1.3,0,0);let A=new t(k,de);A.position.set(0,0,-.6),A.rotation.z=Math.atan2(-3.05,.45),w.add(A);let j=[`#ff3b3b`,`#ff8a1f`,`#ffd23f`,`#3ddc84`,`#2fd5ff`,`#7a6bff`,`#c86bff`],M=new p;M.position.set(.55,.15,-.4);let N=[];j.forEach((e,n)=>{let r=g(e,.95,.02,.35),i=new f(14,.3);i.translate(7,0,0);let a=new t(i,r);a.userData.base=(n-(j.length-1)/2)*.085,a.rotation.z=-.12+a.userData.base,M.add(a),N.push(a)}),w.add(M);let P=new Float32Array(780),F=_(20261216);for(let e=0;e<260;e++)P[e*3]=(F()-.5)*16,P[e*3+1]=(F()-.5)*8,P[e*3+2]=(F()-.5)*4-1;let I=new i;I.setAttribute(`position`,new ie(P,3));let L=new r(I,new re({color:0xffffff,size:.025,transparent:!0,opacity:.55,depthWrite:!1}));x.add(L);function R(){let e=v.clientWidth,t=v.clientHeight;b.setSize(e,t,!1),C.aspect=e/t,C.updateProjectionMatrix();let n=e/t<.9;w.position.set(n?.3:2.35,n?1.6:.35,0),w.scale.setScalar(n?.55:1)}R();let z={x:0,y:0},B={x:0,y:0},V=0,H=e=>{z.x=(e.clientX/window.innerWidth-.5)*2,z.y=(e.clientY/window.innerHeight-.5)*2},U=()=>{let e=v.getBoundingClientRect();V=Math.min(1,Math.max(0,-e.top/Math.max(1,e.height)))};window.addEventListener(`pointermove`,H,{passive:!0}),window.addEventListener(`scroll`,U,{passive:!0});let W=new a,G=0,K=!0;function q(){let e=W.getElapsedTime();B.x+=(z.x-B.x)*.05,B.y+=(z.y-B.y)*.05,D.rotation.y=.3+Math.sin(e*.22)*.08+B.x*.15+V*.35,D.rotation.x=-.1+B.y*.08+Math.sin(e*.17)*.03,D.rotation.z=Math.sin(e*.3)*.02;let t=1+V*1.8+Math.abs(B.x)*.4;N.forEach((n,r)=>{n.rotation.z=-.12+n.userData.base*t+B.y*.05,n.material.uniforms.uTime.value=e+r*.3}),A.material.uniforms.uTime.value=e,L.rotation.y=e*.02,L.position.y=Math.sin(e*.2)*.1,b.render(x,C)}function J(){q(),G=requestAnimationFrame(J)}function Y(){ce||G||!K||document.hidden||(W.start(),J())}function X(){cancelAnimationFrame(G),G=0}let Z=new IntersectionObserver(([e])=>{K=e.isIntersecting,K?Y():X()});Z.observe(v),document.addEventListener(`visibilitychange`,()=>document.hidden?X():Y());let Q=new ResizeObserver(()=>{R(),G||q()});Q.observe(v);let $=()=>{q(),requestAnimationFrame(()=>{v.classList.add(`prism-ready`),y&&(window.__prismStill=!0)}),Y()};return b.compileAsync(x,C).then($,$),()=>{X(),Z.disconnect(),Q.disconnect(),window.removeEventListener(`pointermove`,H),window.removeEventListener(`scroll`,U),b.dispose(),S.dispose()}}export{v as mountPrism};