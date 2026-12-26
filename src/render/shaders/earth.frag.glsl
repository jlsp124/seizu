precision highp float;
uniform sampler2D surface;

uniform sampler2D night;
uniform vec2 rotation;
uniform vec2 layers;
uniform float noiseAmount;
uniform float clock;
uniform float radius;
uniform float density;
uniform float detail;
uniform float newBlock;
uniform float horizon;
varying vec2 disk;

vec2 mapPoint(vec3 n){
  float c = cos(rotation.y), s = sin(rotation.y);
  n.yz = mat2(c,-s,s,c) * n.yz;
  return vec2(0.5 + (atan(n.x,n.z)+rotation.x)/6.2831853, 0.5 + asin(clamp(n.y,-1.,1.))/3.14159265);
}
// Explicit, periodic derivatives avoid an unwanted low mip across longitude 180°.
vec4 globe(sampler2D tex, vec2 uv){
  vec2 x = dFdx(uv), y = dFdy(uv);
  x.x -= floor(x.x+0.5);
  y.x -= floor(y.x+0.5);
  return textureGrad(tex,uv,x * detail,y * detail);
}
float grain(vec2 p){
  return fract(52.982*fract(dot(p,vec2(0.06711056,0.00583715)) + clock * .03))-.5;
}
void main(){
  float r = length(disk);
  float px = 1./(radius*density);
  vec3 sun = normalize(mix(vec3(-.77,.64,.53),vec3(-.61,.62,-.60),horizon));
  float sunlit = smoothstep(-.5,.84,dot(disk,sun.xy));
  vec3 air = vec3(.48,.75,.99)+newBlock*vec3(.52,.42,.34);
  float d = max(0.,r-1.);
  float glow = .51*exp(-d*108.) + .11*exp(-d*27.) + .03*exp(-d*14.);
  vec3 outer = air * glow * (.14+.86*sunlit);
  float dawn=exp(-36.*(disk.x+.28)*(disk.x+.28))*horizon;
  outer+=horizon*vec3(.13,.32,.47)*exp(-d*33.)*.32+vec3(.55,.78,.96)*dawn*exp(-d*57.)*.48;
  if (r > 1.+px) {
    gl_FragColor = vec4(outer, clamp(glow,0.,1.));
    return;
  }
  vec3 n = normalize(vec3(disk,sqrt(max(0.,1.-r*r))));
  vec2 uv = mapPoint(n);
  vec3 albedo = globe(surface,uv).rgb;
  // Grade the original relief into cool slate, sage and deep ocean.
  float water = smoothstep(.002,.065,albedo.b-max(albedo.r,albedo.g));
  float luma = dot(albedo,vec3(.23,.67,.10));
  float day = dot(sun,n);
  float visibility = smoothstep(-.20,.21,day);
  float light = pow(max(0.,day+.14),.75)*smoothstep(-.25,.19,day);
  float land = pow(clamp(luma*1.06+.08,0.,1.),1.50);
  float ice = smoothstep(.63,.94,luma);
  float arid = smoothstep(.02,.24,albedo.r-albedo.b);
  vec3 landTone = mix(vec3(.30,.60,.49),vec3(.67,.72,.62),arid);
  landTone = mix(landTone,vec3(.80,.89,.97),ice);
  vec3 ocean = vec3(.006,.026,.060) + vec3(.03,.21,.34)*luma;
  vec3 color = mix(land*landTone,ocean,water)*(.072+light*1.02);
  float spec = pow(max(0.,dot(n,normalize(sun+vec3(0,0,1)))),54.);
  color += vec3(.54,.82,1.)*water*spec*.145*layers.y*(.86+luma);
  float emission = pow(globe(night,uv).r,1.35)*layers.x;
  color += vec3(.69,.84,.98)*.52*emission*(1.-visibility);
  float rim = pow(1.-n.z,3.8);
  color += air * (.18*rim + .9*pow(1.-n.z,15.)) * (.04+.96*sunlit);
  color += vec3(.013,.018,.022)*visibility*pow(1.-n.z,1.8);
  color = pow(1.-exp(-color*1.39),vec3(.495));
  color += air * pow(1.-n.z,24.) * (.035+.23*sunlit);
  color += grain(gl_FragCoord.xy)*noiseAmount*.022*smoothstep(.008,.18,color.g);
  color+=horizon*vec3(.49,.72,.93)*(dawn*.67+.12)*pow(1.-n.z,7.);
  color=mix(color,color*vec3(.57,.67,.74),horizon*smoothstep(.025,.24,1.-r));
  float edge = smoothstep(-px*.65,px*.65,1.-r);
  gl_FragColor = vec4(mix(outer,color,edge),mix(min(glow,1.),1.,edge));
}
