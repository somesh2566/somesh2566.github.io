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

await go("lab/#walk-around");
await el('.tour').evaluate(t=>t.scrollIntoView({block:'center'}));await el('.tour-start').click();
await el('.tour canvas').waitFor({state:'visible',timeout:25000});
await snap("lobby",".tour",1550);
await sharp(await el('.tour canvas').screenshot()).webp({quality:92}).toFile('lab/lounge/preview.webp');
await el('[data-turn="music"]').click();console.log('play',await el('[data-turn="music"]').innerText());await el('[data-turn="music"]').click();

await el('[data-turn="expand"]').click();
await snap("room",null,1200);
const key=async(k,n)=>{for(let i=0;i<n;i++)await p.keyboard.press(k);await wait(820)};
await key('w',3);await snap('near',null,1850);
await key("ArrowRight",4);await snap("library");
await key("ArrowRight",4);await snap("bench");
await key("ArrowRight",4);await snap("window");
await key("Home",1);await el('[data-turn="light"]').click();await snap('lamps');
await p.keyboard.press("Escape");
await p.setViewportSize({width:390,height:844});await snap('roommobile','.tour');
await el('[data-turn="expand"]').click();await snap('roomtall');
await el('[data-turn="expand"]').click();await p.setViewportSize({width:1440,height:900});

}finally{console.log('Errors',errors);await browser.close()}
})().catch(e=>{console.log(e);process.exitCode=1})
