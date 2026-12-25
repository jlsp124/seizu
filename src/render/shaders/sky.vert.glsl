attribute vec3 photometry;
uniform float angle;
uniform vec2 viewport;
uniform float density;
uniform float shimmer;
varying vec3 star;
void main() {
  float c = cos(angle), s = sin(angle);
  vec3 p = position;
  p.xz = mat2(c,s,-s,c)*p.xz;
  float f = max(viewport.y,viewport.x*.65);
  gl_Position = vec4(p.xy*f*1.58 / viewport,.0,p.z);
  gl_PointSize = photometry.x*density;
  star = vec3(photometry.x,photometry.y*(1.+.045*sin(shimmer+position.y*168.)),photometry.z);
}
