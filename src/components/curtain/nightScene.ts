export type NightStage = 'idle' | 'tracking' | 'splitting' | 'ended'

export interface NightRiftLine {
  x1Pct: number
  y1Pct: number
  x2Pct: number
  y2Pct: number
  nx: number
  ny: number
}

export interface NightSceneCallbacks {
  onStageChange: (stage: NightStage) => void
  onSplitProgress: (progress: number, flashIntensity: number) => void
  onRiftReady: (rift: NightRiftLine) => void
  onFinished: () => void
}

interface Star {
  x: number
  y: number
  depth: number // 0.28 远景 / 0.58 中景 / 1.0 近景
  radius: number
  baseAlpha: number
  alpha: number
  twinkleSpeed: number
  twinklePhase: number
  color: string
  hasSparkle: boolean
}

interface ConstellationNode {
  x: number
  y: number
  radius: number
  phase: number
}

interface ConstellationGroup {
  centerX: number
  centerY: number
  nodes: ConstellationNode[]
  edges: [number, number][]
  glowMix: number
}

interface Firefly {
  x: number
  y: number
  baseX: number
  baseY: number
  radius: number
  phase: number
  speed: number
  driftX: number
  driftY: number
}

interface AmbientMeteor {
  p0: { x: number; y: number }
  p1: { x: number; y: number }
  p2: { x: number; y: number }
  t: number
  duration: number
  current: { x: number; y: number }
  trail: { x: number; y: number; life: number }[]
  width: number
  isHero: boolean
}

interface MicroMeteor {
  x: number
  y: number
  length: number
  speed: number
  angle: number
  alpha: number
  width: number
}

interface EmberSpark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

interface StarRipple {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
}

interface Camera {
  x: number
  y: number
  zoom: number
  targetX: number
  targetY: number
  targetZoom: number
}

const STAR_COLORS = ['#ffffff', '#e0f2fe', '#bae6fd', '#e0e7ff', '#fef08a', '#fed7aa']

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function getBezierPoint(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  t: number
) {
  const inv = 1 - t
  return {
    x: inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x,
    y: inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y
  }
}

export class NightSceneEngine {
  private canvasTop: HTMLCanvasElement
  private canvasBottom: HTMLCanvasElement
  private ctxTop: CanvasRenderingContext2D | null
  private ctxBottom: CanvasRenderingContext2D | null
  private bgCanvas: HTMLCanvasElement | null = null
  private callbacks: NightSceneCallbacks

  private width = 0
  private height = 0
  private dpr = 1
  private rafId: number | null = null
  private lastTime = 0
  private elapsed = 0
  private destroyed = false

  private stage: NightStage = 'idle'
  private splitProgress = 0
  private flashIntensity = 0
  private shakeIntensity = 0

  private camera: Camera = {
    x: 0,
    y: 0,
    zoom: 1,
    targetX: 0,
    targetY: 0,
    targetZoom: 1
  }

  // 鼠标视差与交互光晕
  private pointerX = 0.5
  private pointerY = 0.5
  private smoothPointerX = 0.5
  private smoothPointerY = 0.5
  private pointerScreenX = -999
  private pointerScreenY = -999
  private lastRippleTime = 0

  private stars: Star[] = []
  private constellations: ConstellationGroup[] = []
  private fireflies: Firefly[] = []
  private meteors: AmbientMeteor[] = []
  private microMeteors: MicroMeteor[] = []
  private embers: EmberSpark[] = []
  private ripples: StarRipple[] = []
  private heroMeteor: AmbientMeteor | null = null
  private ambientSpawnTimer = 0
  private microSpawnTimer = 0

  private boundResize: () => void

  constructor(
    canvasTop: HTMLCanvasElement,
    canvasBottom: HTMLCanvasElement,
    callbacks: NightSceneCallbacks
  ) {
    this.canvasTop = canvasTop
    this.canvasBottom = canvasBottom
    this.ctxTop = canvasTop.getContext('2d')
    this.ctxBottom = canvasBottom.getContext('2d')
    this.callbacks = callbacks
    this.boundResize = this.handleResize.bind(this)
  }

