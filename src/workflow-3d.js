import {
  AmbientLight, BoxGeometry, Color, DirectionalLight, EdgesGeometry, Fog,
  GridHelper, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, PointLight, Scene, SphereGeometry,
  WebGLRenderer,
} from 'three';

const INITIAL_YAW = -.49;
const INITIAL_PITCH = .32;
const LAYERS = [
  { height: -.67, color: '#89e6b4', label: 'CRM' },
  { height: 0, color: '#ddff9f', label: 'REVIEW' },
  { height: .67, color: '#50ffbf', label: 'EXTRACT' },
];
const TERMINALS = [-1.52, -.76, 0, .76, 1.52];

function part(parent, geometry, material, x, y, z) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function buildLayer(parent, spec) {
  const layer = new Group();
  layer.name = spec.label;
  layer.position.y = spec.height;
  parent.add(layer);

  const boardGeometry = new BoxGeometry(3.76, .14, 2.22);
  const boardMaterial = new MeshStandardMaterial({
    color: '#153024',
    emissive: spec.color,
    emissiveIntensity: .08,
    metalness: .36,
    roughness: .47,
  });
  const signalMaterial = new MeshBasicMaterial({ color: spec.color });
  const traceMaterial = new MeshBasicMaterial({ color: '#418b64' });
  const edgeMaterial = new LineBasicMaterial({ color: '#529974', transparent: true, opacity: .78 });
  part(layer, boardGeometry, boardMaterial, 0, 0, 0);
  layer.add(new LineSegments(new EdgesGeometry(boardGeometry), edgeMaterial));

  const chipMaterial = new MeshStandardMaterial({
    color: '#234d35',
    roughness: .51,
    metalness: .29,
    emissive: spec.color,
    emissiveIntensity: .12,
  });
  part(layer, new BoxGeometry(1.38, .15, .9), chipMaterial, 0, .13, 0);
  part(layer, new BoxGeometry(.89, .045, .55), signalMaterial, 0, .222, 0);
  const contact = new BoxGeometry(.082, .024, .18);
  const port = new BoxGeometry(.19, .12, .065);
  const trace = new BoxGeometry(.025, .012, .69);
  const solder = new SphereGeometry(.039, 5, 4);

  TERMINALS.forEach((x, index) => {
    for (const direction of [-1, 1]) {
      const end = direction * (.62 + (index % 2) * .066);
      part(layer, trace, traceMaterial, x, .079, end).rotation.y = direction * .22;
      part(layer, contact, signalMaterial, x, .087, direction * .95);
      part(layer, solder, signalMaterial, x, .096, direction * .46);
      part(layer, port, signalMaterial, x, .002, direction * 1.107);
    }
  });

  for (const x of [-1.69, 1.69]) {
    for (const z of [-.93, .93]) {
      part(layer, new SphereGeometry(.081, 8, 5), signalMaterial, x, .07, z);
    }
  }
  return { layer, spec, boardMaterial, chipMaterial, edgeMaterial, signalMaterial };
}

