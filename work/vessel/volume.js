// The rings are measured in a 500-unit square from each unlabelled studio
// reference. Each row describes height from the top, left and right edges.
// Depth, section exponent, fill and base vary independently for every glass.
const profiles = {
  ribbed: [.96, 2, 218, 405, [
    [168,217,279],[173,201,295],[181,181,315],[191,166,328],[201,156,337],
    [215,148,345],[240,140,352],[263,137,355],[280,136.5,355.5],
    [306,138,353],[334,142,349],[360,148,343],[393,159,332],
    [438,177,315],[445,181,311],[449,194,300],[452,216,280]
  ]],
  square: [.59, 15, 204, 388, [
    [168,217,279],[170,152,348],[173,145,353],[179,138,360],
    [183,137,361],[444,138,361],[449,142,357],[451,156,342]
  ]],
  frost: [.91, 2.2, 215, 418, [
    [168,217,279],[171,205,291],[175,188,308],[181,174,321],[188,165,330],
    [199,157,338],[210,152,343],[223,150,346],[243,149,347],[400,149,347],
    [412,150,346],[426,153,343],[438,159,337],[445,165,331],[450,179,317],[452,215,281]
  ]],
  pebble: [.65, 2, 230, 405, [
    [168,217,279],[173,211,285],[179,205,294],[186,197,311],[194,187,338],
    [202,176,364],[210,164,384],[221,148,401],[236,125,416],[256,96,429],
    [275,78,434],[292,62,436],[309,54,435],[325,50,432],[338,50,428],
    [351,53,423],[368,60,414],[383,69,403],[400,83,389],[415,97,374],
    [431,114,357],[441,128,342],[447,151,326],[450,188,304],[451,226,266]
  ]],
  prism: [.54, 6, 214, 396, [
    [168,217,279],[170,174,324],[172,170,328],[232,111,386],
    [237,110,387],[363,110,387],[368,112,385],[444,171,324],[450,176,319]
  ]],
  sphere: [.92, 2, 225, 434, [
    [168,217,279],[175,203,292],[184,184,311],[198,164,332],[215,147,349],
    [237,132,364],[260,122,373],[284,116,379],[303,114,380],[321,115,379],
    [342,119,375],[362,126,368],[383,137,358],[400,151,344],
    [415,166,330],[431,186,310],[442,198,298],[448,207,289],[450,218,278]
  ]]
};
const collar = [[57.6,238,258],[58.5,224,272],[60,218,278],[62,215,281],[157,215,281],[159,216,280],[169,216,280]];

