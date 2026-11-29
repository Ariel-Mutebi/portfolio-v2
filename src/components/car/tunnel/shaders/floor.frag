uniform vec3 uGridColor;
uniform float uTintStrength;
uniform float uLineStrength;
uniform vec3 uShadowColor;
uniform sampler2D uShadowMap;
uniform vec2 uShadowArea;
uniform float uContactStrength;
uniform float uAmbientStrength;

varying vec2 vPoint;

void main() {
  vec2 cell = vPoint * 2.0;
  vec2 distanceToLine = abs(fract(cell - 0.5) - 0.5) / fwidth(cell);
  float line = 1.0 - min(min(distanceToLine.x, distanceToLine.y), 1.0);

  float fade = 1.0 - smoothstep(2.0, 4.8, length(vPoint));
  float grid = (uTintStrength + uLineStrength * line) * fade;

  /** The plane's Y axis points along negative Z once it's laid flat */
  vec2 shadowUv = vec2(vPoint.x, -vPoint.y) / uShadowArea + 0.5;
  vec2 layers = texture2D(uShadowMap, shadowUv).rg;
  vec2 inside = step(vec2(0.0), shadowUv) * step(shadowUv, vec2(1.0));

  float shadow = 1.0 -
    (1.0 - layers.r * uContactStrength) * (1.0 - layers.g * uAmbientStrength);
  shadow *= inside.x * inside.y;

  float alpha = shadow + grid * (1.0 - shadow);
  vec3 color = (uShadowColor * shadow + uGridColor * grid * (1.0 - shadow)) / max(alpha, 0.0001);

  gl_FragColor = vec4(color, alpha);

  #include <colorspace_fragment>
}
