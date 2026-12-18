const fs=require('fs'),sharp=require('sharp'),fk=require('fontkit');
const read=f=>fs.readFileSync(f,'utf8'),write=(f,t)=>fs.writeFileSync(f,t);
const wrap=(w,h,g,options='')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" '+options+'>'+g+'</svg>';
const path=(d,attrs='')=>'<path d="'+d+'" '+attrs+'/>';
const group=(t,content)=>'<g transform="'+t+'">'+content+'</g>';
const dot=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
const star=(x,y,s)=>group('translate('+x+' '+y+') scale('+s/50+')',path('M0 -50Q4 -4 46 0Q4 4 0 50Q-4 4 -46 0Q-4 -4 0 -50Z'));
const P=path('M0 100V12Q0 0 12 0H46C92 0 86 72 44 72H31V100ZM31 24V49H36C50 49 53 24 38 24Z','fill-rule="evenodd"');
const O=path('M0 51C0 -14 81 -17 81 49C81 116 0 119 0 51ZM32 52C32 89 49 87 49 48C49 10 32 12 32 52Z','fill-rule="evenodd"');
const Z=path('M0 27H66V40L35 79H66V100H-1V87L30 48H0Z');
const soda=group('translate(24 33) rotate(-4 255 45) skewX(-10)',P+group('translate(77)',O)+group('translate(161)',P)+group('translate(254)',path('M0 100V12Q0 0 12 0H70V27H32V40H63V64H32V100Z'))+path('M333 27H362V100H333Z')+dot(347.5,7,14)+group('translate(366)',Z)+group('translate(437)',Z)+star(223,99,31)+star(244,21,14)+dot(374,-6,5)+dot(362,-18,3.5)+path('M-3 122Q64 100 174 108Q76 114 8 135Z M263 110Q413 97 491 116L483 128Q407 108 263 110Z'));
const pop=wrap(535,190,soda,'fill="#2A1740"');