// Orthographic studio camera. A superellipse gives broad planes and rounded
// edges on the square and prism. The label uses object coordinates, so the
// lettering follows the surface through the turn and never mirrors on the back.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 info;
layout(location=2) in vec2 normal;
uniform vec2 rot;
uniform vec2 profile;
uniform float scale;
out vec3 local;
out vec3 projection;
out vec3 surface;
void main(){
  float c=rot.x, s=rot.y;
  vec2 p=vec2(c*pos.x+s*pos.z,c*pos.z-s*pos.x);
  float cap=info.z;
  float support=mix(pow(pow(abs(c),profile.y)+pow(abs(s)*profile.x,profile.y),1./profile.y),1.,cap);
  float screenMid=info.x*c;
  float r=max(0.1,info.y*support);
  float side=(p.x-screenMid)/r;
  local=pos;
  projection=vec3(248.+info.x+info.y*side,side,cap);
  surface=vec3(c*normal.x+s*normal.y,c*normal.y-s*normal.x,info.y);
  vec2 pt=vec2(250.+p.x*scale,450.+(pos.y-450.)*scale);
  gl_Position=vec4(pt.x/250.-1.,1.-pt.y/250.,-p.y*.004,1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 local;
in vec3 projection;
in vec3 surface;
out vec4 outColor;
uniform sampler2D glass, photograph, label;
uniform vec2 rot, liquid;
uniform vec4 tint;
uniform int model;
float ridge(float v, float width) {return exp(-v*v/(width*width));}
void main(){
  float side=clamp(projection.y,-1.,1.);
  float y=local.y;
  float cap=projection.z;
  vec2 uv=vec2(projection.x,y)/500.;
  if(cap>.5){
    // The turned metal and porcelain caps are cylindrical. Their light
    // stays fixed relative to the studio, while fine grain follows the turn.
    vec3 metal=texture(photograph,uv).rgb;
    float grain=sin(local.x*7.1+sin(y*1.8))*rot.y;
    outColor=vec4(metal+grain*.004,1.);
    return;
  }
  if(model==3) uv.y+=.021*(1.-smoothstep(168.,234.,y));
  vec2 n=normalize(surface.xy);
  float x=abs(side);
  float a=abs(rot.y);
  float width=max(surface.z,1.);
  float theta=atan(local.x,local.z);
  vec2 bent=uv;
  // Refraction through the liquid and tiny changes in the fluted surface.
  float lens=1.-smoothstep(.42,.98,x);
  float fill=smoothstep(liquid.x-3.,liquid.x+3.,y)*(1.-smoothstep(liquid.y-6.,liquid.y+3.,y));
  bent.x+=rot.y*.019*lens*smoothstep(172.,258.,y);
  if(model==0) bent.x+=.0038*sin(theta*36.)*a*(1.-x);
  if(model==5) bent+=.0035*vec2(sin(theta*24.+y*.15),cos(theta*22.-y*.13))*a*(1.-x);
  vec3 col=texture(glass,bent).rgb;
  float luma=dot(col,vec3(.31,.59,.1));
  float thickness=sqrt(max(0.,1.-side*side));
  float glassEdge=(model==4?.54:(model==1?.71:.79));
  float core=1.-smoothstep(glassEdge,.985,x);
  if(model==2) fill=smoothstep(178.,270.,y)*(1.-smoothstep(380.,425.,y));
  float volume=fill*core*(1.-smoothstep(.82,1.,luma));
  // Recolour transmitted light, keeping clear edges and bright reflections.
  vec3 dye=mix(vec3(1.09,1.02,.89),tint.rgb,tint.a);
  vec3 transmission=luma*dye;
  float clarity=(model==5?.57:(model==3?.72:.85));
  col=mix(col,transmission,volume*clarity*mix(.77,1.,thickness));
  float spec=ridge(n.x+.56,.049)+.72*ridge(n.x-.84,.027);
  if(model==1||model==4){
    // Reflections of two soft boxes crossing the bevels.
    float plane=pow(max(0.,dot(normalize(vec2(rot.y,rot.x)),n)),6.);
    float reverse=pow(max(0.,dot(-normalize(vec2(rot.y,rot.x)),n)),6.);
    float edge=1.-max(plane,reverse);
    float skimming=smoothstep(.0,.22,a);
    col*=1.-.21*skimming*edge;
    col+=vec3(.99,.91,.77)*skimming*(spec*.4+.1*edge);
    float corner=4.*edge*(1.-edge);
    col=mix(col,vec3(1.,.94,.82),corner*.52*skimming);
  }else{
    float reflection=.1*spec;
    if(model==3){
      float highlight=ridge(n.x+.58,.12)*ridge(y-265.,50.);
      reflection+=.32*highlight+.16*ridge(n.x-.88,.05)*ridge(y-362.,64.);
    }
    if(model==0) reflection+=.19*pow(max(cos(36.*theta),0.),12.)-.04;
    if(model==5) reflection+=.14*pow(max(sin(theta*20.+y*.16)*cos(theta*11.-y*.086),0.),6.);
    col+=a*reflection*vec3(1.,.96,.88);
  }
  // Lay the paper along the rounded wall using arc length. Foreshorten
  // the lettering and let the bevel pick up the side light as it turns.
  float arc=asin(clamp(local.x/width,-1.,1.));
  float wrap=(model==1||model==4)?local.x:arc*width;
  float vertical=(y-305.5)*(1.+.095*(1.-n.y)) + 2.9*(1.-n.y);
  vec2 paper=vec2(wrap/131.+.5,vertical/51.+.5);
  if(local.z>0. && min(paper.x,paper.y)>-.04 && max(paper.x,paper.y)<1.06){
    vec2 border=min(paper,1.-paper);
    float edge=min(border.x*131.,border.y*51.);
    float mask=smoothstep(-.38,.42,edge);
    vec3 ink=texture(label,clamp(paper,0.,1.)).rgb;
    ink*=.68+.32*clamp(n.y,0.,1.)-.07*n.x;
    ink+=.09*ridge(edge-.7,.45);
    col*=1.-.19*ridge(edge+.3,1.3);
    col=mix(col,ink,mask);
  }
  outColor=vec4(col,1.);
}`;

// Monotone Hermite interpolation keeps curved shoulders smooth without
// rounding off the deliberate corners of the square and cut-glass profiles.
function roundedRings(rows) {
  const tangent=(j,k)=>{
    const prev=rows[j-1], here=rows[j], next=rows[j+1];
    if(!prev || !next)return 0;
    const a=(here[k]-prev[k])/(here[0]-prev[0]);
    const b=(next[k]-here[k])/(next[0]-here[0]);
    return a*b>0?2*a*b/(a+b):0;
  };
  const result=[];
  for(let j=0;j<rows.length-1;j++){
    const start=rows[j], end=rows[j+1], h=end[0]-start[0];
    const steps=Math.max(1,Math.ceil(h/5));
    for(let i=0;i<steps;i++){
      const t=i/steps, s=1-t;
      const coord=k=>s*s*(1+2*t)*start[k]+t*t*(3-2*t)*end[k]+
        h*t*s*(s*tangent(j,k)-t*tangent(j+1,k));
      result.push([start[0]+t*h,coord(1),coord(2)]);
    }
  }
  return result.concat([rows.at(-1)]);
}

function mesh(shape) {
  const [ratio, exponent, top, base, profile] = profiles[shape];
  const points = [], elements = [], segments = 192;
  for (const isCap of [0,1]) {
    const rings = isCap ? collar : exponent>3 ? profile : roundedRings(profile);
    const depth = isCap ? 1 : ratio;
    const power = isCap ? 2 : exponent;
    const first = points.length/8;
    rings.forEach(([height,left,right],j)=>{
      const mid=(left+right)/2-248, radius=(right-left)/2;
      for(let i=0;i<=segments;i++){
        const phi=i*Math.PI*2/segments, sin=Math.sin(phi), cos=Math.cos(phi);
        const r=(Math.abs(sin)**power+Math.abs(cos)**power)**(-1/power);
        const x=r*sin,z=r*cos;
        const nx=Math.sign(x)*Math.abs(x)**(power-1);
        const nz=Math.sign(z)*Math.abs(z)**(power-1)/depth;
        const len=Math.hypot(nx,nz);
        const rz=shape==='pebble'&&!isCap ? Math.max(32,radius*depth) : radius*depth;
        points.push(mid+x*radius,height,z*rz,mid,radius,isCap,nx/len,nz/len);
        if(j>0 && i>0){
          const k=first+j*(segments+1)+i, m=k-segments-1;
          elements.push(m-1,m,k,k,k-1,m-1);
        }
      }
    });
  }
  return {vertices:new Float32Array(points),indices:new Uint16Array(elements), ratio, dual:exponent/(exponent-1), top, base};
}

const pigments = [
  [1.44,.88,.46], [.59,1.11,1.22], [1.14,.99,.70],
  [1.32,.99,1.04], [1.32,1.04,.56], [.84,.52,.36],
  [1.4,.59,.75], [1.05,1.1,.49], [1.13,.64,.27]
];
export function tintFor(mix) {
  const drops=mix.reduce((a,b)=>a+b,0);
  const tone=[0,0,0];
  for(let i=0;i<mix.length;i++) for(let c=0;c<3;c++) tone[c]+=mix[i]*pigments[i][c]/Math.max(1,drops);
  return [...tone,drops ? Math.min(1,.79+.021*drops) : 0];
}

const sources=new Map();
function load(src){
  if(!sources.has(src)){
    const image=new Image();
    image.src=src;
    sources.set(src,image.decode().then(()=>image));
  }
  return sources.get(src);
}

export async function prepare(p) {
  const [background,glass,cap]=await Promise.all([
    load('glass/studio.webp'),load('glass/'+p.shape+'-surface.webp'),load('glass/ribbed-'+p.cap+'.webp')
  ]);
  return {background,glass,cap};
}


// One shared GPU context for the live model, loupe, selectors and bag.
// No animation loop runs while the bottle is at rest.
function createStudio(){
  const buffer=document.createElement('canvas');
  buffer.width=buffer.height=1060;
  const gl=buffer.getContext('webgl2',{alpha:true,antialias:true,depth:true,stencil:false,premultipliedAlpha:true});
  if(!gl) return null;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  const U={};
  for(const name of ['rot','scale','profile','liquid','model','tint','photograph','glass','label']){
    U[name]=gl.getUniformLocation(program,name);
  }
  const meshes=new Map();
  function geometry(shape) {
    if(!meshes.has(shape)){
      const item=mesh(shape);
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,item.vertices,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,item.indices,gl.STATIC_DRAW);
      for(const [i,size,at] of [[0,3,0],[1,3,12],[2,2,24]]){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,size,gl.FLOAT,false,32,at);
      }
      meshes.set(shape,{...item,vao});
    }
    return meshes.get(shape);
  }
  const textures=new WeakMap();
  function useTexture(source,unit,sampler){
    gl.activeTexture(gl.TEXTURE0+unit);
    if(!textures.has(source)){
      const texture=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      gl.generateMipmap(gl.TEXTURE_2D);
      textures.set(source,texture);
    }else gl.bindTexture(gl.TEXTURE_2D,textures.get(source));
    gl.uniform1i(sampler,unit);
  }
  const paper=document.createElement('canvas');
  paper.width=768;paper.height=300;
  const type=paper.getContext('2d');
  let lastLabel='';
  function letter(label, size, source){
    const key=JSON.stringify([label,size,document.fonts.status]);
    if(lastLabel===key)return;
    lastLabel=key;
    const k=source.naturalWidth/500;
    type.drawImage(source,182.5*k,280*k,131*k,51*k,0,0,768,300);
    type.fillStyle='#312310';
    type.textAlign='center';
    type.textBaseline='middle';
    type.font='680 30px Manrope,sans-serif';
    type.fillText('V  E  S  S  E  L',384,52);
    type.font='425 94px "Fraunces Variable",Georgia,serif';
    const width=type.measureText(label).width;
    if(width>666)type.font='425 '+Math.floor(94*666/width)+'px "Fraunces Variable",Georgia,serif';
    type.fillText(label,384,154,666);
    type.font='530 31px Manrope,sans-serif';
    type.fillText(size+' ml',384,248);
    gl.deleteTexture(textures.get(paper) || null);
    textures.delete(paper);
  }
  const caustics=new WeakMap();
  function lightFrom(source,footprint) {
    if(caustics.has(source))return caustics.get(source);
    const light=document.createElement('canvas');
    light.width=624;light.height=174;
    const ctx=light.getContext('2d');
    const k=source.naturalWidth/500, from=250+footprint;
    ctx.drawImage(source,from*k,423*k,(500-from)*k,76*k,0,0,624,174);
    ctx.globalCompositeOperation='destination-in';
    ctx.scale(312,87);
    const soft=ctx.createRadialGradient(1,1,0,1,1,1);
    soft.addColorStop(0,'#000');
    soft.addColorStop(.5,'#000c');
    soft.addColorStop(1,'#0000');
    ctx.fillStyle=soft;
    ctx.fillRect(0,0,2,2);
    caustics.set(source,light);
    return light;
  }
  return function render(target,p,label,images,angle,tint){
    const shape=p.shape;
    const size=target.width;
    const item=geometry(shape);
    const s=p.size===100?1.075:p.size===30?.905:1;
    const c=Math.cos(angle),sn=Math.sin(angle);
    gl.viewport(0,0,size,size);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0,0,size,size);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(item.vao);
    letter(label,p.size,images.cap);
    useTexture(images.glass,0,U.glass);
    useTexture(images.cap,1,U.photograph);
    useTexture(paper,2,U.label);
    gl.uniform1i(U.model,Object.keys(profiles).indexOf(shape));
    gl.uniform2f(U.rot,c,sn);
    gl.uniform2f(U.profile,item.ratio,item.dual);
    gl.uniform2f(U.liquid,item.top,item.base);
    gl.uniform1f(U.scale,s);
    gl.uniform4fv(U.tint,tint);
    gl.drawElements(gl.TRIANGLES,item.indices.length,gl.UNSIGNED_SHORT,0);
    // The ground plane stays fixed when changing bottle size. Draw contact
    // shadows at the projected footprint, and the light transmitted to its right.
    const ctx=target.getContext('2d');
    ctx.drawImage(images.background,0,0,size,size);
    ctx.save();
    ctx.scale(size/500,size/500);
    ctx.translate(250,450);
    const footprint={ribbed:71,square:119,prism:82,sphere:62,pebble:128,frost:92}[shape];
    const w=footprint*s*(Math.abs(c)**item.dual+Math.abs(sn*item.ratio)**item.dual)**(1/item.dual);
    ctx.save();
    ctx.transform(1,-.078,0,1,0,0);
    const spill=ctx.createRadialGradient(120,0,0,120,0,255);
    spill.addColorStop(0,'rgba(81,42,21,.39)');
    spill.addColorStop(1,'rgba(90,42,17,0)');
    ctx.scale(1,.112);
    ctx.fillStyle=spill;
    ctx.fillRect(-120,-250,410,530);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha=.94;
    ctx.drawImage(lightFrom(images.glass,footprint),w*.46,-29,310-w*.46,75);
    ctx.restore();
    ctx.scale(w,10*s);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1.3);
    shadow.addColorStop(0,'rgba(45,21,7,.95)');
    shadow.addColorStop(.62,'rgba(60,31,11,.56)');
    shadow.addColorStop(1,'rgba(81,48,21,0)');
    ctx.fillStyle=shadow;
    ctx.fillRect(-1.4,-1.4,2.8,2.8);
    ctx.restore();
    ctx.drawImage(buffer,0,buffer.height-size,size,size,0,0,size,size);
  };
}

let studio;
export function paint(target,p,label,images,angle,tint) {
  if(studio===undefined)studio=createStudio();
  if(!studio)return false;
  studio(target,p,label,images,angle,tint);
  return true;
}
