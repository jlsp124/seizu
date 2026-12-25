attribute vec4 style;
uniform float density;
uniform vec2 viewport;
varying vec4 look;
void main(){
  gl_Position=vec4(position.xy/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  gl_PointSize = style.x*density;
  look=style;
}
