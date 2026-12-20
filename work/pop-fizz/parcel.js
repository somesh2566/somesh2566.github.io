import {t as gsap} from "/_astro/gsap.DRoLVGD_.js";

// Snapshot the ordered cans before the cart empties the slots. The real checkout
// state is updated synchronously, independently of this short visual flourish.
let stopPrevious;
export function packTwelve(slots, picks, canImgs, cartButton) {
  stopPrevious?.();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || picks.length !== 12) return;
  const grid = slots[0].closest('ol').getBoundingClientRect();
  const target = cartButton.querySelector('[data-cart-count]').getBoundingClientRect();
  const width = Math.min(grid.width * .82, 410, innerHeight * .66);
  const height = width * .63;
  const center = {x:grid.left + grid.width/2, y:Math.max(target.bottom + height/2 + 40,
    Math.min(innerHeight - height/2 - 70, grid.top + grid.height/2))};
  const x = center.x - width/2, y = center.y - height/2;

  const parcel = document.createElement('div');
  parcel.className = 'pf-parcel';
  parcel.setAttribute('aria-hidden','true');
  parcel.innerHTML = `
    <div class="inner-wall"></div><div class="can-layer"></div>
    <div class="flap"></div>
    <div class="box-front">
      <svg viewBox="0 0 535 190"><use href="#signature"/></svg>
      <strong>12</strong>
    </div>`;
  Object.assign(parcel.style, {left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
  document.body.append(parcel);
  const wall=parcel.querySelector('.inner-wall');
  const front=parcel.querySelector('.box-front');
  const lid=parcel.querySelector('.flap');
  const items=[];
  const timeline = gsap.timeline({onComplete:clean});
  function clean(){
    parcel.remove();
    motion.removeEventListener('change',stop);
    window.removeEventListener('resize',stop);
    if(stopPrevious===stop)stopPrevious=undefined;
  }
  function stop(){timeline.kill();clean();}
  stopPrevious=stop;
  motion.addEventListener('change',stop);
  window.addEventListener('resize',stop);

  timeline.from([wall,front], {scale:.75, y:40, opacity:0, duration:.3, ease:'back.out(1.4)'}, 0);
  picks.forEach((id,i) => {
    const slot=slots[i].getBoundingClientRect();
    const can = new Image();
    can.src = canImgs[id];
    can.alt = '';
    can.dataset.flavour = id;
    const left = width * (.034 + (i%6) * .157);
    const top = height * (i<6 ? .035 : .31);
    const dx = slot.left + slot.width/2 - x - left - width*.074;
    const dy = slot.top + slot.height/2 - y - top - width*.14;
    can.style.left=left+'px';
    can.style.top=top+'px';
    can.style.zIndex=i<6?'1':'2';
    parcel.querySelector(".can-layer").append(can);
    items.push(can);
    const start=.027*i;
    timeline.fromTo(can,{x:dx, y:dy, scale:slot.height/(width*.28),rotation:0},
      {x:dx*.54,y:Math.min(0,dy)-height*.18,rotation:(i%2 ? 1:-1)*10,scale:1.05,duration:.24,ease:'power2.out'},start)
      .to(can,{x:0,y:0,rotation:0,scale:1,duration:.32,ease:'back.out(1.45)'},start+.24);
  });
  timeline.to(items,{y:height*.56,duration:.29,stagger:.009,ease:'power2.in'},1.17)
    .to(wall,{scaleY:.32,transformOrigin:'50% 100%',duration:.23},1.39)
    .fromTo(lid,{rotationX:-100,opacity:0},{rotationX:0,opacity:1,transformPerspective:600,transformOrigin:'50% 100%',duration:.23,ease:'power1.out'},1.44)
    .set(items,{visibility:'hidden'},1.54)
    .to(parcel,{scale:.92,rotation:-6,y:8,duration:.14,ease:'power2.out'},1.63)
    .to(parcel,{x:target.x+target.width/2-center.x,y:target.y+target.height/2-center.y-height*.25,
      rotation:9,scale:.06,transformOrigin:'50% 75%',duration:.51,ease:'power2.in'},1.77)
    .to(parcel,{opacity:0,duration:.07},2.23)
    .call(()=>gsap.fromTo(cartButton.querySelector('[data-cart-count]'),{scale:1.75},
        {scale:1,duration:.55,ease:'elastic.out(1.1,.4)'}),[],2.25);
}
