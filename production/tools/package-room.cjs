const fs=require("fs"),sharp=require("sharp");const read=p=>fs.readFileSync(p,"utf8"),write=(p,s)=>fs.writeFileSync(p,s),edit=(p,fn)=>write(p,fn(read(p)));

async function pack(){
const input=fs.readFileSync('../room.glb'),start=20+input.readUInt32LE(12);
const info=JSON.parse(input.subarray(20,start));
const chunks=[];
let offset=0;
for(const [i,v] of info.bufferViews.entries()){
 let data=input.subarray(start+8+(v.byteOffset||0),start+8+(v.byteOffset||0)+v.byteLength);
 const img=info.images.find(a=>a.bufferView===i);
 if(img){
    const large=/herringbone|chair_diff|cabinet_diff|painted|coast/.test(img.name);
    const resized=sharp(data).resize(large?1024:512,null,{withoutEnlargement:true});
    data=await (img.mimeType==='image/png'?resized.png({palette:true}):resized.jpeg({quality:83})).toBuffer();
 }
 v.byteOffset=offset;v.byteLength=data.length;
 const pad=(4-data.length%4)%4;
 chunks.push(data,Buffer.alloc(pad));offset+=data.length+pad;
}
info.buffers[0].byteLength=offset;
const raw=Buffer.from(JSON.stringify(info));
const json=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]);
const header=Buffer.from(input.subarray(0,20));header.writeUInt32LE(28+json.length+offset,8);header.writeUInt32LE(json.length,12);
const tail=Buffer.from(input.subarray(start,start+8));tail.writeUInt32LE(offset,0);
write('lab/lounge/alder.glb',Buffer.concat([header,json,tail,...chunks]));
console.log('glb',offset);
}
pack();
