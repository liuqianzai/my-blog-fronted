export type DayStage = 'idle' | 'tracking' | 'revealing' | 'ended'

export interface DaySceneCallbacks {
  onStageChange: (stage: DayStage) => void
  onRevealProgress: (progress: number, originXPct: number, originYPct: number) => void
  onHoverAppleChange: (isHovering: boolean) => void
  onFinished: () => void
}

interface Camera {
  x: number
  y: number
  zoom: number
  targetX: number
  targetY: number
  targetZoom: number
}

interface Cloud {
  x: number
  y: number
  scale: number
  speed: number
  alpha: number
}

interface DistantBird {
  x: number
  y: number
  vx: number
  vy: number
  wingSpan: number
  wingPhase: number
  wingSpeed: number
  alpha: number
}

interface GrassBladeItem {
  offsetX: number
  height: number
  baseWidth: number
  curve: number
  lean: number
  color: string
  tipHighlight?: string
  hasDew?: boolean
}

interface GrassTuft {
  x: number
  y: number
  layer: 'ridge' | 'mid' | 'fore'
  phase: number
  swayScale: number
  blades: GrassBladeItem[]
}

interface MeadowPatch {
  x: number
  y: number
  rx: number
  ry: number
  rot: number
  color: string
}

interface WildFlower {
  x: number
  y: number
  stemHeight: number
  lean: number
  petalColor: string
  centerColor: string
  size: number
  phase: number
}

interface BranchSegment {
  x0: number
  y0: number
  cx: number
  cy: number
  x1: number
  y1: number
  w0: number
  w1: number
  depth: number // 0 主干 / 1 主枝 / 2 副枝与细梢
}

interface FoliageCluster {
  x: number
  y: number
  scale: number
  rotation: number
  spriteIdx: number
  layer: 'back' | 'mid' | 'front' | 'rim'
  phase: number
  swayAmp: number
  alpha: number
}

interface StrayLeaf {
  x: number
  y: number
  baseRot: number
  length: number
  width: number
  color: string
  phase: number
  speed: number
}

interface Apple {
  id: number
  x: number
  y: number
  originX: number
  originY: number
  branchAnchorX: number
  branchAnchorY: number
  radius: number
  depthLayer: 0 | 1 | 2 // 0 深层隐于枝叶 / 1 中层垂挂 / 2 外层向阳
  swingPhase: number
  swingSpeed: number
  hoverMix: number
  state: 'hanging' | 'falling' | 'bounced' | 'settled'
  vx: number
  vy: number
  rotation: number
  rotSpeed: number
  bounceCount: number
  squashX: number
  squashY: number
  trail: { x: number; y: number; alpha: number; r: number }[]
}

interface BurstLeaf {
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  rotSpeed: number
  size: number
  alpha: number
  color: string
}

interface ImpactSpark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}

interface ImpactRipple {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
  lineWidth: number
}

interface SunlightParticle {
  x: number
  y: number
  radius: number
  vx: number
  vy: number
  alpha: number
  phase: number
  type: 'mote' | 'leaf' | 'dandelion'
  angle: number
  rotSpeed: number
}

interface ForegroundBokeh {
  x: number
  y: number
  radius: number
  alpha: number
  phase: number
  depth: number
}

interface Butterfly {
  x: number
  y: number
  vx: number
  vy: number
  targetX: number
  targetY: number
  retargetTimer: number
  wingPhase: number
  wingSpeed: number
  wingSpan: number
  color1: string
  color2: string
  pollenTimer: number
}

interface PollenDot {
  x: number
  y: number
  life: number
  maxLife: number
  size: number
  color: string
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export class DaySceneEngine {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D | null
  private callbacks: DaySceneCallbacks

  private width = 0
  private height = 0
  private dpr = 1
  private rafId: number | null = null
  private lastTime = 0
  private elapsed = 0
  private destroyed = false

  private stage: DayStage = 'idle'
  private revealProgress = 0
  private revealOriginXPct = 72
  private revealOriginYPct = 82

  private camera: Camera = {
    x: 0,
    y: 0,
    zoom: 1,
    targetX: 0,
    targetY: 0,
    targetZoom: 1
  }

  private pointerX = 0.5
  private pointerY = 0.5
  private smoothPointerX = 0.5
  private smoothPointerY = 0.5
  private hoveredAppleId: number | null = null

  private bgCanvas: HTMLCanvasElement | null = null
  private foliageSprites: HTMLCanvasElement[] = []

  private clouds: Cloud[] = []
  private birds: DistantBird[] = []
  private grassTufts: GrassTuft[] = []
  private meadowPatches: MeadowPatch[] = []
  private wildFlowers: WildFlower[] = []
  private branches: BranchSegment[] = []
  private clusters: FoliageCluster[] = []
  private strayLeaves: StrayLeaf[] = []
  private apples: Apple[] = []
  private burstLeaves: BurstLeaf[] = []
  private impactSparks: ImpactSpark[] = []
  private ripples: ImpactRipple[] = []
  private sunParticles: SunlightParticle[] = []
  private bokehs: ForegroundBokeh[] = []
  private butterflies: Butterfly[] = []
  private pollens: PollenDot[] = []
  private targetedApple: Apple | null = null

  private boundResize: () => void

  constructor(canvas: HTMLCanvasElement, callbacks: DaySceneCallbacks) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.callbacks = callbacks
    this.boundResize = this.handleResize.bind(this)
  }

  public start() {
    this.buildFoliageSprites()
    this.handleResize()
    window.addEventListener('resize', this.boundResize)

    this.camera.x = this.width / 2
    this.camera.y = this.height / 2
    this.camera.targetX = this.camera.x
    this.camera.targetY = this.camera.y
    this.camera.zoom = 1
    this.camera.targetZoom = 1

    this.setStage('idle')
    this.revealProgress = 0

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

    if (this.stage !== 'idle') {
      if (this.hoveredAppleId !== null) {
        this.hoveredAppleId = null
        this.callbacks.onHoverAppleChange(false)
      }
      return
    }

    const hit = this.findAppleAtScreen(clientX, clientY)
    const nextId = hit ? hit.id : null
    if (nextId !== this.hoveredAppleId) {
      this.hoveredAppleId = nextId
      this.callbacks.onHoverAppleChange(nextId !== null)
    }
  }

  public triggerAppleFall(clickX?: number, clickY?: number) {
    if (this.stage !== 'idle') return
    const hanging = this.apples.filter((a) => a.state === 'hanging')
    if (!hanging.length) return

    let hero: Apple | null = null
    if (clickX !== undefined && clickY !== undefined) {
      hero = this.findAppleAtScreen(clickX, clickY)
    }
    if (!hero) {
      const preferred = hanging.filter((a) => a.depthLayer >= 1)
      const pool = preferred.length ? preferred : hanging
      hero = pool[Math.floor(Math.random() * pool.length)]
    }

    this.setStage('tracking')
    this.hoveredAppleId = null
    this.callbacks.onHoverAppleChange(false)

    hero.state = 'falling'
    hero.vy = 26
    hero.vx = (Math.random() - 0.5) * 30
    hero.rotSpeed = (Math.random() > 0.5 ? 1 : -1) * (1.1 + Math.random() * 1.1)
    this.targetedApple = hero

    // 脱枝瞬间抖落 5 片不同明暗的细长叶瓣
    const leafColors = ['#6aa359', '#9cc46b', '#387d56', '#d9e38c']
    for (let i = 0; i < 5; i++) {
      this.burstLeaves.push({
        x: hero.x + (Math.random() - 0.5) * 20,
        y: hero.y - hero.radius + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 65 - 10,
        vy: -28 + Math.random() * 34,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 4.5,
        size: 5.5 + Math.random() * 3.5,
        alpha: 0.95,
        color: leafColors[i % leafColors.length]
      })
    }
  }

  public destroy() {
    this.destroyed = true
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    window.removeEventListener('resize', this.boundResize)
    this.bgCanvas = null
    this.foliageSprites = []
  }

  private setStage(next: DayStage) {
    this.stage = next
    this.callbacks.onStageChange(next)
  }

  private screenToWorld(sx: number, sy: number) {
    const cx = this.width / 2
    const cy = this.height / 2
    const pxShift = (this.smoothPointerX - 0.5) * -18
    const pyShift = (this.smoothPointerY - 0.5) * -12
    const wx = (sx - cx) / this.camera.zoom + this.camera.x - pxShift * 0.65
    const wy = (sy - cy) / this.camera.zoom + this.camera.y - pyShift * 0.45
    return { x: wx, y: wy }
  }

  private worldToScreen(wx: number, wy: number) {
    const cx = this.width / 2
    const cy = this.height / 2
    const pxShift = (this.smoothPointerX - 0.5) * -18
    const pyShift = (this.smoothPointerY - 0.5) * -12
    return {
      x: (wx - this.camera.x + pxShift * 0.65) * this.camera.zoom + cx,
      y: (wy - this.camera.y + pyShift * 0.45) * this.camera.zoom + cy
    }
  }

  private findAppleAtScreen(sx: number, sy: number): Apple | null {
    const pt = this.screenToWorld(sx, sy)
    let closest: Apple | null = null
    let bestScore = Infinity

    for (const a of this.apples) {
      if (a.state !== 'hanging') continue
      const d = Math.hypot(pt.x - a.x, pt.y - a.y)
      if (d <= a.radius + 15) {
        const score = d - a.depthLayer * 4
        if (score < bestScore) {
          bestScore = score
          closest = a
        }
      }
    }
    return closest
  }

