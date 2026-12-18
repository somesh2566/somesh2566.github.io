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
if(process.argv[2]!=='products'){
await go('');await snap('home');
await go('lab/');await snap('lab');
await el('[data-goal="choose"]').click();console.log('filtered',await p.locator('.hero-match li:visible').count());
await el('[data-dir="1"]').click();await wait(600);console.log('preview',await el('.lab-preview').getAttribute('href'));
await el('[data-goal="all"]').click(); await wait(600);
await el('.lab-preview').click();await snap('lounge',null,1500);
await el('.tour-start').click();await el('.tour canvas').waitFor({state:'visible'});await snap('front','.tour');
await el('[data-turn=expand]').click();await snap('wide',null,1100);
for(let i=0;i<8;i++)await p.keyboard.press('ArrowRight');
await snap('back',null,1000);
await p.keyboard.press('Escape');await wait(400);
await el('.room-detail summary').click();await snap('detail','.room-detail');
await el('#walk-around .use-link').click();await wait(600);console.log('brief',await el('.brief-context').innerText());
await go('lab/');await snap('water','#liquid-image');await snap('cmp','#before-after .cmp');
await p.setViewportSize({width:390,height:844});await go('lab/');await snap('labmobile');await el('.tour-start').click();await snap('tourmobile','.tour');await el('[data-turn=expand]').click();await snap('fullmobile');await el('[data-turn=expand]').click();
await p.setViewportSize({width:1440,height:900});
}
if(process.argv[2]!=='lab'){
await go('work/vessel/');await snap('vessel',null,1550);
await snap('cfg','#make',1600);await el('.is-3d').waitFor({state:'attached',timeout:11000});
console.log('shape visible',await el('.bottle-shape').isVisible());
if(await el('.bottle-shape').isVisible()){
await el('[name="shape"][value=square]').check();await snap('square','.bottle-shape',1700);
await el('#engraving').fill('Somesh');await snap('engrave','#engraving',1450);
}
await go('work/pop-fizz/');await snap('pop','.shop .art');await snap('fruit','.fruit');await snap('tag','.tag');
for(let i=0;i<6;i++)await p.locator('[data-mix-add]').nth(i).evaluate(e=>e.click());
await snap('mix','.slots');
for(const slug of ['ossature','tidewatch']){
await go('work/'+slug+'/');await snap(slug,null,1450);
await snap(slug+'detail',slug==='ossature'?'.entry':'.next');
await p.setViewportSize({width:390,height:844});await go('work/'+slug+'/');await snap(slug+'mobile',null,1350);await p.setViewportSize({width:1440,height:900});
}
}
}finally{console.log('Errors',errors);await browser.close()}
})().catch(e=>{console.log(e);process.exitCode=1})
