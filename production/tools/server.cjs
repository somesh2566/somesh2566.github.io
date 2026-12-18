const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, 'somesh2566.github.io');
const mime = {html:'text/html; charset=utf-8', css:'text/css', js:'text/javascript', svg:'image/svg+xml', webp:'image/webp',mp4:'video/mp4',webm:'video/webm',woff2:'font/woff2',wasm:'application/wasm',glb:'model/gltf-binary',jpg:'image/jpeg',png:'image/png',json:'application/json'};
http.createServer((req,res)=>{
 let p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
 if (!p.startsWith(root+path.sep)&&p!==root || p.includes('.git'+path.sep)) return res.writeHead(403).end();
 if(fs.statSync(p,{throwIfNoEntry:false})?.isDirectory())p=path.join(p,'index.html');
 let f=fs.statSync(p,{throwIfNoEntry:false});
 if(!f?.isFile())return res.writeHead(404).end();
 const [,a,b]=req.headers.range?.match(/bytes=(\d+)-(\d*)/)||[];
 const start=Number(a||0),end=Number(b||f.size-1);
 if(a)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+f.size);
 res.writeHead(a?206:200,{'Content-Type':mime[path.extname(p).slice(1)]||'application/octet-stream','Accept-Ranges':'bytes','Content-Length':end-start+1});
 fs.createReadStream(p,{start,end}).pipe(res);
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'));
