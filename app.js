(() => {
  'use strict';

  if (!window.TVModel || !window.TVPrinciples) return;

  const sections = ['home', 'explore', 'demos'];
  const list = document.getElementById('part-list');
  const detail = document.getElementById('part-detail');
  const overview = [...detail.childNodes];
  const clear = document.getElementById('clear-selection');
  const stage = document.getElementById('model');
  const stageLabel = document.getElementById('stage-label');
  const modeButtons = document.querySelectorAll('[data-mode]');
  const navLinks = document.querySelectorAll('.site-header nav a');
  const partButtons = new Map();
  const parts = window.TVPrinciples.parts;
  const shortNames = {
    lcd: '液晶面板',
    optics: '量子点与光学膜',
    backlight: 'Mini LED 背光',
    processor: '图像处理主板',
    driver: '控光驱动',
    power: '电源与散热',
    audio: '扬声器与声腔',
    chassis: '边框与背板'
  };
  const relatedDemos = {
    lcd: ['optics', '观察像素成像'],
    optics: ['optics', '查看光学微距'],
    backlight: ['contrast', '体验分区控光'],
    processor: ['flow', '播放整机协同'],
    driver: ['contrast', '体验分区控光'],
    audio: ['acoustic', '查看振膜运动']
  };
  let model;
  let selected;
  let lastPartControl;
  let signalStage = null;
  let observer;

  function mountModel() {
    if (model) return model;
    model = window.TVModel.mount(stage, {
      onSelect: (id) => selectPart(id, true)
    });
    stage.querySelector('.model-placeholder')?.remove();
    if (signalStage) model.setSignalStage(signalStage);
    observer?.disconnect();
    return model;
  }

  function mountPartButtons() {
    for (const [index, id] of Object.keys(shortNames).entries()) {
      const button = document.createElement('button');
      const number = document.createElement('span');
      button.type = 'button';
      button.setAttribute('aria-controls', detail.id);
      button.setAttribute('aria-pressed', 'false');
      number.textContent = String(index + 1).padStart(2, '0');
      number.setAttribute('aria-hidden', 'true');
      button.append(number, shortNames[id]);
      button.addEventListener('click', () => selectPart(id));
      partButtons.set(id, button);
      list.append(button);
    }
  }

  function textElement(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function selectPart(id, fromStage = false) {
    if (id && !Object.hasOwn(parts, id)) return;
    if (id) lastPartControl = document.activeElement;
    selected = id;
    mountModel().setSelected(id);
    for (const [key, button] of partButtons) {
      button.setAttribute('aria-pressed', String(key === id));
    }
    clear.hidden = !id;
    if (!id) {
      detail.replaceChildren(...overview);
      return;
    }

    const part = parts[id];
    const facts = document.createElement('dl');
    for (const [label, content] of [['工作原理', part.principle], ['整机分工', part.role]]) {
      const fact = document.createElement('div');
      fact.append(textElement('dt', label), textElement('dd', content));
      facts.append(fact);
    }
    detail.replaceChildren(
      textElement('span', part.tag, 'detail-tag'),
      textElement('h3', part.name),
      textElement('p', part.description),
      facts
    );
    if (relatedDemos[id]) {
      const [demo, label] = relatedDemos[id];
      const link = textElement('a', label + ' →', 'text-link');
      link.href = '#demos';
      link.dataset.openDemo = demo;
      detail.append(link);
    }
    if (fromStage && matchMedia('(max-width:790px)').matches) {
      detail.scrollIntoView({block: 'nearest'});
    }
  }

  const demos = window.TVPrinciples.mount(document.getElementById('principles'), {
    onStage(id) {
      signalStage = id;
      model?.setSignalStage(id);
    }
  });

  function updateSection() {
    const hash = location.hash.slice(1);
    const active = sections.includes(hash) ? hash : 'home';
    for (const link of navLinks) {
      if (link.hash === '#' + active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (active === 'explore') mountModel();
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.dataset.openDemo) demos.show(link.dataset.openDemo);
    if (link.hash === '#explore') {
      mountModel();
      document.getElementById('explore-title').focus({preventScroll:true});
    }
    if (link.hash === '#demos') {
      document.getElementById('demos-title').focus({preventScroll:true});
    }
  });

  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      mountModel().setMode(button.dataset.mode);
      stageLabel.textContent = button.textContent;
      for (const mode of modeButtons) mode.setAttribute('aria-pressed', String(mode === button));
    });
  }
  clear.addEventListener('click', () => {
    selectPart(null);
    lastPartControl?.focus({preventScroll:true});
  });
  document.getElementById('zoom-in').addEventListener('click', () => mountModel().zoomBy(.18));
  document.getElementById('zoom-out').addEventListener('click', () => mountModel().zoomBy(-.18));
  document.getElementById('reset-view').addEventListener('click', () => {
    selectPart(null);
    mountModel().reset();
  });
  document.getElementById('explore').addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selected) {
      selectPart(null);
      lastPartControl?.focus({preventScroll:true});
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) demos.stop();
  });
  window.addEventListener('hashchange', updateSection);

  mountPartButtons();
  document.body.classList.add('is-ready');
  updateSection();
  if (!model && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) mountModel();
    }, { threshold: .16 });
    observer.observe(stage);
  }
})();
