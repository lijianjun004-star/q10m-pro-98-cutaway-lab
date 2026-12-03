(() => {
  'use strict'

  const parts = {
    lcd: {
      name: '液晶面板',
      tag: '像素调制',
      description: '98 英寸版采用超级蝶翼华曜屏。液晶成像层通过逐像素调光形成画面。',
      principle: '驱动电压改变液晶分子的取向，调节穿过偏光片的光量。红、绿、蓝子像素配合，形成明暗与颜色。',
      role: '背光先确定每片区域可以使用的亮度，液晶面板再画出舷窗、火舌与星点的细节。'
    },
    optics: {
      name: '量子点与光学膜',
      tag: '光谱转换',
      description: '背光与面板之间的光学层，负责转换光谱并整理光线。',
      principle: '量子点受到蓝光激发后发出较窄谱宽的红光和绿光，剩余蓝光与其混合。扩散与增亮结构使入射光更均匀并调节出光方向。',
      role: '向液晶面板提供色域更宽、分布更均匀的光，保留等离子体从橙红到亮黄的过渡。'
    },
    backlight: {
      name: 'SQD-Mini LED 背光',
      tag: '局部控光',
      description: '可分区调光的光源，提供面板所需的透射光。',
      principle: '背光系统以区为单位调节供光。亮区优先照亮火光与飞船边缘，暗区降低光输出。一个分区覆盖多个液晶像素，其边界仍受光学扩散影响。',
      role: '98 英寸版具有 8,052 个万象分区。分区控光与液晶层协同，让同一帧里的高光与深黑更容易区分。'
    },
    processor: {
      name: '图像处理主板',
      tag: '解析与调度',
      description: '接收视频信号，生成面板画面与背光控制所需的数据。TCL 将该机的画质处理技术称为 TSR AI 光色同控。',
      principle: '图像处理分析亮度与颜色，映射输入的动态范围，并为像素成像与分区背光提供同步的控制信息。',
      role: '让飞船亮起时相应背光区域同步调整，并平滑处理画面移动时相邻区域的明暗变化。'
    },
    driver: {
      name: '控光驱动',
      tag: '电流控制',
      description: '把调光数据转换成可控制 Mini LED 发光强度的电信号。',
      principle: '背光驱动依据每区的亮度目标调节 LED 电流或点亮占空比，并按画面更新同步输出。',
      role: '执行主板给出的分区亮度目标，从火光中心向外分配背光，压低远处暗区。'
    },
    power: {
      name: '电源与散热',
      tag: '能量管理',
      description: '提供稳定电能，并将背光及电路工作产生的热量导出。',
      principle: '电源将交流输入转换为各模块所需的稳定电压。导热材料、金属结构和空气把器件产生的热量传向外部。',
      role: '给主板、面板、背光和声音链路持续供能。高亮画面的维持受功耗预算、温度与亮区面积影响。'
    },
    audio: {
      name: '扬声器与声腔',
      tag: '电声转换',
      description: '把电信号转换成空气振动。该机采用 Audio by Bang & Olufsen 2.2.2 声道配置。',
      principle: '典型动圈单元中，音圈电流与磁场相互作用，推动振膜往复运动。振膜带动空气形成压力波，声腔影响单元的低频响应。',
      role: '与视频路径并行工作。低频增强飞船掠过的压迫感，中高频保留告警、对话与细碎音效。'
    },
    chassis: {
      name: '极景边框与背板',
      tag: '结构支撑',
      description: '把大尺寸面板、背光和内部组件固定在稳定的位置。',
      principle: '框体承担装配载荷，背板限制扭曲。结构件保持光学层间距，并为电路固定、线缆走线及导热留出空间。',
      role: '维持 98 英寸面板平整和光学堆叠对位，窄边框减少观看边缘的视觉干扰。'
    }
  }

  const tabs = [
    ['flow', '整机协同'],
    ['contrast', '分区与 XDR'],
    ['optics', '光学微距'],
    ['acoustic', '声学微距']
  ]

  const flow = [
    ['chassis', '固定叠层', '窄边框与背板保持面板平整，固定层间距离，给内部组件提供装配支撑。'],
    ['power', '稳定供能', '电源为各模块提供所需电压，散热结构持续将电路和高亮背光的热量导出。'],
    ['processor', '解读画面', '主板解析这一帧的亮度与颜色，生成像素数据和分区控光目标。'],
    ['driver', '下发控光', '背光驱动把分区控光目标转成各区 LED 的电控制量。'],
    ['backlight', '按区供光', '火光所在分区提高输出，远离火光的太空区域降低供光。'],
    ['optics', '转换与匀光', '量子点转换部分蓝光，光学膜整理光线，形成更均匀的面板入射光。'],
    ['lcd', '像素成像', '液晶子像素独立调节透光，最终呈现火舌、舷窗与暗部纹理。'],
    ['audio', '同步出声', '声音信号在独立链路中处理并推动扬声器，与当前画面同步播放。']
  ]

  const optics = [
    ['蓝光入射', 'Mini LED 发出蓝光，把光送往量子点与光学膜一侧。'],
    ['量子点转换', '部分蓝光激发量子点产生红光和绿光，三种光一同进入后续光学层。'],
    ['液晶成像', '匀光后的入射光经过偏光与液晶像素控制，红、绿、蓝子像素按画面需求出光。']
  ]

  // Quantized luminance samples of assets/reentry.webp in the canvas crop.
  // Keeping the reference samples here lets the grid work from a local file URL.
  const sampleRows = [
    '00000000000000146799656dn922222222211111',
    '0000000000011259aca87iokba74222333211111',
    '00000000101127ggiecsusnf8g6h333332211111',
    '0000000011128moqjnuurnljhhajg44432222222',
    '000000011127rvwrvwtqnj3egenk655322232222',
    '00100011114tyywwvusnlgafhjqoc54333333333',
    '0000011113myzyxvsrolmjjjgnsyc53344444445',
    '0000111126xyxvvuuspmmlifhovxk44554444566',
    '2101111117vuoiinuvvrnligbpwyk66555556876',
    '8411111157vrrgdfervtpjjijsxxf77766689987',
    'c721111124xttkhk8bmtpljmpvyxca98889bba97',
    'a831111224nwusngcdhlnprttxzwgdabbbddcb98',
    '57511222738xwsqnilnlgtxwwxyvkefgfffeebaa',
    '38b52222367kyutpqvrjejvxxyyvjnmkiiiieccd',
    '3afa222357aguyywwxtnjgluyyxvuromnmlhfeff',
    '68eb333346fbkxzyzyurjeglvyyyvspqpojgffff',
    '97a83344459cksyzzzxtmkgisyzxvuutqjgeddcb',
    '98a94445688cilvzzzyusqoosvyyxxwsiebaa998',
    '78aa645667aekilsyzyywvtqosyyyxrhc9988777',
    '8789767hcebaeejkrvyyxwwurtxyysga87776666',
    'b96ab88dhhfa89bcilotyyxutvyyrd8766666656',
    'b959b88bfgfc867bcdjgioyyxxsd976f77766548'
  ].map(row => Array.from(row, sample => Number.parseInt(sample, 36) / 35))

  function zoneLevel(col, row, columns, rows) {
    const width = sampleRows[0].length
    const height = sampleRows.length
    const xStart = Math.floor(col * width / columns)
    const yStart = Math.floor(row * height / rows)
    const xEnd = Math.ceil((col + 1) * width / columns)
    const yEnd = Math.ceil((row + 1) * height / rows)
    let sum = 0
    let brightest = 0
    for (let y = yStart; y < yEnd; y += 1) {
      for (let x = xStart; x < xEnd; x += 1) {
        const sample = sampleRows[y][x]
        sum += sample
        brightest = Math.max(brightest, sample)
      }
    }
    const average = sum / ((xEnd - xStart) * (yEnd - yStart))
    return Math.min(1, (0.68 * brightest + 0.32 * average) ** 1.2)
  }

  function mount(root, { onStage = () => {} } = {}) {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const uid = root.id || 'tv-principles'
    let current = ''
    let flowIndex = 0
    let flowPlaying = false
    let flowTimer = 0
    let acousticsPlaying = !motion.matches
    let anim = 0
    let phase = 0
    let lastFrame = 0
    let frequency = 74
    let opticIndex = 0
    let dimming = 'fine'
    let peak = 88
    let grid = true
    const artwork = new Image()

    root.classList.add('tv-demos')
    root.innerHTML = `
      <div class="tv-demo-tabs" role="tablist" aria-label="技术演示">
        ${tabs.map(([id, label]) => `<button type="button" role="tab" id="${uid}-tab-${id}" aria-controls="${uid}-body" aria-selected="false" tabindex="-1" data-demo="${id}">${label}</button>`).join('')}
      </div>
      <div class="tv-demo-body" id="${uid}-body" role="tabpanel"></div>`
    const tablist = root.querySelector('[role="tablist"]')
    const body = root.querySelector('[role="tabpanel"]')
    const tabButtons = [...tablist.querySelectorAll('button')]

    artwork.addEventListener('load', () => {
      if (current === 'contrast') drawContrast()
    })
    artwork.src = './assets/reentry.webp'

    function stopPlayback() {
      window.clearInterval(flowTimer)
      window.cancelAnimationFrame(anim)
      flowPlaying = false
      flowTimer = 0
      anim = 0
      lastFrame = 0
    }

    function show(id) {
      if (!tabs.some(([key]) => key === id) || current === id) return
      stopPlayback()
      if (current === 'flow') onStage(null)
      current = id
      tabButtons.forEach(button => {
        const active = button.dataset.demo === id
        button.setAttribute('aria-selected', String(active))
        button.tabIndex = active ? 0 : -1
      })
      body.setAttribute('aria-labelledby', `${uid}-tab-${id}`)
      if (id === 'flow') renderFlow()
      if (id === 'contrast') renderContrast()
      if (id === 'optics') renderOptics()
      if (id === 'acoustic') renderAcoustics()
    }

    function stop() {
      stopPlayback()
      if (current === 'flow') {
        onStage(null)
        const play = body.querySelector('[data-flow-play]')
        if (play) updatePlayLabel(play, false)
      }
      if (current === 'acoustic') {
        acousticsPlaying = false
        const play = body.querySelector('[data-acoustic-play]')
        if (play) updatePlayLabel(play, false)
      }
    }

    function updatePlayLabel(button, playing) {
      button.textContent = playing ? '暂停演示' : '播放演示'
      button.setAttribute('aria-pressed', String(playing))
    }

    function renderFlow() {
      body.innerHTML = `
        <div class="tv-demo-heading">
          <div><h3>一帧画面如何抵达眼前</h3><p>逐步查看结构、供电、成像与声音。选中步骤可在 3D 剖面中定位部件。</p></div>
          <button type="button" class="tv-demo-primary" data-flow-play aria-pressed="false">播放演示</button>
        </div>
        <ol class="tv-flow">
          ${flow.map(([, label], index) => `<li><button type="button" data-flow-index="${index}"><span>${String(index + 1).padStart(2, '0')}</span>${label}</button></li>`).join('')}
        </ol>
        <div class="tv-flow-detail">
          <div><h4 data-flow-name></h4><p data-flow-description></p></div>
          <div class="tv-demo-button-row">
            <button type="button" data-flow-step="-1" aria-label="上一步">上一步</button>
            <button type="button" data-flow-step="1" aria-label="下一步">下一步</button>
          </div>
        </div>
        <p class="tv-demo-note">供电和散热贯穿全程。画面与声音在各自的链路中并行处理。</p>`
      updateFlow(false)
    }

    function updateFlow(emit) {
      const [id, label, note] = flow[flowIndex]
      body.querySelector('[data-flow-name]').textContent = label
      body.querySelector('[data-flow-description]').textContent = note
      body.querySelectorAll('[data-flow-index]').forEach((button, index) => {
        const active = index === flowIndex
        button.classList.toggle('is-current', active)
        if (active) button.setAttribute('aria-current', 'step')
        else button.removeAttribute('aria-current')
      })
      if (emit) onStage(id)
    }

    function setFlowIndex(index) {
      flowIndex = (index + flow.length) % flow.length
      updateFlow(true)
    }

    function setFlowPlaying(playing) {
      window.clearInterval(flowTimer)
      flowPlaying = playing
      updatePlayLabel(body.querySelector('[data-flow-play]'), playing)
      if (playing) {
        updateFlow(true)
        flowTimer = window.setInterval(() => setFlowIndex(flowIndex + 1), 1900)
      }
    }

    function renderContrast() {
      body.innerHTML = `
        <div class="tv-demo-heading"><div><h3>一帧，再入大气层</h3>
          <p>切换分区方式，观察火光附近的辉光和远处暗部。拖动滑条比较高光差异。</p></div></div>
        <div class="tv-demo-media tv-contrast-media">
          <canvas width="960" height="460" role="img" aria-label="飞船再入场景的局部控光与亮部示意"></canvas>
          <span class="tv-media-label" data-contrast-label></span>
        </div>
        <div class="tv-demo-controls">
          <div class="tv-demo-button-row" role="group" aria-label="分区方式">
            <button type="button" data-dimming="off">统一背光</button>
            <button type="button" data-dimming="coarse">粗分区</button>
            <button type="button" data-dimming="fine">精细分区</button>
          </div>
          <label class="tv-demo-check"><input type="checkbox" data-grid ${grid ? 'checked' : ''}>分区网格</label>
          <label class="tv-demo-range">XDR 高光增益<input type="range" data-peak min="0" max="100" step="1" value="${peak}"><output data-peak-output>${peak}%</output></label>
        </div>
        <p class="tv-demo-insight" data-contrast-note></p>
        <p class="tv-demo-note">浏览器图像用于原理对比。网格为简化示意。98 英寸版的绚彩 XDR 标称峰值为 8,500 nits，代表特定条件下的局部峰值，全屏亮度另计。</p>`
      updateContrast()
    }

    const dimmingText = {
      off: ['统一背光', '同一背光水平覆盖整帧。火光提高时，大片暗部也更容易被抬亮。'],
      coarse: ['粗分区示意', '较大的分区可能同时包含火光和深空。点亮这个分区时，附近暗部会一起变亮。'],
      fine: ['精细分区示意', '更细的分区可以把高背光集中在火光附近，让远处深空保持更低的亮度。']
    }

    function updateContrast() {
      const [name, note] = dimmingText[dimming]
      body.querySelectorAll('[data-dimming]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.dimming === dimming))
      })
      body.querySelector('[data-contrast-label]').textContent = name
      body.querySelector('[data-contrast-note]').textContent = note
      body.querySelector('[data-peak-output]').textContent = `${peak}%`
      drawContrast()
    }

    function drawScene(ctx, width, height) {
      if (artwork.complete && artwork.naturalWidth > 0) {
        const ratio = Math.max(width / artwork.naturalWidth, height / artwork.naturalHeight)
        const w = artwork.naturalWidth * ratio
        const h = artwork.naturalHeight * ratio
        ctx.drawImage(artwork, (width - w) / 2, (height - h) / 2, w, h)
        return
      }
      ctx.fillStyle = '#080c15'
      ctx.fillRect(0, 0, width, height)
      const centerX = width * 0.51
      const centerY = height * 0.65
      const glow = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, width * 0.45)
      glow.addColorStop(0, '#fff2bc')
      glow.addColorStop(0.13, '#e28542')
      glow.addColorStop(0.37, '#852d17')
      glow.addColorStop(1, 'transparent')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, height)
    }

    function drawContrast() {
      const canvas = body.querySelector('canvas')
      const ctx = canvas.getContext('2d')
      const { width, height } = canvas
      const columns = dimming === 'fine' ? 20 : dimming === 'coarse' ? 7 : 1
      const rows = dimming === 'fine' ? 11 : dimming === 'coarse' ? 4 : 1
      const gain = peak / 100
      const cellW = width / columns
      const cellH = height / rows
      drawScene(ctx, width, height)
      const core = ctx.createRadialGradient(width * 0.43, height * 0.72, 0, width * 0.43, height * 0.72, width * 0.39)
      core.addColorStop(0, `rgba(255,167,64,${0.32 * gain})`)
      core.addColorStop(0.39, `rgba(245,116,38,${0.14 * gain})`)
      core.addColorStop(1, 'rgba(245,116,38,0)')
      ctx.globalCompositeOperation = 'screen'
      ctx.fillStyle = core
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'source-over'
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < columns; col += 1) {
          const x = col * cellW
          const y = row * cellH
          const intensity = columns === 1 ? 0.77 : zoneLevel(col, row, columns, rows)
          const dark = (1 - intensity) * (0.45 + 0.23 * (1 - gain))
          ctx.fillStyle = `rgba(1,4,10,${dark})`
          ctx.fillRect(x, y, cellW, cellH)
          const haze = dimming === 'off' ? 0.12 : dimming === 'coarse' ? 0.17 * intensity : 0.045 * intensity
          ctx.fillStyle = `rgba(203,156,126,${haze * (0.45 + 0.55 * gain)})`
          ctx.fillRect(x, y, cellW, cellH)
          if (grid && columns > 1) {
            ctx.strokeStyle = `rgba(255,202,150,${0.11 + intensity * 0.31})`
            ctx.lineWidth = 1
            ctx.strokeRect(x, y, cellW, cellH)
          }
        }
      }
    }

    function renderOptics() {
      body.innerHTML = `
        <div class="tv-demo-heading"><div><h3>从一束蓝光到一个像素</h3>
          <p>切换阶段，跟随蓝光穿过量子点、光学膜与液晶成像层。</p></div></div>
        <div class="tv-demo-media tv-optics-media">
          <canvas width="960" height="310" role="img" aria-label="Mini LED、量子点光学层与液晶像素的光路动画"></canvas>
        </div>
        <div class="tv-optic-track">
          ${optics.map(([label], index) => `<button type="button" data-optic-index="${index}" aria-pressed="${index === opticIndex}">${label}</button>`).join('')}
        </div>
        <p class="tv-demo-insight" data-optics-note>${optics[opticIndex][1]}</p>
        <p class="tv-demo-note">光路线条示意传播方向。层厚、排列和颜色仅用于解释原理。</p>`
      startOptics()
    }

    function startOptics() {
      window.cancelAnimationFrame(anim)
      lastFrame = 0
      phase = 0
      drawOptics()
      if (motion.matches) return
      function frame(time) {
        if (lastFrame) phase += Math.min(0.05, (time - lastFrame) / 1000)
        lastFrame = time
        drawOptics()
        if (phase < 2.8) anim = window.requestAnimationFrame(frame)
      }
      anim = window.requestAnimationFrame(frame)
    }

    function drawGuide(ctx, width, height) {
      ctx.clearRect(0, 0, width, height)
      const bg = ctx.createLinearGradient(0, 0, width, height)
      bg.addColorStop(0, '#1b1815')
      bg.addColorStop(1, '#0d0e10')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)
      ctx.strokeStyle = 'rgba(232,201,175,0.065)'
      ctx.beginPath()
      for (let x = 20; x < width; x += 28) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
      }
      for (let y = 15; y < height; y += 28) {
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
      }
      ctx.stroke()
    }

    function beam(ctx, x1, y1, x2, y2, color, alpha, guide = false) {
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.strokeStyle = color
      ctx.shadowColor = color
      ctx.shadowBlur = guide ? 3 : 12
      ctx.lineWidth = guide ? 1.4 : 2.8
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
      ctx.restore()
    }

    function drawOptics() {
      const canvas = body.querySelector('canvas')
      const ctx = canvas.getContext('2d')
      const { width, height } = canvas
      drawGuide(ctx, width, height)
      const centers = [153, 454, 746]
      const colors = ['#72baff', '#8deab2', '#ff8f84']
      const travel = motion.matches ? 0.65 : (phase * 0.94) % 1
      for (const [i, center] of centers.entries()) {
        ctx.save()
        ctx.globalAlpha = i === opticIndex ? 1 : 0.45
        ctx.fillStyle = '#282821'
        ctx.strokeStyle = i === opticIndex ? '#bd976c' : '#6a6058'
        ctx.beginPath()
        ctx.roundRect(center - 33, 48, 66, 214, 10)
        ctx.fill()
        ctx.stroke()
        for (let r = 0; r < 7; r += 1) {
          for (let c = 0; c < 3; c += 1) {
            const color = i === 0 ? colors[0] : colors[(i === 1 ? r + c : c) % 3]
            ctx.fillStyle = color
            ctx.shadowColor = color
            ctx.shadowBlur = i === opticIndex ? 12 : 4
            ctx.beginPath()
            ctx.roundRect(center - 23 + c * 16, 63 + r * 27, i === 2 ? 9 : 12, i === 2 ? 15 : 12, 4)
            ctx.fill()
          }
        }
        ctx.restore()
      }
      const connections = [
        [186, 421, [colors[0], colors[0], colors[0]]],
        [487, 713, colors],
        [779, 893, colors]
      ]
      connections.forEach(([start, end, shades], index) => {
        shades.forEach((color, line) => {
          const y = 115 + line * 34
          const yEnd = y + (line - 1) * (index === 1 ? 8 : 2)
          beam(ctx, start, y, end, yEnd, color, index === opticIndex ? 0.53 : 0.18, true)
          const begin = index === opticIndex ? travel : 0.58
          const finish = Math.min(1, begin + 0.12)
          beam(ctx, start + (end - start) * begin, y + (yEnd - y) * begin,
            start + (end - start) * finish, y + (yEnd - y) * finish, color, index === opticIndex ? 0.98 : 0.25)
        })
      })
    }

    function renderAcoustics() {
      body.innerHTML = `
        <div class="tv-demo-heading">
          <div><h3>振膜如何推动空气</h3><p>比较低频冲击和中高频细节。滑动频率可以改变压缩波的间距。</p></div>
          <button type="button" class="tv-demo-primary" data-acoustic-play></button>
        </div>
        <div class="tv-demo-media tv-acoustic-media">
          <canvas width="960" height="340" role="img" aria-label="扬声器振膜及空气中的声压波形动画"></canvas>
          <span class="tv-media-label" data-acoustic-label></span>
        </div>
        <div class="tv-demo-controls">
          <div class="tv-demo-button-row" role="group" aria-label="频率示例">
            <button type="button" data-frequency="74">低频 · 74 Hz</button>
            <button type="button" data-frequency="1720">中高频 · 1.72 kHz</button>
          </div>
          <label class="tv-demo-range">频率<input type="range" data-frequency-range min="60" max="2200" step="1" value="${frequency}"><output data-frequency-output></output></label>
        </div>
        <p class="tv-demo-insight" data-acoustic-note></p>
        <p class="tv-demo-note">动画以慢速显示波峰间距。振膜幅度为可视化参数，实际声压需要单独测量。</p>`
      updatePlayLabel(body.querySelector('[data-acoustic-play]'), acousticsPlaying)
      updateAcoustics()
      drawAcoustics()
      startAcoustics()
    }

    function updateAcoustics() {
      const low = frequency < 250
      const text = frequency < 1000 ? `${frequency} Hz` : `${(frequency / 1000).toFixed(2)} kHz`
      body.querySelector('[data-acoustic-label]').textContent = low ? '低频振膜运动' : '中高频振膜运动'
      body.querySelector('[data-frequency-output]').textContent = text
      body.querySelector('[data-frequency-range]').value = frequency
      body.querySelector('[data-acoustic-note]').textContent = low
        ? '较低频率产生间距更宽的压缩波。要在常见的听音距离形成有力低频，单元通常需要推动较多空气。'
        : '频率升高，同样空气条件下相邻波峰的距离缩短。振膜快速往复，形成更密集的压力变化。'
      body.querySelectorAll('[data-frequency]').forEach(button => {
        button.setAttribute('aria-pressed', String(Number(button.dataset.frequency) === frequency))
      })
    }

    function startAcoustics() {
      window.cancelAnimationFrame(anim)
      lastFrame = 0
      if (!acousticsPlaying || current !== 'acoustic') return
      function frame(time) {
        if (lastFrame) phase += Math.min(0.05, (time - lastFrame) / 1000)
        lastFrame = time
        drawAcoustics()
        anim = window.requestAnimationFrame(frame)
      }
      anim = window.requestAnimationFrame(frame)
    }

    function drawAcoustics() {
      const canvas = body.querySelector('canvas')
      const ctx = canvas.getContext('2d')
      const { width, height } = canvas
      drawGuide(ctx, width, height)
      const normalized = Math.log(frequency / 60) / Math.log(2200 / 60)
      const cycles = 1.9 + normalized * 7.2
      const mid = height / 2
      const speed = 2.5 + normalized * 4
      const radius = 59 - normalized * 12
      const shift = (13 - normalized * 10) * Math.sin(phase * speed)
      const center = 150 + shift
      ctx.save()
      ctx.translate(center, mid)
      const cone = ctx.createRadialGradient(0, 0, 8, 0, 0, radius * 1.5)
      cone.addColorStop(0, '#9a663e')
      cone.addColorStop(0.44, '#413127')
      cone.addColorStop(0.72, '#16161b')
      cone.addColorStop(1, '#48413c')
      ctx.scale(0.82, 1.18)
      ctx.fillStyle = cone
      ctx.beginPath()
      ctx.arc(0, 0, radius * 1.3, 0, Math.PI * 2)
      ctx.fill()
      for (const [r, color] of [[1.3, '#826b57'], [1.1, '#655241'], [0.86, '#a4724f'], [0.42, '#d19965']]) {
        ctx.strokeStyle = color
        ctx.lineWidth = r === 1.3 ? 3 : 1.6
        ctx.beginPath()
        ctx.arc(0, 0, radius * r, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.restore()

      for (let i = 0; i < Math.ceil(cycles); i += 1) {
        const dx = ((i / cycles + phase * speed / 48) % 1) * 580
        const x = 266 + dx
        const r = 29 + dx * 0.235
        ctx.strokeStyle = `rgba(243,159,88,${0.29 * (1 - dx / 640)})`
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.ellipse(x - 6, mid, r * 0.36, r, 0, -Math.PI / 2, Math.PI / 2)
        ctx.stroke()
      }
      const wave = ctx.createLinearGradient(235, mid, 915, mid)
      wave.addColorStop(0, '#ffcf96')
      wave.addColorStop(0.72, '#eea967')
      wave.addColorStop(1, '#987870')
      ctx.strokeStyle = wave
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let x = 235; x <= 915; x += 2) {
        const position = (x - 235) / 680
        const amp = (38 - normalized * 17) * (1 - position * 0.46)
        const y = mid + amp * Math.sin(position * cycles * 2 * Math.PI - phase * speed)
        if (x === 235) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }

    tablist.addEventListener('click', event => {
      const tab = event.target.closest('[data-demo]')
      if (tab) show(tab.dataset.demo)
    })

    tablist.addEventListener('keydown', event => {
      const index = tabButtons.indexOf(event.target)
      if (index < 0) return
      let next = index
      if (event.key === 'ArrowRight') next = (index + 1) % tabButtons.length
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabButtons.length) % tabButtons.length
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = tabButtons.length - 1
      else return
      event.preventDefault()
      show(tabButtons[next].dataset.demo)
      tabButtons[next].focus()
    })

    body.addEventListener('click', event => {
      const button = event.target.closest('button')
      if (!button) return
      if (button.hasAttribute('data-flow-play')) setFlowPlaying(!flowPlaying)
      if (button.hasAttribute('data-flow-index') || button.hasAttribute('data-flow-step')) {
        setFlowPlaying(false)
        setFlowIndex(button.hasAttribute('data-flow-index')
          ? Number(button.dataset.flowIndex) : flowIndex + Number(button.dataset.flowStep))
      }
      if (button.hasAttribute('data-dimming')) {
        dimming = button.dataset.dimming
        updateContrast()
      }
      if (button.hasAttribute('data-acoustic-play')) {
        acousticsPlaying = !acousticsPlaying
        updatePlayLabel(button, acousticsPlaying)
        startAcoustics()
      }
      if (button.hasAttribute('data-frequency')) {
        frequency = Number(button.dataset.frequency)
        updateAcoustics()
        drawAcoustics()
      }
      if (button.hasAttribute('data-optic-index')) {
        opticIndex = Number(button.dataset.opticIndex)
        body.querySelectorAll('[data-optic-index]').forEach((option, index) => {
          option.setAttribute('aria-pressed', String(index === opticIndex))
        })
        body.querySelector('[data-optics-note]').textContent = optics[opticIndex][1]
        startOptics()
      }
    })

    body.addEventListener('input', event => {
      const input = event.target
      if (input.hasAttribute('data-grid')) {
        grid = input.checked
        drawContrast()
      }
      if (input.hasAttribute('data-peak')) {
        peak = Number(input.value)
        updateContrast()
      }
      if (input.hasAttribute('data-frequency-range')) {
        frequency = Number(input.value)
        updateAcoustics()
        drawAcoustics()
      }
    })

    motion.addEventListener('change', event => {
      if (!event.matches) return
      if (current === 'optics') startOptics()
      if (current === 'acoustic') {
        acousticsPlaying = false
        updatePlayLabel(body.querySelector('[data-acoustic-play]'), false)
        startAcoustics()
        drawAcoustics()
      }
    })

    show('flow')
    return { show, stop }
  }

  window.TVPrinciples = { parts, mount }
})()
