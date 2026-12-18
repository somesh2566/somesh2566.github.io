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

await go('');await wait(1500);await el('.spin-pause').click();await wait(700);
async function measure(){
const a=await sharp(await p.screenshot()).raw().toBuffer();await wait(620);const b=await sharp(await p.screenshot()).raw().toBuffer();
let sum=0,minx=2000,maxx=0,miny=2000,maxy=0,max=0;
for(let i=0;i<a.length;i+=3){const diff=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(diff>0){sum++;max=Math.max(max,diff);minx=Math.min(minx,i/3%1440);maxx=Math.max(maxx,i/3%1440);miny=Math.min(miny,Math.floor(i/4320));maxy=Math.max(maxy,Math.floor(i/4320))}}
console.log('difference',sum,minx,maxx,miny,maxy,max,await el('.spin-pause').getAttribute('class'),await el('[data-deck-toggle]').isVisible(),await p.evaluate(()=>document.getAnimations().map(a=>a.animationName)));
}
await measure();await p.emulateMedia({reducedMotion:'reduce'});await go('');await wait(1500);await measure();
await p.emulateMedia({reducedMotion:'no-preference'});await go('lab/#living-fabric');await el('.cloth-stage').evaluate(e=>e.scrollIntoView({block:'center'}));await el('.cloth.live').waitFor({timeout:15000});await wait(900);
for(const f of ['linen','silk','wool']){
await el('[data-fabric="'+f+'"]').click();await wait(650);
let box=await el('.cloth-canvas').boundingBox(),x=box.x+.67*box.width,y=box.y+.72*box.height;
await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-box.width*.62,y-box.height*.61,{steps:10});await snap(f+'pull',null,680);await p.mouse.up();await snap(f,null,1150)}
}finally{await browser.close();console.log('errors',errors)}})()
