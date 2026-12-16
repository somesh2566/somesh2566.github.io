import{i as e,t}from"./three.module.A4g58PK5.js";import{$t as n,An as r,B as i,Co as ee,Er as te,V as ne,Yi as re,Zi as a,Zr as o,ai as s,et as c,kt as l,na as ie,ta as ae,wo as u,xo as oe,xr as d}from"./three.core.C12HbYtg.js";import{t as se}from"./RoomEnvironment.C1lpija6.js";var f=1780694,p=`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`,m=`
  uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uFadeIn; uniform float uFadeOut;
  varying vec2 vUv;
  void main() {
    float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
    float core = pow(clamp(across, 0.0, 1.0), 2.2);
    float along = smoothstep(0.0, uFadeIn, vUv.x) * (1.0 - smoothstep(1.0 - uFadeOut, 1.0, vUv.x));
    float shimmer = 0.88 + 0.12 * sin(vUv.x * 40.0 - uTime * 2.0);
    gl_FragColor = vec4(uColor * core * shimmer, core * along * uOpacity);
  }
`;function h(e,t,n,r){return new u({vertexShader:p,fragmentShader:m,uniforms:{uColor:{value:new c(e)},uOpacity:{value:t},uTime:{value:0},uFadeIn:{value:n},uFadeOut:{value:r}},transparent:!0,depthWrite:!1,blending:2,side:2})}function ce(e){return()=>(e=e*16807%0x7fffffff,(e-1)/0x7ffffffe)}function g(m,g){let _=new URLSearchParams(location.search).has(`prism-still`),le=_||window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,v=new e({canvas:m,antialias:!0,powerPreference:`high-performance`});v.setPixelRatio(Math.min(window.devicePixelRatio,1.75)),v.toneMapping=4,v.toneMappingExposure=1.1,v.outputColorSpace=oe;let y=new ee;y.background=new c(f);let b=new t(v);y.environment=b.fromScene(new se,0).texture;let x=new re(32,1,.1,100);x.position.set(0,0,11);let S=new r;y.add(S);let C=new l(1.55,1.55,2.2,3,1,!1),w=new s({color:0xc4ccff,metalness:0,roughness:0,transmission:1,thickness:1.5,specularIntensity:1,specularColor:new c(0xffffff),ior:1.52,dispersion:9,iridescence:.35,iridescenceIOR:1.3,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.65,attenuationColor:new c(9412095),attenuationDistance:2.2}),T=new o(C,w);T.rotation.set(-Math.PI/2,0,0);let E=new r;E.add(T),S.add(E);let D=new o(new a(30,18),new u({vertexShader:p,fragmentShader:`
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
      `,depthWrite:!1}));D.position.z=-6,y.add(D);let O=new te(new n(C),new d({color:0xffffff,transparent:!0,opacity:.7}));T.add(O);let k=h(0xffffff,1,.6,.02),A=new a(2.6,.16);A.translate(-1.3,0,0);let j=new o(A,k);j.position.set(0,0,-.6),j.rotation.z=Math.atan2(-3.05,.45),S.add(j);let M=[`#ff3b3b`,`#ff8a1f`,`#ffd23f`,`#3ddc84`,`#2fd5ff`,`#7a6bff`,`#c86bff`],N=new r;N.position.set(.55,.15,-.4);let P=[];M.forEach((e,t)=>{let n=h(e,.95,.02,.35),r=new a(14,.3);r.translate(7,0,0);let i=new o(r,n);i.userData.base=(t-(M.length-1)/2)*.085,i.rotation.z=-.12+i.userData.base,N.add(i),P.push(i)}),S.add(N);let F=new Float32Array(780),I=ce(20261216);for(let e=0;e<260;e++)F[e*3]=(I()-.5)*16,F[e*3+1]=(I()-.5)*8,F[e*3+2]=(I()-.5)*4-1;let L=new ne;L.setAttribute(`position`,new i(F,3));let R=new ae(L,new ie({color:0xffffff,size:.025,transparent:!0,opacity:.55,depthWrite:!1}));y.add(R);function z(){let e=g.clientWidth,t=g.clientHeight;v.setSize(e,t,!1),x.aspect=e/t,x.updateProjectionMatrix();let n=e/t<.9;S.position.set(n?.3:2.35,n?1.6:.35,0),S.scale.setScalar(n?.55:1)}z();let B={x:0,y:0},V={x:0,y:0},H=0,U=e=>{B.x=(e.clientX/window.innerWidth-.5)*2,B.y=(e.clientY/window.innerHeight-.5)*2},W=()=>{let e=g.getBoundingClientRect();H=Math.min(1,Math.max(0,-e.top/Math.max(1,e.height)))};window.addEventListener(`pointermove`,U,{passive:!0}),window.addEventListener(`scroll`,W,{passive:!0});let ue=performance.now(),G=0,K=!0;function q(){let e=(performance.now()-ue)/1e3;V.x+=(B.x-V.x)*.05,V.y+=(B.y-V.y)*.05,E.rotation.y=.3+Math.sin(e*.22)*.08+V.x*.15+H*.35,E.rotation.x=-.1+V.y*.08+Math.sin(e*.17)*.03,E.rotation.z=Math.sin(e*.3)*.02;let t=1+H*1.8+Math.abs(V.x)*.4;P.forEach((n,r)=>{n.rotation.z=-.12+n.userData.base*t+V.y*.05,n.material.uniforms.uTime.value=e+r*.3}),j.material.uniforms.uTime.value=e,R.rotation.y=e*.02,R.position.y=Math.sin(e*.2)*.1,v.render(y,x)}function J(){q(),G=requestAnimationFrame(J)}function Y(){le||G||!K||document.hidden||(clock.start(),J())}function X(){cancelAnimationFrame(G),G=0}let Z=new IntersectionObserver(([e])=>{K=e.isIntersecting,K?Y():X()});Z.observe(g),document.addEventListener(`visibilitychange`,()=>document.hidden?X():Y());let Q=new ResizeObserver(()=>{z(),G||q()});Q.observe(g);let $=()=>{q(),requestAnimationFrame(()=>{g.classList.add(`prism-ready`),_&&(window.__prismStill=!0)}),Y()};return v.compileAsync(y,x).then($,$),()=>{X(),Z.disconnect(),Q.disconnect(),window.removeEventListener(`pointermove`,U),window.removeEventListener(`scroll`,W),v.dispose(),b.dispose()}}export{g as mountPrism};