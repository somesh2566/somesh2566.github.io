const {chromium}=require("playwright-core");
const fs=require("fs"),sharp=require("sharp");
const base='http://127.0.0.1:4173';
(async()=>{
const browser=await chromium.launch({channel:"chrome",headless:true,args:['--enable-unsafe-swiftshader']});
let failures=[];
const check=(value,name)=>{if(!value)failures.push(name);console.log(value?'ok':'FAIL',name)};
try{
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(6000);
const wait=n=>page.waitForTimeout(n);
const errors=[];
page.on('pageerror',e=>{errors.push(e.message); console.warn(e.message)});
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+r.url())});
page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('[lab]'))console.log('console',m.text().slice(0,180))});
const el=q=>page.locator(q).first();
const click=async q=>el(q).click();
await page.goto(base+'/');
await page.waitForSelector('.prism-ready');
const hash=async()=>el('.prism-canvas').evaluate(c=>c.toDataURL());
await wait(1350);
let a=await hash();await wait(360);check(a!==await hash(),'3D frames advance');
await click('.spin-pause');await wait(400);a=await hash();await wait(240);check(a===await hash(),'Pause freezes frame');
await page.mouse.move(1090,390);await page.mouse.down();await page.mouse.move(1340,445,{steps:9});await page.mouse.up();await wait(150);check(a!==await hash(),'Rotate while paused');
await el('.spin-pad').focus();a=await hash();await page.keyboard.press('ArrowLeft');await wait(150);check(a!==await hash(),'Keyboard rotation');
await page.keyboard.press('Home');await click('.spin-pause');
await click('.hero-actions a');await wait(2000);
const front=()=>page.evaluate(()=>document.querySelector('.card.front h3')?.innerText);
console.log('first',await front(),await el('.deck-stage').boundingBox());
for(let i of [2,5,9,0]){
 await click('[data-jump="'+i+'"]');await wait(520);
 check(await el('[data-jump="'+i+'"]').getAttribute('aria-current')==='true','Select '+i+' '+await front());
}
await click('[data-step="1"]');await wait(590);check((await front())==='Vessel','Next');
await click('[data-clip-toggle]');check(await page.evaluate(()=>[...document.querySelectorAll('.deck video')].every(v=>v.paused)),'Clips paused');
await click('[data-deck-toggle]');await wait(300);check(await page.locator('.card:not([inert])').count()===10,'Grid all ten');
await click('[data-deck-toggle]');await wait(600);check((await front())==='Vessel','Preserve position');
await click('.card.front .card-cta');await wait(850);
check(page.url().endsWith('/work/vessel/'),'Open concept');
await click('.to-work');await wait(1050);check((await front())==='Vessel','Return to Vessel');
for(const [width,height] of [[320,660],[375,720],[500,900],[768,1024],[1024,768],[1280,720],[1536,864],[1920,1080]]){
 await page.setViewportSize({width,height});await wait(360);
 const result=await page.evaluate(()=>{
 const box=q=>document.querySelector(q).getBoundingClientRect();
 const stage=box('.deck-stage');
 return [document.documentElement.scrollWidth-innerWidth,box('.hero-title').height.toFixed(),box('.hero').height.toFixed(),box('.header-cta').right-innerWidth,Math.round(box('.deck-controls').bottom-stage.top),Math.round(box('.deck-copy').bottom-stage.top),Math.round(box('.deck').top-stage.top)];
 });
 console.log(width,height,result);
 check(result[0]===0&&result[3]<=0&&(width<=1000||Math.max(...result.slice(4,6))<=height+1),'Layout '+width);
}
await page.emulateMedia({reducedMotion:'reduce'});
await page.goto(base+'/');await page.evaluate(()=>document.fonts.ready);await wait(1000);
const still=await hash();await wait(550);
check(still===await hash()&&await el('[data-deck-toggle]').isHidden()&&await el('.spin-pause.paused').isVisible(),'Reduced motion still and grid');
await page.emulateMedia({reducedMotion:'no-preference'});
await page.setViewportSize({width:390,height:844});
await page.goto(base+'/#range');await wait(600);
const card=await el('.card.front').boundingBox();
await page.mouse.move(280,card.y+120);await page.mouse.down();await page.mouse.move(64,card.y+120,{steps:12});await page.mouse.up();await wait(590);
check((await front())==='Vessel','Swipe advances one');
await page.setViewportSize({width:1366,height:810});
await page.goto(base+'/lab/');await wait(1000);
await el('.hero-match a[href="#living-fabric"]').hover();await wait(550);check((await el('.lab-preview').getAttribute('href'))==='#living-fabric','Lab previews');
await click('.lab-intro .motion-toggle');check(await el('.lab-index .motion-toggle').getAttribute('aria-pressed')==='true','Pause sync');
await click('.lab-intro .motion-toggle');
await click('.lab-preview');await wait(1450);
console.log('Landing',await el('#living-fabric').boundingBox());check(Math.abs((await el('#living-fabric').boundingBox()).y-88)<10,'Lab preview navigation');
for(const d of await page.locator('[data-demo]').all()){
 const demo=await d.getAttribute('data-demo');
 await d.evaluate(x=>x.scrollIntoView({block:'center',behavior:'instant'}));await wait(490);
 console.log(demo,await d.getAttribute('data-booted'),await d.evaluate(x=>[x.offsetWidth,x.offsetHeight]));
 if(demo==='cloth'){await el('[data-fabric="silk"]').evaluate(b=>b.click());await wait(160);console.log('silk',await el('[data-fabric="silk"]').getAttribute('aria-pressed'))}
 if(demo==='depth'){await el('.dp-thumb[data-i="1"]').evaluate(b=>b.click());await wait(450);console.log('depth',await el('.dp-thumb[data-i="1"]').getAttribute('aria-pressed'))}
 if(demo==='compare'){await el('.cmp-handle').focus();await page.keyboard.press('ArrowRight');check(await el('.cmp-handle').getAttribute('aria-valuenow')==='52','Comparison slider')}
 if(demo==='quiz'){
 await page.evaluate(()=>['goal','now','when'].forEach(n=>document.querySelector('.qz input[name='+n+']').click()));
 check(await el('.qz-pick').isVisible(),'Quiz result');
 await el('.qz').screenshot({path:'../quiz.png',timeout:8000});
 }
}
check(await page.locator('[data-booted]').count()===11,'11 exhibits initialized');
await page.setViewportSize({width:390,height:844});
await page.goto(base+'/lab/');await wait(450);await click('.hero-match a[href="#before-after"]');await wait(1800);
check(await el('.lab-jump select').inputValue()==='#before-after','Mobile long jump');
console.log('mobile section',await el('#before-after').boundingBox(),'picker',await el('.lab-jump select').inputValue());
await el('.lab-jump select').selectOption('#site-quiz');await wait(900);
check(page.url().endsWith('#site-quiz')&&(await el('#site-quiz').boundingBox()).y<220,'Mobile picker');
await click('.menu-switch');await wait(420);
check(await el('#primary').isVisible(),'Menu opens');
await page.keyboard.press('Escape');await wait(400);
check(await el('#primary').isHidden(),'Escape closes menu');
await page.goto(base+'/?package=Immersive%203D#contact');
await wait(530);
check(await el('#f-type').inputValue()==='A 3D or immersive experience','3D package retained');
await el('#f-name').fill('Test Founder');await el('#f-email').fill('test@example.com');
await el('#f-feel').fill('Test briefing');
const [download]=await Promise.all([page.waitForEvent('download'),click('.brief-actions button[type=submit]')]);
const text=fs.readFileSync(await download.path(),'utf8');
check(text.includes('Immersive 3D')&&text.includes('Test briefing'),'Project brief download');
await click('[data-cur="usd"]');await wait(200);check((await el('#f-budget').innerText()).includes('$5k'),'USD budgets');
await click('[data-cur="inr"]');await wait(200);check((await el('#f-budget').innerText()).includes('lakh'),'INR budgets');
await page.goto(base+'/?from=vessel#contact');await wait(380);check((await el('.brief-context').innerText()).includes('Vessel'),'Inspiration retained');
check(errors.length===0,'No browser or HTTP errors '+errors.join(','));
}finally{await browser.close();console.log('Failures',failures);if(failures.length)process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1})
