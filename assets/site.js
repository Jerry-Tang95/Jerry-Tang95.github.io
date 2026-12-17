const motion = matchMedia('(prefers-reduced-motion: reduce)');
const examples = [
  {
    message: '你好，我在小红书看到热玛吉介绍，想周六下午到店聊聊。手机号 138••••6201，微信 wx_demo_01。',
    fields: ['小红书', '138••••6201', 'wx_demo_01', '热玛吉', '周六下午到店咨询'],
  },
  {
    message: '您好，我从公众号约了周五的皮肤检测，能改到下周一上午吗？手机 139••••1202，微信 wx_demo_02。',
    fields: ['微信公众号', '139••••1202', 'wx_demo_02', '皮肤检测', '原定周五，改至下周一上午'],
  },
  {
    message: '我是朋友介绍来的，想了解光子嫩肤。刚才漏发了手机号 137••••3203，先用手机联系我吧。',
    fields: ['朋友介绍', '137••••3203', '', '光子嫩肤', '客户尚未提供微信号'],
  },
];

const lab = document.querySelector('#demo');
const message = lab.querySelector('#message');
const status = lab.querySelector('#demo-status');
const form = lab.querySelector('#lead-form');
const run = lab.querySelector('#run');
const confirm = lab.querySelector('#confirm');
const receipt = lab.querySelector('#receipt');
const receiptDetails = lab.querySelector('#receipt-details');
const inputs = Array.from(form.querySelectorAll('input'));
const stages = Array.from(lab.querySelectorAll('[data-stage]'));
const samples = Array.from(lab.querySelectorAll('[data-example]'));
const viewport = lab.querySelector('#model-viewport');
let example = 0;
let appliedStage = -1;
let pending = [];
let model;

function showStage(stage) {
  appliedStage = stage;
  stages.forEach((element, index) => {
    element.classList.toggle('is-done', index < stage);
    if (index === Math.max(0, stage)) {
      element.setAttribute('aria-current', 'step');
    } else {
      element.removeAttribute('aria-current');
    }
  });
  model?.setStage(stage);
}

function reset() {
  pending.forEach(clearTimeout);
  pending = [];
  delete lab.dataset.processing;
  form.reset();
  inputs.forEach((input) => {
    input.disabled = true;
    input.classList.remove('is-scanned');
  });
  receipt.hidden = true;
  confirm.disabled = true;
  run.disabled = false;
  run.innerHTML = '运行识别 <span aria-hidden="true">→</span>';
  showStage(-1);
}

samples.forEach((button, index) => {
  button.addEventListener('click', () => {
    example = index;
    reset();
    samples.forEach((sample, sampleIndex) => {
      sample.setAttribute('aria-pressed', String(index === sampleIndex));
    });
    message.textContent = examples[index].message;
    status.textContent = '示例已切换，等待运行识别。';
  });
});

run.addEventListener('click', () => {
  reset();
  run.disabled = true;
  showStage(0);
  lab.dataset.processing = '';
  status.textContent = '正在从消息中识别字段…';
  const { fields } = examples[example];

  function fillField(input, index) {
    input.value = fields[index];
    if (input.value) input.classList.add('is-scanned');
    if (index === inputs.length - 1) {
      delete lab.dataset.processing;
      inputs.forEach((field) => { field.disabled = false; });
      run.disabled = false;
      run.innerHTML = '重新识别 <span aria-hidden="true">↻</span>';
      confirm.disabled = false;
      showStage(1);
      status.textContent = fields[2] ? '已识别 5 类字段。你可以修改后确认。' : '已识别 4 类字段。示例未提供微信号，可留空。';
    }
  }

  inputs.forEach((input, index) => {
    if (motion.matches) {
      fillField(input, index);
    } else {
      pending.push(setTimeout(() => fillField(input, index), 95 + index * 90));
    }
  });
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (confirm.disabled) return;
  for (const input of inputs) {
    input.value = input.value.trim();
  }
  if (!form.reportValidity()) return;
  const record = new FormData(form);
  receiptDetails.textContent = Array.from(record.values()).filter(Boolean).join(' · ');
  receipt.hidden = false;
  inputs.forEach((input) => { input.disabled = true; });
  confirm.disabled = true;
  showStage(2);
  status.textContent = '演示记录已生成。可以重跑或切换示例。';
});

async function startModel() {
  try {
    const { mountWorkflowModel } = await import('./workflow-3d.js?v=profile-2');
    model = mountWorkflowModel(viewport, lab.querySelector('.model-toolbar'), motion);
    model?.setStage(appliedStage);
  } catch (error) {
    // The workflow remains usable when the renderer cannot initialize.
    console.warn('3D workflow preview unavailable.', error);
  }
}

const progress = document.querySelector('.reading-progress');
const links = [...document.querySelectorAll('.topbar nav a, .header-contact')];
const sections = links.map((link) => document.querySelector(link.hash));
let queued = false;

function updateReading() {
  queued = false;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = 'scaleX(' + (maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0) + ')';
  let current = -1;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top < innerHeight * .34) current = index;
  });
  links.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function queueReading() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(updateReading);
}

addEventListener('scroll', queueReading, { passive: true });
addEventListener('resize', queueReading);
updateReading();

if ('IntersectionObserver' in window) {
  const loader = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      loader.disconnect();
      startModel();
    }
  }, { rootMargin: '240px' });
  loader.observe(viewport);
} else {
  startModel();
}


const copyContact = document.querySelector('.copy-contact');
if (navigator.clipboard?.writeText) {
  const email = document.querySelector('.contact-details a[href^="mailto:"]');
  const copyStatus = document.querySelector('.copy-status');
  copyContact.hidden = false;
  copyContact.addEventListener('click', async () => {
    copyStatus.textContent = '';
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      copyStatus.textContent = '邮箱已复制。';
    } catch {
      copyStatus.textContent = '可直接选中并复制上方邮箱。';
    }
  });
}

const studio = document.querySelector('#signal-studio');
const initializeStudio = () => import('./signal-studio.js?v=signal-3')
  .then(({ mountSignalStudio }) => mountSignalStudio(studio, motion))
  .catch((error) => console.warn('Workflow visualization unavailable.', error));
if ('requestIdleCallback' in window) {
  requestIdleCallback(initializeStudio, { timeout: 650 });
} else {
  setTimeout(initializeStudio, 0);
}

if ('IntersectionObserver' in window) {
  const sectionsInView = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!motion.matches) entry.target.classList.add('is-entering');
      observer.unobserve(entry.target);
    }
  }, { threshold: .35 });
  document.querySelectorAll('[data-motion]').forEach((element) => sectionsInView.observe(element));
}

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll('[data-spotlight]').forEach((card) => {
  card.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || motion.matches) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty('--spot-x', (event.clientX - box.left) + 'px');
    card.style.setProperty('--spot-y', (event.clientY - box.top) + 'px');
  }, { passive: true });
});

document.querySelectorAll('[data-zoom]').forEach((button) => {
  const dialog = document.getElementById(button.dataset.zoom);
  if (typeof dialog.showModal !== 'function') return;
  button.hidden = false;
  button.addEventListener('click', () => dialog.showModal());
});
