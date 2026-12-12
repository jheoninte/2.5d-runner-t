export const portalVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const flowShape = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
  }
  float ellipse(vec2 p, float a, float clock) {
    float movingEdge = sin(a * 7. + clock * 2.2) * .017 + sin(a * 13. - clock * 3.1) * .012;
    return length(p) + movingEdge;
  }
  float gaussian(float d) { return exp(-d * d); }`;

export const irisFragment = `
  varying vec2 vUv;
  uniform vec3 tint;
  uniform float clock, ready, surge, pair, swirlRate;
  ${flowShape}
  void main() {
    vec2 p = (vUv - .5) * vec2(2.5, 2.23);
    float a = atan(p.y, p.x + .00001);
    float r = ellipse(p, a, clock);
    float aperture = 1. - smoothstep(.998, 1.035, r);
    float dot1 = gaussian(length((p - vec2(-.14 * pair, -1.065)) * vec2(23., 34.)));
    float dot2 = pair * gaussian(length((p - vec2(.14, -1.065)) * vec2(23., 34.)));
    float alpha = max(aperture, max(dot1, dot2));
    if (alpha < .008) discard;

    float mist = noise(p * 4.8 - vec2(.25, .14) * clock);
    float threads = noise(p * 10. + mist * 2.);
    float slip = clock * swirlRate;
    float turn = a * 2. - 6.3 * r + mist * 2.2 + slip;
    float spiral = pow(.5 + .5 * cos(turn), 7.) * smoothstep(.10, .75, r);
    float fine = pow(.5 + .5 * cos(turn * 2. - threads * 2.), 13.);
    float well = smoothstep(.20, .96, r);
    float lip = gaussian((r - .956) * 37.);
    float wave = .5 + .5 * sin(a * 3. + slip * 1.8);
    float crest = .41 + .59 * pow(wave, 1.8);
    vec3 ink = mix(vec3(.010, .017, .044), vec3(.043, .014, .051), pair);
    vec3 deep = tint * (.04 + .09 * well + .085 * threads * well);
    vec3 current = tint * well * (spiral * .28 + fine * .07);
    vec3 hot = mix(tint, vec3(.82, .97, 1.), .53 + wave * .21) * lip * crest;
    vec3 color = ink + (deep + current + hot * (1.60 + surge * .45)) * mix(.58, 1., ready);
    color = mix(color, tint * 1.1, max(dot1, dot2));
    gl_FragColor = vec4(color, alpha);
  }`;

export const fieldFragment = `
  varying vec2 vUv;
  uniform vec3 tint;
  uniform vec2 fieldSize, aperture;
  uniform float center, clock, beam, surge, ready;
  ${flowShape}
  void main() {
    vec2 p = vec2(vUv.x - .5, vUv.y) * fieldSize;
    vec2 q = (p - vec2(0., center)) / aperture;
    float a = atan(q.y, q.x + .00001);
    float r = ellipse(q, a, clock);
    float glow = exp(-abs(r - .98) * 5.6) * .42;
    float wind = noise(vec2(a * 4.6, r * 6.) + vec2(clock * 1.2, -clock * 1.1));
    float flame = pow(wind, 4.) * exp(-abs(r - 1.) * 15.) * .66;
    float sparks = pow(.5 + .5 * cos(a * 9. - clock * 3.1 + wind), 12.) * gaussian((r - 1.08) * 24.);
    float column = gaussian(p.x * 4.8) * smoothstep(.06, .30, p.y) * (1. - smoothstep(.96, 2.29, p.y));
    float foot = gaussian(p.x * 2.20) * gaussian((p.y - .115) * 12.);
    float alpha = (glow + flame + sparks * .18) * (.60 + .40 * ready)
                + foot * (.39 + surge * .25) + column * beam;
    alpha *= 1. - smoothstep(.88, 1., abs(vUv.x * 2. - 1.));
    gl_FragColor = vec4(tint * (1. + .36 * flame), alpha);
  }`;

export const transitFragment = `
  varying vec2 vUv;
  uniform vec3 tint;
  uniform vec2 fieldSize, aperture;
  uniform float center, progress, surge, direction;
  ${flowShape}
  void main() {
    vec2 p = vec2(vUv.x - .5, vUv.y) * fieldSize;
    vec2 q = (p - vec2(0., center)) / aperture;
    float a = atan(q.y, q.x + .00001);
    float r = length(q);
    float outward = step(0., direction);
    float front = mix(1.24 - progress * .87, .66 + progress * .91, outward);
    float wave = gaussian((r - front) * 23.) * (.46 + .54 * cos(a * 1.5 + direction * progress * 3.) * cos(a * 1.5 + direction * progress * 3.));
    float echo = gaussian((r - front + .13 * direction) * 26.) * .38;
    float rise = mix(1.45 - progress * 1.24, .17 + progress * 1.55, outward);
    float trail = gaussian((p.y - rise) * 1.6);
    float taper = smoothstep(.05, .21, p.y) * (1. - smoothstep(1.82, 2.4, p.y));
    float streak = gaussian(p.x * 13.) + gaussian((abs(p.x) - .19) * 40.) * .34;
    float edge = (1. - smoothstep(.80, 1., abs(vUv.x * 2. - 1.))) * (1. - smoothstep(.91, 1., vUv.y));
    float power = (wave * .82 + echo + streak * trail * taper * .55) * surge * edge;
    gl_FragColor = vec4(mix(tint, vec3(.77, .96, 1.), .65) * 1.6, min(power, .8));
  }`;

export const moteVertex = `
  attribute vec3 seed;
  uniform float clock, age, surge, direction, ambient;
  varying float vOpacity, vHeat;
  void main() {
    float transit = step(0., age);
    float idleTime = fract(seed.x + clock * (.19 + seed.y * .19));
    float burstTime = clamp(age * (1.31 + seed.y * .32) + .12 - seed.x * .19, 0., 1.);
    float time = mix(idleTime, burstTime, transit);
    float rising = mix(time, 1. - time, transit * step(direction, -.5));
    float turn = seed.z * 6.2831853 + time * (3.6 + seed.y * 1.7);
    float radius = mix(.27 + .42 * seed.y, .14 + rising * (.42 + seed.y * .36), transit);
    vec3 p = vec3(cos(turn) * radius, .14 + rising * mix(1.54, 1.94, transit), 0.);
    float envelope = smoothstep(0., .11, time) * (1. - smoothstep(.60, 1., time));
    vOpacity = envelope * mix(.65 * ambient, .62 + surge * .45, transit);
    vHeat = seed.y;
    gl_PointSize = (1.6 + seed.y * 2.95 + transit) * mix(.64, 1., envelope);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }`;

export const moteFragment = `
  uniform vec3 tint;
  varying float vOpacity, vHeat;
  void main() {
    vec2 p = (gl_PointCoord * 2. - 1.) * vec2(1.35, .80);
    float r = dot(p, p);
    float shape = exp(-r * 3.) * (1. - smoothstep(.45, 1., r));
    gl_FragColor = vec4(mix(tint, vec3(.82, .97, 1.), vHeat), shape * vOpacity);
  }`;
