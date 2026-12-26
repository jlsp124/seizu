varying vec4 look;
uniform float visibleAmount;
varying float activation;
void main(){
  vec2 p = (gl_PointCoord-.5)*look.x;
  float r = length(p);
  float radius = look.y;
  float hot = 1.-smoothstep(radius-.65,radius+.6,r);
  float halo = .62*exp(-r/(radius*1.21))+.143*exp(-r/(radius*3.29));
  float spike = exp(-min(abs(p.x),abs(p.y))*2.9-r/(radius*3.4));
  float energy = hot+.84*halo+spike*.45;
  vec3 c=vec3(.84,.91,.965);
  if (look.w==1.) c=vec3(.56,.78,1.);
  if (look.w==2.) {
    c=mix(vec3(.36,1.,.74),vec3(.64,.96,.88),activation);
    energy+=exp(-r*.144)*1.4*(1.-activation);
  }
  if (look.w==3.) {
    float diamond = abs(p.x)+abs(p.y);
    energy=.6*(1.-smoothstep(.15,1.3,abs(diamond-5.)))+.32*halo;
  }
  if (look.w==1.) {
    energy+=.9*(1.-smoothstep(.1,.95,abs(r-13.)));
    energy+=.16*exp(-r*.038);
  }
  if (look.w==2.) {
    float pulse = (1.-activation)*(1.-smoothstep(.12,1.65,abs(r-3.-sqrt(activation)*27.)));
    energy=energy*smoothstep(0.,.10,activation)+pulse;
  }
  gl_FragColor=vec4((c*energy + .25*hot)*look.z*visibleAmount*(1.-smoothstep(.31,.5,r/look.x)),1.);
}