  /**
   * 离屏预渲染 4 类真实有机树叶簇（每簇由数十片带方向、叶尖与冷暖明暗的叶片构成）
   */
  private buildFoliageSprites() {
    this.foliageSprites = []
    const palettes = [
      {
        seed: 101,
        count: 48,
        radiusX: 54,
        radiusY: 42,
        colors: ['#12332e', '#174239', '#1e5042', '#235c4a'],
        highlightColor: 'rgba(67, 133, 99, 0.35)'
      },
      {
        seed: 202,
        count: 54,
        radiusX: 58,
        radiusY: 44,
        colors: ['#1f5643', '#27684e', '#327a57', '#3f8c5f'],
        highlightColor: 'rgba(132, 189, 108, 0.4)'
      },
      {
        seed: 303,
        count: 44,
        radiusX: 48,
        radiusY: 36,
        colors: ['#3d8556', '#569c5b', '#76b364', '#9bc972'],
        highlightColor: 'rgba(235, 240, 152, 0.55)'
      },
      {
        seed: 404,
        count: 30,
        radiusX: 42,
        radiusY: 30,
        colors: ['#84bd68', '#b0d477', '#d8e692', '#f4f0b8'],
        highlightColor: 'rgba(255, 251, 214, 0.78)'
      }
    ]

    for (const pal of palettes) {
      const size = 180
      const off = document.createElement('canvas')
      off.width = size
      off.height = size
      const ctx = off.getContext('2d')
      if (!ctx) continue

      const rand = seededRandom(pal.seed)
      const cx = size / 2
      const cy = size / 2

      const coreGrad = ctx.createRadialGradient(cx - 8, cy - 8, 6, cx, cy, pal.radiusX * 0.85)
      coreGrad.addColorStop(0, pal.colors[1] + 'cc')
      coreGrad.addColorStop(0.65, pal.colors[0] + '66')
      coreGrad.addColorStop(1, pal.colors[0] + '00')
      ctx.fillStyle = coreGrad
      ctx.beginPath()
      ctx.ellipse(cx, cy, pal.radiusX * 0.88, pal.radiusY * 0.82, 0, 0, Math.PI * 2)
      ctx.fill()

      for (let i = 0; i < pal.count; i++) {
        const angle = rand() * Math.PI * 2
        const distRatio = Math.pow(rand(), 0.62)
        const lx = cx + Math.cos(angle) * pal.radiusX * distRatio
        const ly = cy + Math.sin(angle) * pal.radiusY * distRatio

        const leafLen = 11 + rand() * 13
        const leafWid = leafLen * (0.36 + rand() * 0.16)
        const leafRot = angle + (rand() - 0.5) * 0.85

        const sunDot = (-Math.cos(angle) * 0.7 - Math.sin(angle) * 0.7) * 0.5 + 0.5
        const colorIdx = clamp(
          Math.floor((sunDot * 0.75 + rand() * 0.35) * pal.colors.length),
          0,
          pal.colors.length - 1
        )

        ctx.save()
        ctx.translate(lx, ly)
        ctx.rotate(leafRot)

        ctx.beginPath()
        ctx.moveTo(-leafLen * 0.5, 0)
        ctx.quadraticCurveTo(0, -leafWid, leafLen * 0.5, 0)
        ctx.quadraticCurveTo(0, leafWid, -leafLen * 0.5, 0)
        ctx.closePath()
        ctx.fillStyle = pal.colors[colorIdx]
        ctx.globalAlpha = 0.78 + rand() * 0.22
        ctx.fill()

        if (sunDot > 0.58 && rand() > 0.55) {
          ctx.strokeStyle = pal.highlightColor
          ctx.lineWidth = 0.9
          ctx.beginPath()
          ctx.moveTo(-leafLen * 0.35, -leafWid * 0.15)
          ctx.quadraticCurveTo(0, -leafWid * 0.78, leafLen * 0.42, 0)
          ctx.stroke()
        }

        ctx.restore()
      }

      this.foliageSprites.push(off)
    }
  }

  private handleResize() {
    this.width = window.innerWidth
    this.height = window.innerHeight
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)

    this.canvas.width = Math.round(this.width * this.dpr)
    this.canvas.height = Math.round(this.height * this.dpr)
    this.canvas.style.width = `${this.width}px`
    this.canvas.style.height = `${this.height}px`

    this.buildStaticBackdrop()
    this.buildEnvironment()

