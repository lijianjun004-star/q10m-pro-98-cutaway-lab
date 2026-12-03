(() => {
  'use strict';

  if (!window.TVModel || !window.TVPrinciples || !window.TVMaterials || !window.TVDepth) return;

  const sections = ['home', 'references', 'explore', 'components', 'demos'];
  const list = document.getElementById('part-list');
  const detail = document.getElementById('part-detail');
  const overview = [...detail.childNodes];
  const clear = document.getElementById('clear-selection');
  const stage = document.getElementById('model');
  const stageLabel = document.getElementById('stage-label');
  const stagePart = document.getElementById('stage-part');
  const focusButton = document.getElementById('focus-part');
  const modeButtons = document.querySelectorAll('[data-mode]');
  const angleButtons = document.querySelectorAll('[data-view]');
  const navLinks = document.querySelectorAll('.site-header nav a');
  const backlightControls = document.getElementById('backlight-controls');
  const lightButtons = document.querySelectorAll('[data-backlight]');
  const partButtons = new Map();
  const galleryCanvases = new Map();
  const parts = window.TVPrinciples.parts;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const shortNames = {
    lcd: '液晶面板', optics: '量子点与光学膜', backlight: 'Mini LED 背光',
    processor: '图像处理主板', driver: '分区驱动板', power: '电源板',
    audio: '扬声器模组', chassis: '金属背板'
  };
  const surfaceDetails = {
    lcd: ['细边框 · 像素成像面', '观察面板边缘与成像表面。像素结构由下方光学演示放大呈现。'],
    optics: ['透光薄片 · 柔和表面', '参照 TCL 展示实拍的薄片与透光外观调整；本机实际层数、厚度和各膜位置仍未知。'],
    backlight: ['浅色反射面 · 透明小透镜', '参照 QM8 和 X11L 实拍调整板面、透镜与发光观感。灯阵数量、间距与开孔位置仍为示意，不对应整机 8,052 分区。'],
    processor: ['处理器 · 接口 · 电路分区', '用典型主板的功能区域说明处理芯片和接口的关系，走线与布局尚未获本机实物验证。'],
    driver: ['驱动通道 · 排线接口', '重复的驱动单元表达分区控制关系，芯片封装和通道排布为示意。'],
    power: ['电容 · 变压器 · 散热片', '观察供电模块的典型元件及区域分隔，不对应本机真实电源板布局。'],
    audio: ['振膜 · 悬边 · 独立声腔', '观察动圈单元与声腔的组成，图示形状和数量不代表实际 2.2.2 布局。'],
    chassis: ['加强筋 · 固定孔 · 散热槽', '金属表面、压筋和装配点表达支撑功能，孔位和接口开口为示意。']
  };
  const relatedDemos = {
    lcd: ['optics', '观察像素成像'], optics: ['optics', '查看光学微距'],
    backlight: ['contrast', '体验分区控光'], processor: ['flow', '播放整机协同'],
    driver: ['contrast', '体验分区控光'], audio: ['acoustic', '查看振膜运动']
  };
  let model;
  let selected = null;
  let lastPartControl;
  let signalStage = null;
  let observer;
  const macroButton = document.getElementById('lens-macro');
  let detailView = false;
  let lensMacro = false;
  let currentMode = 'exploded';
  let backlightLit = false;
  let referenceViewer;

  function setBacklightLit(value) {
    backlightLit = Boolean(value);
    if (model) model.setBacklightLit(backlightLit);
    else {
      window.TVMaterials.setBacklightLit(backlightLit);
      drawCard('backlight');
    }
    for (const button of lightButtons) button.setAttribute('aria-pressed', String((button.dataset.backlight === 'on') === backlightLit));
    referenceViewer?.setBacklightLit(backlightLit);
  }

  function showReference(id) {
    referenceViewer?.showForPart(id, backlightLit);
    document.getElementById('references').scrollIntoView({block: 'start', behavior: reduce.matches ? 'instant' : 'smooth'});
    document.getElementById('references-title').focus({preventScroll: true});
  }

  function updateStage() {
    stageLabel.textContent = detailView ? '零件近景' : currentMode === 'exploded' ? '爆炸分层' : '整机剖面';
    macroButton.hidden = !detailView || selected !== 'backlight';
    macroButton.setAttribute('aria-pressed',String(lensMacro));
    if (lensMacro) stageLabel.textContent = '透镜微距';
    stagePart.textContent = selected ? shortNames[selected] : '选择一个部件，查看细节';
    focusButton.disabled = !selected;
    focusButton.textContent = detailView ? '返回整机' : '零件近景';
    focusButton.setAttribute('aria-pressed', String(detailView));
    backlightControls.hidden = selected !== 'backlight';
    for (const control of modeButtons) control.setAttribute('aria-pressed', String(!detailView && control.dataset.mode === currentMode));
  }

  function setAngleState(view) {
    for (const control of angleButtons) control.setAttribute('aria-pressed', String(control.dataset.view === view));
  }

  function mountModel() {
    if (model) return model;
    model = window.TVModel.mount(stage, {
      onSelect: id => selectPart(id),
      onViewChange: (enabled,macro) => { detailView = enabled; lensMacro = macro; updateStage(); },
      onAngleChange: setAngleState,
      onMaterialReady: id => { if (galleryCanvases.has(id)) drawCard(id); }
    });
    stage.querySelector('.model-placeholder')?.remove();
    model.setBacklightLit(backlightLit);
    if (signalStage) model.setSignalStage(signalStage);
    observer?.disconnect();
    return model;
  }

  function textElement(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function mountPartButtons() {
    for (const [index, id] of Object.keys(shortNames).entries()) {
      const button = document.createElement('button');
      const number = textElement('span', String(index + 1).padStart(2, '0'));
      button.type = 'button';
      button.setAttribute('aria-controls', detail.id);
      button.setAttribute('aria-pressed', 'false');
      number.setAttribute('aria-hidden', 'true');
      button.append(number, shortNames[id]);
      button.addEventListener('click', () => selectPart(id));
      partButtons.set(id, button);
      list.append(button);
    }
  }

  function openCloseup(id, macro = false) {
    selectPart(id);
    model.setDetailView(true, macro);
    model.setView(macro ? 'angle' : 'front');
    stage.closest('.stage').scrollIntoView({block: 'start', behavior: reduce.matches ? 'instant' : 'smooth'});
    stage.querySelector('canvas').focus({preventScroll: true});
  }

  function selectPart(id) {
    if (id && !Object.hasOwn(parts, id)) return;
    if (id) lastPartControl = document.activeElement;
    selected = id;
    mountModel().setSelected(id);
    for (const [key, button] of partButtons) button.setAttribute('aria-pressed', String(key === id));
    for (const [key, canvas] of galleryCanvases) canvas.closest('button').setAttribute('aria-pressed', String(key === id));
    clear.hidden = !id;
    updateStage();
    if (!id) { detail.replaceChildren(...overview); return; }

    const part = parts[id];
    const facts = document.createElement('dl');
    const hasPhotoReference = id === 'backlight' || id === 'optics';
    const imageBasis = hasPhotoReference
      ? '已参照其他 TCL 型号或展示样机的实拍修正外观。下方可打开原照片对照；本模型仍不是 98Q10M Pro 精确拆机还原。'
      : '原创原理示意，未采用本机拆机照片或视频帧。零件外形与布局尚待实物核实。';
    for (const [label, content] of [['图像依据', imageBasis], ['可见细节', surfaceDetails[id][1]], ['工作原理', part.principle], ['整机分工', part.role]]) {
      const fact = document.createElement('div');
      fact.append(textElement('dt', label), textElement('dd', content));
      facts.append(fact);
    }
    const closeup = textElement('button', '放大查看这个部件 ↗', 'detail-closeup');
    closeup.type = 'button';
    closeup.addEventListener('click', () => openCloseup(id));
    detail.replaceChildren(textElement('span', part.tag, 'detail-tag'), textElement('h3', part.name), textElement('p', part.description), closeup, facts);
    if (hasPhotoReference) {
      const photo = textElement('button', '打开真实照片，对照这个部件 ↗', 'detail-closeup part-photo-link');
      photo.type = 'button';
      photo.addEventListener('click', () => showReference(id));
      closeup.after(photo);
    }
    const evidenceLink = textElement('a', '查看图像依据与视频核查 →', 'text-link');
    evidenceLink.href = 'sources.html#image-provenance';
    detail.append(evidenceLink);
    if (relatedDemos[id]) {
      const [demo, label] = relatedDemos[id];
      const link = textElement('a', label + ' →', 'text-link');
      link.href = '#demos';
      link.dataset.openDemo = demo;
      detail.append(link);
    }
  }

  function drawCard(id) {
    const canvas = galleryCanvases.get(id);
    const metadata = window.TVModel.parts.find(part => part.id === id);
    if (!canvas || !metadata) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const source = window.TVMaterials.makeTexture(metadata);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min((canvas.width - 64) / source.width, (canvas.height - 56) / source.height);
    const w = source.width * scale, h = source.height * scale;
    ctx.shadowColor = '#000b';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.drawImage(source, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  }

  function mountGallery() {
    const gallery = document.getElementById('component-grid');
    let lazy;
    if ('IntersectionObserver' in window) {
      lazy = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          drawCard(entry.target.dataset.part);
          lazy.unobserve(entry.target);
        }
      }, {rootMargin: '160px'});
    }
    for (const [index, id] of Object.keys(shortNames).entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'component-card';
      button.dataset.part = id;
      button.setAttribute('aria-label', shortNames[id] + '，原理示意，打开零件近景');
      button.setAttribute('aria-pressed', 'false');
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 320;
      canvas.setAttribute('aria-hidden', 'true');
      const visual = document.createElement('div');
      visual.className = 'component-visual';
      visual.append(textElement('span', String(index + 1).padStart(2, '0'), 'component-index'), canvas, textElement('span', '↗', 'component-arrow'));
      const copy = document.createElement('div');
      copy.className = 'component-copy';
      const badge = id === 'backlight' || id === 'optics' ? '有实拍参照 · 模型为示意' : '原理示意 · 非拆机实拍';
      copy.append(textElement('h3', shortNames[id]), textElement('p', surfaceDetails[id][0]), textElement('span', badge, 'component-evidence'));
      button.append(visual, copy);
      button.addEventListener('click', () => openCloseup(id));
      gallery.append(button);
      galleryCanvases.set(id, canvas);
      if (lazy) lazy.observe(button); else drawCard(id);
    }
  }

  const demos = window.TVPrinciples.mount(document.getElementById('principles'), {
    onStage(id) { signalStage = id; model?.setSignalStage(id); }
  });
  referenceViewer = window.TVReferences?.mount(document.getElementById('references'), {
    onOpenPart: openCloseup,
    onBacklightState: setBacklightLit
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

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.dataset.openDemo) demos.show(link.dataset.openDemo);
    if (link.hash === '#sources') document.getElementById('sources').open = true;
    if (link.hash === '#explore') { mountModel(); document.getElementById('explore-title').focus({preventScroll: true}); }
    if (link.hash === '#references') document.getElementById('references-title').focus({preventScroll: true});
    if (link.hash === '#demos') document.getElementById('demos-title').focus({preventScroll: true});
  });

  for (const button of modeButtons) button.addEventListener('click', () => {
    const wasCloseup = detailView;
    currentMode = button.dataset.mode;
    mountModel().setMode(currentMode);
    if (wasCloseup) model.setView('angle');
    updateStage();
  });
  for (const button of angleButtons) button.addEventListener('click', () => mountModel().setView(button.dataset.view));
  for (const button of lightButtons) button.addEventListener('click', () => setBacklightLit(button.dataset.backlight === 'on'));
  document.getElementById('stage-reference-link').addEventListener('click', () => referenceViewer?.showForPart('backlight', backlightLit));
  macroButton.addEventListener('click', () => {
    model.setDetailView(true,!lensMacro);
  });
  focusButton.addEventListener('click', () => {
    if (selected) {
      if (detailView) { model.setDetailView(false); model.setView('angle'); }
      else openCloseup(selected);
    }
  });
  clear.addEventListener('click', () => { selectPart(null); lastPartControl?.focus({preventScroll: true}); });
  document.getElementById('zoom-in').addEventListener('click', () => mountModel().zoomBy(.18));
  document.getElementById('zoom-out').addEventListener('click', () => mountModel().zoomBy(-.18));
  document.getElementById('reset-view').addEventListener('click', () => { selectPart(null); mountModel().reset(); });
  document.getElementById('explore').addEventListener('keydown', event => {
    if (event.key === 'Escape' && selected) { selectPart(null); lastPartControl?.focus({preventScroll: true}); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) demos.stop(); });
  window.addEventListener('hashchange', updateSection);

  mountPartButtons();
  mountGallery();
  document.body.classList.add('is-ready');
  updateSection();
  if (!model && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) mountModel(); }, {threshold: .16});
    observer.observe(stage);
  }
})();
