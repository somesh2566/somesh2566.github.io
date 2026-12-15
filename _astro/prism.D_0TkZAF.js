import{I as e,J as t,K as n,P as r,at as i,c as a,ct as o,d as ee,f as s,ht as c,it as l,m as te,mt as ne,n as u,pt as re,r as ie,s as d,st as ae,t as f,v as p,x as m}from"./RoomEnvironment.4YHKLxBG.js";var oe=1780694,h=`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`,g=`
  uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uFadeIn; uniform float uFadeOut;
  varying vec2 vUv;
  void main() {
    float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
    float core = pow(clamp(across, 0.0, 1.0), 2.2);
    float along = smoothstep(0.0, uFadeIn, vUv.x) * (1.0 - smoothstep(1.0 - uFadeOut, 1.0, vUv.x));
    float shimmer = 0.88 + 0.12 * sin(vUv.x * 40.0 - uTime * 2.0);
    gl_FragColor = vec4(uColor * core * shimmer, core * along * uOpacity);
  }
`;function _(e,t,n,r){return new c({vertexShader:h,fragmentShader:g,uniforms:{uColor:{value:new s(e)},uOpacity:{value:t},uTime:{value:0},uFadeIn:{value:n},uFadeOut:{value:r}},transparent:!0,depthWrite:!1,blending:2,side:2})}function v(g,v){let y=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,b=new ie({canvas:g,antialias:!0,powerPreference:`high-performance`});b.setPixelRatio(Math.min(window.devicePixelRatio,1.75)),b.toneMapping=4,b.toneMappingExposure=1.1,b.outputColorSpace=re;let x=new ne;x.background=new s(oe);let S=new u(b);x.environment=S.fromScene(new f,0).texture;let C=new l(32,1,.1,100);C.position.set(0,0,11);let w=new m;x.add(w);let T=new te(1.55,1.55,2.2,3,1,!1),se=new t({color:0xc4ccff,metalness:0,roughness:0,transmission:1,thickness:1.5,specularIntensity:1,specularColor:new s(0xffffff),ior:1.52,dispersion:9,iridescence:.35,iridescenceIOR:1.3,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.65,attenuationColor:new s(9412095),attenuationDistance:2.2}),E=new n(T,se);E.rotation.set(Math.PI/2,0,0);let D=new m;D.add(E),w.add(D);let O=new n(new i(30,18),new c({vertexShader:h,fragmentShader:`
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
      `,depthWrite:!1}));O.position.z=-6,x.add(O);let k=new e(new p(T),new r({color:0xffffff,transparent:!0,opacity:.7}));E.add(k);let A=_(0xffffff,1,.15,.02),j=new n(new i(9,.22),A);j.position.set(-5.4,-.35,-.6),j.rotation.z=.13,w.add(j);let M=[`#ff3b3b`,`#ff8a1f`,`#ffd23f`,`#3ddc84`,`#2fd5ff`,`#7a6bff`,`#c86bff`],N=new m;N.position.set(.55,.15,-.4);let P=[];M.forEach((e,t)=>{let r=_(e,.95,.02,.35),a=new i(14,.3);a.translate(7,0,0);let o=new n(a,r);o.userData.base=(t-(M.length-1)/2)*.085,o.rotation.z=-.12+o.userData.base,N.add(o),P.push(o)}),w.add(N);let F=new Float32Array(780);for(let e=0;e<260;e++)F[e*3]=(Math.random()-.5)*16,F[e*3+1]=(Math.random()-.5)*8,F[e*3+2]=(Math.random()-.5)*4-1;let I=new a;I.setAttribute(`position`,new d(F,3));let L=new ae(I,new o({color:0xffffff,size:.025,transparent:!0,opacity:.55,depthWrite:!1}));x.add(L);function R(){let e=v.clientWidth,t=v.clientHeight;b.setSize(e,t,!1),C.aspect=e/t,C.updateProjectionMatrix();let n=e/t<.9;w.position.set(n?.3:1.9,n?1.85:.35,0),w.scale.setScalar(n?.55:1)}R();let z={x:0,y:0},B={x:0,y:0},V=0,H=e=>{z.x=(e.clientX/window.innerWidth-.5)*2,z.y=(e.clientY/window.innerHeight-.5)*2},U=()=>{let e=v.getBoundingClientRect();V=Math.min(1,Math.max(0,-e.top/Math.max(1,e.height)))};window.addEventListener(`pointermove`,H,{passive:!0}),window.addEventListener(`scroll`,U,{passive:!0});let W=new ee,G=0,K=!0;function q(){let e=W.getElapsedTime();B.x+=(z.x-B.x)*.05,B.y+=(z.y-B.y)*.05,D.rotation.y=.42+Math.sin(e*.22)*.18+B.x*.35+V*.9,D.rotation.x=-.18+B.y*.18+Math.sin(e*.17)*.05,D.rotation.z=Math.sin(e*.3)*.05;let t=1+V*1.8+Math.abs(B.x)*.4;P.forEach((n,r)=>{n.rotation.z=-.12+n.userData.base*t+B.y*.05,n.material.uniforms.uTime.value=e+r*.3}),j.material.uniforms.uTime.value=e,L.rotation.y=e*.02,L.position.y=Math.sin(e*.2)*.1,b.render(x,C)}function J(){q(),G=requestAnimationFrame(J)}function Y(){y||G||!K||document.hidden||(W.start(),J())}function X(){cancelAnimationFrame(G),G=0}let Z=new IntersectionObserver(([e])=>{K=e.isIntersecting,K?Y():X()});Z.observe(v),document.addEventListener(`visibilitychange`,()=>document.hidden?X():Y());let Q=new ResizeObserver(()=>{R(),G||q()});Q.observe(v);let $=()=>{q(),requestAnimationFrame(()=>v.classList.add(`prism-ready`)),Y()};return b.compileAsync(x,C).then($,$),()=>{X(),Z.disconnect(),Q.disconnect(),window.removeEventListener(`pointermove`,H),window.removeEventListener(`scroll`,U),b.dispose(),S.dispose()}}export{v as mountPrism};