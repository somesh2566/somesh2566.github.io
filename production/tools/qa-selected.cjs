const {chromium}=require("playwright-core"),assert=require("node:assert/strict"),fs=require('fs');
process.chdir(__dirname);
fs.mkdirSync('refreshed',{recursive:true});
const root="http://127.0.0.1:4173/";
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const errors=[];
try{
const p=await b.newPage({viewport:{width:743,height:632},reducedMotion:'reduce'});
p.setDefaultTimeout(5000);
p.on('pageerror',e=>errors.push(e.message));
p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
await p.goto(root+'work/vessel/',{waitUntil:'domcontentloaded'});
await p.evaluate(()=>document.fonts.ready);
const trigger=p.locator('nav.concept-bar summary'),panel=p.locator('nav.concept-bar .project-list');
const closed=()=>panel.waitFor({state:'hidden'});
const open=async()=>{await trigger.click();await panel.waitFor({state:'visible'})};
for(const w of [743,390,320,560,561,1440]){
 await p.setViewportSize({width:w,height:w===320?512:w===743?632:800});
 await open();
 const z=await panel.boundingBox();
 console.log(w,z);
 assert(z.x>=0&&z.y>=0&&z.x+z.width<=w);
 assert.equal(await panel.locator('a').count(),11);
 assert.equal(await panel.locator('[aria-current]').innerText(),'Vessel');
 if(w===390||w===743)await p.screenshot({path:'refreshed/new-menu-'+w+'.png'});
 await p.keyboard.press('Tab');await p.keyboard.press('Escape');await closed();
 assert(await trigger.evaluate(e=>e===document.activeElement));
 await open();await p.mouse.click(5,65);await closed();
}
await p.setViewportSize({width:743,height:632});
await open();await panel.getByText('Ossature').click();
await p.waitForURL('**/work/ossature/');
await open();await panel.locator('.to-work').click();
await p.waitForURL('**/?work=ossature#range');
await p.locator('.front #card-ossature').waitFor({state:'visible'});
await p.waitForTimeout(380);
await p.screenshot({path:'refreshed/returned-card.png'});
console.log('returned',await p.locator('.front h3').innerText());
await p.emulateMedia({reducedMotion:'no-preference'});
await p.goto(root+'#range',{waitUntil:'load'});
await p.waitForTimeout(600);
await p.locator('#range').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
for(let i=0;i<10;i++){
 await p.locator('[data-jump="'+i+'"]').click();
 await p.waitForTimeout(540);
 const stateVideo=await p.locator('#range .front video').evaluate(v=>[v.currentTime,v.readyState,v.currentSrc,v.paused,v.error?.message]);
 if (!stateVideo[0]||stateVideo[3])console.log('Playback issue',i, stateVideo,errors);
 const state=await p.locator('#range .front').evaluate(c=>[c.querySelector('h3').textContent,c.querySelector('video').videoWidth,c.querySelector('img').naturalWidth,c.querySelector('a').pathname,getComputedStyle(c.querySelector('.card-face')).backgroundColor]);
 assert(state[1]&&state[2]&&state[4]==='rgb(248, 249, 252)');
 console.log(state.slice(0,4).join(' '));
 if([0,3,5,9].includes(i)) {await p.waitForTimeout(510);await p.screenshot({path:'refreshed/brand-deck-'+i+'.png'});}
}
console.log('Errors',errors);
}finally{await b.close()}
})().catch(e=>{console.log(e);process.exitCode=1});
