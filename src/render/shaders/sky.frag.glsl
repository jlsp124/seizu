varying vec3 star;
void main(){
  vec2 p = (gl_PointCoord-.5)*star.x;
  float r = length(p);
  float v = exp(-r*r*2.1)+.15*exp(-r*.8);
  if(star.x>8.) v += .28*exp(-min(abs(p.x),abs(p.y))*5.-r*.38)+.07*exp(-r*.32);
  gl_FragColor = vec4(mix(vec3(.84,.92,1.),vec3(1.,.99,.94),star.z)*v*star.y,1.);
}
