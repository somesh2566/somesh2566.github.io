const {chromium}=require("playwright-core"),sharp=require('sharp'),fs=require("fs");
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
try{
const p=await browser.newPage({viewport:{width:1440,height:900}});
p.setDefaultTimeout(6500);
p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,100))});
const root='http://127.0.0.1:4173/';
const go=async path=>{await p.goto(root+path);await p.evaluate(()=>document.fonts.ready)};
const wait=n=>p.waitForTimeout(n),el=q=>p.locator(q).first();
const snap=async(name,sel,delay=780)=>{
if(sel)await el(sel).evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
await wait(delay);
console.log(name,await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
await sharp(await p.screenshot()).resize(Math.min(1020,p.viewportSize().width)).jpeg({quality:91}).toFile('../r'+name+'.jpg');
};

const {execFileSync}=require('child_process');
const colors={'atelier-vela':'#1f1c49','bright-smile':'#ffffff','fieldnote':'#f7f8ff','grain-and-ground':'#f6efe3','maison-lumen':'#efeae0','noise-works':'#faf5ea','ossature':'#f3f2ef','pop-fizz':'#dcf2f8','tidewatch':'#0b2c40','vessel':'#dfe6e3'};
const shots={'maison-lumen':['.arrival','.ch-dawn','.rooms'],'atelier-vela':['.av-cover','.lb','.shop'],'bright-smile':['.hero','.est','.dr'],'grain-and-ground':['.hero','.cat','.flour'],'noise-works':['.hero','.releases','.shop'],fieldnote:['.hero','.product','.price-sec'],'ossature':['.hero','.entry','.practice'],'pop-fizz':['.hero','.shop .art','.slots'],'tidewatch':['.hero','.heat','.next'],'vessel':['.hero','#smell','#make']};
await p.setViewportSize({width:1360,height:765});
for(const slug of fs.readdirSync('work')){
  if(!shots[slug]||(process.argv[2] && !process.argv.slice(2).includes(slug)))continue;console.log(slug);await go("work/"+slug+"/");
  await p.addStyleTag({content:'nav.concept-bar {display:none!important}'});
  await wait(770);
  if(shots[slug]){
    const paths=[];
    for(const [i,q] of shots[slug].entries()){
      if(slug==='pop-fizz'&&i===2) await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-mix-add]')];for(let i=0;i<10;i++)b[i%6].click()});
      if(i>0)await el(q).evaluate(t=>{
 const h=document.querySelector('header'),r=t.getBoundingClientRect(),off=['fixed','sticky'].includes(getComputedStyle(h).position)?h.getBoundingClientRect().height:0;
 const top=r.height>innerHeight-off?r.top-off:r.top-(innerHeight+off-r.height)/2;
 window.scrollTo({top:scrollY+top,behavior:'instant'});
});
      await wait(i===2?1200:870);
      const name='../clip-'+slug+i+'.png';paths.push(name);
      await p.screenshot({path:name});
      if(!i)for(const width of [1280,640])await sharp(name).resize(width).webp({quality:90}).toFile('posters/'+slug+'-'+width+'.webp');
    }
    // Slide the previous view away without superimposing text.
    const frames=[];
    const data=paths.map(p=>fs.readFileSync(p));
    const raws=await Promise.all(paths.map(p=>sharp(p).removeAlpha().raw().toBuffer()));
    for(let i=0;i<3;i++){
      const still=await sharp(data[i]).jpeg({quality:94,chromaSubsampling:"4:4:4"}).toBuffer();for(let n=0;n<69;n++)frames.push(still);
      const a=raws[i],b=raws[(i+1)%3],buf=Buffer.alloc(a.length);
      for(let n=1;n<16;n++){
        const t=(1-Math.cos(Math.PI*n/16))/2;
        const cut=Math.round(t*765)*1360*3;a.copy(buf,0,cut);b.copy(buf,a.length-cut,0,cut);
        frames.push(await sharp(buf,{raw:{width:1360,height:765,channels:3}}).jpeg({quality:93,chromaSubsampling:"4:4:4"}).toBuffer());
      }
    }
    execFileSync('../node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe',['-hide_banner','-loglevel','error','-y','-framerate','24','-f','image2pipe','-i','pipe:0','-vf','scale=1120:630:in_range=full:out_range=tv','-an','-vcodec','libx264','-threads','4','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','media/deck/'+slug+'.mp4'],{input:Buffer.concat(frames)});
  }

}
}finally{console.log('Errors',errors);await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
