const vertex = `
attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec2 aDetail;
uniform float uBlend;
uniform float uClock;
uniform float uAspect;
uniform float uScale;
uniform float uPitch;
uniform float uYaw;
uniform float uCharge;
varying vec2 vDetail;
varying float vDepth;
varying float vCharge;

void main() {
  vec3 p = mix(aFrom, aTo, uBlend);
  p += vec3(
    sin(uClock * .75 + aDetail.x * 17.0 + p.y * 3.0),
    cos(uClock * .9 + aDetail.x * 23.0 + p.x * 3.0),
    sin(uClock * .7 + aDetail.x * 34.0)
  ) * .027;
  float cy = cos(uYaw), sy = sin(uYaw), cp = cos(uPitch), sp = sin(uPitch);
  vec3 yTurn = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
  vec3 view = vec3(yTurn.x, yTurn.y * cp - yTurn.z * sp, yTurn.z * cp + yTurn.y * sp);
  float camera = 4.9 - view.z;
  float zoom = min(uAspect, 1.43) * 2.28 / camera;
  gl_Position = vec4(view.x * zoom / uAspect, view.y * zoom, .2, 1.);
  gl_PointSize = clamp((3.6 + aDetail.y * 7.8) * (4.35 / camera) * uScale, 1.1, 14.);
  vDepth = smoothstep(-2.1, 1.65, view.z);
  vDetail = aDetail;
  vCharge = uCharge * max(0.0, 1.0 - abs(p.x - (1.0 - uCharge) * 5.0 + 2.4));
}`;

const fragment = `
precision mediump float;
varying vec2 vDetail;
varying float vDepth;
varying float vCharge;

void main() {
  float radius = length(gl_PointCoord - vec2(.5)) * 2.;
  float halo = pow(max(0., 1. - radius), 2.35);
  float center = 1. - smoothstep(.05, .38, radius);
  vec3 blue = vec3(.22, .50, .99);
  vec3 aqua = vec3(.32, .96, 1.);
  vec3 pearl = vec3(.90, .76, 1.);
  vec3 tint = mix(mix(blue, aqua, smoothstep(.14, .76, vDetail.x)), pearl, smoothstep(.75, 1., vDetail.x));
  float strength = (.23 + .68 * vDepth + .16 * vDetail.y);
  gl_FragColor = vec4(tint, (halo * .76 + center * .47) * strength + vCharge * center * .24);
}`;

const lineFragment = `
precision mediump float;
varying vec2 vDetail;
varying float vDepth;
varying float vCharge;

void main() {
  vec3 tint = mix(vec3(.31, .46, .99), vec3(.39, .94, 1.), smoothstep(.05, .85, vDetail.x));
  float alpha = .12 + .25 * vDepth + .20 * vCharge;
  gl_FragColor = vec4(tint, alpha);
}`;

const TAU = Math.PI * 2;
const RIBBONS = 9;
const RIBBON_STEPS = 92;
const COUNT = 3500;
const captions = [
  '接入微信群、CRM 与业务表格，把不同来源的信号带进同一条流程。',
  '识别关键字段，把散乱的会话变成有结构的数据。',
  '保留人工审核，将确认后的结果写入业务系统。',
];

