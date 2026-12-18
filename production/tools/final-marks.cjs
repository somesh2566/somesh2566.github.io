const {chromium}=require('playwright-core'),fs=require('fs'),sharp=require('sharp');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1200,height:810}});
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
const wait=n=>p.waitForTimeout(n),base='http://127.0.0.1:4173/';
const snap=async(name)=>{await wait(840);await p.screenshot({path:'../../outputs/'+name+'.jpg',quality:93})};
await p.goto(base);await p.evaluate(()=>document.fonts.ready);await wait(650);
await p.evaluate(()=>scrollTo({top:document.querySelector('#range').getBoundingClientRect().top+scrollY-255,behavior:'instant'}));await snap('Transition');
await p.setViewportSize({width:1440,height:900});
await p.locator('.hero-actions a').first().evaluate(e=>e.click());await wait(1350);
await p.locator('[data-jump="1"]').click();await snap('Work');
for(const w of [320,390,768,1024,1200,1440]){
 await p.setViewportSize({width:w,height:w>1000?810:820});await wait(250);
 console.log(w,await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...['.deck-toggle','.deck-copy h2','.card.front .card-type','.card.front .card-quote','.card.front .card-cta','.deck-controls button','.deck-index button'].map(q=>getComputedStyle(document.querySelector(q)).color)]));
 if(w===390){await p.evaluate(()=>document.querySelector('#range').scrollIntoView({behavior:'instant'}));await p.locator('[data-clip-toggle]').filter({hasText:'Pause'}).first().click({timeout:1500}).catch(()=>{});await snap('Mobile-Work')}
}
for(const s of fs.readdirSync("work")){
await p.goto(base+'work/'+s+'/');await p.evaluate(()=>document.fonts.ready);
for(const w of [1440,768,390,320]){
await p.setViewportSize({width:w,height:800});await wait(165);
const test=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...Array.from(document.querySelectorAll('.brand-art')).filter(e=>{let r=e.getBoundingClientRect();return r.width<30||r.left< -1||r.right>innerWidth+1||e.getBBox().width<20}).map(e=>[e.parentElement.dataset.lockup,e.getBoundingClientRect().width])]);
if(test.length!==1||test[0]!==0)errors.push([s,w,test]);}
}
console.log('Errors',errors);
}finally{await b.close()}})()
