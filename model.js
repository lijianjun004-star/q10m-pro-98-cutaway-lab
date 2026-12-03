(() => {
  'use strict';

  const parts = [
    { id: 'lcd', label: '液晶面板', pin: [.16, .83], mobilePin: [.16, .89], anchor: [.45, .22], position: [0, 0, 225], size: [474, 272, 8], cut: .44, sectionZ: 27 },
    { id: 'optics', label: '量子点与光学膜', pin: [.36, .15], mobilePin: [.17, .10], anchor: [.91, .82], position: [0, 0, 114], size: [462, 260, 8], cut: .54, sectionZ: 19 },
    { id: 'backlight', label: 'Mini LED 背光', pin: [.58, .86], mobilePin: [.51, .89], anchor: [.91, .24], position: [0, 0, 10], size: [461, 258, 14], cut: .62, sectionZ: 8 },
    { id: 'processor', label: '图像处理主板', pin: [.59, .11], mobilePin: [.51, .10], anchor: [.84, .73], position: [143, 31, -124], section: [-20, 54, -13], size: [145, 149, 9] },
    { id: 'driver', label: '分区驱动板', pin: [.79, .12], mobilePin: [.83, .10], anchor: [.73, .75], position: [220, 83, -107], section: [106, 65, -13], size: [100, 65, 8] },
    { id: 'power', label: '电源板', pin: [.84, .81], mobilePin: [.86, .89], anchor: [.78, .22], position: [228, -57, -117], section: [92, -77, -13], size: [131, 107, 9] },
    { id: 'audio', label: '扬声器模组', pin: [.88, .34], mobilePin: [.86, .29], anchor: [.50, .82], position: [351, 12, -125], section: [194, 0, -14], size: [69, 218, 26] },
    { id: 'chassis', label: '金属背板', pin: [.89, .64], mobilePin: [.86, .72], anchor: [.97, .25], position: [176, 0, -183], size: [474, 272, 12], sectionZ: -35 }
  ];
  const palette = {
    lcd: ['#20252a', '#89796b'],
    optics: ['#593b33', '#ddb689'],
    backlight: ['#46301e', '#edba7b'],
    processor: ['#343126', '#a17649'],
    driver: ['#353533', '#a88458'],
    power: ['#3b2824', '#b08d60'],
    audio: ['#23272a', '#a88a6b'],
    chassis: ['#383a3b', '#a68a70']
  };
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const mix = (a, b, weight) => a + (b - a) * weight;

  function roundRect(ctx, x, y, w, h, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function radial(ctx, x, y, radius, colors) {
    const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
    colors.forEach(([stop, color]) => fill.addColorStop(stop, color));
    return fill;
  }

  function metal(ctx, width, height, colors) {
    const fill = ctx.createLinearGradient(0, 0, width, height);
    colors.forEach(([stop, color]) => fill.addColorStop(stop, color));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
    for (let y = 2; y < height; y += 3) {
      ctx.fillStyle = y % 5 ? '#c1ab9c0c' : '#02020215';
      ctx.fillRect(0, y, width, 1);
    }
  }

  function screw(ctx, x, y, r) {
    ctx.fillStyle = radial(ctx, x - r / 4, y - r / 3, 2 * r, [[0, '#e7c89a'], [.55, '#595451'], [1, '#151517']]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1715';
    ctx.beginPath();
    ctx.moveTo(x - r * .48, y - r * .2);
    ctx.lineTo(x + r * .48, y + r * .2);
    ctx.stroke();
  }

  function chip(ctx, x, y, w, h, label) {
    ctx.fillStyle = '#07080880';
    ctx.fillRect(x + 5, y + 7, w + 2, h + 2);
    ctx.fillStyle = '#bda485';
    for (let offset = 4; offset < w - 2; offset += 8) {
      ctx.fillRect(x + offset, y - 5, 3, h + 10);
    }
    for (let offset = 4; offset < h - 2; offset += 8) {
      ctx.fillRect(x - 5, y + offset, w + 10, 3);
    }
    roundRect(ctx, x, y, w, h, 3, '#1b1c1d', '#8d7962');
    roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 2, null, '#b4a49048');
    if (label) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#dfbd8b';
      ctx.font = '600 12px system-ui';
      ctx.fillText(label, x + w / 2, y + h / 2, w - 8);
    }
  }

  function drawBoard(ctx, w, h, kind) {
    metal(ctx, w, h, [[0, '#55503a'], [.2, '#252b23'], [.62, '#20251f'], [1, '#101411']]);
    const random = (seed) => Math.abs((Math.sin(seed * 149.57) * 8061.13) % 1);
    for (let i = 0; i < 69; i++) {
      const start = random(i + 3) * w;
      const end = random(i + 761) * w;
      const y = random(i + 731) * h;
      const top = (i % 2) * h;
      ctx.strokeStyle = i % 3 ? '#c49b5a6a' : '#dfba77a0';
      ctx.beginPath();
      ctx.moveTo(start, top);
      ctx.lineTo(start, y);
      ctx.lineTo(end, y + (top === 0 ? 22 : -22));
      ctx.stroke();
      ctx.fillStyle = '#dfad70a0';
      ctx.fillRect(end - 2, y + (top === 0 ? 20 : -24), 4, 4);
    }
    if (kind === 'processor') {
      chip(ctx, w * .32, h * .29, w * .36, h * .36, 'SoC');
      chip(ctx, w * .09, h * .16, w * .13, h * .42);
      chip(ctx, w * .77, h * .19, w * .13, h * .38);
      for (let i = 0; i < 7; i++) {
        roundRect(ctx, 23 + i * 33, h - 30, 17, 15, 2, '#d6b58a', '#fff2c65f');
      }
    } else if (kind === 'driver') {
      for (let i = 0; i < 4; i++) {
        chip(ctx, w * (.083 + i * .22), h * .28, w * .16, h * .45);
      }
      ctx.fillStyle = '#dfc9ae';
      ctx.fillRect(w * .19, h - 19, w * .62, 11);
    } else {
      roundRect(ctx, w * .34, h * .21, w * .31, h * .51, 5, '#67402a', '#d9b085');
      ctx.fillStyle = '#cda86f';
      for (let i = 0; i < 7; i++) {
        ctx.fillRect(w * .36 + i * (w * .043), h * .24, 2, h * .46);
      }
      [w * .20, w * .79].forEach((x, index) => {
        const y = h * (.45 + index * .1);
        ctx.fillStyle = radial(ctx, x - 7, y - 7, w * .17, [[0, '#bfb8ad'], [.5, '#5c5d57'], [.72, '#313536'], [1, '#090a0b']]);
        ctx.beginPath();
        ctx.arc(x, y, w * .105, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]].forEach(([x, y]) => screw(ctx, x, y, 4.7));
  }

  function speaker(ctx, x, y, radius) {
    const bands = [
      [1, '#848181', '#3a3737', '#171719'],
      [.86, '#5d5750', '#161619', '#2d2b2a'],
      [.72, '#96724e', '#443623', '#1b1816'],
      [.56, '#544e47', '#292624', '#161514'],
      [.27, '#b2a089', '#3a362f', '#161514']
    ];
    for (const [scale, shine, base, edge] of bands) {
      const r = radius * scale;
      ctx.fillStyle = radial(ctx, x - r * .36, y - r * .42, r * 1.54, [[0, shine], [.68, base], [1, edge]]);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#d9c1ab55';
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const angle = Math.PI * (.25 + i * .5);
      screw(ctx, x + Math.cos(angle) * radius * .92, y + Math.sin(angle) * radius * .92, radius * .046);
    }
  }

  function texture(part) {
    const bitmap = document.createElement('canvas');
    const w = part.size[0] * 2;
    const h = part.size[1] * 2;
    bitmap.width = w;
    bitmap.height = h;
    const ctx = bitmap.getContext('2d');
    if (part.id === 'lcd') {
      metal(ctx, w, h, [[0, '#908677'], [.22, '#232529'], [1, '#0e1012']]);
      ctx.fillStyle = '#0c121c';
      ctx.fillRect(5, 5, w - 10, h - 10);
      return bitmap;
    }
    if (part.id === 'optics') {
      metal(ctx, w, h, [[0, '#403039'], [.29, '#6b4d58'], [.51, '#aaa287'], [.74, '#49696b'], [1, '#16232f']]);
      ctx.fillStyle = radial(ctx, w * .42, h * .53, w * .44, [[0, '#ffb85fa2'], [.39, '#c98f8450'], [1, '#14181e40']]);
      ctx.fillRect(0, 0, w, h);
      for (let y = 7; y < h - 3; y += 8) {
        for (let x = 7; x < w - 3; x += 8) {
          ctx.fillStyle = ['#f0bf6970', '#e8799b6b', '#b5e6e577'][(x + y) % 3];
          ctx.fillRect(x, y, 2, 2);
        }
      }
      roundRect(ctx, 4, 4, w - 8, h - 8, 4, null, '#f9d4b2ab');
      return bitmap;
    }
    if (part.id === 'backlight') {
      metal(ctx, w, h, [[0, '#5b4b3b'], [.34, '#34291e'], [1, '#18130d']]);
      const dx = w / 46;
      const dy = h / 26;
      for (let row = 0; row < 26; row++) {
        for (let col = 0; col < 46; col++) {
          const x = (col + .5) * dx;
          const y = (row + .5) * dy;
          const heat = Math.exp(-((col - 26) ** 2 + (row - 15) ** 2) / 124);
          ctx.fillStyle = `rgba(255,181,83,${.12 + heat * .38})`;
          ctx.fillRect(x - 7, y - 7, 14, 14);
          ctx.fillStyle = `rgba(255,227,167,${.38 + heat * .61})`;
          ctx.fillRect(x - 4, y - 4, 8, 8);
          ctx.fillStyle = `rgba(255,250,220,${.26 + heat * .73})`;
          ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
        }
      }
      return bitmap;
    }
    if (part.id === 'audio') {
      metal(ctx, w, h, [[0, '#535253'], [.32, '#262728'], [1, '#4b4440']]);
      roundRect(ctx, 4, 4, w - 8, h - 8, 4, null, '#b8a38d');
      [.18, .5, .82].forEach((y) => speaker(ctx, w / 2, h * y, w * .43));
      return bitmap;
    }
    if (part.id === 'chassis') {
      metal(ctx, w, h, [[0, '#76716d'], [.23, '#3c3c3d'], [.57, '#242526'], [1, '#515355']]);
      roundRect(ctx, 10, 10, w - 20, h - 20, 12, null, '#ceb298');
      roundRect(ctx, 17, 16, w - 34, h - 32, 7, '#16171a1c', '#8f817260');
      roundRect(ctx, w * .27, h * .18, w * .57, h * .69, 9, '#0d0e1040', '#7d726556');
      for (let x = w * .36; x < w * .82; x += 13) {
        roundRect(ctx, x, h * .87, 4, 27, 2, '#151618', '#92857670');
      }
      for (const x of [32, w * .30, w * .70, w - 32]) {
        for (const y of [31, h - 32]) screw(ctx, x, y, 6);
      }
      return bitmap;
    }
    drawBoard(ctx, w, h, part.id);
    return bitmap;
  }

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

  function paintTexture(ctx, image, project, bounds, clip, lcd) {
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
        const xy = (s, t) => [s * image.width * visible, t * image.height];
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
    const buttons = Object.fromEntries(parts.map((part) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tv-model-hotspot';
      button.textContent = part.label;
      button.dataset.part = part.id;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => options.onSelect?.(part.id));
      hotspots.appendChild(button);
      return [part.id, button];
    }));
    container.append(canvas, leads, hotspots);
    const ctx = canvas.getContext('2d');
    const leadCtx = leads.getContext('2d');
    if (!ctx || !leadCtx) return { setMode() {}, setSelected() {}, reset() {}, zoomBy() {}, setSignalStage() {} };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const textures = Object.fromEntries(parts.map((part) => [part.id, texture(part)]));
    const home = { yaw: .77, pitch: .12, zoom: 1, fx: 0, fy: 0, fz: 0, split: 1 };
    const now = { ...home, split: reduce.matches ? 1 : 0 };
    const goal = { ...home };
    let selected = null;
    let signal = null;
    let mode = 'exploded';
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
      const bitmap = textures.lcd;
      const art = bitmap.getContext('2d');
      const w = bitmap.width - 10;
      const h = bitmap.height - 10;
      const scale = Math.max(w / image.width, h / image.height);
      const cropW = w / scale;
      const cropH = h / scale;
      art.drawImage(image, (image.width - cropW) * .5, (image.height - cropH) * .5, cropW, cropH, 5, 5, w, h);
      schedule();
    };
    image.src = './assets/reentry.webp';

    function coordinates(part, split) {
      const [px, py, pz] = part.position;
      const [sx, sy, sz] = part.section ?? [0, 0, part.sectionZ];
      return [mix(sx, px, split), mix(sy, py, split), mix(sz, pz, split)];
    }

    function cameraProject() {
      const { yaw, pitch, zoom, fx, fy, fz, split } = now;
      const sx = Math.sin(yaw);
      const cx = Math.cos(yaw);
      const sy = Math.sin(pitch);
      const cy = Math.cos(pitch);
      const naturalCenter = mix(0, 36, split);
      const lens = Math.min((width - 28) / mix(435, 780, split), (height - 54) / mix(395, 375, split)) * zoom;
      return (x, y, z) => {
        const wx = x - naturalCenter - fx;
        const wy = y - fy;
        const wz = z - fz;
        const horizontal = wx * cx - wz * sx;
        const front = wx * sx + wz * cx;
        const vertical = wy * cy - front * sy;
        const depth = front * cy + wy * sy;
        const perspective = lens / (1 - depth / 1400);
        return { x: width * .5 + horizontal * perspective, y: height * .48 - vertical * perspective, depth };
      };
    }

    function geometry(project, part) {
      const [x, y, z] = coordinates(part, now.split);
      const [w, h, d] = part.size;
      const visible = mix(part.cut ?? 1, 1, now.split);
      const x0 = x - w / 2;
      const x1 = x0 + w * visible;
      const y0 = y - h / 2;
      const y1 = y + h / 2;
      const z0 = z - d / 2;
      const z1 = z + d / 2;
      const vertices = [
        project(x0, y1, z1), project(x1, y1, z1), project(x1, y0, z1), project(x0, y0, z1),
        project(x0, y1, z0), project(x1, y1, z0), project(x1, y0, z0), project(x0, y0, z0)
      ];
      const [base, edge] = palette[part.id];
      const faces = [
        { indices: [0, 1, 2, 3], fill: base, bounds: { x0, x1, y0, y1, z: z1, visible } },
        { indices: [7, 6, 5, 4], fill: base, bounds: part.id === 'chassis' ? { x0, x1, y0, y1, z: z0, visible } : null },
        { indices: [4, 5, 1, 0], fill: edge },
        { indices: [3, 2, 6, 7], fill: '#181616' },
        { indices: [1, 5, 6, 2], fill: base },
        { indices: [4, 0, 3, 7], fill: edge }
      ].map((face) => {
        const points = face.indices.map((index) => vertices[index]);
        return { ...face, points, depth: points.reduce((sum, point) => sum + point.depth, 0) / 4 };
      }).filter(({ points: [a, b, c] }) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0);
      const endpoint = project(mix(x0, x1, part.anchor[0]), mix(y0, y1, part.anchor[1]), z1 + 1);
      return { part, faces, endpoint, edge, planeDepth: z * Math.sign(Math.cos(now.yaw)) };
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
      const shape = parts.map((part) => geometry(project, part));
      const faces = shape.flatMap((item) => item.faces.map((face) => ({ ...face, item })))
        .sort((a, b) => a.item.planeDepth - b.item.planeDepth || a.depth - b.depth);
      hitFaces = faces;
      for (const { points, fill, bounds, item: { part, edge } } of faces) {
        const focus = selected === part.id;
        const energized = signal === part.id;
        ctx.globalAlpha = selected && !focus ? .44 : 1;
        path(ctx, points);
        ctx.fillStyle = fill;
        ctx.fill();
        if (bounds) paintTexture(ctx, textures[part.id], project, bounds, points, part.id === 'lcd');
        path(ctx, points);
        ctx.strokeStyle = focus || energized ? '#ffe1a9' : edge;
        ctx.lineWidth = focus || energized ? 1.55 : .75;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const { part, endpoint } of shape) {
        const button = buttons[part.id];
        const [pinX, pinY] = width < 530 ? part.mobilePin : part.pin;
        const x = clamp(pinX * width, button.offsetWidth * .5 + 5, width - button.offsetWidth * .5 - 5);
        const y = pinY * height;
        button.style.left = `${x}px`;
        button.style.top = `${y}px`;
        const targetX = clamp(endpoint.x, 3, width - 3);
        const targetY = clamp(endpoint.y, 3, height - 3);
        const direction = targetX < x ? 1 : -1;
        const edgeX = x - direction * button.offsetWidth / 2;
        const shoulder = edgeX - direction * Math.min(22, Math.abs(targetX - edgeX) * .35);
        const active = selected === part.id || signal === part.id;
        leadCtx.strokeStyle = active ? '#f8c78c' : '#d8a46d81';
        leadCtx.fillStyle = active ? '#ffe7bb' : '#e3b77b';
        leadCtx.lineWidth = active ? 1.4 : .8;
        leadCtx.beginPath();
        leadCtx.moveTo(targetX, targetY);
        leadCtx.lineTo((shoulder + targetX) / 2, mix(targetY, y, .58));
        leadCtx.lineTo(shoulder, y);
        leadCtx.lineTo(edgeX, y);
        leadCtx.stroke();
        leadCtx.beginPath();
        leadCtx.arc(targetX, targetY, active ? 3.2 : 2.1, 0, Math.PI * 2);
        leadCtx.fill();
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
      const part = parts.find((entry) => entry.id === selected);
      const [x, y, z] = part ? coordinates(part, goal.split) : [0, 0, 0];
      const offset = part ? .68 : 0;
      goal.fx = (x - mix(0, 36, goal.split)) * offset;
      goal.fy = y * offset;
      goal.fz = z * offset;
      goal.zoom = part ? 1.29 : 1;
      schedule();
    }

    function setSelected(id) {
      selected = Object.hasOwn(buttons, id) ? id : null;
      for (const [key, button] of Object.entries(buttons)) button.setAttribute('aria-pressed', String(key === selected));
      focusSelected();
    }

    function setMode(nextMode) {
      if (nextMode !== 'exploded' && nextMode !== 'section') return;
      mode = nextMode;
      goal.split = mode === 'exploded' ? 1 : 0;
      focusSelected();
    }

    function reset() {
      const split = goal.split;
      Object.assign(goal, home, { split });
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

    return { setMode, setSelected, reset, zoomBy, setSignalStage };
  }

  window.TVModel = { mount };
})();