function makeGeometry(phase, info) {
  const points = new Float32Array(COUNT * 3);
  for (let index = 0; index < COUNT; index++) {
    const t = index / COUNT;
    const seed = info[index * 2];
    const second = info[index * 2 + 1];
    let x, y, z;
    if (phase === 0) {
      const lane = index % 7 - 3;
      const spread = .66 + .35 * Math.cos(t * Math.PI);
      x = -2 + t * 4;
      y = (lane * .29 * spread + Math.sin(t * TAU + lane * .36) * .34) + (seed - .5) * .17;
      z = Math.cos(t * TAU + lane * .74) * .32 + (second - .5) * .24;
    } else if (phase === 1) {
      const turn = t * TAU * 2.1;
      const orbit = index % 9;
      const theta = turn + orbit * .108;
      const cross = (index % 37) / 37 * TAU;
      const radius = .20 + orbit * .042;
      x = (1.53 + radius * Math.cos(cross)) * Math.cos(theta);
      y = (.88 + radius * Math.cos(cross)) * Math.sin(theta);
      z = radius * Math.sin(cross) + .52 * Math.sin(theta * 1.95);
      x += (seed - .5) * .083;
      y += (second - .5) * .083;
      if (index > COUNT * .84) {
        const band = (index % 13 - 6) * .035;
        const travel = (t - .84) / .16;
        x = -1.42 + travel * 2.84;
        y = -.41 + travel * .82 + band * Math.sin(travel * Math.PI) + (seed - .5) * .088;
        z = Math.sin(travel * TAU) * .37 + (second - .5) * .29;
      }
    } else {
      const lane = index % 5;
      const column = Math.floor(index / 5) % 28;
      const row = Math.floor(index / 140) % 14;
      x = (column - 13.5) * .136 + (seed - .5) * .058;
      y = (lane - 2) * .39 + (second - .5) * .078;
      z = (row - 6.5) * .14 + (seed - .5) * .046;
    }
    if (index < RIBBONS * RIBBON_STEPS) {
      const lane = Math.floor(index / RIBBON_STEPS);
      const step = (index % RIBBON_STEPS) / (RIBBON_STEPS - 1);
      if (phase === 0) {
        const spread = .66 + .35 * Math.cos(step * Math.PI);
        x = -2 + step * 4;
        y = (lane - 4) * .22 * spread + Math.sin(step * TAU + lane * .31) * .34;
        z = Math.cos(step * TAU + lane * .59) * .35;
      } else if (phase === 1) {
        const theta = step * TAU * 1.03;
        const cross = theta * 1.94 + lane / RIBBONS * TAU;
        const radius = .28 + lane * .018;
        x = (1.53 + radius * Math.cos(cross)) * Math.cos(theta);
        y = (.88 + radius * Math.cos(cross)) * Math.sin(theta);
        z = radius * Math.sin(cross) + .52 * Math.sin(theta * 1.95);
      } else {
        x = -1.87 + step * 3.74;
        y = (lane % 5 - 2) * .39 + .025 * Math.cos(step * TAU);
        z = (lane - 4) * .24;
      }
    }
    points.set([x, y, z], index * 3);
  }
  return points;
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

function bindAttribute(gl, program, name, size, data) {
  const buffer = gl.createBuffer();
  const index = gl.getAttribLocation(program, name);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, name === 'aDetail' ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(index);
  gl.vertexAttribPointer(index, size, gl.FLOAT, false, 0, 0);
  return buffer;
}

export function mountSignalStudio(studio, motion) {
  const canvas = studio.querySelector('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return;

  const vertexStage = compile(gl, gl.VERTEX_SHADER, vertex);
  function createProgram(fragmentStage) {
    const program = gl.createProgram();
    gl.attachShader(program, vertexStage);
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentStage));
    ['aFrom', 'aTo', 'aDetail'].forEach((name, index) => gl.bindAttribLocation(program, index, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    return program;
  }
  const pointProgram = createProgram(fragment);
  const lineProgram = createProgram(lineFragment);
  gl.useProgram(pointProgram);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let randomState = 1867;
  const detail = Float32Array.from({ length: COUNT * 2 }, () => {
    randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
    return randomState / 4294967296;
  });
  const geometries = [0, 1, 2].map((phase) => makeGeometry(phase, detail));
  const initial = new Float32Array(geometries[1].length);
  let phase = 1;
  let from = initial;
  let target = geometries[phase];
  let displayed = 0;
  let started = 0;
  let duration = 850;
  let raf = 0;
  let clock = 0;
  let previous = 0;
  let visible = true;
  let paused = false;
  let frameCount = 0;
  let selected = false;
  let lost = false;
  const initialFrameLimit = 4300;
  const fromBuffer = bindAttribute(gl, pointProgram, 'aFrom', 3, from);
  const toBuffer = bindAttribute(gl, pointProgram, 'aTo', 3, target);
  bindAttribute(gl, pointProgram, 'aDetail', 2, detail);
  function identifyUniforms(program) {
    return Object.fromEntries(['Blend', 'Clock', 'Aspect', 'Scale', 'Pitch', 'Yaw', 'Charge']
      .map((name) => [name, gl.getUniformLocation(program, 'u' + name)]));
  }
  const pointUniforms = identifyUniforms(pointProgram);
  const lineUniforms = identifyUniforms(lineProgram);
  const buttons = Array.from(studio.querySelectorAll('[data-scene]'));
  const controls = studio.querySelector('#signal-steps');
  const caption = studio.querySelector('#signal-caption');
  const pause = studio.querySelector('#signal-pause');

  function isStatic() {
    return motion.matches || paused;
  }

  function draw(now) {
    raf = 0;
    if (!visible || lost || document.hidden) return;
    const delta = previous ? Math.min(now - previous, 34) : 0;
    previous = now;
    if (!isStatic()) clock += delta;
    if (!started) started = now;
    const progress = isStatic() ? 1 : Math.min(1, (now - started) / duration);
    displayed = 1 - Math.pow(1 - progress, 3.2);
    const moving = !isStatic() && (clock < initialFrameLimit || progress < 1);
    const pitch = [-.08, .14, -.37][phase];
    const yaw = [.13, -.20, .27][phase];

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    function use(program, uniforms) {
      gl.useProgram(program);
      gl.uniform1f(uniforms.Aspect, canvas.width / canvas.height);
      gl.uniform1f(uniforms.Scale, Math.min(devicePixelRatio, 1.45));
      gl.uniform1f(uniforms.Blend, displayed);
      gl.uniform1f(uniforms.Clock, clock / 1000);
      gl.uniform1f(uniforms.Pitch, pitch);
      gl.uniform1f(uniforms.Yaw, yaw + (isStatic() ? 0 : Math.sin(clock * .00087) * .25));
      gl.uniform1f(uniforms.Charge, selected && !isStatic() ? 1 - progress : 0);
    }
    use(lineProgram, lineUniforms);
    for (let index = 0; index < RIBBONS; index++) {
      gl.drawArrays(gl.LINE_STRIP, index * RIBBON_STEPS, RIBBON_STEPS);
    }
    use(pointProgram, pointUniforms);
    gl.drawArrays(gl.POINTS, RIBBONS * RIBBON_STEPS, COUNT - RIBBONS * RIBBON_STEPS);
    if (progress >= .08 && frameCount === 0) {
      frameCount = 1;
      studio.classList.add('is-rendered');
    }
    if (moving) schedule();
  }

  function schedule() {
    if (!raf && visible && !lost && !document.hidden) raf = requestAnimationFrame(draw);
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    const ratio = Math.min(devicePixelRatio, 1.45);
    const width = Math.max(1, Math.round(clientWidth * ratio));
    const height = Math.max(1, Math.round(clientHeight * ratio));
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    schedule();
  }

  function select(index) {
    if (phase === index) return;
    const snapshot = Float32Array.from(from, (value, offset) => value + (target[offset] - value) * displayed);
    from = snapshot;
    target = geometries[index];
    phase = index;
    selected = true;
    started = 0;
    duration = 900;
    displayed = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, fromBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, from);
    gl.bindBuffer(gl.ARRAY_BUFFER, toBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, target);
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    studio.dataset.phase = String(index);
    caption.textContent = captions[index];
    schedule();
  }

  buttons.forEach((button) => button.addEventListener('click', () => select(Number(button.dataset.scene))));
  controls.hidden = false;
  pause.hidden = motion.matches;
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.setAttribute('aria-pressed', String(paused));
    pause.textContent = paused ? '▶ 继续动效' : 'Ⅱ 暂停动效';
    studio.classList.toggle('is-paused', paused);
    if (!paused) clock = 0;
    schedule();
  });
  motion.addEventListener('change', () => {
    pause.hidden = motion.matches;
    schedule();
  });
  new ResizeObserver(resize).observe(canvas);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      previous = 0;
      if (visible) schedule();
    }).observe(studio);
  }
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    schedule();
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
    studio.classList.remove('is-rendered');
    controls.hidden = true;
    pause.hidden = true;
  });
  resize();
}
