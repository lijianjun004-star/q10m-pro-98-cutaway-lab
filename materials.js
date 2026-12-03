(() => {
  'use strict';

  const cache = new Map();
  const boardTypes = new Set(['processor', 'driver', 'power']);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let backlightLit = false;

  function setBacklightLit(enabled) {
    const lit = Boolean(enabled);
    if (lit === backlightLit) return false;
    backlightLit = lit;
    cache.delete('backlight:front');
    return true;
  }

  function box(ctx, x, y, width, height, radius, fill, edge) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
  }

  function line(ctx, points, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function disk(ctx, x, y, radius, fill, edge) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
  }

  function linear(ctx, x0, y0, x1, y1, stops) {
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [position, color] of stops) gradient.addColorStop(position, color);
    return gradient;
  }

  function sheen(ctx, x, y, radius, center, outer) {
    const gradient = ctx.createRadialGradient(x - radius * .3, y - radius * .32, 0, x, y, radius);
    gradient.addColorStop(0, center);
    gradient.addColorStop(1, outer);
    return gradient;
  }

  function text(ctx, value, x, y, size = 9, color = '#e8e9e2') {
    ctx.font = '600 ' + size + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  function surround(ctx, w, h, color, edge, inset = 6) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    box(ctx, inset, inset, w - 2 * inset, h - 2 * inset, 5, null, edge);
  }

  function hole(ctx, x, y, radius = 5) {
    disk(ctx, x, y, radius + 2, '#b5ae92', '#6b6659');
    disk(ctx, x, y, radius, '#242a29', '#eee6cba0');
    disk(ctx, x + radius * .16, y + radius * .2, radius * .62, '#0b0e10');
  }

  function screw(ctx, x, y, radius = 5) {
    disk(ctx, x, y, radius + 1, '#171d23');
    disk(ctx, x, y, radius, sheen(ctx, x, y, radius, '#fbfbf4', '#535e63'), '#acb6b5');
    line(ctx, [[x - radius * .48, y], [x + radius * .48, y]], '#292c31', 1.1);
    line(ctx, [[x, y - radius * .48], [x, y + radius * .48]], '#292c31', 1.1);
  }

  function via(ctx, x, y, radius = 1.8) {
    disk(ctx, x, y, radius, '#b8a466');
    disk(ctx, x, y, radius * .52, '#263b34');
  }

  function route(ctx, points, color = '#72a48585', width = 1.4) {
    line(ctx, points, color, width);
    via(ctx, ...points[0]);
    via(ctx, ...points[points.length - 1]);
  }

  function resistor(ctx, x, y, width = 10, height = 4, color = '#8d7d64') {
    box(ctx, x, y, width, height, 1, color);
    ctx.fillStyle = '#cbd0c2';
    ctx.fillRect(x, y, 2, height);
    ctx.fillRect(x + width - 2, y, 2, height);
  }

  function passiveBank(ctx, x, y, count, columns, gapX = 14, gapY = 8) {
    const colors = ['#706c60', '#927b53', '#3c4642'];
    for (let i = 0; i < count; i++) {
      resistor(ctx, x + (i % columns) * gapX, y + Math.floor(i / columns) * gapY, 9, 4, colors[i % 3]);
    }
  }

  function packageIC(ctx, x, y, w, h, pins, label = '') {
    ctx.fillStyle = '#9ea6a0';
    const inset = Math.min(7, w * .13);
    for (let i = 0; i < pins; i++) {
      const fraction = (i + .5) / pins;
      const pinX = x + inset + (w - inset * 2) * fraction;
      const pinY = y + inset + (h - inset * 2) * fraction;
      ctx.fillRect(pinX - .9, y - 4, 1.8, h + 8);
      ctx.fillRect(x - 4, pinY - .9, w + 8, 1.8);
    }
    box(ctx, x + 2, y + 3, w + 1, h + 1, 3, '#03060675');
    const lid = linear(ctx, x, y, x + w, y + h, [[0, '#545a5a'], [.26, '#232929'], [1, '#111715']]);
    box(ctx, x, y, w, h, 3, lid, '#8b9186');
    box(ctx, x + 3, y + 3, w - 6, h - 6, 2, null, '#ccd1bd35');
    disk(ctx, x + 6, y + 6, 1.5, '#c0c0a9');
    if (label) text(ctx, label, x + w / 2, y + h / 2, Math.min(13, w * .19), '#bec6ba');
  }

  function ribbon(ctx, x, y, w, h, contacts) {
    box(ctx, x, y, w, h, 2, '#d7d5c6', '#666d61');
    box(ctx, x + 3, y + 3, w - 6, h - 6, 1, '#242a2b');
    ctx.fillStyle = '#c9ae75';
    for (let i = 0; i < contacts; i++) {
      ctx.fillRect(x + 5 + i * (w - 10) / contacts, y + 4, Math.min(2, w / contacts * .45), h * .38);
    }
    ctx.fillStyle = '#8a8e85';
    ctx.fillRect(x + 2, y + h - 4, w - 4, 3);
  }

  function shield(ctx, x, y, w, h) {
    const silver = linear(ctx, x, y, x, y + h, [[0, '#d9e0dc'], [.2, '#868f91'], [.56, '#cdd4d2'], [1, '#5d696f']]);
    box(ctx, x, y, w, h, 3, silver, '#33494a');
    box(ctx, x + 4, y + 4, w - 8, h - 8, 2, '#142324', '#f2f0e276');
    ctx.fillStyle = '#a1a6a4';
    ctx.fillRect(x + 7, y + h - 8, w - 14, 3);
  }

  function pcb(ctx, w, h, kind, rear) {
    const colors = {
      processor: ['#32664e', '#1b4939', '#0c3029'],
      driver: ['#457d66', '#255b49', '#17382f'],
      power: ['#d5ba76', '#b29855', '#7d6640']
    }[kind];
    const coating = linear(ctx, 0, 0, w, h, [[0, colors[0]], [.46, colors[1]], [1, colors[2]]]);
    surround(ctx, w, h, coating, kind === 'power' ? '#f4d997bb' : '#c1d4ad9a', 5);
    for (const x of [15, w - 15]) {
      for (const y of [15, h - 15]) hole(ctx, x, y, 5.5);
    }
    if (kind === 'power') {
      const barrier = w * .49;
      box(ctx, barrier - 9, 1, 18, h - 2, 1, '#e0ca8f', '#f7e4a8');
      line(ctx, [[barrier - 13, 7], [barrier - 13, h - 7]], '#51422599');
      line(ctx, [[barrier + 13, 7], [barrier + 13, h - 7]], '#51422599');
      for (const f of [.17, .47, .77]) box(ctx, barrier - 2, h * f, 4, h * .10, 2, '#49402f', '#f1dfad');
      text(ctx, '高压', w * .11, h * .09, 10, '#463724');
      text(ctx, '低压', w * .86, h * .09, 10, '#463724');
    }
    if (rear) {
      drawSolderSide(ctx, w, h, kind);
      return;
    }
    if (kind === 'processor') drawProcessor(ctx, w, h);
    if (kind === 'driver') drawDriver(ctx, w, h);
    if (kind === 'power') drawPower(ctx, w, h);
  }

  function drawProcessor(ctx, w, h) {
    const center = w * .50;
    const row = h * .48;
    for (let i = 0; i < 8; i++) {
      const offset = i * 5;
      for (const sign of [-1, 1]) {
        route(ctx, [[center + sign * (41 + offset), row - 21 + offset],
          [center + sign * (85 + offset), row - 21 + offset],
          [center + sign * (85 + offset), h * .24 + offset],
          [center + sign * (132 + offset), h * .24 + offset]]);
        route(ctx, [[center + sign * (15 + offset), row + 43],
          [center + sign * (15 + offset), h * .65 + offset],
          [center + sign * (85 + offset), h * .65 + offset],
          [center + sign * (85 + offset), h * .81 + offset]]);
      }
    }
    passiveBank(ctx, w * .15, h * .23, 24, 6);
    passiveBank(ctx, w * .64, h * .19, 21, 7);
    passiveBank(ctx, w * .19, h * .73, 15, 5);
    passiveBank(ctx, w * .59, h * .70, 24, 8);
    packageIC(ctx, w * .39, h * .38, w * .22, h * .21, 13, 'SoC');
    packageIC(ctx, w * .18, h * .36, w * .12, h * .15, 8);
    packageIC(ctx, w * .69, h * .37, w * .13, h * .14, 8);
    packageIC(ctx, w * .28, h * .63, w * .10, h * .075, 6);
    packageIC(ctx, w * .66, h * .56, w * .088, h * .09, 5);
    for (let i = 0; i < 4; i++) shield(ctx, w * .18 + i * 62, h * .875, 48, h * .078);
    ribbon(ctx, w * .23, h * .10, w * .31, 13, 34);
    ribbon(ctx, w * .61, h * .10, w * .25, 13, 27);
    line(ctx, [[w * .07, h * .27], [w * .07, h * .83], [w * .11, h * .83]], '#cedec486', 1.3);
    box(ctx, w * .36, h * .35, w * .28, h * .27, 3, null, '#d7dec182');
  }

  function drawDriver(ctx, w, h) {
    const channel = w * .163;
    const start = w * .094;
    ribbon(ctx, w * .18, h * .87, w * .64, h * .074, 74);
    ribbon(ctx, w * .11, h * .07, w * .23, h * .07, 20);
    ribbon(ctx, w * .66, h * .07, w * .23, h * .07, 20);
    for (let group = 0; group < 5; group++) {
      const x = start + group * channel;
      for (let pin = 0; pin < 7; pin++) {
        const lineX = x + 9 + pin * 6;
        route(ctx, [[lineX, h * .28], [lineX, h * .70 + pin * 2], [lineX + (pin - 3) * 2, h * .70 + pin * 2],
          [lineX + (pin - 3) * 2, h * .87]]);
      }
      box(ctx, x - 3, h * .20, channel - 6, h * .60, 2, null, '#c7d8b267');
      packageIC(ctx, x + 7, h * .42, channel - 20, h * .21, 9);
      passiveBank(ctx, x + 5, h * .24, 8, 4, 12, 7);
      passiveBank(ctx, x + 14, h * .68, 4, 4, 11, 7);
    }
    line(ctx, [[w * .13, h * .83], [w * .87, h * .83]], '#bcd7ba77', 1);
  }

  function capacitor(ctx, x, y, radius, color) {
    disk(ctx, x + 3, y + 4, radius + 1, '#30281c70');
    disk(ctx, x, y, radius, '#282a2b', '#3f433c');
    disk(ctx, x, y, radius * .83, sheen(ctx, x, y, radius, '#e7e5d9', '#81877f'), '#b1b5a9');
    line(ctx, [[x - radius * .45, y], [x + radius * .45, y]], '#626b63', 1.4);
    line(ctx, [[x, y - radius * .45], [x, y + radius * .45]], '#626b63', 1.4);
    ctx.beginPath();
    ctx.arc(x, y, radius * .94, -.45, 1.1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function heatsink(ctx, x, y, w, h) {
    box(ctx, x, y, w, h, 2, '#535754', '#c8c9b9');
    const edge = linear(ctx, x, y, x + w, y, [[0, '#818987'], [.38, '#eff0de'], [1, '#9fa4a1']]);
    for (let offset = 4; offset < w - 3; offset += 7) {
      box(ctx, x + offset, y + 3, 3, h - 6, 1, edge, '#cbcdb678');
    }
  }

  function drawPower(ctx, w, h) {
    const traces = '#715537ac';
    for (const sign of [-1, 1]) {
      for (let track = 0; track < 4; track++) {
        const x = w * (.5 + sign * .27) + sign * track * 10;
        route(ctx, [[x, h * .17], [x, h * .80], [x - sign * 36, h * .80]], traces, 3);
      }
    }
    disk(ctx, w * .20, h * .30, 34, '#493f27', '#ac8750');
    disk(ctx, w * .20, h * .30, 26, '#bd743a');
    for (let i = 0; i < 21; i++) {
      const angle = i * Math.PI * 2 / 21;
      const x = w * .20;
      const y = h * .30;
      line(ctx, [[x + Math.cos(angle) * 14, y + Math.sin(angle) * 14],
        [x + Math.cos(angle) * 30, y + Math.sin(angle) * 30]], i % 3 ? '#875135' : '#f0ad66', 2.6);
    }
    disk(ctx, w * .20, h * .30, 12, '#554b34');
    capacitor(ctx, w * .15, h * .60, 28, '#827b6d');
    capacitor(ctx, w * .30, h * .66, 24, '#827b6d');
    for (let i = 0; i < 3; i++) capacitor(ctx, w * .74 + i * 34, h * .37, 13, '#516a76');
    const transformer = linear(ctx, w * .42, h * .37, w * .58, h * .61, [[0, '#e9cf78'], [.48, '#c4a44d'], [1, '#665332']]);
    box(ctx, w * .405, h * .405, w * .19, h * .22, 6, '#3f4036', '#271f18');
    box(ctx, w * .438, h * .38, w * .124, h * .27, 4, transformer, '#f0d08b');
    for (let i = 1; i <= 4; i++) line(ctx, [[w * .442, h * .41 + i * h * .038],
      [w * .558, h * .41 + i * h * .038]], '#6d4e345f');
    heatsink(ctx, w * .68, h * .58, w * .20, h * .16);
    const fuseX = w * .08;
    const fuseY = h * .83;
    box(ctx, fuseX, fuseY, 60, 14, 7, '#c5c8af9d', '#e4e7d1');
    line(ctx, [[fuseX + 8, fuseY + 7], [fuseX + 52, fuseY + 7]], '#87674c', 2);
    for (const cap of [0, 50]) box(ctx, fuseX + cap, fuseY, 10, 14, 2, '#8f9895', '#dddcc1');
    ribbon(ctx, w * .69, h * .85, w * .24, h * .085, 13);
  }

  function drawSolderSide(ctx, w, h, kind) {
    const power = kind === 'power';
    const sections = power ? [[.10, .39], [.61, .90]] : [[.10, .90]];
    const color = power ? '#725d39a8' : '#73957ca5';
    for (const [start, end] of sections) {
      for (let bank = 0; bank < 3; bank++) {
        const y = h * (.22 + bank * .24);
        for (let pin = 0; pin < 14; pin++) {
          const x = w * (start + (end - start) * pin / 14);
          const destination = x + (pin % 3 - 1) * 7;
          route(ctx, [[x, y], [x, y + 15 + pin % 4 * 4], [destination, y + 15 + pin % 4 * 4],
            [destination, y + 33]], color, power ? 2.6 : 1.2);
          disk(ctx, x, y, power ? 3.7 : 2.3, '#cbbf9e', '#776c58');
          disk(ctx, x - .45, y - .65, .9, '#f1e9c9');
        }
      }
    }
    if (!power) {
      box(ctx, w * .36, h * .40, w * .28, h * .20, 3, null, '#d2e5bb76');
      for (let x = w * .39; x < w * .62; x += 6) {
        for (let y = h * .43; y < h * .59; y += 6) via(ctx, x, y, 1.4);
      }
    }
  }

  function drawLCD(ctx, w, h, rear) {
    const metal = linear(ctx, 0, 0, w, h, [[0, '#4e575d'], [.16, '#171e24'], [.68, '#111a22'], [1, '#58616a']]);
    surround(ctx, w, h, metal, '#bdc9d2ad', 2);
    if (rear) {
      box(ctx, 10, 11, w - 20, h - 22, 2, '#38434c', '#9ca9af9c');
      box(ctx, w * .10, h * .79, w * .80, h * .14, 2, '#232a2f', '#a4b0ab53');
      for (const f of [.22, .46, .70]) ribbon(ctx, w * f, h * .85, w * .11, h * .065, 17);
      for (const f of [.06, .94]) screw(ctx, w * f, h * .88, 3);
      return;
    }
    const glass = linear(ctx, 3, 3, w, h, [[0, '#162f45'], [.35, '#0b202e'], [1, '#0b141d']]);
    box(ctx, 4, 4, w - 8, h - 14, 2, glass, '#92adbd83');
    for (let y = 8; y < h - 13; y += 3) {
      line(ctx, [[5, y], [w - 5, y]], '#9dc7df17', .5);
    }
    for (let x = 9; x < w - 7; x += 2.5) {
      const color = ['#66a9ed18', '#53d5b817', '#c489e014'][Math.round((x - 9) / 2.5) % 3];
      line(ctx, [[x, 5], [x, h - 11]], color, .6);
    }
    line(ctx, [[6, h - 8], [w - 6, h - 8]], '#bcc9cf45', .7);
    text(ctx, 'TCL', w / 2, h - 4.7, 6, '#dde2e3');
  }

  function drawOptics(ctx, w, h, rear) {
    // Offset the display samples as in the optical-stack photograph. Compositing
    // the film silhouettes keeps single-sheet margins more transparent.
    ctx.save();
    if (rear) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    for (let sheet = 0; sheet < 3; sheet++) {
      const x = w * (.018 + sheet * .096);
      const top = h * (.018 + sheet * .008);
      const right = x + w * .77;
      const bottom = h * (.975 - sheet * .006);
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.quadraticCurveTo(x + w * .56, top + h * .018, right, top + h * .004);
      ctx.quadraticCurveTo(right - w * .009, h * .52, right + w * .006, bottom - h * .017);
      ctx.quadraticCurveTo(x + w * .45, bottom + h * .018, x, bottom);
      ctx.closePath();
      const satin = linear(ctx, x, top + h * .43, right, bottom, [
        [0, '#aeaabe69'], [.32, '#dfdbe58e'], [.59, '#d3cbd585'],
        [.79, '#f2e8df96'], [.91, '#e4e8e57d'], [1, '#c8ced46a']
      ]);
      ctx.fillStyle = satin;
      ctx.fill();
      const spill = ctx.createRadialGradient(w * .46, h, 0, w * .46, h, h * .89);
      spill.addColorStop(0, '#ffe1ddc9');
      spill.addColorStop(.48, '#ded1ef44');
      spill.addColorStop(1, '#afa6c500');
      ctx.fillStyle = spill;
      ctx.fill();
      ctx.strokeStyle = '#ececf17a';
      ctx.lineWidth = .45;
      ctx.stroke();
    }
    ctx.restore();
  }

  function makeBacklightLens(lit) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 48;
    const ctx = sprite.getContext('2d');
    disk(ctx, 24.5, 25, 10.7, '#464b591f');
    disk(ctx, 24, 24, 10.2, sheen(ctx, 24, 24, 10.2, '#fcffffcf', '#a1adb13b'));
    disk(ctx, 24, 24, 8.9, sheen(ctx, 24, 24, 8.9, '#b3baba05', '#fdffff5e'));
    box(ctx, 21.3, 23.0, 5.4, 2.0, .3, '#a09a83a0');
    box(ctx, 22.6, 22.6, 2.8, 2.8, .3, '#8b989e');
    disk(ctx, 20.8, 20.6, 1.55, '#ffffffc9');
    if (lit) {
      const light = ctx.createRadialGradient(24, 24, 0, 24, 24, 23);
      light.addColorStop(0, '#f0faff');
      light.addColorStop(.08, '#e2f5ff');
      light.addColorStop(.18, '#8bcaffda');
      light.addColorStop(.34, '#528fe482');
      light.addColorStop(.55, '#3b6bd724');
      light.addColorStop(.74, '#315dcc00');
      light.addColorStop(1, '#315dcc00');
      disk(ctx, 24, 24, 23, light);
    }
    return sprite;
  }

  function drawBacklight(ctx, w, h, rear) {
    if (rear) {
      const backing = linear(ctx, 0, 0, w * .7, h, [[0, '#cacdcf'], [.52, '#a4aaae'], [1, '#8b9398']]);
      ctx.fillStyle = backing;
      ctx.fillRect(0, 0, w, h);
      box(ctx, 2.5, 2.5, w - 5, h - 5, 1, null, '#e8ebeb80');
      for (const x of [w * .08, w * .92]) {
        for (const y of [h * .09, h * .91]) disk(ctx, x, y, 1.4, '#687174', '#c6ccce');
      }
      return;
    }

    if (window.TVOpticalRenderer.render(ctx,w,h,{lit:backlightLit})) return;
    const reflector = backlightLit
      ? [[0, '#252876'], [.42, '#202065'], [1, '#15164b']]
      : [[0, '#f5f5f0'], [.42, '#e4e6e2'], [1, '#c8cfcd']];
    ctx.fillStyle = linear(ctx, 0, 0, w, h, reflector);
    ctx.fillRect(0, 0, w, h);
    line(ctx, [[1.1, h - 1.1], [1.1, 1.1], [w - 1.1, 1.1]], '#fafcf8a8', .75);
    line(ctx, [[w - 1.1, 1.1], [w - 1.1, h - 1.1], [1.1, h - 1.1]], '#747e846b', .75);
    for (const x of [7, w - 7]) {
      for (const y of [7, h - 7]) disk(ctx, x, y, 1.05, '#535d66', '#cdd3d4');
    }

    // The drawing grid shows typical hardware texture, independent of product zone counts.
    const columns = 56;
    const rows = 31;
    const inset = 12;
    const cellW = (w - inset * 2) / columns;
    const cellH = (h - inset * 2) / rows;
    const lens = makeBacklightLens(backlightLit);
    const spriteSize = Math.min(cellW, cellH) * .94;
    for (let row = 0; row < rows; row++) {
      const y = inset + (row + .5) * cellH - spriteSize / 2;
      for (let column = 0; column < columns; column++) {
        const x = inset + (column + .5) * cellW - spriteSize / 2;
        ctx.drawImage(lens, x, y, spriteSize, spriteSize);
      }
    }
  }

  function drawSpeaker(ctx, x, y, radius, rear) {
    disk(ctx, x + 2, y + 3, radius + 4, '#080d13');
    disk(ctx, x, y, radius + 3, '#333d45', '#788896');
    if (rear) {
      disk(ctx, x, y, radius * .84, '#1d252d', '#607180');
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        const point = (r) => [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
        line(ctx, [point(radius * .42), point(radius * .82)], '#545f67', 4);
      }
      disk(ctx, x, y, radius * .46, sheen(ctx, x, y, radius * .46, '#71818b', '#1c262d'), '#929b9f');
      disk(ctx, x, y, radius * .18, '#27313b', '#677782');
    } else {
      disk(ctx, x, y, radius * .91, '#111922', '#718192');
      disk(ctx, x, y, radius * .77, sheen(ctx, x, y, radius * .78, '#a2afbc', '#202a37'), '#657789');
      disk(ctx, x, y, radius * .65, sheen(ctx, x, y, radius * .67, '#768692', '#101b29'), '#9daab580');
      for (let f = .60; f > .25; f -= .046) {
        disk(ctx, x, y, radius * f, null, '#c5d0d344');
      }
      disk(ctx, x, y, radius * .28, sheen(ctx, x, y, radius * .29, '#d4d9dd', '#2a3544'), '#576976');
      disk(ctx, x, y, radius * .88, null, '#6b7b8a9e');
    }
    for (const [dx, dy] of [[.71, .71], [.71, -.71], [-.71, .71], [-.71, -.71]]) {
      screw(ctx, x + dx * radius, y + dy * radius, 2.2);
    }
  }

  function drawAudio(ctx, w, h, rear) {
    const enclosure = linear(ctx, 0, 0, w, 0, [[0, '#445262'], [.13, '#161e28'], [.72, '#292e33'], [1, '#526373']]);
    surround(ctx, w, h, enclosure, '#8c9ba5', 5);
    box(ctx, 15, 11, w - 30, h - 22, 8, '#13181c', '#6d7c879c');
    for (const f of [.24, .69]) drawSpeaker(ctx, w / 2, h * f, Math.min(w * .36, h * .16), rear);
    for (const f of [.07, .50, .93]) {
      for (const x of [w * .15, w * .85]) screw(ctx, x, h * f, 3.3);
    }
    box(ctx, w * .34, h * .89, w * .32, h * .063, 3, '#303941', '#858f91');
    for (const x of [.43, .57]) disk(ctx, w * x, h * .921, w * .037, x < .5 ? '#a86959' : '#aaa69a', '#202c34');
  }

  function drawChassis(ctx, w, h, rear) {
    const metal = linear(ctx, 0, 0, w, h, rear
      ? [[0, '#687480'], [.28, '#303b45'], [.63, '#505a63'], [1, '#27323b']]
      : [[0, '#80919c'], [.28, '#a3b1b7'], [.63, '#53636e'], [1, '#727f87']]);
    surround(ctx, w, h, metal, '#c4d3dcab', 3);
    for (let y = 4; y < h; y += 2) line(ctx, [[3, y], [w - 3, y]], '#dae3ea1d', .5);
    box(ctx, 11, 11, w - 22, h - 22, 6, '#24313b22', '#b7c2c8ab');
    for (const x of [w * .13, w * .72]) {
      box(ctx, x, h * .13, w * .17, h * .67, 6, '#101d272e', '#b9c6cc8e');
      box(ctx, x + 3, h * .14, w * .17 - 6, h * .65, 4, null, '#283842a5');
    }
    for (const f of [.29, .67]) {
      for (let col = 0; col < 22; col++) {
        box(ctx, w * .31 + col * w * .016, h * f, w * .008, h * .061, 2, '#26343e', '#b0bac688');
      }
    }
    const portY = rear ? h * .47 : h * .76;
    box(ctx, w * .34, portY, w * .30, h * .093, 4, '#17232e', '#a9b6bd');
    for (let port = 0; port < 4; port++) shield(ctx, w * (.355 + port * .069), portY + h * .018, w * .053, h * .057);
    for (const x of [.06, .35, .65, .94]) {
      for (const y of [.105, .89]) hole(ctx, w * x, h * y, 3.4);
    }
    for (const x of [.39, .60]) {
      for (const y of [.43, .57]) {
        if (rear) screw(ctx, w * x, h * y, 4);
        else hole(ctx, w * x, h * y, 4);
      }
    }
    if (!rear) box(ctx, w * .34, h * .38, w * .32, h * .25, 3, null, '#c6d1d7a1');
  }

  function makeTexture(part, face = 'front') {
    const side = face === 'back' || face === 'rear' ? 'back' : 'front';
    const key = part.id + ':' + side;
    if (cache.has(key)) return cache.get(key);
    const [width, height] = part.size;
    const longest = Math.max(width, height);
    const shortest = Math.min(width, height);
    const board = boardTypes.has(part.id);
    const preferred = board ? Math.max(768, Math.ceil(512 * longest / shortest)) : part.id === 'audio' ? 1152 : 1440;
    const longEdge = clamp(preferred, 1, board ? 1024 : 1536);
    const bitmap = document.createElement('canvas');
    bitmap.width = Math.round(width * longEdge / longest);
    bitmap.height = Math.round(height * longEdge / longest);
    const ctx = bitmap.getContext('2d');
    const w = part.id === 'audio' ? 185 : 480;
    const h = w * height / width;
    ctx.scale(bitmap.width / w, bitmap.height / h);
    const rear = side === 'back';
    if (board) pcb(ctx, w, h, part.id, rear);
    else if (part.id === 'lcd') drawLCD(ctx, w, h, rear);
    else if (part.id === 'optics') drawOptics(ctx, w, h, rear);
    else if (part.id === 'backlight') drawBacklight(ctx, w, h, rear);
    else if (part.id === 'audio') drawAudio(ctx, w, h, rear);
    else if (part.id === 'chassis') drawChassis(ctx, w, h, rear);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    cache.set(key, bitmap);
    return bitmap;
  }

  window.TVMaterials = { makeTexture, setBacklightLit, get backlightLit() { return backlightLit; } };
})();
