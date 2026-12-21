import { bindTurn } from './turn.js';
import { tintFor, prepare, paint } from './volume.js?v=3';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const objects=new WeakMap();

function draw(item) {
  if(!item.images || !item.host.isConnected) return;
  if (!item.canvas.width || !item.host.clientWidth) return;
  const ok=paint(item.canvas,item.p,item.label,item.images,item.angle,item.tone);
  if(ok && !item.canvas.isConnected){
    item.host.append(item.canvas);
    item.host.classList.add('with-model');
  }
}

function mount(host,kind) {
  const canvas=document.createElement('canvas');
  const size={stage:850,detail:1060,small:220,swatch:275}[kind];
  canvas.width=canvas.height=size;
  canvas.setAttribute('aria-hidden','true');
  canvas.className='bottle-view';
  const item={host,canvas,kind,angle:0,frame:0};
  if(kind==='stage'||kind==='detail'){
    const front=document.createElement('button');
    front.className='return-front';
    front.type='button';
    front.textContent='Front view';
    front.hidden=true;
    (kind==='stage'?document.querySelector('#turn-tip'):host.parentElement).append(front);
    item.turn=bindTurn(host,yaw=>{
      item.angle=yaw;
      front.hidden=Math.cos(yaw)>.998;
      draw(item);
    });
    const cancel=()=>cancelAnimationFrame(item.returning);
    host.addEventListener('pointerdown',cancel);
    host.addEventListener('keydown',cancel);
    host.closest('dialog')?.addEventListener('close',cancel);
    front.onclick=()=>{
      cancel();
      host.focus({preventScroll:true});
      const arc=Math.atan2(Math.sin(item.angle),Math.cos(item.angle));
      const start=performance.now();
      const turn=now=>{
        const t=reduced.matches?1:Math.min(1,(now-start)/410);
        item.turn.setYaw(arc*(1-t)**3);
        if(t<1)item.returning=requestAnimationFrame(turn);
      };
      turn(start);
    };
  }
  objects.set(host,item);
  return item;
}
let warned=false;
export async function preview(host,p,label,kind){
  const item=objects.get(host)||mount(host,kind);
  const id=Symbol();
  const next=tintFor(p.mix);
  const key=p.shape+'-'+p.cap;
  item.id=id;
  const draft={...p,mix:[...p.mix]};
  const images=await prepare(draft).catch(()=>null);
  if(!images||item.id!==id||!host.isConnected)return;
  if(item.frame)cancelAnimationFrame(item.frame);
  const previous=item.tone;
  const changing=item.key!==key;
  item.p=draft;item.label=label;item.images=images;item.key=key;
  if(changing && item.turn){
    cancelAnimationFrame(item.returning);
    item.turn.setYaw(0);
  }
  try {
    if(!reduced.matches && previous && !changing && kind==='stage' && previous.some((v,i)=>v!==next[i])){
      const start=performance.now();
      const animate=now=>{
        const t=Math.max(0,Math.min(1,(now-start)/390));
        const ease=t*t*(3-2*t);
        item.tone=previous.map((v,i)=>v+(next[i]-v)*ease);
        draw(item);
        item.frame=t<1?requestAnimationFrame(animate):0;
      };
      item.frame=requestAnimationFrame(animate);
    }else {
      item.tone=next;
      draw(item);
    }
  }catch(error){
    if(!warned)console.warn('Showing the studio photograph.',error);
    warned=true;
    host.classList.remove('with-model');
    item.canvas.remove();
  }
}
export function matchTurn(host,source) {
  objects.get(host)?.turn?.setYaw(objects.get(source)?.angle||0);
}
export function refreshSwatches(p,label){
  const draft={...p,mix:[...p.mix]};
  for(const input of document.querySelectorAll('#glass input')){
    const host=input.nextElementSibling;
    preview(host,{...draft,shape:input.value,size:50},label,'swatch');
  }
}
