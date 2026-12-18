// Real-time glass. An analytic intersection with five half-spaces is cheaper
// than marching a signed distance field. Trace internal reflections by colour.
const vertex = `#version 300 es
void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(p,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
out vec4 pixel;
uniform vec3 screen;
uniform mat3 model;
uniform vec4 ray;
uniform vec3 motion;
uniform vec3 spectrum[7];
const vec4 planes[5]=vec4[5](
 vec4(0.,0.,1.,.51), vec4(0.,0.,-1.,.51),
 vec4(.8658,-.50056,0.,.5306), vec4(-.8658,-.50056,0.,.5306),
 vec4(0.,1.,0.,.67));
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float band(float x,float w){return exp(-min(28.,sq(x/w)));}

bool bounds(vec3 o,vec3 d,out float nearT,out float farT,out vec3 a,out vec3 b){
  nearT=-1e4;farT=1e4;
  a=b=vec3(0.);
  for(int i=0;i<5;i++){
    vec3 n=planes[i].xyz;
    float k=dot(n,d);
    float t=(planes[i].w-dot(n,o))/(k+1e-8);
    if(k<0.&&t>nearT){nearT=t;a=n;}
    if(k>=0.&&t<farT){farT=t;b=n;}
  }
  return nearT<farT && farT>0.;
}
// Round each join by varying its normal within the last 1.8% of a unit.
vec3 polish(vec3 pos,vec3 n,out float edge){
  vec3 bevel=n;
  edge=1.;
  for(int i=0;i<5;i++){
    vec3 other=planes[i].xyz;
    if(dot(other,n)>.99)continue;
    float dist=max(planes[i].w-dot(other,pos),0.);
    edge=min(edge,dist);
    bevel+=other*(1.-smoothstep(.0,.019,dist));
  }
  return normalize(bevel);
}
vec3 studio(vec3 d,vec3 p){
  vec3 s=normalize(model*(d+.43*p));
  float u=s.x-.33*s.y+.2*s.z;
  float v=s.y+.28*s.x;
  vec3 light=vec3(.096,.164,.58);
  light+=vec3(.045,.12,.32)*band(v+.32,.37);
  light+=vec3(.15,.19,.38)*band(u-.48,.27);
  light+=vec3(.52,.46,.9)*band(u+.69,.12);
  light+=vec3(1.85,2.55,3.)*band(u+.56,.025);
  light+=vec3(.52,.82,1.)*band(u+.49,.01);
  light+=vec3(.8,.78,1.15)*band(v-.64,.10);
  light+=vec3(1.65,1.9,2.5)*band(v-.52,.022);
  light+=vec3(.89,.54,.27)*band(v+.65,.035);
  light+=vec3(.48,.15,.05)*band(v+.67,.095);
  light+=vec3(.48,.92,1.3)*band(u-.8,.06);
  return light;
}
vec3 trace(vec3 p,vec3 d,vec3 n,float ri){
  vec3 r=refract(d,n,1./ri);
  if(dot(r,r)<.1)return vec3(0.);
  vec3 sum=vec3(0.),energy=vec3(1.);
  for(int i=0;i<3;i++){
    vec3 entry,leave; float t,exitT;
    if(!bounds(p,r,t,exitT,entry,leave))break;
    p+=r*exitT;
    float edge;
    vec3 normal=-polish(p,leave,edge);
    vec3 outDir=refract(r,normal,ri);
    float f=.045+.955*pow(1.-sat(-dot(normal,r)),5.);
    if(dot(outDir,outDir)<.1)f=1.;
    energy*=exp(-exitT*vec3(.27,.18,.065));
    sum+=energy*(.29*band(edge,.006)+.09*band(edge,.023))*vec3(.75,.9,1.);
    if(f<.999)sum+=energy*(1.-f)*studio(outDir,p);
    r=reflect(r,normal);
    energy*=f*.84;
    p+=r*.0002;
    if(energy.b<.021)break;
  }
  return sum+energy*studio(r,p)*.6;
}
void main(){
  vec2 pos=(vec2(gl_FragCoord.x,screen.y-gl_FragCoord.y)-screen.xy*vec2(.5,.55))/screen.z;
  pos.y-=motion.y;
  float aa=.76/screen.z;
  mat3 inv=transpose(model);
  vec3 o=inv*vec3(0.,0.,5.7);
  vec3 d=inv*normalize(vec3(pos,-5.7));
  vec3 n,f;float t,k;
  vec3 col=vec3(0.);
  float alpha=0.;
  if(bounds(o,d,t,k,n,f)){
    float edge;
    vec3 p=o+d*t;
    n=polish(p,n,edge);
    float fr=.05+.95*pow(1.-sat(-dot(n,d)),4.);
    vec3 glass=vec3(trace(p,d,n,1.483).r,trace(p,d,n,1.505).g,trace(p,d,n,1.535).b);
    vec3 refl=studio(reflect(d,n),p);
    // Sky transmitted through the wedge, plus two broad softbox reflections.
    vec3 normal=model*n;
    float sky=sat(.46-pos.y*.48-normal.x*.24);
    vec3 light=mix(vec3(.07,.092,.55),vec3(.47,.68,1.38),sky);
    col=light+.54*mix(glass,refl,fr)+.06*refl;
    col+=vec3(.42,.54,.7)*band(pos.y+.44*pos.x+.62+.18*normal.x,.19);
    col+=vec3(.27,.18,.32)*band(pos.y-.12*pos.x-.53,.075);
    col+=vec3(.22,.42,.75)*band(edge,.022);
    col+=vec3(1.,1.1,1.23)*band(edge,.003+aa);
    col+=vec3(.28,.38,.56)*band(edge-.018,.0013+aa);
    col=pow(1.-exp(-col*1.22),vec3(.76));
    alpha=.72+.28*max(fr,band(edge,.042));
  }
  vec2 a=pos-ray.xy,b=pos-ray.zw;
  float dx=ray.z-ray.x;
  vec3 glow=vec3(0.);
  if(a.x<0.){
    float h=a.y-a.x*(-.128-.048*motion.z);
    glow+=vec3(.77,.88,1.)*(1.38*band(h,.0025+aa)+.25*band(h,.012)+.14*band(h,.052))*smoothstep(-1.12,-.18,a.x);
  }else if(b.x<0.){
    float u=a.x/dx;
    float h=a.y-u*(ray.w-ray.y);
    float spread=.006+u*.036;
    glow+=vec3(.33,.43,.62)*band(h,spread);
    glow+=vec3(.52,.68,.97)*(.23*band(h,.07)+.35*band(h,.006));
  }else{
    // Separate the original seven rays with space between their bright cores.
    float spread=.102+.007*sin(motion.x*.73)+.02*motion.z;
    float h=b.y-b.x*(.028+.10*motion.z);
    for(int i=0;i<7;i++){
      float offset=h-b.x*(float(i)-3.)*spread;
      float core=band(offset,.005+aa+.004*b.x);
      float halo=band(offset,.015+.04*b.x);
      glow+=spectrum[i]*(core*.94+halo*.19);
    }
    glow+=vec3(.37,.43,.55)*band(h,.032)*exp(-b.x*8.);
  }
  float dist=min(length(a),length(b));
  glow+=vec3(.38,.63,1.)*(.18*band(dist,.155)+.43*band(dist,.043));
  glow+=vec3(1.,.97,.84)*1.2*band(dist,.012);
  glow+=vec3(.42,.45,.54)*(band(b.y+b.x*.23,.002+aa)*band(b.x,.19)+band(b.x-b.y*.23,.002+aa)*band(b.y,.097));
  float intensity=max(glow.r,max(glow.g,glow.b));
  alpha=max(alpha,sat(intensity));
  pixel=vec4(min(vec3(alpha),col*alpha+glow),alpha);
}`;
export function createGlass(canvas, spectrum) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    preserveDrawingBuffer: true,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.uniform3fv(
    gl.getUniformLocation(program, 'spectrum[0]'),
    spectrum.flatMap((hex) =>
      hex
        .slice(1)
        .match(/../g)
        .map((n) => parseInt(n, 16) / 255),
    ),
  );
  const [screen, ray, motion, model] = ['screen', 'ray', 'motion', 'model'].map((k) =>
    gl.getUniformLocation(program, k),
  );
  return (scale, p, q, project, time, my) => {
    const { width, height } = canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform3f(screen, width, height, scale);
    gl.uniform4f(ray, p[0], p[1], q[0], q[1]);
    gl.uniform3f(motion, time, 0.04 * Math.sin(time * 0.75), my);
    const matrix = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ].flatMap((axis) => {
      const [x, y, z] = project(axis);
      return [x * (1 - z / 5.7), y * (1 - z / 5.7), z];
    });
    gl.uniformMatrix3fv(model, false, matrix);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