export function mountWorkflowModel(viewport, toolbar, motion) {
  const canvas = document.createElement('canvas');
  const fallback = viewport.querySelector('.model-fallback');
  const phase = toolbar.querySelector('.model-phase');
  const explodeButton = toolbar.querySelector('[data-view=explode]');
  canvas.setAttribute('aria-label', '三层 3D 工作流，可水平拖动，或使用下方按钮旋转');
  canvas.setAttribute('role', 'img');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  viewport.append(canvas);
  toolbar.hidden = false;
  fallback.hidden = true;

  const scene = new Scene();
  scene.fog = new Fog('#0a1610', 7.8, 16);
  const camera = new PerspectiveCamera(40, 1, .1, 36);
  scene.add(new AmbientLight('#c6ead7', 2.45));
  const key = new DirectionalLight('#d8ffe7', 3.8);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new PointLight('#5dffa8', 21, 10);
  rim.position.set(0, .6, 3.9);
  scene.add(rim);

  const model = new Group();
  scene.add(model);
  const grid = new GridHelper(16, 30, '#527f5f', '#284d39');
  grid.position.y = -1.36;
  scene.add(grid);
  const layers = LAYERS.map((spec) => buildLayer(model, spec));
  const beam = new MeshBasicMaterial({ color: '#7dffc0', transparent: true, opacity: .18 });
  const connectorGeometry = new BoxGeometry(.026, 1.38, .026);
  const connectors = [-1.54, 1.54].map((x) => part(model, connectorGeometry, beam, x, 0, .67));
  const pulse = part(model, new SphereGeometry(.071, 12, 10), new MeshBasicMaterial({ color: '#e4ffc8' }), 1.54, 0, .67);
  pulse.visible = false;

  let yaw = INITIAL_YAW;
  let pitch = INITIAL_PITCH;
  let viewYaw = yaw;
  let viewPitch = pitch;
  let visible = true;
  let activeStage = -1;
  let exploded = false;
  let layerSpacing = .76;
  let previousTime;
  let animation = 0;
  let capture;
  const colors = { active: new Color('#eaffbd'), normal: new Color('#529974') };

  function draw(time) {
    animation = 0;
    const seconds = previousTime ? Math.min((time - previousTime) / 1000, .05) : 0;
    previousTime = time;
    const smooth = motion.matches ? 1 : 1 - Math.exp(-seconds * 15);
    viewYaw += (yaw - viewYaw) * smooth;
    viewPitch += (pitch - viewPitch) * smooth;
    const desiredSpacing = exploded ? 1.6 : .76;
    layerSpacing += (desiredSpacing - layerSpacing) * smooth;
    const distance = (camera.aspect < 1.25 ? 8.9 : 7.3) + (layerSpacing - .76) * .65;
    for (const { layer, spec } of layers) layer.position.y = spec.height * layerSpacing;
    for (const connector of connectors) connector.scale.y = layerSpacing;
    camera.position.set(
      Math.sin(viewYaw) * Math.cos(viewPitch) * distance,
      Math.sin(viewPitch) * distance,
      Math.cos(viewYaw) * Math.cos(viewPitch) * distance,
    );
    camera.lookAt(0, -.08, 0);
    pulse.visible = activeStage === 0 && !motion.matches;
    pulse.position.y = (.68 - (time % 950) / 950 * 1.36) * layerSpacing;
    renderer.render(scene, camera);
    if (pulse.visible || Math.abs(viewYaw - yaw) + Math.abs(viewPitch - pitch) > .001 ||
        Math.abs(desiredSpacing - layerSpacing) > .002) schedule();
  }

  function schedule() {
    if (!animation && visible && !document.hidden && !context.isContextLost()) {
      animation = requestAnimationFrame(draw);
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    schedule();
  }

  new ResizeObserver(resize).observe(viewport);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    }).observe(viewport);
  }
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    canvas.hidden = true;
    toolbar.hidden = true;
    fallback.hidden = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    canvas.hidden = false;
    toolbar.hidden = false;
    fallback.hidden = true;
    resize();
  });
  resize();

  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    capture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (capture?.id !== event.pointerId) return;
    yaw -= (event.clientX - capture.x) * .012;
    if (event.pointerType === 'mouse') {
      pitch = Math.max(-.25, Math.min(1.11, pitch + (event.clientY - capture.y) * .009));
    }
    capture.x = event.clientX;
    capture.y = event.clientY;
    schedule();
  });
  canvas.addEventListener('lostpointercapture', () => { capture = undefined; });

  toolbar.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      switch (button.dataset.view) {
        case 'reset':
          yaw = INITIAL_YAW;
          pitch = INITIAL_PITCH;
          exploded = false;
          break;
        case 'explode':
          exploded = !exploded;
          break;
        case 'left':
          yaw -= .56;
          break;
        case 'right':
          yaw += .56;
          break;
      }
      explodeButton.setAttribute('aria-pressed', String(exploded));
      explodeButton.textContent = exploded ? '合拢' : '拆解';
      schedule();
    });
  });

  return {
    setStage(stage) {
      activeStage = stage;
      phase.textContent = ['字段识别', '人工核对', 'CRM 写入'][stage] ?? '拖动旋转';
      layers.forEach(({ spec, boardMaterial, chipMaterial, edgeMaterial, signalMaterial }, index) => {
        const active = index === 2 - stage;
        boardMaterial.emissiveIntensity = active ? .52 : .08;
        chipMaterial.emissiveIntensity = active ? .65 : .12;
        edgeMaterial.color.copy(active ? colors.active : colors.normal);
        signalMaterial.color.set(active ? '#eaffbd' : spec.color);
      });
      schedule();
    },
  };
}
