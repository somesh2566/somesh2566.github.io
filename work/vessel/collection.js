import { preview, matchTurn, refreshSwatches } from './preview.js?v=3';
export const collection = {
  ribbed: ['Fluted', 'Fine ribs catch the light along a softly rounded shoulder.'],
  square: ['Square', 'A thick crystal base gives this bottle a satisfying weight in the hand.'],
  frost: ['Frost', 'A satin finish softens the outline of the perfume inside.'],
  pebble: ['Pebble', 'An off-centre neck and olive glass, shaped like a river stone.'],
  prism: ['Prism', 'Bevelled edges split the light into small flashes of rose.'],
  sphere: ['Amber', 'Light catches in the tiny dimples of this round amber bottle.']
};
const shapes = Object.keys(collection);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = document.querySelector('.stage');
const mini = document.querySelector('#mini');
const inspection = document.querySelector('#inspection');
const source = (p, thumb = false) => 'glass/' + p.shape + '-' + p.cap + (thumb ? '-small' : '') + '.webp';
const forSize = p => ({30:.86,50:.94,100:1})[p.size];
const caps = {black:'black', porcelain:'porcelain', brass:'brass'};
const typesetter = document.createElement('canvas').getContext('2d');
function titleLabel(el,p,label) {
  const text = el.querySelector('.inscription');
  if(!text) return;
  const name = text.querySelector('b');
  if(name.textContent!==label) {
    name.textContent = label;
    typesetter.font = '400 100px "Fraunces Variable", Georgia, serif';
    const units = typesetter.measureText(label).width/100;
    name.style.fontSize = Math.min(3.25,21.2/Math.max(1,units))+'cqw';
  }
  text.querySelector('small').textContent = p.size+' ml';
}
function shot(p,label,thumb=false) {
  const area = document.createElement('span');
  area.className = 'print-area';
  area.innerHTML = '<img alt="" width="1120" height="1120" draggable="false"><span class="inscription"><em>VESSEL</em><b dir="auto"></b><small></small></span>';
  area.firstChild.src = source(p,thumb);
  titleLabel(area,p,label);
  return area;
}
export function bottle(p,label) {
  return shot(p,label,true).outerHTML;
}
const tokens = new WeakMap();
async function replaceShot(host,p,label) {
  const old = host.querySelector('.print-area');
  const key = source(p);
  host.style.setProperty('--size',forSize(p));
  titleLabel(host,p,label);
  const token = {};
  tokens.set(host,token);
  if(old?.querySelector('.inscription') && old.firstElementChild.getAttribute('src')===key) return;
  const next = shot(p,label);
  try { await next.firstChild.decode(); } catch {
    next.firstChild.src=source(p,true);
    try {await next.firstChild.decode()}catch{return}
  }
  if(tokens.get(host)!==token) return;
  host.querySelectorAll('.outgoing').forEach(node=>node.remove());
  if(old && !reduced.matches && old.querySelector('.inscription')) {
    old.classList.add('outgoing');
    old.animate([{opacity:1},{opacity:0}],{duration:380,easing:'cubic-bezier(.26,.57,.28,1)'}).finished.then(()=>old.remove());
  } else old?.remove();
  host.prepend(next);
}
let selected;
let swatchTimer;
export function paintBag(host,p,label){
  preview(host,p,label,'small');
}
export function renderGlass(p,label) {
  replaceShot(stage,p,label);
  preview(stage,p,label,'stage');
  const desc = label + ', ' + collection[p.shape][0] + ' glass, ' + caps[p.cap] + ' cap. Inspect bottle';
  stage.setAttribute('aria-label',desc);
  mini.setAttribute('aria-label',desc);
  if(source(p)!==selected) {
    mini.innerHTML = bottle(p,label);
    document.querySelector('#glass-story').textContent = collection[p.shape][1];
    document.querySelectorAll('#glass label').forEach(el=>{
      const node = el.querySelector('img'), shape = el.querySelector('input').value;
      const url = source({shape,cap:p.cap},true);
      if(node.getAttribute('src')!==url)node.src=url;
    });
    selected=source(p);
  } else titleLabel(mini,p,label);
  if(mini.clientWidth)preview(mini,p,label,'small');
  clearTimeout(swatchTimer);
  swatchTimer=setTimeout(()=>refreshSwatches(p,label),250);
}
export function inspectGlass(getDraft,pick) {
  let current;
  const viewer = inspection.querySelector('.viewfinder');
  const choose = inspection.querySelector('#pick-glass');
  function show() {
    const p=getDraft(), shape=shapes[current];
    replaceShot(viewer,{...p,shape},p.label);
    return preview(viewer,{...p,shape},p.label,'detail').then(()=>{
      if(p.shape===shape) matchTurn(viewer,stage);
    });
  }
  function update() {
    const p=getDraft(), shape=shapes[current];
    show();
    inspection.querySelector('p').textContent = collection[shape][0]+'  ·  '+(current+1)+' / '+shapes.length;
    choose.textContent = p.shape===shape ? 'Back to my blend' : 'Choose '+collection[shape][0];
  }
  const open=()=>{
    current=shapes.indexOf(getDraft().shape);
    inspection.showModal();
    update();
    viewer.focus({preventScroll:true});
  };
  stage.addEventListener('click',open);
  mini.addEventListener('click',open);
  function shift(direction) {
    current=(current+direction+shapes.length)%shapes.length;
    update();
  }
  for(const btn of inspection.querySelectorAll('[data-shift]')) btn.onclick=()=>shift(+btn.dataset.shift);
  inspection.onkeydown=e=>{
    if(e.target===viewer && viewer.classList.contains('with-model'))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();shift(e.key==='ArrowRight'?1:-1)}
  };
  inspection.addEventListener('close',()=>{
    if(getDraft().shape===shapes[current])matchTurn(stage,viewer);
  });
  inspection.querySelector('.shut').onclick=()=>inspection.close();
  inspection.addEventListener('click',e=>{
    if(e.target!==inspection)return;
    const r=inspection.getBoundingClientRect();
    if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)inspection.close();
  });
  choose.onclick=()=>{pick(shapes[current]);inspection.close()};
}
