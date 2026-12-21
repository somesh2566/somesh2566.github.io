const root = document.querySelector('.oss');
const one = selector => root.querySelector(selector);
const entries = [...root.querySelectorAll('.entry')].sort((a,b) =>
  Number(a.querySelector('a').dataset.project) - Number(b.querySelector('a').dataset.project));
const cycle = i => (i + entries.length) % entries.length;
const name = i => entries[i].querySelector('h3').textContent;
const id = i => '#project-' + entries[i].dataset.key;
const detail = one('dialog'), full = one('.enlarge');
const copyPhoto = i => {
  const image = entries[i].querySelector('img').cloneNode();
  image.loading = 'eager';
  image.dataset.key = entries[i].dataset.key;
  return image;
};
let selected=-1, previous="";
function zoom(active) {
  detail.classList.toggle('zoom',active);
  full.setAttribute('aria-label',active?'Restore project view':'Enlarge photograph');
  for(const el of detail.querySelectorAll('article,.turn,.dismiss')) el.inert = active;
  if(active) full.focus({preventScroll:true});
}
function display(i) {
  if(i<0) {
    if(detail.open) detail.close();
    selected=-1;
    return;
  }
  zoom(false);
  selected=i;
  full.replaceChildren(copyPhoto(i));
  one('.detail-body article').replaceChildren(entries[i].querySelector('template').content.cloneNode(true));
  for(const btn of root.querySelectorAll('.turn button'))btn.querySelector('span').textContent=name(cycle(i+Number(btn.dataset.step)));
  if(!detail.open) detail.showModal();
  detail.scrollTop = 0;
}
function route(){
 const index = entries.findIndex((_,i)=>id(i)===location.hash);
 display(index);
}
function closeProject(){
 if(detail.classList.contains('zoom')){zoom(false);return}
 if(history.state?.fromGallery) history.back();
 else {
   history.replaceState(null,'',previous || '#work');
   display(-1);
   if(!previous)one('#work').scrollIntoView();
 }
}
function step(amount){
 if(detail.open){
   const i=cycle(selected+amount);
   history.replaceState(history.state,'',id(i));
   display(i);
 }
}
root.addEventListener('click',event=>{
 const a=event.target.closest('[data-project]'),btn=event.target.closest('[data-step]'),view=event.target.closest('[data-view]');
 if(a && !event.ctrlKey && !event.metaKey){
   event.preventDefault();
   previous = location.pathname+location.search+location.hash;
   const i=Number(a.dataset.project);
   history.pushState({fromGallery:true},'',id(i));
   display(i);
 }
 if(btn)step(Number(btn.dataset.step));
 if(view){
   one('.collection').classList.toggle('index',view.dataset.view==='index');
   for(const option of root.querySelectorAll('[data-view]'))option.setAttribute('aria-pressed',String(option===view));
 }
});
full.addEventListener('click',()=>zoom(!detail.classList.contains('zoom')));
one('.close').addEventListener('click',closeProject);
one('.dismiss').addEventListener('click',closeProject);
detail.addEventListener('cancel',e=>{e.preventDefault();closeProject()});
root.addEventListener('keydown',event=>{
 if(!detail.open)return;
 if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
  event.preventDefault();step(event.key==='ArrowLeft'?-1:1);
 }
});
window.addEventListener('popstate',route);
route();
import('./ripple.js').catch(()=>{}); // The photographs remain available without WebGL.
one('form').addEventListener('submit',event=>{
 event.preventDefault();
 const data = new FormData(event.target);
 one('form [role=status]').textContent = 'Enquiry preview · ' + data.get('building') + '\n' +
 [data.get('name'),data.get('organisation'),data.get('email')].filter(Boolean).join(' · ') +
 '\n' + data.get('idea') + '\n\nThis is a concept site. Your details stay on this page.';
});
