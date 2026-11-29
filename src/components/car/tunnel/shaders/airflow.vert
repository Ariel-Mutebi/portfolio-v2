attribute vec3 aTangent;
attribute float aSide;
attribute float aDistance;
attribute float aProgress;
attribute float aSeed;

uniform float uWidth;
uniform vec2 uResolution;

varying float vSide;
varying float vDistance;
varying float vProgress;
varying float vSeed;

void main() {
  vSide = aSide;
  vDistance = aDistance;
  vProgress = aProgress;
  vSeed = aSeed;

  mat4 transform = projectionMatrix * modelViewMatrix;
  vec4 current = transform * vec4(position, 1.0);
  vec4 ahead = transform * vec4(position + aTangent * 0.01, 1.0);

  /** The line's direction on screen, in pixels */
  vec2 direction = (ahead.xy / ahead.w - current.xy / current.w) * uResolution;
  direction = length(direction) > 0.00001 ? normalize(direction) : vec2(1.0, 0.0);

  /** Moves the two edges apart to give the line its width */
  vec2 normal = vec2(-direction.y, direction.x);
  current.xy += normal * aSide * uWidth / uResolution * current.w;

  gl_Position = current;
}
