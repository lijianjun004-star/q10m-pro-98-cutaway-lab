(() => {
  'use strict';

  const parts = [
    { id: 'lcd', label: '液晶面板', pin: [.16, .83], mobilePin: [.16, .89], anchor: [.45, .22], position: [0, 0, 225], size: [474, 272, 8], cut: .44, sectionZ: 27 },
    { id: 'optics', label: '量子点与光学膜', pin: [.36, .15], mobilePin: [.17, .10], anchor: [.91, .82], position: [0, 0, 114], size: [462, 260, 2.5], cut: .54, sectionZ: 19 },
    { id: 'backlight', label: 'Mini LED 背光', pin: [.58, .86], mobilePin: [.51, .89], anchor: [.91, .24], position: [0, 0, 10], size: [461, 258, 4.8], cut: .62, sectionZ: 8 },
    { id: 'processor', label: '图像处理主板', pin: [.59, .11], mobilePin: [.51, .10], anchor: [.84, .73], position: [143, 31, -124], section: [-20, 54, -13], size: [145, 149, 9] },
    { id: 'driver', label: '分区驱动板', pin: [.79, .12], mobilePin: [.83, .10], anchor: [.73, .75], position: [220, 83, -107], section: [106, 65, -13], size: [100, 65, 8] },
    { id: 'power', label: '电源板', pin: [.84, .81], mobilePin: [.86, .89], anchor: [.78, .22], position: [228, -57, -114], section: [92, -77, -13], size: [131, 107, 9] },
    { id: 'audio', label: '扬声器模组', pin: [.88, .34], mobilePin: [.86, .29], anchor: [.50, .82], position: [351, 12, -125], section: [194, 0, -14], size: [69, 218, 26] },
    { id: 'chassis', label: '金属背板', pin: [.89, .64], mobilePin: [.86, .72], anchor: [.97, .25], position: [176, 0, -183], size: [474, 272, 12], sectionZ: -35 }
  ];
  const palette = {
    lcd: ['#20252a', '#89796b'],
    optics: ['#c1cace64', '#bec8cb', '#838e94'],
    backlight: ['#929c9e', '#d0d7d7', '#858f94'],
    processor: ['#343126', '#a17649'],
    driver: ['#353533', '#a88458'],
    power: ['#3b2824', '#b08d60'],
    audio: ['#23272a', '#a88a6b'],
    chassis: ['#383a3b', '#a68a70']
  };
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const mix = (a, b, weight) => a + (b - a) * weight;

  const getTexture = (part, back = false) => window.TVMaterials.makeTexture(part, back ? 'back' : 'front');

  function path(ctx, points) {
    ctx.beginPath();
    points.forEach(({ x, y }, index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
  }

  function affineImage(ctx, image, vertices, coords) {
    const [p0, p1, p2] = vertices;
    const [[u0, v0], [u1, v1], [u2, v2]] = coords;
    const den = u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1);
    if (!den) return;
    const coeff = (k0, k1, k2) => [
      (k0 * (v1 - v2) + k1 * (v2 - v0) + k2 * (v0 - v1)) / den,
      (k0 * (u2 - u1) + k1 * (u0 - u2) + k2 * (u1 - u0)) / den,
      (k0 * (u1 * v2 - u2 * v1) + k1 * (u2 * v0 - u0 * v2) + k2 * (u0 * v1 - u1 * v0)) / den
    ];
    const [a, c, e] = coeff(p0.x, p1.x, p2.x);
    const [b, d, f] = coeff(p0.y, p1.y, p2.y);
    ctx.save();
    const centroid = { x: (p0.x + p1.x + p2.x) / 3, y: (p0.y + p1.y + p2.y) / 3 };
    path(ctx, vertices.map((point) => {
      const dx = point.x - centroid.x;
      const dy = point.y - centroid.y;
      const expand = .85 / (Math.hypot(dx, dy) || 1);
      return { x: point.x + dx * expand, y: point.y + dy * expand };
    }));
    ctx.clip();
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(image, 0, 0);
    ctx.restore();
  }

  function paintTexture(ctx, image, project, bounds, clip, lcd, back, macro = false) {
    const { x0, x1, y0, y1, z, visible } = bounds;
    const columns = lcd ? 4 : 2;
    const rows = lcd ? 3 : 2;
    const projectCell = (u, v) => project(mix(x0, x1, u), mix(y1, y0, v), z);
    ctx.save();
    path(ctx, clip);
    ctx.clip();
    // Triangulate the texture so it follows the perspective of the 3D face.
    for (let col = 0; col < columns; col++) {
      for (let row = 0; row < rows; row++) {
        const u = col / columns;
        const v = row / rows;
        const nextU = (col + 1) / columns;
        const nextV = (row + 1) / rows;
        const tl = projectCell(u, v);
        const tr = projectCell(nextU, v);
        const bl = projectCell(u, nextV);
        const br = projectCell(nextU, nextV);
        const xy = (s, t) => {
          const u = back ? 1 - s * visible : s * visible;
          if (macro) return [(18 + u*7)/44*image.width,(10 + t*4)/25*image.height];
          return [u*image.width,t*image.height];
        };
        affineImage(ctx, image, [tl, tr, bl], [xy(u, v), xy(nextU, v), xy(u, nextV)]);
        affineImage(ctx, image, [tr, br, bl], [xy(nextU, v), xy(nextU, nextV), xy(u, nextV)]);
      }
    }
    ctx.restore();
  }

  function inside(point, polygon) {
    let match = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const a = polygon[i];
      const b = polygon[j];
      if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) match = !match;
    }
    return match;
  }

  function mount(container, options = {}) {
    const canvas = document.createElement('canvas');
    canvas.className = 'tv-model-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', '电视三维模型，拖动或按方向键旋转，使用加减键缩放，数字 0 复位');
    const leads = document.createElement('canvas');
    leads.className = 'tv-model-leads';
    leads.setAttribute('aria-hidden', 'true');
    const hotspots = document.createElement('div');
    hotspots.className = 'tv-model-hotspots';
    const buttons = Object.fromEntries(parts.map((part, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tv-model-hotspot';
      const number = document.createElement('span');
      number.className = 'hotspot-number';
      number.textContent = String(index + 1).padStart(2, '0');
      const label = document.createElement('span');
      label.className = 'hotspot-name';
      label.textContent = part.label;
      button.append(number, label);
      button.setAttribute('aria-label', part.label);
      button.title = part.label;
      button.dataset.part = part.id;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => options.onSelect?.(part.id));
      hotspots.appendChild(button);
      return [part.id, button];
    }));
    container.append(canvas, leads, hotspots);
    const ctx = canvas.getContext('2d');
    const leadCtx = leads.getContext('2d');
    function updateBacklightMaterial(lit) {
      if (window.TVMaterials.setBacklightLit(lit)) options.onMaterialReady?.('backlight');
    }
    if (!ctx || !leadCtx) return { setMode() {}, setSelected() {}, reset() {}, zoomBy() {}, setSignalStage() {}, setDetailView() {}, setView() {}, setBacklightLit: updateBacklightMaterial };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const home = { yaw: .62, pitch: .10, zoom: 1, split: 1 };
    const now = { ...home, split: reduce.matches ? 1 : 0 };
    const goal = { ...home };
    let selected = null;
    let signal = null;
    let mode = 'exploded';
    let detailView = false;
    let lensMacro = false;
    let requestId = 0;
    let lastTime = 0;
    let width = 0;
    let height = 0;
    let hitFaces = [];
    let drag = null;
    let pinchDistance = null;
    const contacts = new Map();

    function schedule() {
      if (!requestId) requestId = requestAnimationFrame(draw);
    }

    const image = new Image();
    image.onload = () => {
      const bitmap = getTexture(parts[0]);
      const art = bitmap.getContext('2d');
      const x = bitmap.width * 4 / 480;
      const y = x;
      const w = bitmap.width - x * 2;
      const h = bitmap.height - y - bitmap.width * 10 / 480;
      const scale = Math.max(w / image.width, h / image.height);
      const cropW = w / scale;
      const cropH = h / scale;
      art.drawImage(image, (image.width - cropW) * .5, (image.height - cropH) * .5, cropW, cropH, x, y, w, h);
      options.onMaterialReady?.('lcd');
      schedule();
    };
    image.src = './assets/reentry.webp';

    function coordinates(part, split) {
      const [px, py, pz] = part.position;
      const [sx, sy, sz] = part.section ?? [0, 0, part.sectionZ];
      return [mix(sx, px, split), mix(sy, py, split), mix(sz, pz, split)];
    }

    function partBounds(part) {
      const [x, y, z] = coordinates(part, now.split);
      const [w, h, d] = part.size;
      const visible = detailView ? 1 : mix(part.cut ?? 1, 1, now.split);
      return { x0: x - w / 2, x1: x - w / 2 + w * visible, y0: y - h / 2, y1: y + h / 2, z0: z - d / 2, z1: z + d / 2, visible };
    }

    function displayedParts() {
      return detailView && selected ? parts.filter(part => part.id === selected) : parts;
    }

    function cameraProject() {
      const corners = displayedParts().flatMap(part => {
        const b = partBounds(part);
        return [b.x0, b.x1].flatMap(x => [b.y0, b.y1].flatMap(y => [b.z0, b.z1].map(z => [x, y, z])));
      });
      const center = [0, 1, 2].map(axis => (Math.min(...corners.map(p => p[axis])) + Math.max(...corners.map(p => p[axis]))) / 2);
      const sx = Math.sin(now.yaw), cx = Math.cos(now.yaw);
      const sy = Math.sin(now.pitch), cy = Math.cos(now.pitch);
      const unit = (x, y, z) => {
        const wx = x - center[0], wy = y - center[1], wz = z - center[2];
        const horizontal = wx * cx - wz * sx;
        const front = wx * sx + wz * cx;
        const vertical = wy * cy - front * sy;
        const depth = front * cy + wy * sy;
        const perspective = 1 / Math.max(.2, 1 - depth / 1600);
        return { x: horizontal * perspective, y: -vertical * perspective, depth };
      };
      const projected = corners.map(p => unit(...p));
      const x0 = Math.min(...projected.map(p => p.x)), x1 = Math.max(...projected.map(p => p.x));
      const y0 = Math.min(...projected.map(p => p.y)), y1 = Math.max(...projected.map(p => p.y));
      const padX = width < 530 ? 20 : 38;
      const padY = detailView ? 46 : 76;
      const fit = Math.max(.01, Math.min((width - 2 * padX) / Math.max(x1 - x0, 1), (height - 2 * padY) / Math.max(y1 - y0, 1)));
      const lens = fit * now.zoom;
      return (x, y, z) => {
        const p = unit(x, y, z);
        return { x: width / 2 + (p.x - (x0 + x1) / 2) * lens, y: height / 2 + (p.y - (y0 + y1) / 2) * lens, depth: p.depth };
      };
    }

    function geometry(project, part) {
      const { x0, x1, y0, y1, z0, z1, visible } = partBounds(part);
      const vertices = [
        project(x0, y1, z1), project(x1, y1, z1), project(x1, y0, z1), project(x0, y0, z1),
        project(x0, y1, z0), project(x1, y1, z0), project(x1, y0, z0), project(x0, y0, z0)
      ];
      const [base, edge, underside = '#181616'] = palette[part.id];
      const faces = [
        { indices: [0, 1, 2, 3], fill: base, bounds: { x0, x1, y0, y1, z: z1, visible } },
        { indices: [7, 6, 5, 4], fill: base, back: true, bounds: { x0, x1, y0, y1, z: z0, visible } },
        { indices: [4, 5, 1, 0], fill: edge },
        { indices: [3, 2, 6, 7], fill: underside },
        { indices: [1, 5, 6, 2], fill: base },
        { indices: [4, 0, 3, 7], fill: edge }
      ].map((face) => {
        const points = face.indices.map((index) => vertices[index]);
        return { ...face, points, depth: points.reduce((sum, point) => sum + point.depth, 0) / 4 };
      }).filter(({ points: [a, b, c] }) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0);
      const frontVisible = Math.cos(now.yaw) * Math.cos(now.pitch) >= 0;
      const endpoint = project(mix(x0, x1, part.anchor[0]), mix(y0, y1, part.anchor[1]), frontVisible ? z1 + 1 : z0 - 1);
      return { part, faces, endpoint, edge };
    }

    // Spread the demonstration sheets in detail view so their edges and overlap
    // remain visible during rotation. Offsets are illustrative, not measurements.
    function drawFilmStack(project, part) {
      const b = partBounds(part);
      const towardFront = Math.cos(now.yaw);
      const glazing = 1 - Math.abs(towardFront * Math.cos(now.pitch));
      const layers = towardFront >= 0 ? [-1, 0, 1] : [1, 0, -1];
      for (const layer of layers) {
        // Each free corner lifts slightly differently. Transmitted light accumulates
        // through the overlapping paths; the narrow edge has no extruded sidewall.
        const point = (u, v) => {
          const lift = u * u * (.32 + .68 * v * v);
          const sag = Math.sin(Math.PI * u) * (1 - .65 * v);
          const x = mix(b.x0, b.x1, u) * .74 + layer * 43 - lift * (3 + layer);
          const y = mix(b.y1, b.y0, v) * .89 + layer * 2 - sag * (3 + layer) + lift * 4;
          const z = b.z1 + layer * 8 + lift * (17 + layer * 4) - sag * 4;
          return project(x, y, z);
        };
        const outline = [];
        for (let i = 0; i <= 16; i++) outline.push(point(i / 16, 0));
        for (let i = 1; i <= 8; i++) outline.push(point(1, i / 8));
        for (let i = 15; i >= 0; i--) outline.push(point(i / 16, 1));
        outline.push(point(0, .5));
        ctx.save();
        path(ctx, outline);
        ctx.clip();
        const left = point(0, .78), right = point(1, .28);
        const body = ctx.createLinearGradient(left.x, left.y, right.x, right.y);
        body.addColorStop(0, 'rgba(149,144,174,.36)');
        body.addColorStop(.27, 'rgba(187,186,201,.48)');
        body.addColorStop(.68, 'rgba(222,218,216,.51)');
        body.addColorStop(1, 'rgba(165,174,183,.32)');
        ctx.fillStyle = body;
        ctx.fill();

        // Broad light spilling from below the sample, as on the optical-stack
        // display. Its warmer core stays in place while reflected bands travel.
        const light = point(.40 - layer * .12, 1.12);
        const top = point(.40 - layer * .12, .08);
        const radius = Math.max(1, Math.hypot(light.x - top.x, light.y - top.y));
        const transmitted = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, radius);
        transmitted.addColorStop(0, 'rgba(255,226,220,.78)');
        transmitted.addColorStop(.32, 'rgba(242,208,221,.47)');
        transmitted.addColorStop(.72, 'rgba(171,158,208,.19)');
        transmitted.addColorStop(1, 'rgba(137,132,174,0)');
        ctx.fillStyle = transmitted;
        ctx.fill();

        // Smooth angular spread of the area lamp on a satin surface. The free
        // edge curves away from the lamp, giving a nearby darker reflection.
        const reflectedAt = .60 + .34 * Math.sin(now.yaw + layer * .28);
        const start = point(reflectedAt - .33, .48);
        const end = point(reflectedAt + .21, .43 + .12 * Math.sin(now.pitch));
        const reflection = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
        reflection.addColorStop(0, 'rgba(241,239,236,0)');
        reflection.addColorStop(.30, 'rgba(241,239,236,.04)');
        reflection.addColorStop(.59, 'rgba(251,246,235,.22)');
        reflection.addColorStop(.72, 'rgba(252,250,243,.30)');
        reflection.addColorStop(.82, 'rgba(231,237,240,.12)');
        reflection.addColorStop(.92, 'rgba(79,81,88,.07)');
        reflection.addColorStop(1, 'rgba(79,81,88,0)');
        ctx.fillStyle = reflection;
        ctx.fill();
        ctx.restore();

        path(ctx, outline);
        const rim = ctx.createLinearGradient(left.x, left.y, right.x, right.y);
        rim.addColorStop(0, 'rgba(224,217,244,.45)');
        rim.addColorStop(.37, 'rgba(179,189,197,.13)');
        rim.addColorStop(.86, 'rgba(214,228,233,.52)');
        rim.addColorStop(1, 'rgba(249,246,240,.86)');
        ctx.strokeStyle = rim;
        ctx.lineWidth = .55 + .32 * glazing;
        ctx.stroke();
      }
    }

    function draw(time) {
      requestId = 0;
      const elapsed = lastTime ? time - lastTime : 16;
      lastTime = time;
      let moving = false;
      for (const key of Object.keys(now)) {
        if (Math.abs(now[key] - goal[key]) <= .0015 || reduce.matches) {
          now[key] = goal[key];
        } else {
          now[key] = mix(now[key], goal[key], 1 - Math.exp(-Math.min(elapsed, 40) / (key === 'split' ? 115 : 75)));
          moving = true;
        }
      }
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      leadCtx.clearRect(0, 0, width, height);
      const project = cameraProject();
      const shape = displayedParts().map((part) => geometry(project, part));
      const faces = window.TVDepth.sortFaces(shape.flatMap((item) => item.faces.map((face) => ({ ...face, item })))
        .filter(({ points }) => points.some(p => p.x >= 0) && points.some(p => p.x <= width) && points.some(p => p.y >= 0) && points.some(p => p.y <= height)));
      hitFaces = faces;
      let macroRendered = false;
      if (lensMacro) {
        const b = partBounds(shape[0].part);
        const points = [[b.x0,b.y1],[b.x1,b.y1],[b.x1,b.y0],[b.x0,b.y0]]
          .map(([x,y]) => project(x,y,b.z1));
        macroRendered = window.TVOpticalRenderer.render(ctx,width,height,{
          points, moving, raised:project(b.x0,b.y1,b.z1+(b.x1-b.x0)/7),
          eye:[Math.sin(now.yaw)*Math.cos(now.pitch),-Math.sin(now.pitch)],
          lit:window.TVMaterials.backlightLit
        });
      }
      const filmDetail = detailView && selected === 'optics';
      if (filmDetail) drawFilmStack(project, shape[0].part);
      for (const { points, fill, bounds, back, item: { part, edge } } of faces) {
        if (filmDetail || macroRendered) continue;
        const focus = selected === part.id;
        const energized = signal === part.id;
        const thinEdge = detailView && (part.id === 'optics' || part.id === 'backlight');
        const emphasized = !thinEdge && (focus || energized);
        ctx.globalAlpha = 1;
        path(ctx, points);
        ctx.fillStyle = fill;
        ctx.fill();
        if (bounds) {
          const lensSurface = detailView && !lensMacro && part.id === 'backlight' && !back &&
            window.TVOpticalRenderer.render(ctx,width,height,{
              points, eye:[Math.sin(now.yaw), -Math.sin(now.pitch)], lit:window.TVMaterials.backlightLit
            });
          if (!lensSurface) paintTexture(ctx, getTexture(part, back), project, bounds, points, part.id === 'lcd', back, lensMacro);
        }
        if (selected && !focus) { path(ctx, points); ctx.fillStyle = '#080b1088'; ctx.fill(); }
        path(ctx, points);
        ctx.strokeStyle = emphasized ? '#ffe1a9' : edge;
        ctx.lineWidth = emphasized ? 1.55 : thinEdge ? .55 : .75;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      hotspots.hidden = detailView;
      if (!detailView) {
        const order = ['optics', 'processor', 'driver', 'audio', 'lcd', 'backlight', 'power', 'chassis'];
        for (const { part, endpoint } of shape) {
          const index = order.indexOf(part.id);
          const x = width * ((index % 4 + .5) / 4);
          const y = index < 4 ? 30 : height - 30;
          const button = buttons[part.id];
          button.style.left = `${x}px`;
          button.style.top = `${y}px`;
          if (endpoint.x < 0 || endpoint.x > width || endpoint.y < 0 || endpoint.y > height) continue;
          const active = selected === part.id || signal === part.id;
          const edgeY = y + (index < 4 ? 19 : -19);
          leadCtx.strokeStyle = active ? '#f8c78c' : '#b8c5ce55';
          leadCtx.fillStyle = active ? '#ffe7bb' : '#ccd6df';
          leadCtx.lineWidth = active ? 1.3 : .65;
          leadCtx.beginPath();
          leadCtx.moveTo(endpoint.x, endpoint.y);
          leadCtx.lineTo(endpoint.x, mix(endpoint.y, edgeY, .6));
          leadCtx.lineTo(x, edgeY);
          leadCtx.stroke();
          leadCtx.beginPath();
          leadCtx.arc(endpoint.x, endpoint.y, active ? 3 : 1.8, 0, Math.PI * 2);
          leadCtx.fill();
        }
      }
      if (moving) schedule();
      else lastTime = 0;
    }

    function resize() {
      width = Math.round(container.clientWidth);
      height = Math.round(container.clientHeight);
      const dpi = Math.min(devicePixelRatio || 1, 2);
      for (const surface of [canvas, leads]) {
        surface.width = Math.round(width * dpi);
        surface.height = Math.round(height * dpi);
        surface.getContext('2d').setTransform(dpi, 0, 0, dpi, 0, 0);
      }
      schedule();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    reduce.addEventListener?.('change', schedule);
    resize();

    function focusSelected() {
      goal.zoom = 1;
      schedule();
    }

    function setDetailView(enabled, macro = false) {
      detailView = Boolean(enabled && selected);
      lensMacro = detailView && selected === 'backlight' && macro;
      container.dataset.detailView = String(detailView);
      goal.zoom = 1;
      options.onViewChange?.(detailView,lensMacro);
      schedule();
    }

    function setView(view) {
      const preset = { angle: [.62, .1], front: [0, 0], back: [Math.PI, 0] }[view];
      if (!preset) return;
      goal.yaw += Math.atan2(Math.sin(preset[0] - goal.yaw), Math.cos(preset[0] - goal.yaw));
      goal.pitch = preset[1];
      goal.zoom = 1;
      options.onAngleChange?.(view);
      schedule();
    }

    function setSelected(id) {
      selected = Object.hasOwn(buttons, id) ? id : null;
      if (!selected) setDetailView(false);
      else if (lensMacro && selected !== 'backlight') setDetailView(true);
      for (const [key, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', String(key === selected));
      focusSelected();
    }

    function setMode(nextMode) {
      if (nextMode !== 'exploded' && nextMode !== 'section') return;
      mode = nextMode;
      setDetailView(false);
      goal.split = mode === 'exploded' ? 1 : 0;
      focusSelected();
    }

    function reset() {
      setDetailView(false);
      const split = goal.split;
      const yaw = goal.yaw + Math.atan2(Math.sin(home.yaw - goal.yaw), Math.cos(home.yaw - goal.yaw));
      Object.assign(goal, home, { split, yaw });
      options.onAngleChange?.('angle');
      if (selected) focusSelected();
      schedule();
    }

    function zoomBy(delta) {
      if (!Number.isFinite(delta) || delta === 0) return;
      goal.zoom = clamp(goal.zoom + (Math.abs(delta) > .3 ? Math.sign(delta) * .13 : delta), .55, 2.7);
      schedule();
    }

    function rotate(dx, dy) {
      goal.yaw += dx;
      goal.pitch = clamp(goal.pitch + dy, -.82, .82);
      options.onAngleChange?.(null);
      schedule();
    }

    function pointerDown(event) {
      if (event.button !== 0 || contacts.size > 1 || (contacts.size && event.pointerType !== 'touch')) return;
      canvas.setPointerCapture(event.pointerId);
      const contact = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
      contacts.set(event.pointerId, contact);
      if (contacts.size === 1) drag = contact;
      else drag = null;
    }
    function pointerMove(event) {
      const contact = contacts.get(event.pointerId);
      if (!contact) return;
      const dx = event.clientX - contact.x;
      const dy = event.clientY - contact.y;
      contact.distance += Math.abs(dx) + Math.abs(dy);
      contact.x = event.clientX;
      contact.y = event.clientY;
      if (contacts.size === 2) {
        const [a, b] = contacts.values();
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDistance > 0) zoomBy(clamp((distance / pinchDistance - 1) * goal.zoom, -.2, .2));
        pinchDistance = distance;
      } else if (drag && contact.distance > 4) {
        rotate(dx * -.009, dy * .008);
      }
    }
    function pointerUp(event) {
      if (!contacts.has(event.pointerId)) return;
      contacts.delete(event.pointerId);
      pinchDistance = null;
      const isClick = drag?.id === event.pointerId && drag.distance <= 4 && event.type === 'pointerup';
      drag = null;
      if (contacts.size) {
        [drag] = contacts.values();
        drag.distance = 5;
      }
      if (!isClick) return;
      const bounds = canvas.getBoundingClientRect();
      const point = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      const face = hitFaces.findLast((entry) => inside(point, entry.points));
      if (face) options.onSelect?.(face.item.part.id);
    }
    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    canvas.addEventListener('pointerup', pointerUp);
    canvas.addEventListener('pointercancel', pointerUp);
    canvas.addEventListener('lostpointercapture', pointerUp);
    canvas.addEventListener('wheel', (event) => {
      if (!event.ctrlKey && !event.metaKey && document.activeElement !== canvas) return;
      event.preventDefault();
      zoomBy(clamp(-event.deltaY * .002, -.24, .24));
    }, { passive: false });
    canvas.addEventListener('keydown', (event) => {
      const actions = {
        ArrowLeft: () => rotate(.16, 0),
        ArrowRight: () => rotate(-.16, 0),
        ArrowUp: () => rotate(0, -.12),
        ArrowDown: () => rotate(0, .12),
        '+': () => zoomBy(.16),
        '=': () => zoomBy(.16),
        '-': () => zoomBy(-.16),
        '0': reset
      };
      if (!Object.hasOwn(actions, event.key)) return;
      event.preventDefault();
      actions[event.key]();
    });

    function setSignalStage(id) {
      signal = Object.hasOwn(buttons, id) ? id : null;
      for (const [key, button] of Object.entries(buttons)) button.classList.toggle('is-signal', key === signal);
      schedule();
    }

    function setBacklightLit(lit) {
      updateBacklightMaterial(lit);
      schedule();
    }

    return { setMode, setSelected, reset, zoomBy, setSignalStage, setDetailView, setView, setBacklightLit };
  }

  window.TVModel = { mount, parts: parts.map(({id, label, size}) => ({id, label, size})) };
})();
