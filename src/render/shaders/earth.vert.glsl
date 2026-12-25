uniform vec2 viewport;
uniform vec2 center;
uniform float radius;
varying vec2 disk;
void main(){
  disk = position.xy * 2.45;
  vec2 offset = vec2(center.x, viewport.y - center.y);
  gl_Position = vec4(2. * (offset + disk * radius) / viewport - 1., 0., 1.);
}
