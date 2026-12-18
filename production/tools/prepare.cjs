const fs=require("fs"),path=require("path"),w=require("wawoff2");
(async()=>{
const site="somesh2566.github.io";
if(fs.existsSync(site))throw Error("Use a fresh production checkout or rename the previous disposable copy first.");
fs.mkdirSync(site);fs.mkdirSync("../outputs",{recursive:true});
for(const file of fs.readdirSync("../..")){
  if(file.startsWith(".git")||file==="production"||file==="node_modules")continue;
  fs.cpSync(path.join("../..",file),path.join(site,file),{recursive:true});
}
for(const file of fs.readdirSync(site+"/_astro").filter(n=>n.endsWith(".woff2")&&n.includes("-latin-")&&!n.includes("-ext-"))){
 fs.writeFileSync(file+".ttf",await w.decompress(fs.readFileSync(site+"/_astro/"+file)));
}
})();
