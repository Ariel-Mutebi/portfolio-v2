uniform vec3 uColor;
uniform float uOpacity;
uniform float uSpeed;
uniform float uTime;

varying float vSide;
varying float vDistance;
varying float vProgress;
varying float vSeed;

void main() {
  float phase = fract(vDistance * 0.8 - uTime * uSpeed + vSeed);
  float pulse = smoothstep(0.0, 0.7, phase) * (1.0 - smoothstep(0.92, 1.0, phase));

  float edge = 1.0 - smoothstep(0.4, 1.0, abs(vSide));
  float ends = smoothstep(0.0, 0.12, vProgress) * (1.0 - smoothstep(0.82, 1.0, vProgress));
  float alpha = (0.12 + 0.88 * pulse) * edge * ends * uOpacity;

  gl_FragColor = vec4(uColor, alpha);

  #include <colorspace_fragment>
}
