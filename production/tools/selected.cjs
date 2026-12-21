// Capture the current Selected Work previews. Use one or more project slugs, or --all.
// Existing captures may be reused with --encode-only after manual review.
const path=require('path');
const {spawn}=require("child_process");
const {once}=require("events");
process.chdir(__dirname);
const ffmpeg=path.resolve("node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe");
const argv=process.argv.slice(2);require('fs').mkdirSync('refreshed',{recursive:true});process.chdir('refreshed');
const encodeOnly=argv.includes('--encode-only');
const captureOnly=argv.includes('--capture-only');
const subset=argv.filter(arg=>!arg.startsWith('--'));
if(!subset.length&&!argv.includes('--all'))throw Error('Supply a demo slug, or --all');
const {chromium}=require("playwright-core"),sharp=require('sharp'),fs=require("fs");
(async()=>{
sharp.concurrency(2);
for(const dir of ["media/deck","posters","shots"])fs.mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
try{
const p=await browser.newPage({viewport:{width:1360,height:765}});
p.setDefaultTimeout(25000);
p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,100))});
const root='http://127.0.0.1:4173/';
const local=path.resolve(__dirname,'../..');
await p.route(root+'**',async route=>{
  const u=new URL(route.request().url());
  const file=path.resolve(local,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
  if(file.startsWith(local+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
  return route.continue();
});
const go=async path=>{await p.goto(root+path);await p.evaluate(()=>document.fonts.ready)};
const wait=n=>p.waitForTimeout(n),el=q=>p.locator(q).first();
const shots={'maison-lumen':['.arrival','.ch-dusk','.rooms'],'atelier-vela':['.av-cover','#lookbook','#shop'],'bright-smile':['.hero','.est','#practice'],'grain-and-ground':['.hero','#day','#menu'],'noise-works':['.hero','.latest','.shop'],fieldnote:['.hero','.product','.price-sec'],'ossature':['.hero','.work','.practice'],'pop-fizz':['.hero','.shop .art','.mix'],'tidewatch':['.hero','.heat','.next'],'vessel':['.hero','#smell','#make']};
for(const slug of subset)if(!Object.hasOwn(shots,slug)) throw Error('Invalid slug '+slug);
for(const slug of subset.length ? subset : Object.keys(shots)){
  const start=Date.now();
  console.log('Starting '+slug);
  const paths=[0,1,2].map(i=>'shots/'+slug+i+'.png');
  if(!encodeOnly){
    await p.emulateMedia({reducedMotion:slug==='atelier-vela'?'reduce':'no-preference'});
    await go("work/"+slug+"/");
  await p.addStyleTag({content:'nav.concept-bar {display:none!important}'});
  await wait(slug==='maison-lumen'||slug==='vessel'?2050:1050);

    for(const [i,q] of shots[slug].entries()){
      if(slug==='pop-fizz'&&i===2) await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-mix-add]')];for(let i=0;i<12;i++)b[i%6].click()});
      if(i>0 && slug==='atelier-vela'){
        const target=i===1?p.locator('.lb-spread').nth(1):el('.shop-list');
        await target.evaluate((t,second)=>{
          t.scrollIntoView({inline:'start',block:second?'center':'start',behavior:'instant'});
          if(!second)scrollBy({top:-10,behavior:'instant'});
        },i===1);
        await target.locator('img').evaluateAll(ims=>Promise.all(ims.slice(0,3).map(im=>im.decode())));
      }else if(i>0 && slug==='maison-lumen') await el(q).evaluate(t=>t.scrollIntoView({block:'start',behavior:'instant'}));
      else if(i>0)await el(q).evaluate(t=>{
 const h=document.querySelector('header'),r=t.getBoundingClientRect(),off=['fixed','sticky'].includes(getComputedStyle(h).position)?h.getBoundingClientRect().height:0;
 const top=r.height>innerHeight-off?r.top-off:r.top-(innerHeight+off-r.height)/2;
 window.scrollTo({top:scrollY+top,behavior:'instant'});
});
      // Frame the shop title below the sticky header without losing the row of Add buttons.
      if(slug==='pop-fizz'&&i===1)await p.evaluate(()=>scrollBy({top:-10,behavior:'instant'}));
      await wait(slug==='maison-lumen'?[1450,2400,1350][i]:i===2?1200:870);
      if(slug==='pop-fizz'&&i===0)await p.waitForFunction(async()=>{
        const stickers=[...document.querySelectorAll('[data-pit] [data-sticker]')];
        const pose=()=>stickers.map(el=>el.style.transform).join('|');
        const before=pose();
        if(!stickers.length||!before.includes('translate3d'))return false;
        await new Promise(resolve=>setTimeout(resolve,320));
        return before===pose();
      });
      if(slug==='vessel'&&i===2){
        await p.waitForFunction(()=>document.querySelector('.stage.with-model canvas.bottle-view') &&
          document.querySelectorAll('#glass .with-model canvas.bottle-view').length===6);
      }
      const name=paths[i];
      await p.screenshot({path:name});
      if(!i)for(const width of [1280,640])await sharp(name).resize(width).webp({quality:90}).toFile('posters/'+slug+'-'+width+'.webp');
    }
    if(errors.length)throw Error(errors.join('; '));
  }
  if(captureOnly)continue;
  {
    // Slide the previous view away without superimposing text.
    const child=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-framerate','24','-f','image2pipe','-i','pipe:0','-vf','scale=1120:630:in_range=full:out_range=tv','-an','-vcodec','libx264','-threads','4','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','media/deck/'+slug+'.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
    const exit=once(child,'exit');
    const send=async data=>{if(!child.stdin.write(data))await once(child.stdin,'drain')};
    try {
    const data=paths.map(p=>fs.readFileSync(p));
    const raws=await Promise.all(paths.map(p=>sharp(p).removeAlpha().raw().toBuffer()));
    for(let i=0;i<3;i++){
      const still=await sharp(data[i]).jpeg({quality:94,chromaSubsampling:"4:4:4"}).toBuffer();for(let n=0;n<69;n++)await send(still);
      const a=raws[i],b=raws[(i+1)%3],buf=Buffer.alloc(a.length);
      for(let n=1;n<16;n++){
        const t=(1-Math.cos(Math.PI*n/16))/2;
        const cut=Math.round(t*765)*1360*3;a.copy(buf,0,cut);b.copy(buf,a.length-cut,0,cut);
        await send(await sharp(buf,{raw:{width:1360,height:765,channels:3}}).jpeg({quality:93,chromaSubsampling:"4:4:4"}).toBuffer());
      }
    }
    }finally{child.stdin.end()}
    const [code]=await exit;
    if(code!==0)throw Error('FFmpeg exited '+code);
    console.log('Finished '+slug+' in '+(Date.now()-start)/1000+' s.');
  }
}
}finally{console.log('Errors',errors);await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
