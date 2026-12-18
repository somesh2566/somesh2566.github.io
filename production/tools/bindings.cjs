const fs=require("fs"),sharp=require("sharp");
(async()=>{
const path="lab/lounge/alder.glb",source="../alder-before-bindings.glb";
fs.copyFileSync(path,source);
const buf=fs.readFileSync(source),end=20+buf.readUInt32LE(12),g=JSON.parse(buf.subarray(20,end)),data=buf.subarray(end+8);
const titles="ATLAS|Form & Field|The Long Swim|MOTION|Slow Rooms|Sightlines|Citrus Season|Quiet Objects|ALDER|Colour Studies|The Blue Hour|Archive|Modern Type|SEASIDE|Small Spaces|Forms of Light|Vol. 01|Refract|The Record|Sun Prints|Music Theory|Sunday Club|North Coast|SHAPES|The Observatory|Night Train|Plant Life|Paper & Ink|Foundations|Design Today|Aperture|Coastal Walks".split('|');
const colors="233659 f5e7bd b23f1c 4f5739 26232a eba341 293d9e eb9f80 683629 7d8d77 163f47 e5d9bc 9a3220 f5c449 5d4539 d7c196".split(' ');
let svg='<svg width="1280" height="832" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="fold"><stop stop-opacity=".65"/><stop offset=".11" stop-color="#fff" stop-opacity=".11"/><stop offset=".6" stop-opacity=".02"/><stop offset=".94" stop-opacity=".16"/><stop offset="1" stop-opacity=".59"/></linearGradient></defs>';
for(let i=0;i<32;i++){
const id=i*7%16,c='#'+colors[id],fg=[1,5,7,9,11,13,15].includes(id)?'#291e1a':'#ffefc8';
svg+='<g transform="translate('+i%16*80+' '+Math.floor(i/16)*400+')" fill="'+fg+'"><rect width="80" height="400" fill="'+c+'"/>';
if(i%3===0)svg+='<path d="M0 35H80 M0 43H80 M0 345H80 M0 351H80" stroke="'+fg+'" stroke-width="3"/>';
if(i%3===2)svg+='<circle cx="40" cy="54" r="12"/>';
svg+='<text text-anchor="middle" transform="translate(31 185) rotate(90)" font-family="'+(i%2?'Georgia':'Arial')+'" font-weight="'+(i%3?'bold':'normal')+'" font-size="'+(titles[i].length<8?34:24)+'">'+titles[i].replace('&','&amp;')+'</text><text x="40" y="333" font-family="Georgia" font-size="20" text-anchor="middle">'+String(i+1).padStart(2,0)+'</text><rect width="80" height="400" fill="url(#fold)"/></g>';
}
svg+='<rect y="800" width="1280" height="32" fill="#492918"/><rect x="640" y="800" width="640" height="32" fill="#ddcaab"/></svg>';
const img=await sharp(Buffer.from(svg)).jpeg({quality:92}).toBuffer();
const view=g.bufferViews.push({buffer:0,byteOffset:data.length,byteLength:img.length})-1;
const im=g.images.push({bufferView:view,mimeType:'image/jpeg',name:'Library editions'})-1;
const index=g.textures.push({source:im})-1;
const mat=g.materials.push({name:'Book cloth',pbrMetallicRoughness:{baseColorTexture:{index},metallicFactor:0,roughnessFactor:.78}})-1;
let count=0;
function floats(i){const a=g.accessors[i],v=g.bufferViews[a.bufferView]; return new Float32Array(data.buffer,data.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:2))}
for(let p of g.meshes[g.nodes.find(n=>n.name==='Bookcase').mesh].primitives){
const a=p.attributes,xyz=floats(a.POSITION),norm=floats(a.NORMAL),uv=floats(a.TEXCOORD_0);p.material=mat;
for(let i=0;i<xyz.length/3;i+=24){
const min=[],max=[];
for(let k=0;k<3;k++){let col=Array.from({length:24},(_,q)=>xyz[(i+q)*3+k]);min.push(Math.min(...col));max.push(Math.max(...col))}
const d=max[2]-min[2],casework=d>1;
if(!casework&&d>.101)throw Error('Bad book');
const n=(count*11+Math.floor(count/8))%32;
for(let j=i;j<i+24;j++){
const k=3*j,up=xyz[k+1]>min[1],right=xyz[k+2]>min[2];
let x=300,y=816;
if(!casework){
xyz[k+2]+=d/2-.029;
xyz[k]=xyz[k]===min[0]?min[0]:Math.min(max[0],-.079);
x=n%16*80+(norm[k]<-.9?(right?78:2):16);
y=Math.floor(n/16)*400+(norm[k]<-.9?(up?3:397):22);
if(norm[k+1]>.9){x=942;y=816}
}
uv[2*j]=x/1280;uv[2*j+1]=y/832;
}
if(!casework)count++;
}
for(let k=0;k<3;k++){const col=xyz.filter((x,i)=>i%3===k);g.accessors[a.POSITION].min[k]=Math.min(...col);g.accessors[a.POSITION].max[k]=Math.max(...col)}
}
const bin=Buffer.concat([data,img,Buffer.alloc((4-img.length%4)%4)]);
g.buffers[0].byteLength=bin.length;
const json=Buffer.from(JSON.stringify(g)),head=Buffer.concat([buf.subarray(0,20),json,Buffer.alloc((4-json.length%4)%4,32),buf.subarray(end,end+8)]);
head.writeUInt32LE(head.length+bin.length,8);head.writeUInt32LE(head.length-28,12);head.writeUInt32LE(bin.length,head.length-8);
fs.writeFileSync(path,Buffer.concat([head,bin]));console.log(count,'books');
})();
