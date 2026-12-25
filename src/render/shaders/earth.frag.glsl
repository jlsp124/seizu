precision highp float;
uniform sampler2D surface;
uniform sampler2D cloudMap;
uniform sampler2D night;
uniform vec2 rotation;
uniform vec3 layers;
uniform float noiseAmount;
uniform float clock;
uniform float radius;
uniform float density;
uniform float detail;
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
  vec3 sun = normalize(vec3(-.87,.58,.38));
  float horizon = smoothstep(-.5,.84,dot(disk,sun.xy));
  vec3 air = vec3(.75,.855,.95);
  float d = max(0.,r-1.);
  float glow = .51*exp(-d*108.) + .11*exp(-d*27.) + .03*exp(-d*14.);
  vec3 outer = air * glow * (.14+.86*horizon);
  if (r > 1.+px) {
    gl_FragColor = vec4(outer, clamp(glow,0.,1.));
    return;
  }
  vec3 n = normalize(vec3(disk,sqrt(max(0.,1.-r*r))));
  vec2 uv = mapPoint(n);
  vec3 albedo = globe(surface,uv).rgb;
  float water = smoothstep(.003,.078,albedo.b-max(albedo.r,albedo.g));
  float luma = dot(albedo,vec3(.23,.67,.10));
  float land = pow(clamp(luma*1.10+.045,0.,1.),1.65);
  float ocean = .008 + .13*luma;
  float day = dot(sun,n);
  float light = pow(max(0.,day+.05),.82)*smoothstep(-.085,.13,day);
  vec2 cuv = mapPoint(normalize(vec3(disk,sqrt(max(0.,1.004-r*r)))));
  float cloud = globe(cloudMap,cuv).r*layers.x;
  float shadow = globe(cloudMap,cuv+vec2(-.00066,.00081)).r*layers.x;
  float cloudDensity = smoothstep(.025,1.,pow(cloud,.82));
  float visibility = smoothstep(-.18,.19,day);
  float spec = pow(max(0.,dot(n,normalize(sun+vec3(0,0,1)))),41.);
  float base = mix(land,ocean,water)*(.009+light*1.25);
  base += water*spec*.22*layers.z*(.86+luma);
  base *= 1.-.64*shadow;
  float clouds = (.012+light*1.36) * (.6+.45*cloud);
  float radiance = mix(base,clouds,cloudDensity*.95);
  float emission = pow(globe(night,uv).r,1.35) * layers.y;
  radiance += 1.28*emission*(1.-visibility)*(1.-cloudDensity*.6);
  vec3 tone = vec3(.955,.99,1.035);
  vec3 color = radiance*tone;
  float rim = pow(1.-n.z,3.8);
  color += air * (.18*rim + .9*pow(1.-n.z,15.)) * (.04+.96*horizon);
  color += vec3(.013,.018,.022)*visibility*pow(1.-n.z,1.8);
  color = pow(1.-exp(-color*1.39),vec3(.495));
  color += air * pow(1.-n.z,24.) * (.035+.23*horizon);
  color += grain(gl_FragCoord.xy)*noiseAmount*.022*smoothstep(.008,.18,color.g);
  float edge = smoothstep(-px*.65,px*.65,1.-r);
  gl_FragColor = vec4(mix(outer,color,edge),mix(min(glow,1.),1.,edge));
}
