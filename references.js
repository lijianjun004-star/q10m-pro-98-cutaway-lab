(() => {
  'use strict';
  // These are unaltered source photographs. Model geometry is a separate illustration.
  const references = {
    qm8: {
      part: 'backlight', lit: false,
      image: 'assets/references/qm8-backlight-sample.jpg',
      original: 'https://i0.wp.com/cdn.dtmg.xyz/uploads/2024/12/tcl-backlight-prop-1.jpg?resize=720%2C404&ssl=1',
      source: 'https://www.digitaltrends.com/home-theater/you-asked-cinematic-tv-sizes-4k-blu-ray-quality-digital-downloads/',
      credit: 'Digital Trends · 2024-12-08', model: 'TCL QM8 背光样件',
      title: '白色反射面上的小型透明透镜',
      alt: 'TCL QM8 实体背光样件，左侧白色板面分布着小型透明圆透镜，右侧是大透镜对照样件',
      caption: '重点看左侧 TCL 白板；右侧两条大透镜灯条是采访中的对照样件。',
      scope: '照片为 QM8 样件；用于校正外观，不能确定 98Q10M Pro 的灯数、间距和开孔位置。',
      observations: [['板面', '浅色反射背景，能看到实际安装开孔。'], ['透镜', '细小的透明圆形光学件，中心芯片更小。'], ['区别', '大颗高耸的圆罩属于右侧对照样件。']]
    },
    x11l: {
      part: 'backlight', lit: true,
      image: 'assets/references/x11l-backlight-lit.jpg',
      original: 'https://tweakers.net/i/EMhfVp2BWJHp6pWw7PcvOz83ag0%3D/656x/filters%3Astrip_icc%28%29%3Astrip_exif%28%29/i/2008181416.jpeg?f=imagenormal',
      source: 'https://tweakers.net/reviews/14738/tcl-x11l-rm9l-en-c8l-tv-talloze-zones-superfelle-hdr-highlights.html',
      credit: 'Tweakers · Sjef Weller · 2026-06-08', model: 'TCL X11L 展示裸背光',
      title: '点亮后，中心亮点与透镜亮环仍可分辨',
      alt: 'TCL X11L 展示裸背光的斜角近摄，密集透明圆透镜内有蓝色发光点，板面可见白色轮廓标记',
      caption: '照片来自华沙媒体活动。原文明确标注 X11L 背光近摄，未确认照片中样件的英寸数。',
      scope: '这是 X11L 展示实物。蓝色和明暗也受拍摄影响，不用于校准本机亮度或证明透镜尺寸。',
      observations: [['光源', '小亮点位于圆形透镜中心，周围有光学亮环。'], ['板面', '透镜之间仍能看到白色标记与支撑位置。'], ['视角', '真实近摄有透视变化，远处元件看起来更密。']]
    },
    optics: {
      part: 'optics', lit: false,
      image: 'assets/references/tcl-optical-stack.webp',
      original: 'https://cdn.mos.cms.futurecdn.net/LFysTF6z6tbDrvQZcrFKG5.jpg',
      source: 'https://www.techradar.com/televisions/how-far-mini-led-tv-tech-has-come-in-9-years-and-the-dark-side-of-netflix-what-i-learned-on-my-visit-with-tcl',
      credit: 'TechRadar · James Davidson / Future · 2025-05-18', model: 'TCL 光学叠层展示样机',
      title: '薄片逐层覆盖，点光逐渐变成光面',
      alt: 'TCL 现场光学叠层展示，左侧是裸露蓝色背光，中部多片透光薄膜错开覆盖，右侧是深色面板和现场反射',
      caption: '左侧可见裸背光，中间是错开覆盖的透光薄片，右侧是深色面板。图片署名 Future。',
      scope: '叠层样机的型号和尺寸未标明。颜色不能确定每片膜的身份，照片不能确认 98Q10M Pro 的层数或厚度。',
      observations: [['薄片', '边缘薄、略有弯曲，材质并非厚重彩色硬板。'], ['透光', '覆盖后的区域呈连续亮面，裸露区域仍可见灯点。'], ['反射', '右侧深色面板可以看到现场环境的反射。']]
    }
  };

  function mount(root, callbacks = {}) {
    if (!root || !window.TVMaterials || !window.TVModel) return null;
    const get = id => root.querySelector('#' + id);
    const viewport = get('photo-viewport');
    const picture = get('reference-image');
    const material = get('reference-material');
    const zoomButtons = root.querySelectorAll('[data-photo-zoom]');
    const lightButtons = root.querySelectorAll('[data-study-light]');
    const referenceButtons = root.querySelectorAll('[data-reference]');
    let active = 'qm8', lit = false, zoom = 1, offsetX = 0, offsetY = 0, drag = null, imageRequest = 0;

    function updatePhotoTransform() {
      const naturalWidth = picture.naturalWidth || 720;
      const naturalHeight = picture.naturalHeight || 404;
      const fit = Math.min(viewport.clientWidth / naturalWidth, viewport.clientHeight / naturalHeight);
      const maxX = Math.max(0, (naturalWidth * fit * zoom - viewport.clientWidth) / 2);
      const maxY = Math.max(0, (naturalHeight * fit * zoom - viewport.clientHeight) / 2);
      offsetX = Math.max(-maxX, Math.min(maxX, offsetX));
      offsetY = Math.max(-maxY, Math.min(maxY, offsetY));
      picture.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`;
      viewport.dataset.zoomed = String(zoom > 1);
    }

    function setZoom(value) {
      zoom = value;
      offsetX = offsetY = 0;
      updatePhotoTransform();
      for (const button of zoomButtons) button.setAttribute('aria-pressed', String(Number(button.dataset.photoZoom) === zoom));
    }

    function drawMaterial() {
      const entry = references[active];
      const metadata = window.TVModel.parts.find(part => part.id === entry.part);
      const ctx = material.getContext('2d');
      if (!ctx || !metadata) return;
      const optics = entry.part === 'optics';
      const rendered = window.TVOpticalRenderer.render(ctx,material.width,material.height,{
        macro:true, eye:[.48,-.14], lit:optics || lit, film:optics
      });
      if (!rendered) {
        const source = window.TVMaterials.makeTexture(metadata);
        const scale = Math.min((material.width-76)/source.width,(material.height-88)/source.height);
        const w = source.width*scale, h = source.height*scale;
        ctx.clearRect(0,0,material.width,material.height);
        ctx.drawImage(source,(material.width-w)/2,(material.height-h)/2,w,h);
      }
      get('study-title').textContent = (optics ? '光学薄膜' : '背光表面') + (rendered ? ' · 局部示意' : '');
      get('study-state').textContent = entry.part === 'optics' ? '薄膜外观示意' : lit ? '蓝光点亮 · 模拟' : '未点亮';
      material.setAttribute('aria-label', entry.part === 'optics' ? '参照实拍外观绘制的光学薄膜示意，非本机拆机照片' : `参照实拍外观绘制的背光示意，${lit ? '蓝光点亮' : '未点亮'}，非本机拆机照片`);
    }

    function setBacklightLit(value) {
      lit = Boolean(value);
      for (const button of lightButtons) button.setAttribute('aria-pressed', String((button.dataset.studyLight === 'on') === lit));
      drawMaterial();
    }

    function choose(id) {
      if (!Object.hasOwn(references, id)) return;
      active = id;
      const entry = references[id];
      const request = ++imageRequest;
      const expected = new URL(entry.image, document.baseURI).href;
      picture.style.visibility = 'hidden';
      get('photo-loading').hidden = false;
      for (const button of zoomButtons) button.disabled = true;
      picture.onload = () => {
        if (request !== imageRequest || (picture.currentSrc || picture.src) !== expected) return;
        picture.style.visibility = 'visible';
        get('photo-loading').hidden = true;
        get('photo-error').hidden = true;
        for (const button of zoomButtons) button.disabled = false;
        updatePhotoTransform();
      };
      picture.onerror = () => {
        if (request !== imageRequest) return;
        get('photo-loading').hidden = true;
        get('photo-error').hidden = false;
      };
      picture.alt = entry.alt;
      picture.src = entry.image;
      get('photo-error').hidden = true;
      get('reference-model-label').textContent = entry.model;
      get('reference-title').textContent = entry.title;
      get('reference-caption').textContent = entry.caption;
      get('reference-source').textContent = entry.credit + ' · 查看原文 ↗';
      get('reference-source').href = entry.source;
      get('reference-original').href = entry.original;
      get('reference-scope').textContent = entry.scope;
      get('study-title').textContent = entry.part === 'optics' ? '光学薄膜' : '背光表面';
      get('study-light-controls').hidden = entry.part === 'optics';
      get('reference-open-model').textContent = entry.part === 'optics' ? '旋转查看光学层模型 ↗' : '旋转查看背光模型 ↗';
      const notes = entry.observations.map(([label, content]) => {
        const item = document.createElement('li');
        const strong = document.createElement('strong'); strong.textContent = label;
        const span = document.createElement('span'); span.textContent = content;
        item.append(strong, span); return item;
      });
      get('reference-observations').replaceChildren(...notes);
      for (const button of referenceButtons) button.setAttribute('aria-pressed', String(button.dataset.reference === id));
      setZoom(1);
      if (entry.part === 'backlight') callbacks.onBacklightState?.(entry.lit);
      if (entry.part !== 'backlight' || !callbacks.onBacklightState) drawMaterial();
    }

    picture.onerror = () => { get('photo-error').hidden = false; };
    picture.onload = () => { get('photo-error').hidden = true; updatePhotoTransform(); };
    for (const button of referenceButtons) button.addEventListener('click', () => choose(button.dataset.reference));
    for (const button of zoomButtons) button.addEventListener('click', () => setZoom(Number(button.dataset.photoZoom)));
    for (const button of lightButtons) button.addEventListener('click', () => callbacks.onBacklightState?.(button.dataset.studyLight === 'on'));
    get('reference-open-model').addEventListener('click', () => callbacks.onOpenPart?.(references[active].part));
    viewport.addEventListener('pointerdown', event => {
      if (zoom <= 1 || event.button > 0 || drag || !event.isPrimary) return;
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY, offsetX, offsetY};
      viewport.setPointerCapture(event.pointerId); viewport.dataset.dragging = 'true';
    });
    viewport.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      offsetX = drag.offsetX + event.clientX - drag.x; offsetY = drag.offsetY + event.clientY - drag.y;
      updatePhotoTransform();
    });
    const endDrag = event => {
      if (!drag || event.pointerId !== drag.id) return;
      drag = null; viewport.dataset.dragging = 'false';
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('lostpointercapture', endDrag);
    viewport.addEventListener('keydown', event => {
      if (event.key === 'Escape') { setZoom(1); return; }
      if (zoom <= 1 || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      offsetX += event.key === 'ArrowLeft' ? 36 : event.key === 'ArrowRight' ? -36 : 0;
      offsetY += event.key === 'ArrowUp' ? 36 : event.key === 'ArrowDown' ? -36 : 0;
      updatePhotoTransform();
    });
    window.addEventListener('resize', updatePhotoTransform, {passive: true});
    if ('IntersectionObserver' in window) {
      const firstPaint = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          drawMaterial();
          firstPaint.disconnect();
        }
      }, {rootMargin: '200px'});
      firstPaint.observe(material);
    } else drawMaterial();
    return {
      setBacklightLit,
      showForPart(part, state = lit) { choose(part === 'optics' ? 'optics' : state ? 'x11l' : 'qm8'); },
      refresh: drawMaterial
    };
  }
  window.TVReferences = {mount};
})();