function type(prefix,txt,x,y,w,h,weight=500,space=0,attrs={}){
const file=fs.readdirSync('_astro').find(n=>n.startsWith(prefix+'-latin-')&&n.endsWith('.woff2')&&!n.includes('-opsz-')&&!n.includes('-ext-')&&n.includes('-normal.')&&(!['archivo','fraunces'].includes(prefix)||n.includes(prefix==='archivo'?'standard':'full')));
let font=fk.openSync('../'+file+'.ttf');
if(Object.keys(font.variationAxes).length)font=font.getVariation(Object.fromEntries(Object.entries({wght:weight,...attrs}).filter(([k])=>font.variationAxes[k])));
const {glyphs,positions}=font.layout(txt);
let min=1e6,max=-1e6,b=1e6,t=-1e6,s='',dx=0;
glyphs.forEach((g,i)=>{const a=positions[i],r=g.bbox;let u=dx+a.xOffset;
if(g.path.commands.length){s+=group('translate('+Math.round(u)+' 0)',path(g.path.toSVG().replace(/-?\d+\.\d+/g,n=>Math.round(+n))));
min=Math.min(min,u+r.minX);max=Math.max(max,u+r.maxX);b=Math.min(b,r.minY);t=Math.max(t,r.maxY)}
dx+=a.xAdvance+space*font.unitsPerEm/1000});
return group('translate('+x+' '+y+') scale('+(w/(max-min)).toFixed(6)+' '+(-h/(t-b)).toFixed(6)+') translate('+Math.round(-min)+' '+Math.round(-t)+')',s)
}
const lines=(d,n=2,extra='')=>path(d,'stroke="currentColor" stroke-width="'+n+'" fill="none" '+extra);
const tint=(c,g)=>'<g fill="'+c+'" color="'+c+'">'+g+'</g>';
const scale=(g,x,y,n)=>group('translate('+x+' '+y+') scale('+n/100+')',g);
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const sun=lines('M7 87V49A43 43 0 0 1 93 49V87 M14 85V49A36 36 0 0 1 86 49V85',2.8)+
path('M22 66A28 28 0 0 1 78 66Z M22 71H78L70 75H30Z M28 80H72L62 84H38Z M39 89H61L50 94Z')+star(50,29,13)+lines('M31 45L25 37 M69 45L75 37 M37 39L33 30 M63 39L67 30',2);
const ves=path('M0 8H33C24 10 22 13 26 22L54 80L49 94H47L10 18Q7 10 0 9ZM60 8H98Q91 9 85 22L58 81L55 74L76 24Q81 10 60 9Z')+path('M50 60C49 45 41 34 31 28Q49 29 50 14Q51 29 69 28C58 35 52 46 50 60Z')+lines('M50 4V14M50 53V72',1.7);
const av=path('M0 89Q8 86 13 75L47 4H50L68 44L62 57L43 16L15 78Q12 86 25 89ZM31 10H56L37 16ZM32 29L58 84L86 20Q91 11 75 9H100Q94 12 89 24L56 96H53L26 37Z')+path('M4 68Q32 45 64 65Q78 73 96 55Q83 79 59 70Q25 54 4 68Z');
const grain=lines('M50 4A46 46 0 1 0 50.01 4M50 89V39 M43 79Q14 69 15 43M57 79Q86 69 85 43',2.6)+
path('M50 41Q36 28 50 13Q64 28 50 41Z')+repeat(3,i=>group('translate(0 '+14*i+')',path('M47 47Q29 46 28 29Q43 31 47 47ZM53 47Q71 46 72 29Q57 31 53 47Z')));
const bright=repeat(4,i=>group('rotate('+90*i+' 50 50)',tint(i%2?'#168c8a':'#21b7ab',path('M50 0C75 0 77 28 50 43C23 28 25 0 50 0Z'))))+star(50,50,11)+lines('M30 67Q50 89 70 67',5,'stroke-linecap="round"');
const field=path('M13 20Q13 12 21 12H92L72 36H37V77L13 96Z M44 43H78L58 67H44Z')+tint('#8999ff',path('M13 20L40 2H99L91 11H22Q16 11 13 20Z'));
const oss=path('M3 25L47 2L62 10L18 33Z M25 37L69 14L84 22L40 45Z M47 49L91 26L97 29V74L83 82V44L76 48V86L61 94V56L54 60V98L47 94Z M3 33L18 41V65L25 69V45L40 53V90L3 70Z');
const tide=repeat(6,i=>path('M'+[19,8,3,3,8,20][i]+' '+(22+i*12)+'q14 8 '+[31,42,47,47,42,30][i]+' -2Q75 '+(4+i*12)+' '+[81,92,97,97,92,80][i]+' '+(19+i*12)+'v8Q75 '+(12+i*12)+' 50 '+(28+i*12)+'Q27 '+(45+i*12)+' '+[19,8,3,3,8,20][i]+' '+(30+i*12)+'Z'));
const noise=group('translate(11 0) skewX(-12)',path('M0 80V19H16L37 53V19H51V53L63 19H76L81 53L88 19H101L87 80H72L67 45L54 80H39L15 44V80Z'));
const widen=(w,h,body)=>({w,h,body});
const logo={};
function add(slug,name,base,accent,bg,mark,head,hero,sw,sm,hw,fw,extra=''){logo[slug]={name,base,accent,bg,mark,head,hero:hero||head,sw,sm,hw,fw,extra}}
const lm=widen(346,106,scale(sun,0,0,104)+type('jost','MAISON',141,10,183,18,510,350)+type('italiana','Lumen',122,38,218,58));
add('maison-lumen','Maison Lumen','#f6f2ea','#f6f2ea','#202622',sun,lm,null,148,114,531,260);
const vv=widen(455,100,ves+type('fraunces','VESSEL',114,18,339,68,414,73,{opsz:144,SOFT:0}));
add('vessel','Vessel','#16302b','#16302b','#eff2ed',ves,vv,null,153,119,568,590);
const vela=widen(483,104,scale(av,0,2,100)+type('cormorant-garamond','Atelier Vela',117,12,364,78,565,-31));
add('atelier-vela','Atelier Vela','#f5efe6','#f5efe6','#222047',av,vela,null,160,128,602,756);
const gg=widen(463,104,tint('#35563c',scale(grain,0,0,104))+type('fraunces','Grain & Ground',118,28,340,48,609,-40,{opsz:64,SOFT:62}));
add('grain-and-ground','Grain & Ground','#2a2420','#35563c','#f7efdf',grain,gg,widen(517,207,type('fraunces','Grain &',0,0,392,95,605,-52,{opsz:96,SOFT:62})+tint('#35563c',scale(grain,406,1,94))+type('fraunces','Ground',0,105,508,101,605,-52,{opsz:96,SOFT:62})),196,165,515,370);
const bs=widen(404,104,scale(bright,0,2,100)+type('figtree','Bright Smile',119,7,280,63,715,-40)+type('figtree','DENTAL',122,80,125,17,650,260));
add('bright-smile','Bright Smile Dental','#0b3b4a','#0b3b4a','#f3fcfa',bright,bs,widen(501,212,type('figtree','Bright',0,0,350,103,720,-44)+scale(bright,377,1,98)+type('figtree','Smile',0,115,280,89,720,-44)+type('figtree','DENTAL',313,161,181,29,640,130)),171,139,505,210);
const fn=widen(470,101,tint('var(--brand-accent,#4f5bff)',field)+type('onest','Fieldnote',110,15,357,72,729,-48));
add('fieldnote','Fieldnote','#121a33','#4f5bff','#f5f6fc',field,fn,null,140,119,529,163,'footer {--brand-accent:#a4adff}');
const os=widen(523,104,oss+type('familjen-grotesk','OSSATURE',116,23,405,58,623,43));
add('ossature','Ossature','#171716','#171716','#f3f2ef',oss,os,widen(940,118,scale(oss,0,0,114)+type('familjen-grotesk','OSSATURE',141,4,796,110,630,12)),154,119,1600,213);
const tw=widen(476,104,tint('#50d4c6',tide)+type('newsreader','Tidewatch',115,17,360,77,568,-35));
add('tidewatch','Tidewatch','#e6f4f1','#50d4c6','#092e38',tide,tw,null,164,130,1140,280);
const nw=widen(580,100,tint('#ef492a',noise)+type('archivo','NOISE WORKS',120,19,454,65,885,-43,{wdth:90}));
const disc=dot(238,84,78)+tint('#ef492a',dot(238,84,34))+'<g class="vinyl-grooves">'+lines('M184 84A54 54 0 0 1 238 30M238 138A54 54 0 0 0 292 84M176 84A62 62 0 0 1 238 22M238 146A62 62 0 0 0 300 84',4,'color="#ffffff" opacity=".64"')+'</g>'+dot(238,84,7);
add('noise-works','Noise Works','#1c2230','#ef492a','#faf6ed',noise,nw,widen(720,345,type('archivo','N',1,8,147,152,930,-40,{wdth:93})+disc+type('archivo','ISE',328,5,390,158,932,-50,{wdth:96})+type('archivo','WORKS',0,177,718,166,930,-50,{wdth:91})),183,146,694,512,'@media(prefers-reduced-motion:no-preference){.vinyl-grooves{transform-origin:238px 84px;animation:record-rotate 7s linear infinite}}@keyframes record-rotate{to{transform:rotate(360deg)}}');
add('pop-fizz','Pop Fizz','#2a1740','#2a1740','#fdd48e',group('translate(20 7) scale(.8) skewX(-8)',P)+star(83,76,16),widen(535,190,soda),null,124,96,579,208);
(async()=>{
let board='';
for(let [i,s] of ['maison-lumen','vessel','fieldnote','ossature','bright-smile','atelier-vela','grain-and-ground','pop-fizz','tidewatch','noise-works'].entries()){
const {name,head:{w,h,body},base,bg}=logo[s],scale=Math.min(354/w,97/h),x=520*(i%2),y=213*Math.floor(i/2);
board+=group('translate('+x+' '+y+')','<rect width="520" height="213" fill="'+bg+'"/>'+group('translate('+(260-w*scale/2)+' '+(106-h*scale/2)+') scale('+scale+')',tint(base,body.replace('var(--brand-accent,#4f5bff)','#4f5bff'))));
}
await sharp(Buffer.from(wrap(1040,1065,board))).png().toFile('../../outputs/Demo-logos.png');
})();const output='../../outputs/';
const backup='../html-before-marks/';
fs.mkdirSync(backup,{recursive:true});
function source(name,file){const dest=backup+name+'.html';if(!fs.existsSync(dest))fs.copyFileSync(file,dest);return read(dest)}
const foot={'bright-smile':'foot-name',fieldnote:'foot-logo','grain-and-ground':'foot-brand','maison-lumen':'wm wm-foot','noise-works':'nw-wm foot-wm',ossature:'o-logo foot-logo','pop-fizz':'f-logo',tidewatch:'word',vessel:'foot-logo','atelier-vela':'av-logo av-foot-mast'};
function inside(html,pattern,content){
let m=pattern.exec(html);
if(!m)throw Error('no '+pattern);
const r=new RegExp('</?'+m[1]+'(?=[ >])[^>]*>','g');r.lastIndex=m.index+m[0].length;
let d=1,tail;
while(d){tail=r.exec(html);if(!tail)throw Error('unbalanced '+m[0]);d+=tail[0].startsWith('</')?-1:1}
return html.slice(0,m.index)+m[0].slice(0,-1)+' data-lockup="'+content.role+'">'+content.svg+html.slice(tail.index);
}
(async()=>{
for(const [slug,opt] of Object.entries(logo)){
let {name,head,hero,mark,bg,accent,extra,sw,sm,hw,fw}=opt;
const dir='work/'+slug+'/',file=dir+'index.html';
let html=source(slug,file);
const label=name.replace('&','&amp;');
const def=(v,id)=>'<symbol id="'+id+'" viewBox="0 0 '+v.w+' '+v.h+'">'+v.body+'</symbol>';
const defs='<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;pointer-events:none"><defs>'+def(head,'signature')+(hero===head?'':def(hero,'display-signature'))+'</defs></svg>';
const art=role=>{
const v=role==='hero'?hero:head;
return {role,svg:wrap(v.w,v.h,'<use href="#'+(v===head?'signature':'display-signature')+'"/>','class="brand-art" fill="currentColor" role="img" aria-label="'+label+'" focusable="false" width="'+v.w+'" height="'+v.h+'"')};
};
const editSegment=(key,regex,content)=>{
const pos=html.indexOf('<'+key+' ');
html=html.slice(0,pos)+inside(html.slice(pos),regex,content);
};
editSegment('header',/<(a) [^>]*>/,art('header'));
if(slug==='fieldnote')html=inside(html,/<(span) class="brand"[^>]*>/,art('hero'));
else html=inside(html,/<(h1)[^>]*>/,art('hero'));
if(slug==='pop-fizz')html=html.replace('id="hero-title"','aria-label="Pop Fizz, low-sugar soda" id="hero-title"');
editSegment('footer',new RegExp('<(a|span|div|p) [^>]*class="'+foot[slug]+'"[^>]*>'),art('footer'));
if(slug==='atelier-vela')html=inside(html,/<(span) [^>]*class="av-logo mag-mast"[^>]*>/,art('issue'));
const mobile=slug==='maison-lumen'?'min(78vw,390px)':slug==='bright-smile'?'min(76vw,362px)':slug==='fieldnote'?'min(73vw,375px)':'100%';
const special={
'maison-lumen':'[data-lockup="hero"]{margin-inline:auto} [data-lockup="hero"] .brand-art{margin:auto}',
'atelier-vela':'[data-lockup="issue"] .brand-art{width:min(100%,270px)!important;margin:auto}',
'ossature':'html [data-lockup="hero"]{width:100%;max-width:none}',
'tidewatch':'html [data-lockup="hero"]{width:100%;max-width:none}',
'fieldnote':'[data-lockup="hero"]{display:block}',
'pop-fizz':'[data-lockup="hero"] .brand-art {margin-left:-1.5%}',
}[slug]||'';
const styles='<style>body{--signature-width:clamp('+sm+'px,'+ (sw/9).toFixed(1)+'vw,'+sw+'px);--display-width:'+hw+'px;--footer-width:'+fw+'px} @media(max-width:720px){body{--display-width:'+mobile+'}}'+extra+special+'</style>';
html=html.replace(/<body[^>]*>/,v=>v+defs).replace('</head>','<link rel="stylesheet" href="/studio/signatures.css">'+styles+'</head>').replace('mark.png"','mark.png?v=2"');
write(file,html);
const icon=wrap(128,128,'<rect width="128" height="128" fill="'+bg+'" rx="26"/>'+group("translate(14 14)",tint(accent,mark)));
await sharp(Buffer.from(icon)).png().toFile(dir+'mark.png');
console.log(slug,(html.match(/class="brand-art"/g)||[]).length);
}
})();