  public start() {
    this.handleResize()
    window.addEventListener('resize', this.boundResize)

    this.camera.x = this.width / 2
    this.camera.y = this.height / 2
    this.camera.targetX = this.camera.x
    this.camera.targetY = this.camera.y
    this.camera.zoom = 1
    this.camera.targetZoom = 1

    this.setStage('idle')
    this.spawnAmbientMeteor(0.12)

    this.lastTime = performance.now()
    const loop = (now: number) => {
      if (this.destroyed || this.stage === 'ended') return
      const dt = Math.min((now - this.lastTime) / 1000, 0.05)
      this.lastTime = now
      this.elapsed += dt

      this.update(dt)
      this.render()
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  public setPointer(clientX: number, clientY: number) {
    if (this.width <= 0 || this.height <= 0) return
    this.pointerX = clamp(clientX / this.width, 0, 1)
    this.pointerY = clamp(clientY / this.height, 0, 1)
    this.pointerScreenX = clientX
    this.pointerScreenY = clientY

    if (this.stage === 'idle' && this.elapsed - this.lastRippleTime > 0.34) {
      this.lastRippleTime = this.elapsed
      this.ripples.push({
        x: clientX,
        y: clientY,
        radius: 4,
        maxRadius: 44 + Math.random() * 24,
        alpha: 0.26
      })
    }
  }

  public triggerMeteorSequence(clickX?: number, clickY?: number) {
    if (this.stage !== 'idle') return
    this.setStage('tracking')

    if (clickX !== undefined && clickY !== undefined) {
      this.ripples.push({
        x: clickX,
        y: clickY,
        radius: 6,
        maxRadius: 118,
        alpha: 0.68
      })
    }

    // 触发瞬间顺带轻轻点亮全部星座
    for (const c of this.constellations) {
      c.glowMix = Math.max(c.glowMix, 0.85)
    }

    const w = this.width
    const h = this.height

    const p0 = { x: w * 0.94, y: -h * 0.04 }
    const p2 = { x: w * 0.06, y: h * 1.04 }
    const p1 = { x: w * 0.44, y: h * 0.42 }

    const hero: AmbientMeteor = {
      p0,
      p1,
      p2,
      t: 0.02,
      duration: 1.45,
      current: getBezierPoint(p0, p1, p2, 0.02),
      trail: [],
      width: 4.5,
      isHero: true
    }

    this.meteors.push(hero)
    this.heroMeteor = hero

    const dx = p2.x - p0.x
    const dy = p2.y - p0.y
    const len = Math.hypot(dx, dy) || 1
    // 裂口法线（严格指向左上方，确保上/下裂片向两侧分离而非交叉重叠）
    const nx = -dy / len
    const ny = dx / len

    const topX = p0.x + ((0 - p0.y) / dy) * dx
    const bottomX = p0.x + ((h - p0.y) / dy) * dx

    this.callbacks.onRiftReady({
      x1Pct: (topX / w) * 100,
      y1Pct: 0,
      x2Pct: (bottomX / w) * 100,
      y2Pct: 100,
      nx,
      ny
    })
  }

  public destroy() {
    this.destroyed = true
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    window.removeEventListener('resize', this.boundResize)
    this.bgCanvas = null
  }

  private setStage(next: NightStage) {
    this.stage = next
    this.callbacks.onStageChange(next)
  }

  private handleResize() {
    this.width = window.innerWidth
    this.height = window.innerHeight
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)

    const setupCanvas = (c: HTMLCanvasElement) => {
      c.width = Math.round(this.width * this.dpr)
      c.height = Math.round(this.height * this.dpr)
      c.style.width = `${this.width}px`
      c.style.height = `${this.height}px`
    }

    setupCanvas(this.canvasTop)
    setupCanvas(this.canvasBottom)

    this.buildStaticBackground()
    this.buildStars()
    this.buildConstellations()
    this.buildFireflies()

    if (this.stage === 'idle') {
      this.camera.x = this.width / 2
      this.camera.y = this.height / 2
      this.camera.targetX = this.camera.x
      this.camera.targetY = this.camera.y
    }
  }

  /**
   * 离屏预绘深空底色、斜向银河星云、精致娥眉月、山脊松林与天文观象台剪影（与白天远山同一机位镜像）
   */
  private buildStaticBackground() {
    const w = this.width
    const h = this.height
    const off = document.createElement('canvas')
    off.width = Math.round(w * this.dpr)
    off.height = Math.round(h * this.dpr)
    const ctx = off.getContext('2d')
    if (!ctx) return

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)

    // 1. 深邃夜空主渐变
    const skyGrad = ctx.createRadialGradient(
      w * 0.72,
      h * 0.22,
      0,
      w * 0.55,
      h * 0.45,
      Math.max(w, h) * 1.05
    )
    skyGrad.addColorStop(0, '#1a1e47')
    skyGrad.addColorStop(0.38, '#0c132b')
    skyGrad.addColorStop(0.74, '#060a19')
    skyGrad.addColorStop(1, '#02040a')
    ctx.fillStyle = skyGrad
    ctx.fillRect(0, 0, w, h)

    // 2. 斜向银河星云带（右上 -> 左下）
    ctx.save()
    ctx.translate(w * 0.54, h * 0.48)
    ctx.rotate(-Math.atan2(h, w) * 0.92)

    const bandLen = Math.hypot(w, h) * 1.24
    const bandWidth = Math.min(w, h) * 0.36

    const nebulaOuter = ctx.createRadialGradient(0, 0, bandWidth * 0.04, 0, 0, bandLen * 0.54)
    nebulaOuter.addColorStop(0, 'rgba(99, 102, 241, 0.14)')
    nebulaOuter.addColorStop(0.35, 'rgba(56, 189, 248, 0.085)')
    nebulaOuter.addColorStop(0.7, 'rgba(30, 58, 138, 0.032)')
    nebulaOuter.addColorStop(1, 'rgba(0, 0, 0, 0)')

    ctx.save()
    ctx.scale(1, 0.32)
    ctx.fillStyle = nebulaOuter
    ctx.beginPath()
    ctx.arc(0, 0, bandLen * 0.54, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    const clouds = [
      { x: -bandLen * 0.24, y: -14, r: bandWidth * 0.65, c: 'rgba(129, 140, 248, 0.09)' },
      { x: bandLen * 0.04, y: 12, r: bandWidth * 0.74, c: 'rgba(56, 189, 248, 0.09)' },
      { x: bandLen * 0.24, y: -16, r: bandWidth * 0.56, c: 'rgba(167, 139, 250, 0.075)' },
      { x: -bandLen * 0.06, y: -6, r: bandWidth * 0.32, c: 'rgba(224, 242, 254, 0.05)' }
    ]
    for (const cl of clouds) {
      const g = ctx.createRadialGradient(cl.x, cl.y, 0, cl.x, cl.y, cl.r)
      g.addColorStop(0, cl.c)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2)
      ctx.fill()
    }

    // 银河极细微尘星（560 颗）
    const dustCount = Math.min(560, Math.floor((w * h) / 2200))
    for (let i = 0; i < dustCount; i++) {
      const u = (Math.random() - 0.5) * bandLen * 0.92
      const spread = (Math.random() + Math.random() + Math.random() - 1.5) * bandWidth * 0.56
      const r = Math.random() * 0.78 + 0.24
      const a = Math.random() * 0.34 + 0.05
      ctx.fillStyle = i % 5 === 0 ? `rgba(186, 230, 253, ${a})` : `rgba(255, 255, 255, ${a})`
      ctx.beginPath()
      ctx.arc(u, spread, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()

    // 3. 左上角一弯清冷娥眉月 + 柔润月晕（与白天左上晨阳精准对称呼应）
    this.drawCrescentMoon(ctx, w * 0.145, h * 0.175, Math.min(w, h) * 0.032)

    // 4. 地平线冷青大气辉光
    const horizonGlow = ctx.createLinearGradient(0, h * 0.68, 0, h)
    horizonGlow.addColorStop(0, 'rgba(56, 189, 248, 0)')
    horizonGlow.addColorStop(0.62, 'rgba(30, 64, 138, 0.16)')
    horizonGlow.addColorStop(1, 'rgba(15, 23, 42, 0.42)')
    ctx.fillStyle = horizonGlow
    ctx.fillRect(0, h * 0.68, w, h * 0.32)

    // 5. 远层星野山脊剪影（与白天远山同一山谷轮廓）
    ctx.beginPath()
    ctx.moveTo(0, h)
    ctx.lineTo(0, h * 0.84)
    ctx.quadraticCurveTo(w * 0.18, h * 0.73, w * 0.38, h * 0.81)
    ctx.quadraticCurveTo(w * 0.58, h * 0.87, w * 0.76, h * 0.76)
    ctx.quadraticCurveTo(w * 0.9, h * 0.7, w, h * 0.79)
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fillStyle = 'rgba(10, 17, 38, 0.84)'
    ctx.fill()

    // 远山左侧山峰脊线上的小型天文观象台剪影（与白天远山观象台昼夜呼应）
    this.drawObservatorySilhouette(ctx, w * 0.185, h * 0.772, Math.min(w, h) * 0.022)

    // 山脊右侧零星微缩松树剪影
    this.drawMiniPineCluster(ctx, w * 0.78, h * 0.758, Math.min(w, h) * 0.014)

    // 6. 近景深色山坡剪影
    ctx.beginPath()
    ctx.moveTo(0, h)
    ctx.lineTo(0, h * 0.93)
    ctx.quadraticCurveTo(w * 0.24, h * 0.86, w * 0.48, h * 0.92)
    ctx.quadraticCurveTo(w * 0.72, h * 0.97, w, h * 0.89)
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fillStyle = '#030612'
    ctx.fill()

    // 远方山谷几粒温暖克制的微弱灯光
    const valleyLights = [
      { x: w * 0.29, y: h * 0.865, r: 1.5 },
      { x: w * 0.305, y: h * 0.87, r: 1.1 },
      { x: w * 0.63, y: h * 0.88, r: 1.3 }
    ]
    for (const vl of valleyLights) {
      const g = ctx.createRadialGradient(vl.x, vl.y, 0, vl.x, vl.y, vl.r * 5)
      g.addColorStop(0, 'rgba(254, 240, 138, 0.72)')
      g.addColorStop(0.4, 'rgba(251, 191, 36, 0.25)')
      g.addColorStop(1, 'rgba(251, 191, 36, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(vl.x, vl.y, vl.r * 5, 0, Math.PI * 2)
      ctx.fill()
    }

    this.bgCanvas = off
  }

  private drawCrescentMoon(ctx: CanvasRenderingContext2D, mx: number, my: number, r: number) {
    ctx.save()

    // 外层清冷大气月晕
    const outerHalo = ctx.createRadialGradient(mx, my, r * 0.6, mx, my, r * 6.5)
    outerHalo.addColorStop(0, 'rgba(224, 242, 254, 0.22)')
    outerHalo.addColorStop(0.28, 'rgba(125, 211, 252, 0.085)')
    outerHalo.addColorStop(0.65, 'rgba(56, 189, 248, 0.025)')
    outerHalo.addColorStop(1, 'rgba(56, 189, 248, 0)')
    ctx.fillStyle = outerHalo
    ctx.beginPath()
    ctx.arc(mx, my, r * 6.5, 0, Math.PI * 2)
    ctx.fill()

    // 淡淡地球反照灰光（暗月面极微轮廓）
    ctx.fillStyle = 'rgba(148, 163, 184, 0.09)'
    ctx.beginPath()
    ctx.arc(mx, my, r, 0, Math.PI * 2)
    ctx.fill()

    // 用独立小型离屏 Canvas 精准裁切干净的娥眉弯月，避免影响背景银河
    const pad = Math.ceil(r * 2.6)
    const moonCanvas = document.createElement('canvas')
    moonCanvas.width = pad * 2
    moonCanvas.height = pad * 2
    const mCtx = moonCanvas.getContext('2d')
    if (mCtx) {
      const mGrad = mCtx.createRadialGradient(pad - r * 0.35, pad - r * 0.2, r * 0.1, pad, pad, r * 1.1)
      mGrad.addColorStop(0, '#ffffff')
      mGrad.addColorStop(0.65, '#e0f2fe')
      mGrad.addColorStop(1, '#bae6fd')
      mCtx.fillStyle = mGrad
      mCtx.beginPath()
      mCtx.arc(pad, pad, r, 0, Math.PI * 2)
      mCtx.fill()

      // 裁去右上阴影形成优雅细月牙
      mCtx.globalCompositeOperation = 'destination-out'
      mCtx.beginPath()
      mCtx.arc(pad + r * 0.44, pad - r * 0.22, r * 0.92, 0, Math.PI * 2)
      mCtx.fill()

      ctx.shadowColor = 'rgba(224, 242, 254, 0.65)'
      ctx.shadowBlur = 14
      ctx.drawImage(moonCanvas, mx - pad, my - pad)
      ctx.shadowBlur = 0
    }

    ctx.restore()
  }

  private drawObservatorySilhouette(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = 'rgba(8, 13, 30, 0.94)'

    // 底座建筑
    ctx.fillRect(-s * 0.65, -s * 0.45, s * 1.3, s * 0.65)
    // 半球天文圆顶
    ctx.beginPath()
    ctx.arc(0, -s * 0.45, s * 0.56, Math.PI, 0)
    ctx.closePath()
    ctx.fill()

    // 伸出的望远镜细管剪影
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.95)'
    ctx.lineWidth = Math.max(1.4, s * 0.13)
    ctx.beginPath()
    ctx.moveTo(s * 0.12, -s * 0.72)
    ctx.lineTo(s * 0.66, -s * 1.12)
    ctx.stroke()

    // 观象台一扇极微弱的暖光小窗
    ctx.fillStyle = 'rgba(254, 240, 138, 0.68)'
    ctx.fillRect(-s * 0.14, -s * 0.24, s * 0.24, s * 0.18)

    ctx.restore()
  }

  private drawMiniPineCluster(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
    ctx.save()
    ctx.fillStyle = 'rgba(7, 12, 28, 0.92)'
    const offsets = [-1.6, -0.7, 0.2, 1.1, 2.0]
    const heights = [0.85, 1.25, 1.0, 1.35, 0.78]
    for (let i = 0; i < offsets.length; i++) {
      const px = x + offsets[i] * s * 0.85
      const ph = heights[i] * s * 1.4
      ctx.beginPath()
      ctx.moveTo(px, y - ph)
      ctx.lineTo(px - s * 0.42, y + s * 0.3)
      ctx.lineTo(px + s * 0.42, y + s * 0.3)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  private buildStars() {
    this.stars = []
    const w = this.width
    const h = this.height
    const count = Math.min(360, Math.max(150, Math.floor((w * h) / 4000)))

    for (let i = 0; i < count; i++) {
      const layerRoll = Math.random()
      let depth = 0.28
      let radius = Math.random() * 0.8 + 0.35
      let hasSparkle = false

      if (layerRoll > 0.86) {
        depth = 1.0
        radius = Math.random() * 1.15 + 1.15
        hasSparkle = Math.random() > 0.4
      } else if (layerRoll > 0.45) {
        depth = 0.58
        radius = Math.random() * 0.85 + 0.65
      }

      const baseAlpha = depth === 1.0 ? 0.65 + Math.random() * 0.32 : 0.28 + Math.random() * 0.52
      this.stars.push({
        x: (Math.random() - 0.5) * w * 2.2,
        y: (Math.random() - 0.5) * h * 2.2,
        depth,
        radius,
        baseAlpha,
        alpha: baseAlpha,
        twinkleSpeed: 0.8 + Math.random() * 2.2,
        twinklePhase: Math.random() * Math.PI * 2,
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
        hasSparkle
      })
    }
  }

  /**
   * 构建 2 组克制优雅的星座几何星群：平时极微隐没，鼠标靠近时星线被唤醒轻柔点亮
   */
  private buildConstellations() {
    const w = this.width
    const h = this.height
    this.constellations = [
      // 左侧“仙后座”优雅 W 折线星群
      {
        centerX: w * 0.24,
        centerY: h * 0.36,
        glowMix: 0,
        nodes: [
          { x: w * 0.16, y: h * 0.34, radius: 1.9, phase: 0.2 },
          { x: w * 0.20, y: h * 0.40, radius: 2.2, phase: 1.1 },
          { x: w * 0.245, y: h * 0.355, radius: 1.8, phase: 2.0 },
          { x: w * 0.285, y: h * 0.41, radius: 2.1, phase: 3.2 },
          { x: w * 0.325, y: h * 0.33, radius: 1.9, phase: 4.1 }
        ],
        edges: [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 4]
        ]
      },
      // 右上“天鹅/北十字”优雅星群
      {
        centerX: w * 0.78,
        centerY: h * 0.28,
        glowMix: 0,
        nodes: [
          { x: w * 0.77, y: h * 0.18, radius: 2.3, phase: 0.6 },
          { x: w * 0.78, y: h * 0.27, radius: 2.0, phase: 1.8 },
          { x: w * 0.79, y: h * 0.38, radius: 1.8, phase: 2.9 },
          { x: w * 0.71, y: h * 0.255, radius: 1.9, phase: 3.7 },
          { x: w * 0.85, y: h * 0.29, radius: 1.9, phase: 4.9 }
        ],
        edges: [
          [0, 1],
          [1, 2],
          [3, 1],
          [1, 4]
        ]
      }
    ]
  }

  /**
   * 山脚近处柔和游弋的暖琥珀夜萤（与冷邃星空形成温润冷暖对比）
   */
  private buildFireflies() {
    const w = this.width
    const h = this.height
    this.fireflies = []
    const count = 8
    for (let i = 0; i < count; i++) {
      const bx = w * (0.08 + (i / count) * 0.84) + (Math.random() - 0.5) * 40
      const by = h * (0.81 + Math.random() * 0.13)
      this.fireflies.push({
        x: bx,
        y: by,
        baseX: bx,
        baseY: by,
        radius: 1.4 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.75 + Math.random() * 0.85,
        driftX: 16 + Math.random() * 24,
        driftY: 8 + Math.random() * 14
      })
    }
  }

  private spawnAmbientMeteor(initialT = 0) {
    const w = this.width
    const h = this.height
    const startX = Math.random() * (w * 0.55) + w * 0.45
    const startY = Math.random() * (h * 0.22) - 40
    const endX = startX - (w * 0.55 + Math.random() * 180)
    const endY = startY + (h * 0.65 + Math.random() * 180)
    const ctrlX = (startX + endX) / 2 + (Math.random() * 70 - 35)
    const ctrlY = (startY + endY) / 2 - (h * 0.1 + Math.random() * 40)

    const p0 = { x: startX, y: startY }
    const p1 = { x: ctrlX, y: ctrlY }
    const p2 = { x: endX, y: endY }

    this.meteors.push({
      p0,
      p1,
      p2,
      t: initialT,
      duration: 2.6 + Math.random() * 1.4,
      current: getBezierPoint(p0, p1, p2, initialT),
      trail: [],
      width: 2.2,
      isHero: false
    })
  }

  private spawnMicroMeteor() {
    const w = this.width
    const h = this.height
    const angle = Math.PI / 4 + (Math.random() - 0.5) * 0.3
    this.microMeteors.push({
      x: Math.random() * (w + 120),
      y: Math.random() * (h * 0.55) - 40,
      length: 30 + Math.random() * 45,
      speed: 420 + Math.random() * 320,
      angle,
      alpha: 0.25 + Math.random() * 0.4,
      width: 0.6 + Math.random() * 0.45
    })
  }

  private spawnRiftBurstParticles() {
    if (!this.heroMeteor) return
    const { p0, p1, p2 } = this.heroMeteor
    // 裂幕瞬间沿整条斜切光缝喷发 34 颗微光碎星
    for (let i = 0; i < 34; i++) {
      const t = 0.08 + (i / 34) * 0.84
      const pt = getBezierPoint(p0, p1, p2, t)
      const angle = Math.random() * Math.PI * 2
      const speed = 35 + Math.random() * 140
      this.embers.push({
        x: pt.x + (Math.random() - 0.5) * 10,
        y: pt.y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.55 + Math.random() * 0.55,
        maxLife: 1.1,
        size: 1.1 + Math.random() * 2.1,
        color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#7dd3fc' : '#fef08a'
      })
    }
  }

  private update(dt: number) {
    const w = this.width
    const h = this.height

    const parallaxLerp = 1 - Math.exp(-5.5 * dt)
    this.smoothPointerX += (this.pointerX - this.smoothPointerX) * parallaxLerp
    this.smoothPointerY += (this.pointerY - this.smoothPointerY) * parallaxLerp

    // 星星呼吸闪烁
    for (const s of this.stars) {
      const wave = Math.sin(this.elapsed * s.twinkleSpeed + s.twinklePhase)
      s.alpha = clamp(s.baseAlpha + wave * 0.24, 0.12, 1)
    }

    // 星座靠近感应点亮
    for (const c of this.constellations) {
      const dist = Math.hypot(this.pointerScreenX - c.centerX, this.pointerScreenY - c.centerY)
      const targetGlow = this.stage === 'idle' ? (dist < 220 ? 1 - dist / 220 : 0) : 0.75
      c.glowMix += (targetGlow - c.glowMix) * (1 - Math.exp(-4.2 * dt))
    }

    // 山脚夜萤缓慢游弋
    for (const f of this.fireflies) {
      f.x = f.baseX + Math.sin(this.elapsed * f.speed + f.phase) * f.driftX
      f.y = f.baseY + Math.cos(this.elapsed * f.speed * 0.8 + f.phase) * f.driftY
    }

    // 星光涟漪更新
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i]
      r.radius += (r.maxRadius - r.radius) * (1 - Math.exp(-3.8 * dt)) + 16 * dt
      r.alpha -= dt * 0.55
      if (r.alpha <= 0.01) this.ripples.splice(i, 1)
    }

    // 背景流星与微流星
    this.ambientSpawnTimer += dt
    if (this.ambientSpawnTimer > 2.4 && this.meteors.length < 3) {
      this.ambientSpawnTimer = 0
      this.spawnAmbientMeteor(0)
    }

    this.microSpawnTimer += dt
    if (this.microSpawnTimer > 0.75 && this.microMeteors.length < 4) {
      this.microSpawnTimer = 0
      this.spawnMicroMeteor()
    }

    for (let i = this.microMeteors.length - 1; i >= 0; i--) {
      const mm = this.microMeteors[i]
      mm.x -= Math.cos(mm.angle) * mm.speed * dt
      mm.y += Math.sin(mm.angle) * mm.speed * dt
      mm.alpha -= dt * 0.45
      if (mm.alpha <= 0 || mm.y > h + 60 || mm.x < -120) {
        this.microMeteors.splice(i, 1)
      }
    }

    // 弧线流星更新
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i]
      const speedFactor = m.isHero ? 0.72 + m.t * 0.88 : 1
      m.t += (dt / m.duration) * speedFactor
      const clampedT = Math.min(m.t, 1.05)
      const prev = m.current
      m.current = getBezierPoint(m.p0, m.p1, m.p2, clampedT)

      m.trail.unshift({ x: m.current.x, y: m.current.y, life: 1 })
      const maxTrail = m.isHero ? 44 : 22
      if (m.trail.length > maxTrail) m.trail.pop()
      const decay = Math.exp(-4.2 * dt)
      for (const pt of m.trail) pt.life *= decay

      if (m.isHero && m.t < 0.96) {
        const vxBase = (m.current.x - prev.x) * 6
        const vyBase = (m.current.y - prev.y) * 6
        const sparkCount = this.stage === 'splitting' ? 4 : 2
        for (let k = 0; k < sparkCount; k++) {
          this.embers.push({
            x: m.current.x + (Math.random() - 0.5) * 6,
            y: m.current.y + (Math.random() - 0.5) * 6,
            vx: -vxBase * (0.1 + Math.random() * 0.2) + (Math.random() - 0.5) * 58,
            vy: -vyBase * (0.1 + Math.random() * 0.2) + (Math.random() - 0.5) * 58,
            life: 0.48 + Math.random() * 0.46,
            maxLife: 0.94,
            size: 0.9 + Math.random() * 1.8,
            color: Math.random() > 0.45 ? '#bae6fd' : '#fef08a'
          })
        }
      }

      if (m.t >= 1.08 && !m.isHero) {
        this.meteors.splice(i, 1)
      }
    }