    if (this.stage === 'idle') {
      this.camera.x = this.width / 2
      this.camera.y = this.height / 2
      this.camera.targetX = this.camera.x
      this.camera.targetY = this.camera.y
    }
  }

  /**
   * 离屏预绘晨曦天空、远山剪影、以及与黑夜完全同一机位镜像的天文观象台与松林
   */
  private buildStaticBackdrop() {
    const w = this.width
    const h = this.height
    const off = document.createElement('canvas')
    off.width = Math.round(w * this.dpr)
    off.height = Math.round(h * this.dpr)
    const ctx = off.getContext('2d')
    if (!ctx) return

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h)
    skyGrad.addColorStop(0, '#9cc5dd')
    skyGrad.addColorStop(0.36, '#cbe2ee')
    skyGrad.addColorStop(0.7, '#eaf2eb')
    skyGrad.addColorStop(1, '#f7edd5')
    ctx.fillStyle = skyGrad
    ctx.fillRect(0, 0, w, h)

    const sunHalo = ctx.createRadialGradient(w * 0.145, h * 0.175, 0, w * 0.145, h * 0.175, Math.max(w, h) * 0.72)
    sunHalo.addColorStop(0, 'rgba(255, 250, 232, 0.88)')
    sunHalo.addColorStop(0.24, 'rgba(254, 240, 199, 0.54)')
    sunHalo.addColorStop(0.58, 'rgba(253, 230, 185, 0.16)')
    sunHalo.addColorStop(1, 'rgba(253, 230, 185, 0)')
    ctx.fillStyle = sunHalo
    ctx.fillRect(0, 0, w, h)

    // 远山青黛轮廓（与黑夜远山严格一致的山谷机位）
    ctx.beginPath()
    ctx.moveTo(0, h)
    ctx.lineTo(0, h * 0.84)
    ctx.quadraticCurveTo(w * 0.18, h * 0.73, w * 0.38, h * 0.81)
    ctx.quadraticCurveTo(w * 0.58, h * 0.87, w * 0.76, h * 0.76)
    ctx.quadraticCurveTo(w * 0.9, h * 0.7, w, h * 0.79)
    ctx.lineTo(w, h)
    ctx.closePath()
    const farMountainGrad = ctx.createLinearGradient(0, h * 0.68, 0, h * 0.92)
    farMountainGrad.addColorStop(0, 'rgba(116, 160, 170, 0.44)')
    farMountainGrad.addColorStop(1, 'rgba(182, 212, 206, 0.16)')
    ctx.fillStyle = farMountainGrad
    ctx.fill()

    // 远山左侧同一位置的白色晨雾天文观象台剪影（与黑夜形成同一山谷的昼夜彩蛋！）
    this.drawDayObservatorySilhouette(ctx, w * 0.185, h * 0.772, Math.min(w, h) * 0.022)

    // 山脊右侧同位置远景松林剪影
    this.drawDayMiniPines(ctx, w * 0.78, h * 0.758, Math.min(w, h) * 0.014)

    // 静态山谷底层薄雾
    const mistGrad = ctx.createLinearGradient(0, h * 0.72, 0, h * 0.92)
    mistGrad.addColorStop(0, 'rgba(255, 251, 235, 0)')
    mistGrad.addColorStop(0.55, 'rgba(255, 251, 235, 0.44)')
    mistGrad.addColorStop(1, 'rgba(255, 251, 235, 0)')
    ctx.fillStyle = mistGrad
    ctx.fillRect(0, h * 0.72, w, h * 0.2)

    this.bgCanvas = off
  }

  private drawDayObservatorySilhouette(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = 'rgba(241, 248, 249, 0.72)'

    // 底座与半圆穹顶（受晨光映照呈柔和白雾剪影）
    ctx.fillRect(-s * 0.65, -s * 0.45, s * 1.3, s * 0.65)
    ctx.beginPath()
    ctx.arc(0, -s * 0.45, s * 0.56, Math.PI, 0)
    ctx.closePath()
    ctx.fill()

    // 背光右侧极淡冷灰阴影增加微缩立体感
    ctx.fillStyle = 'rgba(116, 155, 165, 0.35)'
    ctx.fillRect(s * 0.1, -s * 0.45, s * 0.55, s * 0.65)
    ctx.beginPath()
    ctx.arc(0, -s * 0.45, s * 0.56, -Math.PI * 0.35, 0)
    ctx.lineTo(0, -s * 0.45)
    ctx.closePath()
    ctx.fill()

    // 望远镜细影
    ctx.strokeStyle = 'rgba(120, 156, 166, 0.62)'
    ctx.lineWidth = Math.max(1.2, s * 0.12)
    ctx.beginPath()
    ctx.moveTo(s * 0.12, -s * 0.72)
    ctx.lineTo(s * 0.64, -s * 1.1)
    ctx.stroke()
    ctx.restore()
  }

  private drawDayMiniPines(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
    ctx.save()
    ctx.fillStyle = 'rgba(104, 149, 154, 0.42)'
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

  private buildEnvironment() {
    const w = this.width
    const h = this.height
    const rand = seededRandom(Math.floor(w * 0.1 + h * 0.1) + 77)

    // 1. 轻盈薄纱透光云
    this.clouds = [
      { x: w * 0.22, y: h * 0.18, scale: 1.05, speed: 6, alpha: 0.56 },
      { x: w * 0.54, y: h * 0.12, scale: 0.82, speed: 4.5, alpha: 0.44 },
      { x: w * 0.86, y: h * 0.22, scale: 0.9, speed: 5.5, alpha: 0.46 }
    ]

    // 2. 远空滑翔飞鸟（4 只微缩剪影缓缓掠过山谷）
    this.birds = [
      { x: w * 0.28, y: h * 0.31, vx: 24, vy: -2.2, wingSpan: 7.5, wingPhase: 0, wingSpeed: 5.2, alpha: 0.38 },
      { x: w * 0.31, y: h * 0.33, vx: 23, vy: -1.8, wingSpan: 6.2, wingPhase: 1.4, wingSpeed: 5.6, alpha: 0.32 },
      { x: w * 0.335, y: h * 0.30, vx: 25, vy: -2.4, wingSpan: 5.8, wingPhase: 2.7, wingSpeed: 5.0, alpha: 0.28 },
      { x: w * 0.46, y: h * 0.24, vx: 19, vy: -1.0, wingSpan: 5.2, wingPhase: 4.1, wingSpeed: 4.8, alpha: 0.25 }
    ]

    // 3. 构建油画草坡肌理斑块、三层锥形风浪草丛与清雅野花
    this.buildMeadowAndGrass(w, h, rand)

    // 4. 构建多级自然分叉树干 + 层层交织叶簇 + 独立外缘散逸单叶 + 挂枝苹果
    this.buildLayeredTreeAndApples(w, h)

    // 5. 晨光透翼精灵蝶
    this.butterflies = [
      {
        x: w * 0.36,
        y: h * 0.48,
        vx: 34,
        vy: -12,
        targetX: w * 0.54,
        targetY: h * 0.35,
        retargetTimer: 2.6,
        wingPhase: 0,
        wingSpeed: 11,
        wingSpan: 10.5,
        color1: '#fef08a',
        color2: '#f59e0b',
        pollenTimer: 0
      },
      {
        x: w * 0.56,
        y: h * 0.62,
        vx: -26,
        vy: 10,
        targetX: w * 0.38,
        targetY: h * 0.58,
        retargetTimer: 3.0,
        wingPhase: 1.8,
        wingSpeed: 12.5,
        wingSpan: 9.2,
        color1: '#e0f2fe',
        color2: '#7dd3fc',
        pollenTimer: 0
      }
    ]

    // 6. 晨曦浮尘、蒲公英与飘落嫩叶
    this.sunParticles = []
    const count = Math.min(54, Math.max(26, Math.floor(w / 28)))
    for (let i = 0; i < count; i++) {
      const roll = Math.random()
      const type: SunlightParticle['type'] = roll > 0.46 ? 'mote' : roll > 0.2 ? 'dandelion' : 'leaf'
      this.sunParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: type === 'mote' ? 1.3 + Math.random() * 2.4 : 2.0 + Math.random() * 1.8,
        vx: 12 + Math.random() * 18,
        vy: type === 'mote' ? -8 + Math.random() * 14 : 7 + Math.random() * 14,
        alpha: 0.25 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        type,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 1.8
      })
    }

    // 7. 极近景焦外暖金晨露光斑（Foreground Bokeh，营造电影大光圈镜头景深）
    this.bokehs = [
      { x: w * 0.08, y: h * 0.93, radius: 44, alpha: 0.14, phase: 0.4, depth: 1.4 },
      { x: w * 0.24, y: h * 0.96, radius: 58, alpha: 0.11, phase: 1.9, depth: 1.6 },
      { x: w * 0.52, y: h * 0.95, radius: 48, alpha: 0.09, phase: 3.1, depth: 1.3 },
      { x: w * 0.84, y: h * 0.94, radius: 52, alpha: 0.12, phase: 4.5, depth: 1.5 },
      { x: w * 0.94, y: h * 0.88, radius: 38, alpha: 0.1, phase: 5.3, depth: 1.2 }
    ]
  }

  private buildLayeredTreeAndApples(w: number, h: number) {
    const rand = seededRandom(2026)
    const unit = Math.min(w, h)
    const treeX = w * 0.73
    const groundY = h * 0.885
    const crownCenterX = treeX - unit * 0.01
    const crownCenterY = h * 0.38
    const crownR = unit * 0.275
    const trunkW = unit * 0.044

    this.branches = []
    this.clusters = []
    this.strayLeaves = []
    this.apples = []

    // --- A. 主干与多级分叉树枝骨架 ---
    const forkY = h * 0.57
    const forkX = treeX - unit * 0.012
    this.branches.push({
      x0: treeX + unit * 0.01,
      y0: groundY + 6,
      cx: treeX - unit * 0.018,
      cy: h * 0.72,
      x1: forkX,
      y1: forkY,
      w0: trunkW * 1.25,
      w1: trunkW * 0.68,
      depth: 0
    })

    const primarySpecs = [
      { dx: -crownR * 0.92, dy: -crownR * 0.34, bendX: -crownR * 0.48, bendY: -crownR * 0.06, w: 0.52 },
      { dx: -crownR * 0.52, dy: -crownR * 0.88, bendX: -crownR * 0.34, bendY: -crownR * 0.45, w: 0.46 },
      { dx: crownR * 0.08, dy: -crownR * 0.98, bendX: -crownR * 0.04, bendY: -crownR * 0.52, w: 0.44 },
      { dx: crownR * 0.68, dy: -crownR * 0.72, bendX: crownR * 0.36, bendY: -crownR * 0.42, w: 0.46 },
      { dx: crownR * 0.95, dy: -crownR * 0.22, bendX: crownR * 0.5, bendY: -crownR * 0.02, w: 0.48 }
    ]

    const branchTips: { x: number; y: number; depthLayer: 0 | 1 | 2 }[] = []

    for (let i = 0; i < primarySpecs.length; i++) {
      const sp = primarySpecs[i]
      const x1 = forkX + sp.dx
      const y1 = forkY + sp.dy
      const cx = forkX + sp.bendX
      const cy = forkY + sp.bendY

      this.branches.push({
        x0: forkX,
        y0: forkY + 4,
        cx,
        cy,
        x1,
        y1,
        w0: trunkW * sp.w,
        w1: trunkW * sp.w * 0.26,
        depth: 1
      })

      for (let j = 0; j < 3; j++) {
        const t = 0.42 + j * 0.24
        const inv = 1 - t
        const sx = inv * inv * forkX + 2 * inv * t * cx + t * t * x1
        const sy = inv * inv * forkY + 2 * inv * t * cy + t * t * y1

        const dirAngle = Math.atan2(y1 - forkY, x1 - forkX) + (j % 2 === 0 ? -0.58 : 0.52) + (rand() - 0.5) * 0.25
        const subLen = crownR * (0.28 + rand() * 0.2)
        const ex = sx + Math.cos(dirAngle) * subLen
        const ey = sy + Math.sin(dirAngle) * subLen + subLen * 0.14

        this.branches.push({
          x0: sx,
          y0: sy,
          cx: (sx + ex) * 0.5,
          cy: (sy + ey) * 0.5 - 10,
          x1: ex,
          y1: ey,
          w0: trunkW * 0.2,
          w1: Math.max(1.5, trunkW * 0.06),
          depth: 2
        })

        const depthLayer: 0 | 1 | 2 = (i + j) % 3 === 0 ? 0 : (i + j) % 3 === 1 ? 1 : 2
        branchTips.push({ x: ex, y: ey, depthLayer })
      }
    }

    // --- B. 四层有机叶簇分布 ---
    const spriteScaleBase = (crownR / 150) * 1.12

    const backOffsets = [
      { dx: -0.78, dy: 0.14, s: 1.25 },
      { dx: -0.45, dy: -0.35, s: 1.38 },
      { dx: 0.05, dy: -0.52, s: 1.42 },
      { dx: 0.58, dy: -0.32, s: 1.35 },
      { dx: 0.82, dy: 0.12, s: 1.28 },
      { dx: 0.35, dy: 0.28, s: 1.24 },
      { dx: -0.22, dy: 0.26, s: 1.22 },
      { dx: 0.06, dy: -0.06, s: 1.45 }
    ]
    for (const o of backOffsets) {
      this.clusters.push({
        x: crownCenterX + o.dx * crownR,
        y: crownCenterY + o.dy * crownR * 0.85,
        scale: spriteScaleBase * o.s,
        rotation: (rand() - 0.5) * 0.7,
        spriteIdx: 0,
        layer: 'back',
        phase: rand() * Math.PI * 2,
        swayAmp: 2.5,
        alpha: 0.96
      })
    }

    const midOffsets = [
      { dx: -0.84, dy: -0.04, s: 1.08 },
      { dx: -0.54, dy: -0.48, s: 1.18 },
      { dx: -0.1, dy: -0.68, s: 1.22 },
      { dx: 0.42, dy: -0.5, s: 1.15 },
      { dx: 0.78, dy: -0.08, s: 1.12 },
      { dx: 0.54, dy: 0.24, s: 1.04 },
      { dx: -0.38, dy: 0.2, s: 1.06 },
      { dx: 0.08, dy: 0.14, s: 1.14 },
      { dx: -0.12, dy: -0.22, s: 1.16 },
      { dx: 0.34, dy: -0.14, s: 1.08 }
    ]
    for (const o of midOffsets) {
      this.clusters.push({
        x: crownCenterX + o.dx * crownR,
        y: crownCenterY + o.dy * crownR * 0.85,
        scale: spriteScaleBase * o.s,
        rotation: (rand() - 0.5) * 0.9,
        spriteIdx: 1,
        layer: 'mid',
        phase: rand() * Math.PI * 2,
        swayAmp: 3.6,
        alpha: 0.92
      })
    }

    const frontOffsets = [
      { dx: -0.74, dy: -0.26, s: 0.82 },
      { dx: -0.44, dy: -0.64, s: 0.88 },
      { dx: -0.06, dy: -0.76, s: 0.86 },
      { dx: 0.26, dy: -0.46, s: 0.78 },
      { dx: -0.56, dy: 0.04, s: 0.76 },
      { dx: -0.18, dy: -0.32, s: 0.8 },
      { dx: 0.14, dy: -0.05, s: 0.72 },
      { dx: 0.52, dy: -0.22, s: 0.75 },
      { dx: -0.3, dy: 0.16, s: 0.7 }
    ]
    for (const o of frontOffsets) {
      this.clusters.push({
        x: crownCenterX + o.dx * crownR,
        y: crownCenterY + o.dy * crownR * 0.85,
        scale: spriteScaleBase * o.s,
        rotation: (rand() - 0.5) * 1.0,
        spriteIdx: 2,
        layer: 'front',
        phase: rand() * Math.PI * 2,
        swayAmp: 4.6,
        alpha: 0.88
      })
    }

    const rimOffsets = [
      { dx: -0.82, dy: -0.34, s: 0.72 },
      { dx: -0.52, dy: -0.72, s: 0.76 },
      { dx: -0.12, dy: -0.84, s: 0.74 },
      { dx: -0.78, dy: 0.02, s: 0.65 },
      { dx: -0.32, dy: -0.46, s: 0.62 }
    ]
    for (const o of rimOffsets) {
      this.clusters.push({
        x: crownCenterX + o.dx * crownR,
        y: crownCenterY + o.dy * crownR * 0.85,
        scale: spriteScaleBase * o.s,
        rotation: (rand() - 0.5) * 0.8,
        spriteIdx: 3,
        layer: 'rim',
        phase: rand() * Math.PI * 2,
        swayAmp: 5.2,
        alpha: 0.72
      })
    }

    // --- B2. 树冠外缘 24 片独立微颤的散逸嫩叶（彻底打破团块边缘感） ---
    const strayPalette = ['#327a57', '#569c5b', '#76b364', '#a3cc6e', '#d8e692']
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2 + (rand() - 0.5) * 0.22
      const dist = crownR * (0.86 + rand() * 0.24)
      const lx = crownCenterX + Math.cos(angle) * dist
      const ly = crownCenterY + Math.sin(angle) * dist * 0.84
      // 迎光左上角叶子偏金绿，背光右下角偏深青绿
      const sunDot = (-Math.cos(angle) * 0.7 - Math.sin(angle) * 0.7) * 0.5 + 0.5
      const colIdx = clamp(Math.floor(sunDot * strayPalette.length), 0, strayPalette.length - 1)

      this.strayLeaves.push({
        x: lx,
        y: ly,
        baseRot: angle + (rand() - 0.5) * 0.5,
        length: 10 + rand() * 8,
        width: 4 + rand() * 3,
        color: strayPalette[colIdx],
        phase: rand() * Math.PI * 2,
        speed: 1.8 + rand() * 1.4
      })
    }

    // --- C. 悬挂于不同深度枝梢的立体苹果 ---
    const selectedApples: { x: number; y: number; ax: number; ay: number; depthLayer: 0 | 1 | 2 }[] = []
    const minDist = unit * 0.068

    for (const tip of branchTips) {
      const ax = tip.x
      const ay = tip.y
      const appleX = ax + (rand() - 0.5) * 8
      const appleY = ay + unit * 0.022
      if (selectedApples.every((p) => Math.hypot(p.x - appleX, p.y - appleY) > minDist)) {
        selectedApples.push({ x: appleX, y: appleY, ax, ay, depthLayer: tip.depthLayer })
      }
      if (selectedApples.length >= 11) break
    }

    let guard = 0
    while (selectedApples.length < 10 && guard < 40) {
      guard++
      const a = guard * 2.39996
      const d = crownR * (0.28 + (guard / 40) * 0.56)
      const px = crownCenterX + Math.cos(a) * d
      const py = crownCenterY + Math.sin(a) * d * 0.78
      if (selectedApples.every((p) => Math.hypot(p.x - px, p.y - py) > minDist)) {
        selectedApples.push({
          x: px,
          y: py,
          ax: px,
          ay: py - unit * 0.024,
          depthLayer: (selectedApples.length % 3) as 0 | 1 | 2
        })
      }
    }

    selectedApples.forEach((pt, idx) => {
      const depthScale = pt.depthLayer === 0 ? 0.84 : pt.depthLayer === 1 ? 0.96 : 1.08
      this.apples.push({
        id: idx + 1,
        x: pt.x,
        y: pt.y,
        originX: pt.x,
        originY: pt.y,
        branchAnchorX: pt.ax,
        branchAnchorY: pt.ay,
        radius: (unit * 0.0125 + 6.5) * depthScale,
        depthLayer: pt.depthLayer,
        swingPhase: rand() * Math.PI * 2,
        swingSpeed: 1.2 + rand() * 0.75,
        hoverMix: 0,
        state: 'hanging',
        vx: 0,
        vy: 0,
        rotation: (rand() - 0.5) * 0.14,
        rotSpeed: 0,
        bounceCount: 0,
        squashX: 1,
        squashY: 1,
        trail: []
      })
    })
  }

  private update(dt: number) {
    const w = this.width
    const h = this.height

    const parallaxLerp = 1 - Math.exp(-5 * dt)
    this.smoothPointerX += (this.pointerX - this.smoothPointerX) * parallaxLerp
    this.smoothPointerY += (this.pointerY - this.smoothPointerY) * parallaxLerp

    // 1. 薄纱云慢漂
    for (const c of this.clouds) {
      c.x += c.speed * dt
      if (c.x - 160 * c.scale > w) {
        c.x = -160 * c.scale
      }
    }

    // 2. 远空飞鸟滑翔
    for (const bd of this.birds) {
      bd.wingPhase += bd.wingSpeed * dt
      bd.x += bd.vx * dt
      bd.y += bd.vy * dt + Math.sin(this.elapsed * 1.4 + bd.wingPhase * 0.2) * 3.5 * dt
      if (bd.x > w + 60) {
        bd.x = -60
        bd.y = h * (0.2 + Math.random() * 0.22)
      }
    }

    // 3. 阳光金尘、蒲公英与嫩叶
    for (const p of this.sunParticles) {
      p.x += (p.vx + Math.sin(this.elapsed * 1.3 + p.phase) * 12) * dt
      p.y += (p.vy + Math.cos(this.elapsed * 1.1 + p.phase) * 7) * dt
      p.angle += p.rotSpeed * dt
      if (p.x > w + 25) p.x = -25
      if (p.x < -25) p.x = w + 25
      if (p.y > h + 25) p.y = -25
      if (p.y < -25) p.y = h + 25
    }

    // 4. 晨光精灵蝶平滑漫游
    for (const b of this.butterflies) {
      b.wingPhase += b.wingSpeed * dt
      b.retargetTimer -= dt

      const distToTarget = Math.hypot(b.targetX - b.x, b.targetY - b.y)
      if (b.retargetTimer <= 0 || distToTarget < 36) {
        b.targetX = w * (0.14 + Math.random() * 0.65)
        b.targetY = h * (0.2 + Math.random() * 0.54)
        b.retargetTimer = 2.6 + Math.random() * 2.4
      }

      const desiredSpeed = 46
      const dx = b.targetX - b.x
      const dy = b.targetY - b.y
      const dist = Math.hypot(dx, dy) || 1
      const steerLerp = 1 - Math.exp(-1.8 * dt)
      b.vx += ((dx / dist) * desiredSpeed - b.vx) * steerLerp
      b.vy += ((dy / dist) * desiredSpeed - b.vy) * steerLerp

      b.x += (b.vx + Math.sin(this.elapsed * 2.5 + b.wingPhase * 0.1) * 10) * dt
      b.y += (b.vy + Math.cos(this.elapsed * 2.9 + b.wingPhase * 0.1) * 9) * dt

      b.pollenTimer += dt
      if (b.pollenTimer > 0.28) {
        b.pollenTimer = 0
        this.pollens.push({
          x: b.x + (Math.random() - 0.5) * 5,
          y: b.y + (Math.random() - 0.5) * 5,
          life: 0.85,
          maxLife: 0.85,
          size: 1.3 + Math.random() * 1.1,
          color: b.color1
        })
      }
    }

    for (let i = this.pollens.length - 1; i >= 0; i--) {
      const p = this.pollens[i]
      p.y += 7 * dt
      p.life -= dt
      if (p.life <= 0) this.pollens.splice(i, 1)
    }

    // 5. 脱枝抖落的嫩叶与触地溅起晨光金尘
    for (let i = this.burstLeaves.length - 1; i >= 0; i--) {
      const lf = this.burstLeaves[i]
      lf.vy += 64 * dt
      lf.vx += Math.sin(this.elapsed * 4.8 + i) * 26 * dt
      lf.x += lf.vx * dt
      lf.y += lf.vy * dt
      lf.angle += lf.rotSpeed * dt
      lf.alpha -= dt * 0.42
      if (lf.alpha <= 0) this.burstLeaves.splice(i, 1)
    }

    for (let i = this.impactSparks.length - 1; i >= 0; i--) {
      const sp = this.impactSparks[i]
      sp.vy += 120 * dt
      sp.x += sp.vx * dt
      sp.y += sp.vy * dt
      sp.vx *= Math.exp(-1.8 * dt)
      sp.life -= dt
      if (sp.life <= 0) this.impactSparks.splice(i, 1)
    }

    // 6. 苹果物理更新
    const groundY = h * 0.885
    const gravity = 470

    for (const a of this.apples) {
      const isHovered = this.stage === 'idle' && a.id === this.hoveredAppleId
      a.hoverMix += ((isHovered ? 1 : 0) - a.hoverMix) * (1 - Math.exp(-10 * dt))

      const squashRestore = 1 - Math.exp(-14 * dt)
      a.squashX += (1 - a.squashX) * squashRestore
      a.squashY += (1 - a.squashY) * squashRestore

      if (a.state === 'hanging') {
        a.swingPhase += a.swingSpeed * (1 + a.hoverMix * 1.5) * dt
        const swingAngle = Math.sin(a.swingPhase) * (0.075 + a.hoverMix * 0.085)
        const stemLen = Math.hypot(a.originX - a.branchAnchorX, a.originY - a.branchAnchorY) || 14
        a.x = a.branchAnchorX + Math.sin(swingAngle) * stemLen
        a.y = a.branchAnchorY + Math.cos(swingAngle) * stemLen
        a.rotation = -swingAngle * 0.85
      } else if (a.state === 'falling' || a.state === 'bounced') {
        a.vy += gravity * dt
        a.x += a.vx * dt
        a.y += a.vy * dt
        a.rotation += a.rotSpeed * dt

        a.trail.unshift({ x: a.x, y: a.y, alpha: 0.9, r: a.radius * 0.5 })
        if (a.trail.length > 28) a.trail.pop()
        const trailDecay = Math.exp(-5.4 * dt)
        for (const pt of a.trail) pt.alpha *= trailDecay

        if (a.y >= groundY - a.radius) {
          a.y = groundY - a.radius

          if (a.bounceCount === 0) {
            a.squashX = 1.2
            a.squashY = 0.82
            a.vy = -a.vy * 0.35
            a.vx *= 0.65
            a.rotSpeed *= 0.45
            a.bounceCount = 1
            a.state = 'bounced'

            this.ripples.push(
              { x: a.x, y: groundY - 2, radius: a.radius * 0.6, maxRadius: 132, alpha: 0.88, lineWidth: 2.4 },
              { x: a.x, y: groundY - 2, radius: a.radius * 0.3, maxRadius: 82, alpha: 0.65, lineWidth: 1.4 }
            )

            // 触地瞬间向四周跃起 14 颗晨光灵感金尘
            for (let k = 0; k < 14; k++) {
              const ang = -Math.PI * (0.12 + Math.random() * 0.76)
              const spd = 45 + Math.random() * 95
              this.impactSparks.push({
                x: a.x + (Math.random() - 0.5) * a.radius,
                y: groundY - 3,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                life: 0.55 + Math.random() * 0.45,
                maxLife: 1.0,
                size: 1.4 + Math.random() * 2.0
              })
            }
          } else {
            a.squashX = 1.1
            a.squashY = 0.9
            a.vy = 0
            a.vx = 0
            a.rotSpeed = 0
            a.state = 'settled'

            if (this.stage === 'tracking') {
              const screenPos = this.worldToScreen(a.x, a.y)
              this.revealOriginXPct = clamp((screenPos.x / w) * 100, 10, 90)
              this.revealOriginYPct = clamp((screenPos.y / h) * 100, 15, 92)
              this.setStage('revealing')
            }
          }
        }
      }
    }

    // 7. 灵感涟漪扩散
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i]
      r.radius += (r.maxRadius - r.radius) * (1 - Math.exp(-4.2 * dt)) + 24 * dt
      r.alpha -= dt * 0.92
      if (r.alpha <= 0.01) this.ripples.splice(i, 1)
    }

    // 8. 摄像机电影感慢推跟拍
    if (this.targetedApple) {
      this.camera.targetX = w * 0.5 + (this.targetedApple.x - w * 0.5) * 0.55
      this.camera.targetY = h * 0.5 + (this.targetedApple.y - h * 0.5) * 0.55
      this.camera.targetZoom = 1.6

      const camLerp = 1 - Math.exp(-2.3 * dt)
      const zoomLerp = 1 - Math.exp(-1.75 * dt)
      this.camera.x += (this.camera.targetX - this.camera.x) * camLerp
      this.camera.y += (this.camera.targetY - this.camera.y) * camLerp
      this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * zoomLerp
    }

    // 9. 落点晨雾光圈揭幕
    if (this.stage === 'revealing') {
      this.revealProgress = Math.min(1, this.revealProgress + dt / 0.92)
      this.callbacks.onRevealProgress(
        this.revealProgress,
        this.revealOriginXPct,
        this.revealOriginYPct
      )

      if (this.revealProgress >= 1) {
        this.setStage('ended')
        this.callbacks.onFinished()
      }
    }
  }

  private render() {
    if (!this.ctx) return
    const ctx = this.ctx
    const w = this.width
    const h = this.height

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const pxShift = (this.smoothPointerX - 0.5) * -18
    const pyShift = (this.smoothPointerY - 0.5) * -12

    // 1. 离屏晨曦天空、远山剪影与晨雾天文观象台
    ctx.save()
    if (this.bgCanvas) {
      const bgScale = 1 + (this.camera.zoom - 1) * 0.32 + 0.025
      ctx.translate(w / 2 + pxShift * 0.45, h / 2 + pyShift * 0.35)
      ctx.scale(bgScale, bgScale)
      ctx.drawImage(this.bgCanvas, -w / 2, -h / 2, w, h)
    }
    ctx.restore()

    // 2. 柔光薄云 + 远空微缩飞鸟
    ctx.save()
    ctx.translate(pxShift * 0.35, pyShift * 0.25)
    for (const c of this.clouds) {
      this.drawCloud(ctx, c.x, c.y, c.scale, c.alpha)
    }
    this.drawDistantBirds(ctx)
    ctx.restore()

    // 3. 山谷流动晨雾带 + 背景丁达尔体积光束
    this.drawDriftingValleyMist(ctx, w, h)
    this.drawGodRays(ctx, w, h, 0.85)

    // 4. 摄像机空间 —— 严格按 3D 纵深交织渲染
    ctx.save()
    const cx = w / 2
    const cy = h / 2
    ctx.translate(cx, cy)
    ctx.scale(this.camera.zoom, this.camera.zoom)
    ctx.translate(-this.camera.x + pxShift * 0.65, -this.camera.y + pyShift * 0.45)

    this.drawRollingHills(ctx, w, h)
    // 坡脊绒毛草（紧贴前景草坡山脊线，消除生硬几何弧边，位于树干与树荫之后）
    this.drawGrassTuftsByLayer(ctx, 'ridge')
    this.drawTreeShadow(ctx, w, h)

    // Layer 1: 深层背光冷青叶簇
    this.drawFoliageLayer(ctx, 'back')

    // Layer 2: 树干主骨架 + 一级主分枝（带细腻树皮刻痕纹理）
    this.drawBranches(ctx, [0, 1])

    // Layer 3: 深层苹果（藏在树荫深处）
    this.drawHangingApplesByDepth(ctx, 0)

    // Layer 4: 二级细枝梢 + 中层常青叶簇
    this.drawBranches(ctx, [2])
    this.drawFoliageLayer(ctx, 'mid')

    // Layer 5: 中层垂挂苹果
    this.drawHangingApplesByDepth(ctx, 1)

    // Layer 6: 前景迎光嫩叶簇（遮挡部分中层苹果与枝头）
    this.drawFoliageLayer(ctx, 'front')

    // Layer 7: 外层向阳苹果（带晨露微珠）
    this.drawHangingApplesByDepth(ctx, 2)

    // Layer 8: 逆光金边碎叶 + 24 片外缘独立微颤单叶 + 叶隙漏光
    this.drawFoliageLayer(ctx, 'rim')
    this.drawStrayLeaves(ctx)
    this.drawCanopySunSpecs(ctx, w, h)

    // Layer 9: 中段风浪草丛与精致小野花（自然环绕树根与树荫边缘）
    this.drawGrassTuftsByLayer(ctx, 'mid')
    this.drawWildFlowers(ctx)

    // Layer 10: 动态坠落苹果、抖落嫩叶、触地金尘与灵感涟漪
    this.drawDynamicApples(ctx)
    this.drawBurstLeaves(ctx)
    this.drawImpactSparks(ctx)
    this.drawRipples(ctx)

    // Layer 11: 近景左右边缘暗部大草影、精灵蝶与阳光浮尘
    this.drawGrassTuftsByLayer(ctx, 'fore')
    this.drawPollens(ctx)
    this.drawButterflies(ctx)
    this.drawSunParticles(ctx)

    ctx.restore()

    // 5. 穿林丁达尔前台柔光 + 极近景焦外暖金晨露光斑（Bokeh 电影景深）
    this.drawGodRays(ctx, w, h, 0.3)
    this.drawForegroundBokeh(ctx)
  }

  private drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, alpha: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(scale, scale)
    ctx.globalAlpha = alpha

    const grad = ctx.createLinearGradient(0, -28, 0, 22)
    grad.addColorStop(0, 'rgba(255, 253, 245, 0.9)')
    grad.addColorStop(1, 'rgba(219, 234, 246, 0.35)')
    ctx.fillStyle = grad

    ctx.beginPath()
    ctx.arc(-36, 4, 20, 0, Math.PI * 2)
    ctx.arc(-8, -7, 28, 0, Math.PI * 2)
    ctx.arc(26, -1, 24, 0, Math.PI * 2)
    ctx.arc(52, 8, 16, 0, Math.PI * 2)
    ctx.arc(8, 10, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  private drawDistantBirds(ctx: CanvasRenderingContext2D) {
    ctx.save()
    for (const bd of this.birds) {
      const flap = Math.sin(bd.wingPhase) * bd.wingSpan * 0.42
      ctx.strokeStyle = `rgba(68, 99, 114, ${bd.alpha})`
      ctx.lineWidth = 1.25
      ctx.lineCap = 'round'

      ctx.beginPath()
      ctx.moveTo(bd.x - bd.wingSpan, bd.y - flap)
      ctx.quadraticCurveTo(bd.x - bd.wingSpan * 0.45, bd.y - bd.wingSpan * 0.35, bd.x, bd.y)
      ctx.quadraticCurveTo(bd.x + bd.wingSpan * 0.45, bd.y - bd.wingSpan * 0.35, bd.x + bd.wingSpan, bd.y - flap)
      ctx.stroke()
    }
    ctx.restore()
  }

  private drawDriftingValleyMist(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.save()
    const drift1 = ((this.elapsed * 10) % (w * 0.6)) - w * 0.2
    const drift2 = ((this.elapsed * 6.5 + w * 0.35) % (w * 0.7)) - w * 0.2

    const bands = [
      { x: w * 0.3 + drift1, y: h * 0.785, rx: w * 0.36, ry: h * 0.055, a: 0.22 },
      { x: w * 0.55 - drift2 * 0.6, y: h * 0.81, rx: w * 0.42, ry: h * 0.048, a: 0.18 }
    ]

    for (const b of bands) {
      const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.rx)
      g.addColorStop(0, `rgba(255, 253, 245, ${b.a})`)
      g.addColorStop(0.6, `rgba(255, 251, 235, ${b.a * 0.45})`)
      g.addColorStop(1, 'rgba(255, 251, 235, 0)')
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.scale(1, b.ry / b.rx)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, 0, b.rx, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }

  private drawGodRays(ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number) {
    ctx.save()
    const originX = w < 768 ? 28 : 108
    const originY = w < 768 ? 24 : 88
    const rayLen = Math.hypot(w, h) * 1.18

    const rays = [
      { angle: 0.44, spread: 0.085, baseAlpha: 0.14, phase: 0 },
      { angle: 0.68, spread: 0.115, baseAlpha: 0.16, phase: 1.5 },
      { angle: 0.94, spread: 0.075, baseAlpha: 0.11, phase: 2.9 },
      { angle: 1.18, spread: 0.055, baseAlpha: 0.08, phase: 4.2 }
    ]

    for (const ray of rays) {
      const pulse = (0.74 + Math.sin(this.elapsed * 0.8 + ray.phase) * 0.26) * intensity
      const a1 = ray.angle - ray.spread * 0.5
      const a2 = ray.angle + ray.spread * 0.5

      const grad = ctx.createLinearGradient(
        originX,
        originY,
        originX + Math.cos(ray.angle) * rayLen * 0.78,
        originY + Math.sin(ray.angle) * rayLen * 0.78
      )
      grad.addColorStop(0, `rgba(255, 248, 220, ${ray.baseAlpha * pulse})`)
      grad.addColorStop(0.52, `rgba(254, 243, 199, ${ray.baseAlpha * pulse * 0.36})`)
      grad.addColorStop(1, 'rgba(254, 243, 199, 0)')

      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(originX, originY)
      ctx.lineTo(originX + Math.cos(a1) * rayLen, originY + Math.sin(a1) * rayLen)
      ctx.lineTo(originX + Math.cos(a2) * rayLen, originY + Math.sin(a2) * rayLen)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  private getForeHillY(x: number, w: number, h: number): number {
    // 精确匹配前景草坡二次贝塞尔曲线 (-0.5w, 0.92h) -> (0.52w, 0.82h) -> (1.5w, 0.88h)
    const t = clamp((x + w * 0.5) / (w * 2), 0, 1)
    const inv = 1 - t
    return inv * inv * (h * 0.92) + 2 * inv * t * (h * 0.82) + t * t * (h * 0.88)
  }

  /**
   * 构建油画草坡柔和光影肌理斑块、三层锥形风浪草丛（坡脊绒毛/中段草浪/近景暗草影）与精致小野花
   */
  private buildMeadowAndGrass(w: number, h: number, rand: () => number) {
    this.meadowPatches = []
    this.grassTufts = []
    this.wildFlowers = []

    const treeX = w * 0.73

    // 1. 油画草坪光影肌理斑块（告别平滑塑料渐变，呈现坡面晨光与微影起伏）
    const patchCount = 26
    for (let i = 0; i < patchCount; i++) {
      const px = -w * 0.1 + (i / patchCount) * (w * 1.2) + (rand() - 0.5) * 45
      const hillY = this.getForeHillY(px, w, h)
      const py = hillY + 12 + rand() * (h * 0.13)
      const isLit = px < w * 0.58 && py < h * 0.96
      const inShadow = Math.abs(px - treeX - 15) < Math.min(w, h) * 0.24

      let color = 'rgba(138, 192, 114, 0.18)'
      if (inShadow) {
        color = 'rgba(18, 58, 44, 0.22)'
      } else if (isLit && rand() > 0.35) {
        color = rand() > 0.5 ? 'rgba(214, 232, 146, 0.16)' : 'rgba(148, 198, 116, 0.2)'
      } else {
        color = 'rgba(42, 98, 70, 0.2)'
      }

      this.meadowPatches.push({
        x: px,
        y: py,
        rx: 46 + rand() * 88,
        ry: 9 + rand() * 16,
        rot: (rand() - 0.5) * 0.18,
        color
      })
    }

    // 根据所在横坐标与树荫关系自动分配电影级草色
    const pickGrassColor = (gx: number, layer: 'ridge' | 'mid' | 'fore', bright: number) => {
      const sunFactor = clamp(1 - gx / (w * 0.92), 0, 1)
      const inTreeShade = Math.abs(gx - (treeX + 20)) < Math.min(w, h) * 0.22

      if (layer === 'fore') {
        return bright > 0.55 ? '#265c44' : '#183e31'
      }
      if (inTreeShade) {
        if (layer === 'ridge') return bright > 0.6 ? '#3a7554' : '#255640'
        return bright > 0.6 ? '#2d6247' : '#1b4536'
      }
      if (layer === 'ridge') {
        if (sunFactor > 0.55) return bright > 0.5 ? '#9bc678' : '#73ab69'
        return bright > 0.5 ? '#6ba368' : '#4a855c'
      }
      // mid 层
      if (sunFactor > 0.52) {
        return bright > 0.65 ? '#95c171' : bright > 0.3 ? '#629c64' : '#3f7c56'
      }
      return bright > 0.6 ? '#538e5e' : bright > 0.3 ? '#367051' : '#24523e'
    }

    // 2. 坡脊绒毛草层（沿前景草坡脊线密铺，彻底消融几何弧线边缘）
    const ridgeCount = Math.min(110, Math.max(64, Math.floor(w / 14)))
    for (let i = 0; i < ridgeCount; i++) {
      const gx = -w * 0.16 + (i / ridgeCount) * (w * 1.32) + (rand() - 0.5) * 10
      const gy = this.getForeHillY(gx, w, h) + 2 + rand() * 4
      const bladeNum = 3 + Math.floor(rand() * 2)
      const blades: GrassBladeItem[] = []

      for (let b = 0; b < bladeNum; b++) {
        const spread = (b - (bladeNum - 1) * 0.5) * (2.6 + rand() * 1.2)
        const bright = rand()
        blades.push({
          offsetX: spread,
          height: 8 + rand() * 11,
          baseWidth: 1.5 + rand() * 1.1,
          curve: (rand() - 0.42) * 5,
          lean: spread * 0.9 + (rand() - 0.35) * 5,
          color: pickGrassColor(gx, 'ridge', bright),
          tipHighlight: gx < w * 0.58 && bright > 0.68 ? 'rgba(254, 249, 195, 0.35)' : undefined
        })
      }

      this.grassTufts.push({
        x: gx,
        y: gy,
        layer: 'ridge',
        phase: rand() * Math.PI * 2,
        swayScale: 0.72,
        blades
      })
    }

    // 3. 中段风浪草丛层（成簇舒展，随晨风从左到右呈波浪翻涌）
    const midCount = Math.min(78, Math.max(44, Math.floor(w / 20)))
    for (let i = 0; i < midCount; i++) {
      const gx = -w * 0.12 + (i / midCount) * (w * 1.24) + (rand() - 0.5) * 26
      const hillY = this.getForeHillY(gx, w, h)
      const depthRatio = rand() // 0 靠近坡脊 -> 1 靠近底部
      const gy = hillY + 10 + depthRatio * (h * 0.115)
      const sizeScale = 0.8 + depthRatio * 0.55

      const bladeNum = 4 + Math.floor(rand() * 3)
      const blades: GrassBladeItem[] = []
      for (let b = 0; b < bladeNum; b++) {
        const spread = (b - (bladeNum - 1) * 0.5) * (3.1 + rand() * 1.6) * sizeScale
        const bright = rand()
        blades.push({
          offsetX: spread,
          height: (12 + rand() * 16) * sizeScale,
          baseWidth: (1.9 + rand() * 1.4) * sizeScale,
          curve: (rand() - 0.42) * 9 * sizeScale,
          lean: spread * 1.05 + (rand() - 0.35) * 8 * sizeScale,
          color: pickGrassColor(gx, 'mid', bright),
          hasDew: bright > 0.86 && gx < w * 0.72
        })
      }

      this.grassTufts.push({
        x: gx,
        y: gy,
        layer: 'mid',
        phase: rand() * Math.PI * 2,
        swayScale: 1.0 + depthRatio * 0.35,
        blades
      })
    }

    // 4. 极近景左右两侧暗部大草影（避开底部正中 36%~64%，保持底部提示文案干净清晰）
    const foreCount = 18
    for (let i = 0; i < foreCount; i++) {
      const isLeft = i < foreCount / 2
      const localT = isLeft ? i / (foreCount / 2) : (i - foreCount / 2) / (foreCount / 2)
      const gx = isLeft
        ? -w * 0.04 + localT * (w * 0.37) + (rand() - 0.5) * 18
        : w * 0.65 + localT * (w * 0.39) + (rand() - 0.5) * 18
      const gy = h * (0.985 + rand() * 0.03)

      const bladeNum = 4 + Math.floor(rand() * 2)
      const blades: GrassBladeItem[] = []
      for (let b = 0; b < bladeNum; b++) {
        const spread = (b - (bladeNum - 1) * 0.5) * (5.2 + rand() * 2.2)
        blades.push({
          offsetX: spread,
          height: 28 + rand() * 26,
          baseWidth: 3.2 + rand() * 1.8,
          curve: (rand() - 0.45) * 14,
          lean: spread * 1.15 + (rand() - 0.4) * 12,
          color: pickGrassColor(gx, 'fore', rand())
        })
      }

      this.grassTufts.push({
        x: gx,
        y: gy,
        layer: 'fore',
        phase: rand() * Math.PI * 2,
        swayScale: 1.45,
        blades
      })
    }

    // 5. 精致多瓣野花（点缀于迎光草簇之间，低饱和素白与淡鹅黄）
    const flowerCount = Math.min(18, Math.max(10, Math.floor(w / 90)))
    for (let i = 0; i < flowerCount; i++) {
      const fx = w * (0.04 + (i / flowerCount) * 0.88) + (rand() - 0.5) * 32
      // 避开底部文字正中下方
      if (fx > w * 0.4 && fx < w * 0.6 && rand() > 0.35) continue
      const hillY = this.getForeHillY(fx, w, h)
      const fy = hillY + 8 + rand() * (h * 0.085)
      const isYellow = rand() > 0.68
      this.wildFlowers.push({
        x: fx,
        y: fy,
        stemHeight: 11 + rand() * 12,
        lean: (rand() - 0.4) * 7,
        petalColor: isYellow ? 'rgba(254, 240, 138, 0.88)' : 'rgba(255, 253, 245, 0.9)',
        centerColor: isYellow ? '#d97706' : '#f59e0b',
        size: 2.4 + rand() * 1.4,
        phase: rand() * Math.PI * 2
      })
    }
  }

  private drawRollingHills(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.save()

    // 1. 中景青松雾坡（左侧承接晨曦暖光，右侧渐隐入清冷松烟）
    const midGrad = ctx.createLinearGradient(0, h * 0.74, w * 0.9, h)
    midGrad.addColorStop(0, '#a3c6a0')
    midGrad.addColorStop(0.45, '#76a484')
    midGrad.addColorStop(1, '#4b7b63')
    ctx.beginPath()
    ctx.moveTo(-w * 0.5, h * 0.94)
    ctx.quadraticCurveTo(w * 0.34, h * 0.75, w * 1.5, h * 0.9)
    ctx.lineTo(w * 1.5, h * 1.5)
    ctx.lineTo(-w * 0.5, h * 1.5)
    ctx.closePath()
    ctx.fillStyle = midGrad
    ctx.fill()

    // 中景坡顶迎光暖雾晕
    const midSun = ctx.createRadialGradient(w * 0.25, h * 0.8, 10, w * 0.25, h * 0.82, w * 0.34)
    midSun.addColorStop(0, 'rgba(254, 249, 195, 0.24)')
    midSun.addColorStop(1, 'rgba(254, 249, 195, 0)')
    ctx.fillStyle = midSun
    ctx.beginPath()
    ctx.arc(w * 0.25, h * 0.82, w * 0.34, 0, Math.PI * 2)
    ctx.fill()

    // 2. 前景晨曦油画草坡（裁剪在草坡轮廓内叠加斜射光带与草坪肌理斑块）
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(-w * 0.5, h * 0.92)
    ctx.quadraticCurveTo(w * 0.52, h * 0.82, w * 1.5, h * 0.88)
    ctx.lineTo(w * 1.5, h * 1.5)
    ctx.lineTo(-w * 0.5, h * 1.5)
    ctx.closePath()

    const foreGrad = ctx.createLinearGradient(0, h * 0.8, w * 0.95, h * 1.05)
    foreGrad.addColorStop(0, '#86b872')
    foreGrad.addColorStop(0.36, '#589460')
    foreGrad.addColorStop(0.72, '#316a4c')
    foreGrad.addColorStop(1, '#1b4334')
    ctx.fillStyle = foreGrad
    ctx.fill()

    // 严格裁剪在前景草坡内部绘制肌理与斜阳草浪光带
    ctx.clip()

    // 左侧及中段斜射的柔和暖金阳光带（呼应丁达尔光束落地）
    const sunBand1 = ctx.createRadialGradient(w * 0.22, h * 0.88, 12, w * 0.22, h * 0.9, w * 0.34)
    sunBand1.addColorStop(0, 'rgba(236, 242, 162, 0.32)')
    sunBand1.addColorStop(0.55, 'rgba(182, 218, 126, 0.14)')
    sunBand1.addColorStop(1, 'rgba(182, 218, 126, 0)')
    ctx.fillStyle = sunBand1
    ctx.fillRect(-w * 0.2, h * 0.78, w * 1.4, h * 0.35)

    const sunBand2 = ctx.createRadialGradient(w * 0.48, h * 0.89, 8, w * 0.48, h * 0.9, w * 0.22)
    sunBand2.addColorStop(0, 'rgba(220, 234, 152, 0.2)')
    sunBand2.addColorStop(1, 'rgba(220, 234, 152, 0)')
    ctx.fillStyle = sunBand2
    ctx.fillRect(-w * 0.2, h * 0.78, w * 1.4, h * 0.35)

    // 油画草坡微起伏明暗笔触斑块
    for (const mp of this.meadowPatches) {
      ctx.save()
      ctx.translate(mp.x, mp.y)
      ctx.rotate(mp.rot)
      ctx.fillStyle = mp.color
      ctx.beginPath()
      ctx.ellipse(0, 0, mp.rx, mp.ry, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // 底部近景压暗柔边（增加纵深同时衬托底部引导文案）
    const bottomDepth = ctx.createLinearGradient(0, h * 0.93, 0, h * 1.04)
    bottomDepth.addColorStop(0, 'rgba(15, 42, 33, 0)')
    bottomDepth.addColorStop(1, 'rgba(12, 36, 28, 0.42)')
    ctx.fillStyle = bottomDepth
    ctx.fillRect(-w * 0.5, h * 0.93, w * 2, h * 0.25)

    ctx.restore()
    ctx.restore()
  }

  private drawTreeShadow(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const treeX = w * 0.73
    const shadowY = h * 0.892
    const rx = Math.min(w, h) * 0.27
    const ry = rx * 0.15

    ctx.save()
    const sway = Math.sin(this.elapsed * 1.15) * 4.5
    const grad = ctx.createRadialGradient(treeX + 26 + sway, shadowY, 6, treeX + 26 + sway, shadowY, rx)
    grad.addColorStop(0, 'rgba(12, 39, 31, 0.42)')
    grad.addColorStop(0.62, 'rgba(18, 56, 44, 0.24)')
    grad.addColorStop(1, 'rgba(18, 56, 44, 0)')

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.ellipse(treeX + 26 + sway, shadowY, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(254, 243, 199, 0.24)'
    for (let i = 0; i < 5; i++) {
      const ox = (i - 2) * rx * 0.26 + Math.sin(this.elapsed * 1.5 + i * 1.3) * 4.5
      const oy = Math.cos(this.elapsed * 1.2 + i) * 2.5
      ctx.beginPath()
      ctx.ellipse(treeX + 20 + ox, shadowY + oy, 11 + (i % 2) * 5, 2.8, 0.06, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  /**
   * 绘制带受光暖棕边、背光胡桃影及细腻树皮刻痕纹理的自然分叉树枝
   */
  private drawBranches(ctx: CanvasRenderingContext2D, depths: number[]) {
    ctx.save()
    for (const b of this.branches) {
      if (!depths.includes(b.depth)) continue

      const steps = b.depth === 0 ? 14 : 8
      const leftPts: { x: number; y: number }[] = []
      const rightPts: { x: number; y: number }[] = []
      const centerPts: { x: number; y: number; nx: number; ny: number; halfW: number }[] = []

      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const inv = 1 - t
        const x = inv * inv * b.x0 + 2 * inv * t * b.cx + t * t * b.x1
        const y = inv * inv * b.y0 + 2 * inv * t * b.cy + t * t * b.y1

        const tx = 2 * inv * (b.cx - b.x0) + 2 * t * (b.x1 - b.cx)
        const ty = 2 * inv * (b.cy - b.y0) + 2 * t * (b.y1 - b.cy)
        const len = Math.hypot(tx, ty) || 1
        const nx = -ty / len
        const ny = tx / len

        const rootFlare = b.depth === 0 && t < 0.24 ? (1 - t / 0.24) * b.w0 * 0.44 : 0
        const halfW = (b.w0 * (1 - t) + b.w1 * t + rootFlare) * 0.5

        leftPts.push({ x: x + nx * halfW, y: y + ny * halfW })
        rightPts.push({ x: x - nx * halfW, y: y - ny * halfW })
        centerPts.push({ x, y, nx, ny, halfW })
      }

      ctx.beginPath()
      ctx.moveTo(leftPts[0].x, leftPts[0].y)
      for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y)
      for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y)
      ctx.closePath()

      const minX = Math.min(b.x0, b.x1) - b.w0
      const maxX = Math.max(b.x0, b.x1) + b.w0
      const grad = ctx.createLinearGradient(minX, b.y0, maxX, b.y1)
      if (b.depth === 0) {
        grad.addColorStop(0, '#856046')
        grad.addColorStop(0.32, '#4e3528')
        grad.addColorStop(1, '#241814')
      } else if (b.depth === 1) {
        grad.addColorStop(0, '#6c4b36')
        grad.addColorStop(0.45, '#432d23')
        grad.addColorStop(1, '#231713')
      } else {
        grad.addColorStop(0, '#4f382b')
        grad.addColorStop(1, '#2c1f1a')
      }

      ctx.fillStyle = grad
      ctx.fill()

      // 主干细腻纵向树皮刻痕与微树节（推进镜头特写时质感依然在线）
      if (b.depth === 0 && centerPts.length > 8) {
        const grooves = [
          { start: 1, end: 7, offset: -0.35, color: 'rgba(26, 16, 12, 0.35)' },
          { start: 3, end: 11, offset: 0.15, color: 'rgba(24, 15, 11, 0.4)' },
          { start: 5, end: 12, offset: -0.52, color: 'rgba(180, 140, 102, 0.25)' }
        ]
        ctx.lineCap = 'round'
        for (const gr of grooves) {
          ctx.beginPath()
          for (let i = gr.start; i <= gr.end && i < centerPts.length; i++) {
            const p = centerPts[i]
            const gx = p.x + p.nx * p.halfW * gr.offset
            const gy = p.y + p.ny * p.halfW * gr.offset
            if (i === gr.start) ctx.moveTo(gx, gy)
            else ctx.lineTo(gx, gy)
          }
          ctx.strokeStyle = gr.color
          ctx.lineWidth = 1.4
          ctx.stroke()
        }

        // 树干中下部一个克制的自然树节
        const knot = centerPts[6]
        ctx.strokeStyle = 'rgba(24, 15, 11, 0.38)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.ellipse(
          knot.x - knot.nx * knot.halfW * 0.12,
          knot.y,
          knot.halfW * 0.22,
          knot.halfW * 0.34,
          -0.2,
          0,
          Math.PI * 2
        )
        ctx.stroke()
      }

      // 迎光侧晨光高光细线
      if (b.depth <= 1) {
        ctx.beginPath()
        ctx.moveTo(leftPts[0].x, leftPts[0].y)
        for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y)
        ctx.strokeStyle = b.depth === 0 ? 'rgba(254, 243, 199, 0.3)' : 'rgba(254, 243, 199, 0.18)'
        ctx.lineWidth = b.depth === 0 ? 1.6 : 1.0
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  private drawFoliageLayer(ctx: CanvasRenderingContext2D, layer: FoliageCluster['layer']) {
    if (!this.foliageSprites.length) return
    for (const c of this.clusters) {
      if (c.layer !== layer) continue
      const sprite = this.foliageSprites[c.spriteIdx]
      if (!sprite) continue

      const swayX = Math.sin(this.elapsed * 1.25 + c.phase) * c.swayAmp
      const swayY = Math.cos(this.elapsed * 0.95 + c.phase) * (c.swayAmp * 0.4)
      const swayRot = Math.sin(this.elapsed * 1.1 + c.phase) * 0.032

      ctx.save()
      ctx.translate(c.x + swayX, c.y + swayY)
      ctx.rotate(c.rotation + swayRot)
      ctx.globalAlpha = c.alpha
      const drawSize = 180 * c.scale
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize)
      ctx.restore()
    }
  }

  /**
   * 树冠外轮廓 24 片绕叶柄独立轻颤的精细散逸单叶
   */
  private drawStrayLeaves(ctx: CanvasRenderingContext2D) {
    ctx.save()
    for (const lf of this.strayLeaves) {
      const flutter = Math.sin(this.elapsed * lf.speed + lf.phase) * 0.24
      const driftX = Math.sin(this.elapsed * 1.2 + lf.phase) * 2.5

      ctx.save()
      ctx.translate(lf.x + driftX, lf.y)
      ctx.rotate(lf.baseRot + flutter)
      ctx.fillStyle = lf.color
      ctx.globalAlpha = 0.88

      // 以叶柄为原点绘制尖椭圆单叶，摇摆更自然
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(lf.length * 0.5, -lf.width, lf.length, 0)
      ctx.quadraticCurveTo(lf.length * 0.5, lf.width, 0, 0)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }

  private drawCanopySunSpecs(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const unit = Math.min(w, h)
    const cx = w * 0.72
    const cy = h * 0.37
    const r = unit * 0.24

    ctx.save()
    for (let i = 0; i < 9; i++) {
      const a = i * 0.78 + 2.2
      const dist = r * (0.24 + (i % 3) * 0.28)
      const sx = cx - r * 0.18 + Math.cos(a) * dist + Math.sin(this.elapsed * 1.4 + i) * 3
      const sy = cy - r * 0.16 + Math.sin(a) * dist * 0.72
      const pulse = 0.55 + Math.sin(this.elapsed * 2.1 + i * 1.4) * 0.45
      const specR = 4 + (i % 3) * 3

      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, specR * 2.2)
      g.addColorStop(0, `rgba(255, 253, 232, ${0.55 * pulse})`)
      g.addColorStop(0.45, `rgba(254, 240, 138, ${0.24 * pulse})`)
      g.addColorStop(1, 'rgba(254, 240, 138, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(sx, sy, specR * 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  private drawHangingApplesByDepth(ctx: CanvasRenderingContext2D, depthLayer: 0 | 1 | 2) {
    for (const a of this.apples) {
      if (a.state !== 'hanging' || a.depthLayer !== depthLayer) continue
      this.drawSingleApple(ctx, a, depthLayer)
    }
  }

  private drawDynamicApples(ctx: CanvasRenderingContext2D) {
    for (const a of this.apples) {
      if (a.state === 'hanging') continue
      this.drawSingleApple(ctx, a, 2)
    }
  }

  private drawSingleApple(ctx: CanvasRenderingContext2D, a: Apple, visualDepth: 0 | 1 | 2) {
    ctx.save()

    if (a.trail.length > 1) {
      for (let i = 0; i < a.trail.length; i++) {
        const pt = a.trail[i]
        const ratio = 1 - i / a.trail.length
        const glow = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.r * ratio * 1.6)
        glow.addColorStop(0, `rgba(255, 250, 215, ${pt.alpha * 0.52})`)
        glow.addColorStop(0.5, `rgba(254, 240, 138, ${pt.alpha * 0.25})`)
        glow.addColorStop(1, 'rgba(254, 240, 138, 0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, pt.r * ratio * 1.6, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    if (a.hoverMix > 0.02) {
      const pulse = 1 + Math.sin(this.elapsed * 4.8) * 0.07
      const ringR = a.radius * (1.48 + a.hoverMix * 0.2) * pulse
      const halo = ctx.createRadialGradient(a.x, a.y, a.radius * 0.65, a.x, a.y, ringR * 1.35)
      halo.addColorStop(0, `rgba(255, 251, 224, ${a.hoverMix * 0.6})`)
      halo.addColorStop(0.55, `rgba(253, 224, 71, ${a.hoverMix * 0.26})`)
      halo.addColorStop(1, 'rgba(253, 224, 71, 0)')
      ctx.fillStyle = halo
      ctx.beginPath()
      ctx.arc(a.x, a.y, ringR * 1.35, 0, Math.PI * 2)
      ctx.fill()

      ctx.beginPath()
      ctx.arc(a.x, a.y, ringR, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(255, 251, 235, ${a.hoverMix * 0.65})`
      ctx.lineWidth = 1.1
      ctx.stroke()
    }

    // 挂枝连接枝梢的细果梗
    if (a.state === 'hanging') {
      ctx.beginPath()
      ctx.moveTo(a.branchAnchorX, a.branchAnchorY)
      ctx.quadraticCurveTo(
        (a.branchAnchorX + a.x) * 0.5 + 2,
        (a.branchAnchorY + a.y - a.radius * 0.6) * 0.5,
        a.x,
        a.y - a.radius * 0.66
      )
      ctx.strokeStyle = visualDepth === 0 ? '#2b1d17' : '#4a3022'
      ctx.lineWidth = Math.max(1.4, a.radius * 0.095)
      ctx.lineCap = 'round'
      ctx.stroke()
    }

    const hoverScale = 1 + a.hoverMix * 0.13
    ctx.translate(a.x, a.y)
    ctx.rotate(a.rotation)
    ctx.scale(a.squashX * hoverScale, a.squashY * hoverScale)

    const r = a.radius

    if (a.state !== 'hanging') {
      ctx.beginPath()
      ctx.moveTo(0, -r * 0.72)
      ctx.quadraticCurveTo(r * 0.12, -r * 1.15, r * 0.3, -r * 1.32)
      ctx.lineWidth = Math.max(1.6, r * 0.1)
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#4a3022'
      ctx.stroke()
    }

    // 果蒂旁精致嫩叶
    ctx.save()
    ctx.translate(r * 0.18, -r * 0.96)
    ctx.rotate(-0.42)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(r * 0.42, -r * 0.28, r * 0.68, 0)
    ctx.quadraticCurveTo(r * 0.35, r * 0.25, 0, 0)
    ctx.fillStyle = visualDepth === 0 ? '#285e46' : '#5e9e5c'
    ctx.fill()
    ctx.restore()

    // 微凹自然苹果贝塞尔轮廓
    ctx.beginPath()
    ctx.moveTo(0, -r * 0.74)
    ctx.bezierCurveTo(r * 0.58, -r * 1.1, r * 1.16, -r * 0.36, r * 0.92, r * 0.42)
    ctx.bezierCurveTo(r * 0.74, r * 1.0, r * 0.24, r * 1.05, 0, r * 0.85)
    ctx.bezierCurveTo(-r * 0.24, r * 1.05, -r * 0.74, r * 1.0, -r * 0.92, r * 0.42)
    ctx.bezierCurveTo(-r * 1.16, -r * 0.36, -r * 0.58, -r * 1.1, 0, -r * 0.74)
    ctx.closePath()

    const grad = ctx.createRadialGradient(-r * 0.36, -r * 0.34, r * 0.08, r * 0.05, r * 0.08, r * 1.16)
    if (visualDepth === 0) {
      grad.addColorStop(0, '#c86058')
      grad.addColorStop(0.35, '#9e2e2e')
      grad.addColorStop(0.8, '#6f1d21')
      grad.addColorStop(1, '#3f1116')
    } else if (visualDepth === 1) {
      grad.addColorStop(0, '#ee8270')
      grad.addColorStop(0.32, '#c73a37')
      grad.addColorStop(0.78, '#932225')
      grad.addColorStop(1, '#58141a')
    } else {
      grad.addColorStop(0, '#fbb18c')
      grad.addColorStop(0.28, '#dc4b3e')
      grad.addColorStop(0.76, '#a92729')
      grad.addColorStop(1, '#66161c')
    }

    ctx.shadowColor = visualDepth === 0 ? 'rgba(12, 32, 26, 0.42)' : 'rgba(92, 20, 22, 0.34)'
    ctx.shadowBlur = a.state === 'falling' ? 14 : 7
    ctx.fillStyle = grad
    ctx.fill()
    ctx.shadowBlur = 0

    // 果蒂微凹窝柔和阴影（Stem Cavity，大幅增强苹果顶部 3D 立体纵深）
    ctx.beginPath()
    ctx.arc(0, -r * 0.66, r * 0.26, 0.25, Math.PI - 0.25)
    ctx.strokeStyle = 'rgba(54, 12, 16, 0.48)'
    ctx.lineWidth = Math.max(1.2, r * 0.09)
    ctx.lineCap = 'round'
    ctx.stroke()

    // 背光侧细微草地青绿反光
    ctx.beginPath()
    ctx.arc(r * 0.14, r * 0.54, r * 0.42, 0.2, Math.PI - 0.35)
    ctx.strokeStyle = visualDepth === 0 ? 'rgba(116, 178, 146, 0.18)' : 'rgba(167, 224, 186, 0.3)'
    ctx.lineWidth = Math.max(1.1, r * 0.08)
    ctx.stroke()

    // 暖阳月牙高光
    const hiAlpha = visualDepth === 0 ? 0.3 : visualDepth === 1 ? 0.52 : 0.74
    ctx.beginPath()
    ctx.ellipse(-r * 0.37, -r * 0.31, r * 0.22, r * 0.11, -0.62, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255, 250, 235, ${hiAlpha})`
    ctx.fill()

    // 外层向阳苹果肩头点缀一滴晶莹微距晨露水珠
    if (visualDepth === 2) {
      const dx = r * 0.34
      const dy = -r * 0.12
      ctx.fillStyle = 'rgba(72, 16, 20, 0.32)'
      ctx.beginPath()
      ctx.ellipse(dx + 0.8, dy + 1.2, r * 0.1, r * 0.13, 0.2, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = 'rgba(255, 253, 245, 0.72)'
      ctx.beginPath()
      ctx.ellipse(dx, dy, r * 0.085, r * 0.115, 0.2, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
      ctx.beginPath()
      ctx.arc(dx - r * 0.025, dy - r * 0.035, r * 0.032, 0, Math.PI * 2)
      ctx.fill()
    } else if (visualDepth === 1) {
      ctx.beginPath()
      ctx.arc(-r * 0.15, -r * 0.48, r * 0.065, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255, 250, 235, ${hiAlpha * 0.85})`
      ctx.fill()
    }

    ctx.restore()
  }

  private drawBurstLeaves(ctx: CanvasRenderingContext2D) {
    for (const lf of this.burstLeaves) {
      ctx.save()
      ctx.translate(lf.x, lf.y)
      ctx.rotate(lf.angle)
      ctx.globalAlpha = clamp(lf.alpha, 0, 1)
      ctx.fillStyle = lf.color
      ctx.beginPath()
      ctx.moveTo(-lf.size, 0)
      ctx.quadraticCurveTo(0, -lf.size * 0.55, lf.size, 0)
      ctx.quadraticCurveTo(0, lf.size * 0.55, -lf.size, 0)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
  }

  private drawImpactSparks(ctx: CanvasRenderingContext2D) {
    for (const sp of this.impactSparks) {
      const ratio = clamp(sp.life / sp.maxLife, 0, 1)
      ctx.save()
      const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.size * 2.5)
      g.addColorStop(0, `rgba(255, 253, 235, ${ratio})`)
      g.addColorStop(0.5, `rgba(254, 240, 138, ${ratio * 0.55})`)
      g.addColorStop(1, 'rgba(254, 240, 138, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(sp.x, sp.y, sp.size * 2.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  private drawRipples(ctx: CanvasRenderingContext2D) {
    for (const r of this.ripples) {
      ctx.save()
      ctx.strokeStyle = `rgba(255, 248, 214, ${clamp(r.alpha, 0, 1)})`
      ctx.lineWidth = r.lineWidth
      ctx.beginPath()
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
  }

  /**
   * 绘制带真实风浪传播的锥形封闭弯草簇（根宽尖细，彻底告别生硬单线条）
   */
  private drawGrassTuftsByLayer(ctx: CanvasRenderingContext2D, layer: GrassTuft['layer']) {
    ctx.save()
    const foreShiftX = layer === 'fore' ? (this.smoothPointerX - 0.5) * 14 : 0

    for (const tuft of this.grassTufts) {
      if (tuft.layer !== layer) continue
      // 模拟真实微风从左向右推进的草浪相位
      const windWave =
        Math.sin(this.elapsed * 2.0 - tuft.x * 0.0065) * 4.4 +
        Math.sin(this.elapsed * 3.3 + tuft.phase) * 1.6
      const sway = windWave * tuft.swayScale

      for (const b of tuft.blades) {
        const bx = tuft.x + b.offsetX + foreShiftX
        const by = tuft.y
        const tipX = bx + b.lean + sway
        const tipY = by - b.height + Math.abs(sway) * 0.14
        const ctrlX = bx + b.curve + sway * 0.42
        const ctrlY = by - b.height * 0.54
        const halfW = b.baseWidth * 0.5

        ctx.beginPath()
        ctx.moveTo(bx - halfW, by + 1.5)
        ctx.quadraticCurveTo(ctrlX - halfW * 0.35, ctrlY, tipX, tipY)
        ctx.quadraticCurveTo(ctrlX + halfW * 0.35, ctrlY, bx + halfW, by + 1.5)
        ctx.closePath()

        ctx.fillStyle = b.color
        ctx.fill()

        if (b.tipHighlight) {
          ctx.strokeStyle = b.tipHighlight
          ctx.lineWidth = 0.7
          ctx.beginPath()
          ctx.moveTo(ctrlX, ctrlY)
          ctx.lineTo(tipX, tipY)
          ctx.stroke()
        }

        if (b.hasDew) {
          const pulse = 0.55 + Math.sin(this.elapsed * 2.6 + tuft.phase) * 0.45
          ctx.fillStyle = `rgba(255, 253, 232, ${0.78 * pulse})`
          ctx.beginPath()
          ctx.arc(tipX, tipY, 1.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    ctx.restore()
  }

  /**
   * 绘制随草浪一同轻摇的精致多瓣小野花
   */
  private drawWildFlowers(ctx: CanvasRenderingContext2D) {
    ctx.save()
    for (const fl of this.wildFlowers) {
      const windWave =
        Math.sin(this.elapsed * 2.0 - fl.x * 0.0065) * 4.2 +
        Math.sin(this.elapsed * 3.1 + fl.phase) * 1.4
      const tipX = fl.x + fl.lean + windWave
      const tipY = fl.y - fl.stemHeight

      // 柔细花茎
      ctx.beginPath()
      ctx.moveTo(fl.x, fl.y + 1)
      ctx.quadraticCurveTo(fl.x + windWave * 0.4, fl.y - fl.stemHeight * 0.55, tipX, tipY)
      ctx.strokeStyle = 'rgba(48, 108, 72, 0.7)'
      ctx.lineWidth = 1.05
      ctx.lineCap = 'round'
      ctx.stroke()

      // 五瓣微距小花
      ctx.save()
      ctx.translate(tipX, tipY)
      ctx.fillStyle = fl.petalColor
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + fl.phase * 0.3
        ctx.beginPath()
        ctx.ellipse(
          Math.cos(a) * fl.size * 0.62,
          Math.sin(a) * fl.size * 0.62,
          fl.size * 0.55,
          fl.size * 0.34,
          a,
          0,
          Math.PI * 2
        )
        ctx.fill()
      }
      ctx.fillStyle = fl.centerColor
      ctx.beginPath()
      ctx.arc(0, 0, fl.size * 0.36, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }

  private drawPollens(ctx: CanvasRenderingContext2D) {
    for (const p of this.pollens) {
      const ratio = clamp(p.life / p.maxLife, 0, 1)
      ctx.save()
      ctx.globalAlpha = ratio * 0.6
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * ratio, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  private drawButterflies(ctx: CanvasRenderingContext2D) {
    for (const b of this.butterflies) {
      ctx.save()
      ctx.translate(b.x, b.y)

      const moveAngle = Math.atan2(b.vy, b.vx) + Math.PI / 2
      ctx.rotate(moveAngle)

      const flap = Math.abs(Math.cos(b.wingPhase))
      const span = b.wingSpan * (0.2 + flap * 0.86)

      const drawSideWings = (dir: -1 | 1) => {
        ctx.save()
        ctx.scale(dir, 1)

        const upperGrad = ctx.createLinearGradient(0, -3, span, -6)
        upperGrad.addColorStop(0, b.color2)
        upperGrad.addColorStop(1, b.color1)

        ctx.globalAlpha = 0.72
        ctx.fillStyle = upperGrad
        ctx.beginPath()
        ctx.moveTo(0, -1)
        ctx.bezierCurveTo(span * 0.52, -9.5, span * 1.12, -6.5, span * 0.9, -0.5)
        ctx.bezierCurveTo(span * 0.7, 2.2, span * 0.24, 1.4, 0, 0.5)
        ctx.closePath()
        ctx.fill()

        ctx.globalAlpha = 0.58
        ctx.fillStyle = b.color2
        ctx.beginPath()
        ctx.moveTo(0, 1)
        ctx.bezierCurveTo(span * 0.6, 1, span * 0.76, 6.8, span * 0.34, 6.4)
        ctx.bezierCurveTo(span * 0.12, 5.8, 0, 3.2, 0, 1)
        ctx.closePath()
        ctx.fill()

        ctx.restore()
      }

      drawSideWings(-1)
      drawSideWings(1)

      ctx.globalAlpha = 0.85
      ctx.fillStyle = '#334155'
      ctx.beginPath()
      ctx.ellipse(0, 0.5, 1.2, 4.2, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.restore()
    }
  }

  private drawSunParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.sunParticles) {
      ctx.save()
      const twinkle = 0.7 + Math.sin(this.elapsed * 2 + p.phase) * 0.3
      const alpha = p.alpha * twinkle

      if (p.type === 'mote') {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 2.4)
        g.addColorStop(0, `rgba(255, 253, 238, ${alpha})`)
        g.addColorStop(0.45, `rgba(254, 240, 138, ${alpha * 0.5})`)
        g.addColorStop(1, 'rgba(254, 240, 138, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius * 2.4, 0, Math.PI * 2)
        ctx.fill()
      } else if (p.type === 'leaf') {
        ctx.translate(p.x, p.y)
        ctx.rotate(p.angle)
        ctx.beginPath()
        ctx.moveTo(-p.radius * 2, 0)
        ctx.quadraticCurveTo(0, -p.radius * 0.9, p.radius * 2, 0)
        ctx.quadraticCurveTo(0, p.radius * 0.9, -p.radius * 2, 0)
        ctx.closePath()
        ctx.fillStyle = `rgba(94, 158, 92, ${alpha * 0.72})`
        ctx.fill()
      } else {
        ctx.translate(p.x, p.y)
        ctx.rotate(p.angle * 0.4)
        ctx.strokeStyle = `rgba(255, 253, 244, ${alpha * 0.85})`
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.moveTo(0, 3)
        ctx.lineTo(0, -3)
        ctx.moveTo(0, -3)
        ctx.lineTo(-3.5, -6)
        ctx.moveTo(0, -3)
        ctx.lineTo(0, -7)
        ctx.moveTo(0, -3)
        ctx.lineTo(3.5, -6)
        ctx.stroke()
      }
      ctx.restore()
    }
  }

  /**
   * 极近景焦外暖金晨露光斑（Foreground Bokeh，反向微视差）
   */
  private drawForegroundBokeh(ctx: CanvasRenderingContext2D) {
    ctx.save()
    const shiftX = (this.smoothPointerX - 0.5) * 26
    const shiftY = (this.smoothPointerY - 0.5) * 14

    for (const bk of this.bokehs) {
      const pulse = 0.75 + Math.sin(this.elapsed * 1.1 + bk.phase) * 0.25
      const bx = bk.x + shiftX * bk.depth
      const by = bk.y + shiftY * bk.depth
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, bk.radius)
      g.addColorStop(0, `rgba(255, 252, 232, ${bk.alpha * pulse})`)
      g.addColorStop(0.55, `rgba(254, 240, 138, ${bk.alpha * pulse * 0.48})`)
      g.addColorStop(1, 'rgba(254, 240, 138, 0)')

      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(bx, by, bk.radius, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}