    // 余烬粒子更新
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i]
      e.x += e.vx * dt
      e.y += e.vy * dt
      e.vx *= Math.exp(-2.6 * dt)
      e.vy *= Math.exp(-2.6 * dt)
      e.life -= dt
      if (e.life <= 0) this.embers.splice(i, 1)
    }

    // 摄像机追踪主角流星
    if (this.heroMeteor) {
      const m = this.heroMeteor
      this.camera.targetX = w * 0.5 + (m.current.x - w * 0.5) * 0.45
      this.camera.targetY = h * 0.5 + (m.current.y - h * 0.5) * 0.45
      this.camera.targetZoom = 1.55

      const camLerp = 1 - Math.exp(-2.4 * dt)
      const zoomLerp = 1 - Math.exp(-1.7 * dt)
      this.camera.x += (this.camera.targetX - this.camera.x) * camLerp
      this.camera.y += (this.camera.targetY - this.camera.y) * camLerp
      this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * zoomLerp

      if (m.t >= 0.72 && this.stage === 'tracking') {
        this.setStage('splitting')
        this.flashIntensity = 1
        this.shakeIntensity = 3.0
        this.spawnRiftBurstParticles()
      }
    }

    if (this.shakeIntensity > 0.05) {
      this.shakeIntensity *= Math.exp(-12 * dt)
    } else {
      this.shakeIntensity = 0
    }

    if (this.stage === 'splitting') {
      this.splitProgress = Math.min(1, this.splitProgress + dt / 0.85)
      this.flashIntensity = Math.max(0, 1 - this.splitProgress * 2.5)
      this.callbacks.onSplitProgress(this.splitProgress, this.flashIntensity)

      if (this.splitProgress >= 1) {
        this.setStage('ended')
        this.callbacks.onFinished()
      }
    }
  }

  private render() {
    if (!this.ctxTop) return
    const ctx = this.ctxTop
    const w = this.width
    const h = this.height

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const shakeX = this.shakeIntensity ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0
    const shakeY = this.shakeIntensity ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0

    // 1. 离屏深空、银河、娥眉月与远山观象台剪影
    ctx.save()
    const bgShiftX = (this.smoothPointerX - 0.5) * -14 + shakeX
    const bgShiftY = (this.smoothPointerY - 0.5) * -10 + shakeY
    if (this.bgCanvas) {
      const bgScale = 1 + (this.camera.zoom - 1) * 0.35 + 0.03
      ctx.translate(w / 2 + bgShiftX, h / 2 + bgShiftY)
      ctx.scale(bgScale, bgScale)
      ctx.drawImage(this.bgCanvas, -w / 2, -h / 2, w, h)
    }
    ctx.restore()

    // 2. 极克制流动的高空极光薄纱（给静态夜幕注入呼吸感）
    this.drawAuroraVeil(ctx, w, h, bgShiftX * 0.6)

    // 3. 摄像机空间绘制三层星空、星座连线、夜萤、流星与碎星余烬
    ctx.save()
    const cx = w / 2
    const cy = h / 2
    ctx.translate(cx + shakeX, cy + shakeY)
    ctx.scale(this.camera.zoom, this.camera.zoom)
    ctx.translate(-this.camera.x, -this.camera.y)

    const pxOffset = (this.smoothPointerX - 0.5) * -36
    const pyOffset = (this.smoothPointerY - 0.5) * -26

    // 星座连线与节点
    this.drawConstellations(ctx, pxOffset * 0.58, pyOffset * 0.58)

    // 三层星空 + 指针附近点亮 + 近景十字星芒
    for (const s of this.stars) {
      const sx = s.x + cx + pxOffset * s.depth
      const sy = s.y + cy + pyOffset * s.depth

      if (sx < this.camera.x - w || sx > this.camera.x + w || sy < this.camera.y - h || sy > this.camera.y + h) {
        continue
      }

      let alpha = s.alpha
      let boost = 0
      if (this.stage === 'idle' && s.depth >= 0.55) {
        const dist = Math.hypot(sx - this.pointerScreenX, sy - this.pointerScreenY)
        if (dist < 145) {
          boost = (1 - dist / 145) * 0.45
          alpha = Math.min(1, alpha + boost)
        }
      }

      ctx.globalAlpha = alpha
      ctx.fillStyle = s.color
      ctx.beginPath()
      ctx.arc(sx, sy, s.radius * (1 + boost * 0.4), 0, Math.PI * 2)
      ctx.fill()

      if (s.hasSparkle && alpha > 0.55) {
        const arm = s.radius * (3.2 + Math.sin(this.elapsed * 2 + s.twinklePhase) * 0.8 + boost * 2.5)
        ctx.strokeStyle = s.color
        ctx.lineWidth = 0.7
        ctx.globalAlpha = alpha * 0.55
        ctx.beginPath()
        ctx.moveTo(sx - arm, sy)
        ctx.lineTo(sx + arm, sy)
        ctx.moveTo(sx, sy - arm)
        ctx.lineTo(sx, sy + arm)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1

    // 山脚夜萤
    this.drawFireflies(ctx)

    // 星海微涟漪
    for (const r of this.ripples) {
      ctx.beginPath()
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(186, 230, 253, ${r.alpha})`
      ctx.lineWidth = 1.1
      ctx.stroke()
    }

    // 微流星
    for (const mm of this.microMeteors) {
      const tailX = mm.x + Math.cos(mm.angle) * mm.length
      const tailY = mm.y - Math.sin(mm.angle) * mm.length
      const grad = ctx.createLinearGradient(tailX, tailY, mm.x, mm.y)
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)')
      grad.addColorStop(1, `rgba(224, 242, 254, ${mm.alpha})`)

      ctx.beginPath()
      ctx.moveTo(tailX, tailY)
      ctx.lineTo(mm.x, mm.y)
      ctx.lineWidth = mm.width
      ctx.strokeStyle = grad
      ctx.lineCap = 'round'
      ctx.stroke()
    }

    // 弧线流星
    for (const m of this.meteors) {
      this.drawMeteor(ctx, m)
    }

    // 星尘余烬与裂幕碎星
    for (const e of this.embers) {
      const ratio = clamp(e.life / e.maxLife, 0, 1)
      ctx.globalAlpha = ratio * 0.92
      ctx.fillStyle = e.color
      ctx.beginPath()
      ctx.arc(e.x, e.y, e.size * ratio, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    ctx.restore()

    // 分裂期同步镜像到下层裂片
    if (this.stage === 'splitting' && this.ctxBottom) {
      this.ctxBottom.setTransform(1, 0, 0, 1, 0, 0)
      this.ctxBottom.clearRect(0, 0, this.canvasBottom.width, this.canvasBottom.height)
      this.ctxBottom.drawImage(this.canvasTop, 0, 0)
    }
  }

  /**
   * 极轻柔缓慢波动的高空极光丝带
   */
  private drawAuroraVeil(ctx: CanvasRenderingContext2D, w: number, h: number, shiftX: number) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'

    const ribbons = [
      { baseY: h * 0.56, amp: 32, freq: 0.0022, speed: 0.28, colorTop: 'rgba(45, 212, 191, 0.075)', colorMid: 'rgba(56, 189, 248, 0.045)', height: h * 0.24 },
      { baseY: h * 0.62, amp: 24, freq: 0.0031, speed: -0.22, colorTop: 'rgba(139, 92, 246, 0.07)', colorMid: 'rgba(56, 189, 248, 0.035)', height: h * 0.2 }
    ]

    for (const rb of ribbons) {
      const grad = ctx.createLinearGradient(0, rb.baseY - rb.height, 0, rb.baseY + 25)
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)')
      grad.addColorStop(0.45, rb.colorTop)
      grad.addColorStop(0.8, rb.colorMid)
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)')

      ctx.beginPath()
      const steps = 20
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * w
        const wave =
          Math.sin(x * rb.freq + this.elapsed * rb.speed) * rb.amp +
          Math.cos(x * rb.freq * 1.7 - this.elapsed * rb.speed * 0.6) * (rb.amp * 0.45)
        const y = rb.baseY + wave
        if (i === 0) ctx.moveTo(x + shiftX, y)
        else ctx.lineTo(x + shiftX, y)
      }
      ctx.lineTo(w + shiftX, rb.baseY - rb.height)
      ctx.lineTo(shiftX, rb.baseY - rb.height)
      ctx.closePath()
      ctx.fillStyle = grad
      ctx.fill()
    }

    ctx.restore()
  }

  private drawConstellations(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    ctx.save()
    for (const c of this.constellations) {
      const lineAlpha = 0.065 + c.glowMix * 0.26
      ctx.strokeStyle = `rgba(186, 230, 253, ${lineAlpha})`
      ctx.lineWidth = 0.85
      for (const [i, j] of c.edges) {
        const n1 = c.nodes[i]
        const n2 = c.nodes[j]
        ctx.beginPath()
        ctx.moveTo(n1.x + ox, n1.y + oy)
        ctx.lineTo(n2.x + ox, n2.y + oy)
        ctx.stroke()
      }

      for (const n of c.nodes) {
        const nx = n.x + ox
        const ny = n.y + oy
        const pulse = 0.72 + Math.sin(this.elapsed * 1.9 + n.phase) * 0.28
        const alpha = clamp(0.48 + c.glowMix * 0.5, 0, 1) * pulse

        const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, n.radius * (3.2 + c.glowMix * 2.5))
        g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`)
        g.addColorStop(0.45, `rgba(186, 230, 253, ${alpha * 0.45})`)
        g.addColorStop(1, 'rgba(186, 230, 253, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(nx, ny, n.radius * (3.2 + c.glowMix * 2.5), 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
        ctx.beginPath()
        ctx.arc(nx, ny, n.radius * (0.85 + c.glowMix * 0.25), 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  private drawFireflies(ctx: CanvasRenderingContext2D) {
    ctx.save()
    for (const f of this.fireflies) {
      const blink = Math.pow(0.5 + 0.5 * Math.sin(this.elapsed * (f.speed * 2.1) + f.phase), 2)
      if (blink < 0.08) continue

      const haloR = f.radius * 6.5
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, haloR)
      g.addColorStop(0, `rgba(254, 249, 195, ${0.9 * blink})`)
      g.addColorStop(0.35, `rgba(251, 191, 36, ${0.42 * blink})`)
      g.addColorStop(1, 'rgba(251, 191, 36, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(f.x, f.y, haloR, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = `rgba(255, 253, 232, ${0.95 * blink})`
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.radius * 0.65, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  private drawMeteor(ctx: CanvasRenderingContext2D, m: AmbientMeteor) {
    const trail = m.trail
    if (trail.length > 2) {
      for (let i = 0; i < trail.length - 1; i++) {
        const p1 = trail[i]
        const p2 = trail[i + 1]
        const ratio = 1 - i / trail.length
        const alpha = p1.life * ratio

        if (m.isHero) {
          // 最外层淡紫青气晕
          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.lineCap = 'round'
          ctx.lineWidth = Math.max(1.2, ratio * 15)
          ctx.strokeStyle = `rgba(99, 102, 241, ${alpha * 0.14})`
          ctx.stroke()

          // 中层冰蓝光晕
          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.lineCap = 'round'
          ctx.lineWidth = Math.max(1, ratio * 9.5)
          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.28})`
          ctx.stroke()
        }

        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.lineCap = 'round'
        ctx.lineWidth = Math.max(0.6, ratio * (m.isHero ? 4.4 : 2.1))
        ctx.strokeStyle = m.isHero
          ? `rgba(240, 249, 255, ${alpha * 0.95})`
          : `rgba(224, 242, 254, ${alpha * 0.55})`
        ctx.stroke()
      }
    }

    const headR = m.isHero ? 4.5 : 2.0
    const glowR = m.isHero ? 28 : 10
    const glow = ctx.createRadialGradient(
      m.current.x,
      m.current.y,
      0,
      m.current.x,
      m.current.y,
      glowR
    )
    glow.addColorStop(0, 'rgba(255, 255, 255, 1)')
    glow.addColorStop(0.28, m.isHero ? 'rgba(125, 211, 252, 0.88)' : 'rgba(186, 230, 253, 0.6)')
    glow.addColorStop(0.65, m.isHero ? 'rgba(99, 102, 241, 0.26)' : 'rgba(56, 189, 248, 0.08)')
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)')

    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(m.current.x, m.current.y, glowR, 0, Math.PI * 2)
    ctx.fill()

    if (m.isHero) {
      ctx.save()
      ctx.translate(m.current.x, m.current.y)
      ctx.rotate(this.elapsed * 0.8)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(-18, 0)
      ctx.lineTo(18, 0)
      ctx.moveTo(0, -18)
      ctx.lineTo(0, 18)
      ctx.stroke()
      ctx.restore()
    }

    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(m.current.x, m.current.y, headR, 0, Math.PI * 2)
    ctx.fill()
  }
}
