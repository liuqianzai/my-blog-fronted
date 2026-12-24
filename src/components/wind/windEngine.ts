import { isDark } from '../../utils/theme'
import { getCoinPosition, setCoinSubmergedState, triggerWindGust } from '../../utils/wind'
import {
  drainPetSceneCommands,
  registerWaterShoreSampler,
  updateSceneEnvironment,
  type SceneTargetEntity,
} from '../../utils/petSceneBridge'
import {
  getAtmosphericWind,
  getItemWaterY,
  getWaterHeight,
  getWaterShoreY,
  type DayNatureItem,
  type FallingCoin,
  type LotusStem,
  type MinnowSchool,
  type MoonJellyfish,
  type NightFirefly,
  type NightNatureItem,
  type PondBubble,
  type PondFish,
  type PondPebble,
  type PondRock,
  type SunDust,
  type SunkenDriftLeaf,
  type UnderwaterPlankton,
  type WaterRipple,
  type WaterSplash,
} from './windTypes'
import {
  drawFallingCoin,
  drawMinnowSchools,
  drawMoonJellyfish,
  drawMoonReflection,
  drawNightFireflies,
  drawPondBed,
  drawPondBubbles,
  drawPondFish,
  drawRipplesAndSplashes,
  drawSunDusts,
  drawSunReflection,
  drawSunkenDriftLeaves,
  drawUnderwaterGodRays,
  drawUnderwaterLotusStems,
  drawUnderwaterPlankton,
  drawWaterSurface,
  renderDayItemShape,
  renderItemShadowAndReflection,
  renderNightItemShape,
} from './windRenderers'

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

export class WindSceneEngine {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D | null

  private width = 0
  private height = 0
  private dpr = 1
  private rafId: number | null = null
  private gustTimer: number | null = null
  private lastTime = 0
  private paused = false
  private destroyed = false

  // 每次刷新生成独立的自然风场基调
  private sessionWindIntensity = 0.68 + Math.random() * 0.87
  private globalTime = 0
  private gustIntensity = 1.0
  private breathingCycle = 1.0

  // 页面滚动水位进度
  private targetScrollProgress = 0
  private currentScrollProgress = 0

  // 无感鼠标微互动状态
  private pointerX = -999
  private pointerY = -999
  private lastPointerX = -999
  private lastPointerY = -999
  private lastPointerRippleTime = 0

  // 场景实体池
  private dayNatureItems: DayNatureItem[] = []
  private nightNatureItems: NightNatureItem[] = []
  private waterRipples: WaterRipple[] = []
  private waterSplashes: WaterSplash[] = []
  private sunDusts: SunDust[] = []
  private nightFireflies: NightFirefly[] = []
  private pondBubbles: PondBubble[] = []
  private pondPebbles: PondPebble[] = []
  private pondRocks: PondRock[] = []
  private lotusStems: LotusStem[] = []
  private underwaterPlanktons: UnderwaterPlankton[] = []
  private minnowSchools: MinnowSchool[] = []
  private moonJellyfishes: MoonJellyfish[] = []
  private sunkenDriftLeaves: SunkenDriftLeaf[] = []
  private pondFishes: PondFish[] = []
  private fallingCoin: FallingCoin | null = null
  private weedBubbleTimer = 0

  private boundResize: () => void
  private boundScroll: () => void
  private boundMouseMove: (e: MouseEvent) => void
  private boundVisibilityChange: () => void

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')

    this.boundResize = this.handleResize.bind(this)
    this.boundScroll = this.handleScroll.bind(this)
    this.boundMouseMove = this.handleMouseMove.bind(this)
    this.boundVisibilityChange = this.handleVisibilityChange.bind(this)
  }

  public start() {
    this.initPondBedPebbles()
    this.handleResize()
    this.handleScroll()

    window.addEventListener('resize', this.boundResize)
    window.addEventListener('scroll', this.boundScroll, { passive: true })
    window.addEventListener('mousemove', this.boundMouseMove, { passive: true })
    document.addEventListener('visibilitychange', this.boundVisibilityChange)

    // 注册实时水岸采样器（CSS 像素坐标系，供桌宠引擎精确感知水位）
    registerWaterShoreSampler((x: number) =>
      getWaterShoreY(x, this.width, this.height, this.currentScrollProgress, this.globalTime)
    )

    // 每隔 11 秒掠过一阵自然和风，带动落英与导航栏铜钱挂坠共鸣
    this.gustTimer = window.setInterval(() => {
      if (this.paused || this.destroyed) return
      this.gustIntensity = 1.35 + Math.random() * 0.25 * this.sessionWindIntensity
      triggerWindGust((0.35 + Math.random() * 0.16) * this.sessionWindIntensity, 1)
    }, 11000)

    this.lastTime = performance.now()
    const loop = (now: number) => {
      if (this.destroyed) return
      if (!this.paused) {
        const dt = Math.min((now - this.lastTime) / 1000, 0.05)
        this.lastTime = now
        const reduced =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        // 以 60fps 为基准标准化时间步长，保证 60/120/144Hz 速率一致且兼容桌宠速度量纲
        const step = dt * 60 * (reduced ? 0.45 : 1)
        this.update(step, dt)
        this.render()
      } else {
        this.lastTime = now
      }
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  public destroy() {
    this.destroyed = true
    registerWaterShoreSampler(null)
    if (this.gustTimer !== null) {
      window.clearInterval(this.gustTimer)
      this.gustTimer = null
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    window.removeEventListener('resize', this.boundResize)
    window.removeEventListener('scroll', this.boundScroll)
    window.removeEventListener('mousemove', this.boundMouseMove)
    document.removeEventListener('visibilitychange', this.boundVisibilityChange)
  }

  private handleVisibilityChange() {
    this.paused = document.hidden
    if (!this.paused) {
      this.lastTime = performance.now()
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

    this.spawnInitialElements(this.width, this.height)
  }

  private handleScroll() {
    const doc = document.documentElement
    const scrollTop = doc.scrollTop || window.scrollY || 0
    const maxScroll = doc.scrollHeight - doc.clientHeight

    const relativeProgress = maxScroll > 0 ? clamp(scrollTop / maxScroll, 0, 1) : 0
    const absoluteProgress = clamp(scrollTop / 550, 0, 1)
    this.targetScrollProgress = Math.max(relativeProgress, absoluteProgress)
  }

  /**
   * 克制的无感指针互动：滑过水面偶发轻澜，水下靠近游鱼轻柔绕避
   */
  private handleMouseMove(e: MouseEvent) {
    const nx = e.clientX
    const ny = e.clientY
    const speed = this.lastPointerX > -500 ? Math.hypot(nx - this.lastPointerX, ny - this.lastPointerY) : 0
    this.lastPointerX = nx
    this.lastPointerY = ny
    this.pointerX = nx
    this.pointerY = ny

    const underwaterProgress = clamp((this.currentScrollProgress - 0.25) / 0.23, 0, 1)
    if (underwaterProgress < 0.35 && speed > 14 && this.globalTime - this.lastPointerRippleTime > 0.38) {
      const shoreY = getWaterShoreY(nx, this.width, this.height, this.currentScrollProgress, this.globalTime)
      if (ny > shoreY + 8 && ny < this.height - 12 && this.waterRipples.length < 24) {
        this.lastPointerRippleTime = this.globalTime
        const isNight = isDark.value
        this.waterRipples.push({
          x: nx,
          y: ny,
          radius: 2.5,
          maxRadius: 20 + Math.random() * 14,
          alpha: isNight ? 0.55 : 0.42,
          maxAlpha: isNight ? 0.55 : 0.42,
          growthSpeed: 0.48 * this.sessionWindIntensity,
          mode: isNight ? 'night' : 'day',
          color: isNight ? 'rgba(165, 243, 252, 0.55)' : 'rgba(214, 240, 248, 0.5)'
        })
      }
    }
  }

  private initPondBedPebbles() {
    this.pondPebbles = []
    const tones: PondPebble['tone'][] = ['warm', 'slate', 'moss', 'ivory']
    const count = 20
    for (let i = 0; i < count; i++) {
      this.pondPebbles.push({
        xRatio: (i + 0.28 + Math.random() * 0.44) / count,
        yOffset: Math.random() * 28 + 9,
        radiusX: Math.random() * 8 + 7,
        radiusY: Math.random() * 4.2 + 3.4,
        rotation: (Math.random() - 0.5) * 0.75,
        shade: Math.random() * 0.4 + 0.6,
        tone: tones[i % tones.length],
        bumpiness: (Math.random() - 0.5) * 0.22
      })
    }

    // 池底覆苔卧石（左右两侧稳重压住水草根部，中间点缀小卧石）
    this.pondRocks = [
      { xRatio: 0.055, yOffset: 10, width: 68, height: 34, mossRatio: 0.92, seed: 1 },
      { xRatio: 0.135, yOffset: 6, width: 42, height: 22, mossRatio: 0.75, seed: 2 },
      { xRatio: 0.41, yOffset: 5, width: 32, height: 16, mossRatio: 0.6, seed: 3 },
      { xRatio: 0.855, yOffset: 7, width: 46, height: 24, mossRatio: 0.8, seed: 4 },
      { xRatio: 0.945, yOffset: 11, width: 74, height: 36, mossRatio: 0.95, seed: 5 }
    ]

    // 串联水面与池底的左右两侧睡莲长茎与透光莲叶底影（自然环抱不遮正文）
    this.lotusStems = [
      { baseXRatio: 0.045, topXRatio: 0.085, padRadiusX: 44, padRadiusY: 13, notchAngle: 0.4, swayPhase: 0.2, hasBud: false },
      { baseXRatio: 0.105, topXRatio: 0.145, padRadiusX: 30, padRadiusY: 9, notchAngle: 2.3, swayPhase: 1.9, hasBud: false },
      { baseXRatio: 0.91, topXRatio: 0.865, padRadiusX: 36, padRadiusY: 11, notchAngle: 3.6, swayPhase: 3.1, hasBud: false },
      { baseXRatio: 0.96, topXRatio: 0.93, padRadiusX: 48, padRadiusY: 14, notchAngle: 5.1, swayPhase: 4.5, hasBud: false }
    ]
  }

  private createUnderwaterPlankton(w: number, h: number): UnderwaterPlankton {
    const depth = 0.45 + Math.random() * 0.75
    return {
      x: Math.random() * w,
      y: h * (0.14 + Math.random() * 0.82),
      vx: (Math.random() - 0.35) * 0.28 * depth,
      vy: (Math.random() - 0.55) * 0.22 * depth,
      radius: (0.8 + Math.random() * 1.4) * depth,
      alpha: 0.22 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 2.0,
      depth
    }
  }

  private createMinnowSchool(w: number, h: number, randomStart = false): MinnowSchool {
    const direction: 1 | -1 = Math.random() > 0.5 ? 1 : -1
    const depthRatio = 0.22 + Math.random() * 0.48
    const memberCount = 6 + Math.floor(Math.random() * 3)
    const members = []
    for (let i = 0; i < memberCount; i++) {
      members.push({
        offsetX: -i * (9 + Math.random() * 5) + (Math.random() - 0.5) * 8,
        offsetY: (Math.random() - 0.5) * 28,
        size: 5.8 + Math.random() * 2.8,
        phaseOffset: Math.random() * Math.PI * 2
      })
    }
    const startX = randomStart
      ? Math.random() * w
      : direction === 1
        ? -90 - Math.random() * 80
        : w + 90 + Math.random() * 80
    const shoreY = getWaterShoreY(startX, w, h, this.currentScrollProgress, 0)
    const initialY = shoreY + 36 + depthRatio * Math.max(40, h - shoreY - 80)

    return {
      x: startX,
      y: initialY,
      vx: (0.85 + Math.random() * 0.35) * direction,
      vy: 0,
      direction,
      depthRatio,
      wavePhase: Math.random() * Math.PI * 2,
      members
    }
  }

  private createMoonJellyfish(w: number, h: number, sideSlot: number): MoonJellyfish {
    const tints: MoonJellyfish['tint'][] = ['cyan', 'violet', 'ice']
    // 分布在画面偏左或偏右水域，保持阅读区清透
    const xRatio = sideSlot === 0 ? 0.14 : sideSlot === 1 ? 0.84 : 0.72
    return {
      x: w * xRatio + (Math.random() - 0.5) * 40,
      y: h * (0.34 + Math.random() * 0.42),
      vx: (Math.random() - 0.5) * 0.18,
      vy: -0.15,
      size: 13 + Math.random() * 7,
      pulsePhase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.042 + Math.random() * 0.015,
      tilt: (Math.random() - 0.5) * 0.24,
      alpha: 0.58 + Math.random() * 0.24,
      tint: tints[sideSlot % tints.length]
    }
  }

  private createSunkenDriftLeaf(w: number, h: number, randomY = false): SunkenDriftLeaf {
    return {
      x: Math.random() * w,
      y: randomY ? h * (0.2 + Math.random() * 0.72) : h * 0.16,
      vx: 0.18 + Math.random() * 0.25,
      vy: 0.12 + Math.random() * 0.14,
      size: 4.8 + Math.random() * 2.6,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.015,
      swayPhase: Math.random() * Math.PI * 2,
      alpha: 0.28 + Math.random() * 0.24,
      kind: Math.random() > 0.45 ? 'leaf' : 'petal'
    }
  }

  private createPondBubble(w: number, h: number, randomY = false): PondBubble {
    return {
      x: Math.random() * w,
      y: randomY ? h - Math.random() * (getWaterHeight(h, this.currentScrollProgress) * 0.65) : h + Math.random() * 8,
      vy: -(Math.random() * 0.7 + 0.45),
      radius: Math.random() * 1.6 + 1.2,
      alpha: Math.random() * 0.35 + 0.45,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: Math.random() * 0.035 + 0.018
    }
  }

  private createPondFish(w: number, h: number, randomStart = false): PondFish {
    const isNight = isDark.value
    const direction: 1 | -1 = Math.random() > 0.5 ? 1 : -1
    const depthRatio = Math.random() * 0.68 + 0.16
    const colors: PondFish['colorType'][] = isNight
      ? ['cyan', 'azure', 'cyan']
      : ['kohaku', 'gold', 'kohaku']
    const colorType = colors[Math.floor(Math.random() * colors.length)]
    const startX = randomStart
      ? Math.random() * w
      : direction === 1
        ? -65 - Math.random() * 80
        : w + 65 + Math.random() * 80

    const shoreY = getWaterShoreY(startX, w, h, this.currentScrollProgress, 0)
    const availableDepth = Math.max(30, h - shoreY - 40)
    const initialY = shoreY + 25 + depthRatio * availableDepth
    const baseSpeed = Math.random() * 0.48 + 0.62

    return {
      x: startX,
      y: initialY,
      vx: baseSpeed * direction,
      baseSpeed,
      vy: 0,
      size: Math.random() * 8 + 16,
      depthRatio,
      swimPhase: Math.random() * Math.PI * 2,
      swimSpeed: Math.random() * 0.055 + 0.065,
      direction,
      colorType,
      tailFinAngle: 0,
      fleeBoost: 0
    }
  }

  private createDayNatureItem(w: number, h: number, randomStart = false): DayNatureItem {
    const kinds: DayNatureItem['kind'][] = ['sakura', 'peach', 'sakura', 'leaf-green', 'leaf-gold']
    const kind = kinds[Math.floor(Math.random() * kinds.length)]

    const depthRand = Math.random()
    let depth = 0.8 + Math.random() * 0.4
    if (depthRand < 0.22) depth = 0.45 + Math.random() * 0.25
    else if (depthRand > 0.85) depth = 1.35 + Math.random() * 0.35

    const baseSize = kind.startsWith('leaf') ? Math.random() * 3.5 + 7.2 : Math.random() * 2.8 + 6.4
    const initX = randomStart ? Math.random() * w : -40 - Math.random() * 120
    const depthRatio = Math.random()
    const waterY = getItemWaterY(initX, depthRatio, w, h, this.currentScrollProgress, 0)

    return {
      kind,
      x: initX,
      y: randomStart ? Math.random() * (h * 0.8) : Math.random() * (h * 0.6) - 30,
      vx: (Math.random() * 1.4 + 1.05) * (0.6 + depth * 0.5),
      vy: (Math.random() * 0.65 + 0.28) * (0.7 + depth * 0.4),
      baseSize,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.036,
      pitchAngle: Math.random() * Math.PI * 2,
      pitchSpeed: Math.random() * 0.03 + 0.014,
      rollAngle: Math.random() * Math.PI * 2,
      rollSpeed: Math.random() * 0.036 + 0.018,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: Math.random() * 0.022 + 0.012,
      swayAmp: Math.random() * 1.5 + 0.75,
      alpha: randomStart ? Math.random() * 0.38 + 0.46 : 0,
      maxAlpha: Math.random() * 0.22 + 0.62,
      depth,
      lift: 0,
      state: 'airborne',
      waterY,
      depthRatio,
      floatTimer: 0
    }
  }

  private createNightNatureItem(w: number, h: number, randomStart = false): NightNatureItem {
    const kinds: NightNatureItem['kind'][] = ['bamboo', 'night-petal', 'bamboo']
    const kind = kinds[Math.floor(Math.random() * kinds.length)]

    const depthRand = Math.random()
    let depth = 0.8 + Math.random() * 0.4
    if (depthRand < 0.22) depth = 0.45 + Math.random() * 0.25
    else if (depthRand > 0.82) depth = 1.35 + Math.random() * 0.35

    const baseSize = kind === 'bamboo' ? Math.random() * 3 + 8.2 : Math.random() * 2.8 + 6.6
    const initX = randomStart ? Math.random() * w : -40 - Math.random() * 120
    const depthRatio = Math.random()
    const waterY = getItemWaterY(initX, depthRatio, w, h, this.currentScrollProgress, 0)

    return {
      kind,
      x: initX,
      y: randomStart ? Math.random() * (h * 0.75) : Math.random() * (h * 0.6) - 30,
      vx: (kind === 'bamboo' ? Math.random() * 1.7 + 1.2 : Math.random() * 1.4 + 0.95) * (0.6 + depth * 0.5),
      vy: (Math.random() * 0.62 + 0.28) * (0.7 + depth * 0.4),
      baseSize,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * (kind === 'bamboo' ? 0.026 : 0.04),
      pitchAngle: Math.random() * Math.PI * 2,
      pitchSpeed: Math.random() * 0.028 + 0.014,
      rollAngle: Math.random() * Math.PI * 2,
      rollSpeed: Math.random() * 0.034 + 0.018,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: Math.random() * 0.02 + 0.012,
      swayAmp: kind === 'bamboo' ? Math.random() * 1.15 + 0.55 : Math.random() * 1.7 + 0.85,
      alpha: randomStart ? Math.random() * 0.38 + 0.48 : 0,
      maxAlpha: Math.random() * 0.2 + 0.68,
      depth,
      lift: 0,
      state: 'airborne',
      waterY,
      depthRatio,
      floatTimer: 0
    }
  }

  private createSunDust(w: number, h: number, randomStart = false): SunDust {
    const depth = Math.random() * 0.8 + 0.4
    return {
      x: randomStart ? Math.random() * w : -20 - Math.random() * 60,
      y: Math.random() * h,
      vx: (Math.random() * 0.8 + 0.5) * depth,
      vy: (Math.random() - 0.5) * 0.3,
      radius: (Math.random() * 1.6 + 0.8) * depth,
      alpha: randomStart ? Math.random() * 0.38 + 0.18 : 0,
      maxAlpha: Math.random() * 0.42 + 0.24,
      pulsePhase: Math.random() * Math.PI * 2,
      pulseSpeed: Math.random() * 0.03 + 0.015,
      depth,
      seed: Math.random() * 100
    }
  }

  private createNightFirefly(w: number, h: number, randomStart = false): NightFirefly {
    const depth = Math.random() * 0.8 + 0.5
    const themes: NightFirefly['colorTheme'][] = ['cyan', 'gold', 'azure']
    return {
      x: randomStart ? Math.random() * w : -30 - Math.random() * 80,
      y: Math.random() * h,
      vx: (Math.random() * 0.9 + 0.6) * depth,
      vy: (Math.random() - 0.5) * 0.4,
      radius: (Math.random() * 2.1 + 1.1) * depth,
      alpha: randomStart ? Math.random() * 0.38 + 0.2 : 0,
      maxAlpha: Math.random() * 0.52 + 0.34,
      pulsePhase: Math.random() * Math.PI * 2,
      pulseSpeed: Math.random() * 0.035 + 0.018,
      colorTheme: themes[Math.floor(Math.random() * themes.length)],
      floatAngle: Math.random() * Math.PI * 2,
      depth
    }
  }

  private spawnInitialElements(w: number, h: number) {
    this.dayNatureItems = []
    this.nightNatureItems = []
    this.waterRipples = []
    this.waterSplashes = []
    this.sunDusts = []
    this.nightFireflies = []
    this.pondBubbles = []
    this.pondFishes = []
    this.underwaterPlanktons = []
    this.minnowSchools = []
    this.moonJellyfishes = []
    this.sunkenDriftLeaves = []

    const dayNatureCount = Math.min(34, Math.max(20, Math.floor(w / 68)))
    for (let i = 0; i < dayNatureCount; i++) {
      this.dayNatureItems.push(this.createDayNatureItem(w, h, true))
    }

    const nightNatureCount = Math.min(28, Math.max(16, Math.floor(w / 78)))
    for (let i = 0; i < nightNatureCount; i++) {
      this.nightNatureItems.push(this.createNightNatureItem(w, h, true))
    }

    const dustCount = Math.min(36, Math.max(24, Math.floor(w / 58)))
    for (let i = 0; i < dustCount; i++) {
      this.sunDusts.push(this.createSunDust(w, h, true))
    }

    const fireflyCount = Math.min(26, Math.max(16, Math.floor(w / 78)))
    for (let i = 0; i < fireflyCount; i++) {
      this.nightFireflies.push(this.createNightFirefly(w, h, true))
    }

    for (let i = 0; i < 20; i++) {
      this.pondBubbles.push(this.createPondBubble(w, h, true))
    }

    const fishCount = Math.min(7, Math.max(4, Math.floor(w / 300)))
    for (let i = 0; i < fishCount; i++) {
      this.pondFishes.push(this.createPondFish(w, h, true))
    }

    const planktonCount = Math.min(44, Math.max(24, Math.floor(w / 36)))
    for (let i = 0; i < planktonCount; i++) {
      this.underwaterPlanktons.push(this.createUnderwaterPlankton(w, h))
    }

    for (let i = 0; i < 2; i++) {
      this.minnowSchools.push(this.createMinnowSchool(w, h, true))
    }

    for (let i = 0; i < 3; i++) {
      this.moonJellyfishes.push(this.createMoonJellyfish(w, h, i))
    }

    for (let i = 0; i < 5; i++) {
      this.sunkenDriftLeaves.push(this.createSunkenDriftLeaf(w, h, true))
    }
  }

  private update(step: number, dt: number) {
    const w = this.width
    const h = this.height
    const isNight = isDark.value

    this.globalTime += 0.02 * step
    this.breathingCycle =
      1.0 + 0.22 * Math.sin(this.globalTime * 0.35) + 0.1 * Math.cos(this.globalTime * 0.18)

    // 滚动水位阻尼平滑插值
    const scrollLerp = 1 - Math.exp(-5.0 * dt)
    this.currentScrollProgress += (this.targetScrollProgress - this.currentScrollProgress) * scrollLerp
    if (Math.abs(this.targetScrollProgress - this.currentScrollProgress) < 0.0008) {
      this.currentScrollProgress = this.targetScrollProgress
    }

    if (this.gustIntensity > 1.0) {
      this.gustIntensity += (1.0 - this.gustIntensity) * (1 - Math.exp(-0.9 * dt))
    }
    const currentWindFlow = this.gustIntensity * this.breathingCycle * this.sessionWindIntensity

    const underwaterProgress = clamp((this.currentScrollProgress - 0.25) / 0.23, 0, 1)
    const pondBedProgress = clamp((this.currentScrollProgress - 0.68) / 0.32, 0, 1)

    // 1. 白天空中飞舞与水面浮游
    if (!isNight) {
      for (let i = this.dayNatureItems.length - 1; i >= 0; i--) {
        const item = this.dayNatureItems[i]

        if (item.state === 'airborne') {
          const { waveX, waveY } = getAtmosphericWind(item.x, item.y, this.globalTime)

          item.swayPhase += item.swaySpeed * step
          item.rotation += item.rotSpeed * currentWindFlow * step
          item.pitchAngle += item.pitchSpeed * currentWindFlow * step
          item.rollAngle += item.rollSpeed * currentWindFlow * step

          const aerolift = Math.sin(item.pitchAngle) * Math.cos(item.rollAngle) * 0.85
          const liftBlend = 1 - Math.exp(-7.5 * dt)
          item.lift += (aerolift - item.lift) * liftBlend

          item.x += (item.vx * currentWindFlow + waveX * 0.35 + Math.cos(item.swayPhase) * 0.6) * step
          item.y +=
            (item.vy * (1.1 - aerolift * 0.45) -
              item.lift * 1.5 +
              waveY * 0.5 +
              Math.sin(item.swayPhase * 0.7) * item.swayAmp) *
            step

          if (item.alpha < item.maxAlpha) {
            item.alpha = Math.min(item.alpha + 0.015 * step, item.maxAlpha)
          }

          if (item.y >= item.waterY) {
            item.state = 'floating'
            item.floatTimer = 0

            this.waterRipples.push({
              x: item.x,
              y: item.waterY,
              radius: 2,
              maxRadius: Math.random() * 12 + 22,
              alpha: 0.55,
              maxAlpha: 0.55,
              growthSpeed: 0.52 * this.sessionWindIntensity,
              mode: 'day',
              color: 'rgba(214, 240, 248, 0.55)'
            })

            for (let s = 0; s < 3; s++) {
              this.waterSplashes.push({
                x: item.x + (Math.random() - 0.5) * 5,
                y: item.waterY,
                vx: (Math.random() - 0.5) * 1.3 + 0.25,
                vy: -(Math.random() * 1.5 + 0.7),
                radius: Math.random() * 0.7 + 0.7,
                alpha: 0.72,
                color: 'rgba(254, 249, 195, 0.78)'
              })
            }
          }
        } else {
          item.floatTimer += step
          const flatLerp = 1 - Math.exp(-7.5 * dt)
          item.pitchAngle += (0 - item.pitchAngle) * flatLerp
          item.rollAngle += (0 - item.rollAngle) * flatLerp
          item.rotSpeed *= Math.exp(-6.0 * dt)

          const curWaterY = getItemWaterY(
            item.x,
            item.depthRatio,
            w,
            h,
            this.currentScrollProgress,
            this.globalTime
          )
          item.waterY += (curWaterY - item.waterY) * (1 - Math.exp(-9.0 * dt))
          item.y = item.waterY + Math.sin(this.globalTime * 2.2 + item.x * 0.06) * 1.2
          item.x += (0.65 + item.depth * 0.35) * this.sessionWindIntensity * step

          if (item.floatTimer > 150) {
            item.alpha -= 0.009 * step
            if (item.alpha <= 0 || item.x > w + 60) {
              this.dayNatureItems[i] = this.createDayNatureItem(w, h, false)
            }
          }
        }
      }

      for (let i = this.sunDusts.length - 1; i >= 0; i--) {
        const d = this.sunDusts[i]
        d.x += d.vx * currentWindFlow * step
        d.y += (d.vy + Math.sin(this.globalTime * 1.5 + d.seed) * 0.4) * step
        d.pulsePhase += d.pulseSpeed * step

        if (d.alpha < d.maxAlpha) {
          d.alpha = Math.min(d.alpha + 0.01 * step, d.maxAlpha)
        }
        if (d.x > w + 30) {
          this.sunDusts[i] = this.createSunDust(w, h, false)
        }
      }
    }

    // 2. 夜晚修竹夜昙与萤火虫
    if (isNight) {
      for (let i = this.nightNatureItems.length - 1; i >= 0; i--) {
        const item = this.nightNatureItems[i]

        if (item.state === 'airborne') {
          const { waveX, waveY } = getAtmosphericWind(item.x, item.y, this.globalTime)

          item.swayPhase += item.swaySpeed * step
          item.rotation += item.rotSpeed * currentWindFlow * step
          item.pitchAngle += item.pitchSpeed * currentWindFlow * step
          item.rollAngle += item.rollSpeed * currentWindFlow * step

          const aerolift = Math.sin(item.pitchAngle) * Math.cos(item.rollAngle) * 0.85
          const liftBlend = 1 - Math.exp(-7.5 * dt)
          item.lift += (aerolift - item.lift) * liftBlend

          item.x += (item.vx * currentWindFlow + waveX * 0.3 + Math.cos(item.swayPhase) * 0.5) * step
          item.y +=
            (item.vy * (1.1 - aerolift * 0.45) -
              item.lift * 1.4 +
              waveY * 0.4 +
              Math.sin(item.swayPhase * 0.7) * item.swayAmp) *
            step

          if (item.alpha < item.maxAlpha) {
            item.alpha = Math.min(item.alpha + 0.015 * step, item.maxAlpha)
          }

          if (item.y >= item.waterY) {
            item.state = 'floating'
            item.floatTimer = 0

            this.waterRipples.push({
              x: item.x,
              y: item.waterY,
              radius: 2,
              maxRadius: Math.random() * 16 + 26,
              alpha: 0.82,
              maxAlpha: 0.82,
              growthSpeed: 0.52 * this.sessionWindIntensity,
              mode: 'night',
              color: item.kind === 'bamboo' ? 'rgba(45, 212, 191, 0.78)' : 'rgba(165, 243, 252, 0.88)'
            })

            for (let s = 0; s < 3; s++) {
              this.waterSplashes.push({
                x: item.x + (Math.random() - 0.5) * 5,
                y: item.waterY,
                vx: (Math.random() - 0.5) * 1.3 + 0.25,
                vy: -(Math.random() * 1.5 + 0.7),
                radius: Math.random() * 0.7 + 0.7,
                alpha: 0.78,
                color: 'rgba(165, 243, 252, 0.85)'
              })
            }
          }
        } else {
          item.floatTimer += step
          const flatLerp = 1 - Math.exp(-6.5 * dt)
          item.pitchAngle += (0 - item.pitchAngle) * flatLerp
          item.rollAngle += (0 - item.rollAngle) * flatLerp
          item.rotSpeed *= Math.exp(-6.0 * dt)

          const curWaterY = getItemWaterY(
            item.x,
            item.depthRatio,
            w,
            h,
            this.currentScrollProgress,
            this.globalTime
          )
          item.waterY += (curWaterY - item.waterY) * (1 - Math.exp(-9.0 * dt))
          item.y = item.waterY + Math.sin(this.globalTime * 2.5 + item.x * 0.08) * 1.5
          item.x += 0.65 * (0.6 + item.depth * 0.4) * this.sessionWindIntensity * step

          if (item.floatTimer > 180) {
            item.alpha -= 0.009 * step
            if (item.alpha <= 0 || item.x > w + 60) {
              this.nightNatureItems[i] = this.createNightNatureItem(w, h, false)
            }
          }
        }
      }

      for (let i = this.nightFireflies.length - 1; i >= 0; i--) {
        const f = this.nightFireflies[i]
        f.floatAngle += 0.02 * step
        f.x += f.vx * currentWindFlow * step
        f.y += (f.vy + Math.sin(f.floatAngle) * 0.5) * step
        f.pulsePhase += f.pulseSpeed * step

        if (f.alpha < f.maxAlpha) {
          f.alpha = Math.min(f.alpha + 0.01 * step, f.maxAlpha)
        }
        if (f.x > w + 40) {
          this.nightFireflies[i] = this.createNightFirefly(w, h, false)
        }
      }
    }

    // 3. 池底晶莹上升气泡
    for (let i = this.pondBubbles.length - 1; i >= 0; i--) {
      const b = this.pondBubbles[i]
      b.wobblePhase += b.wobbleSpeed * step
      b.x += Math.sin(b.wobblePhase) * 0.65 * step
      b.y += b.vy * step

      const shoreY = getWaterShoreY(b.x, w, h, this.currentScrollProgress, this.globalTime)
      if (b.y <= shoreY) {
        if (Math.random() < 0.35) {
          this.waterSplashes.push({
            x: b.x,
            y: shoreY,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -(Math.random() * 0.8 + 0.3),
            radius: 0.8,
            alpha: 0.5,
            color: isNight ? 'rgba(165, 243, 252, 0.6)' : 'rgba(254, 249, 195, 0.6)'
          })
        }
        this.pondBubbles[i] = this.createPondBubble(w, h, false)
      }
    }

    // 4. S 型柔性游动鱼儿（含水下指针轻绕避互动）
    for (let i = this.pondFishes.length - 1; i >= 0; i--) {
      const fish = this.pondFishes[i]

      // 水下视角鼠标靠近游鱼时，鱼儿俏皮轻摆尾鳍加速温柔绕开
      if (underwaterProgress > 0.25 && this.pointerX > 0) {
        const dist = Math.hypot(fish.x - this.pointerX, fish.y - this.pointerY)
        if (dist < 110 && fish.fleeBoost < 0.5) {
          const fleeDir: 1 | -1 = fish.x >= this.pointerX ? 1 : -1
          fish.direction = fleeDir
          fish.fleeBoost = 1.25
          if (Math.random() < 0.55) {
            this.pondBubbles.push({
              x: fish.x,
              y: fish.y,
              vy: -(Math.random() * 0.6 + 0.45),
              radius: 1.5,
              alpha: 0.72,
              wobblePhase: Math.random() * Math.PI * 2,
              wobbleSpeed: 0.045
            })
          }
        }
      }

      if (fish.fleeBoost > 0.01) {
        fish.fleeBoost *= Math.exp(-1.6 * dt)
      } else {
        fish.fleeBoost = 0
      }

      const speedNow = fish.baseSpeed + fish.fleeBoost
      fish.vx = speedNow * fish.direction
      fish.swimPhase += fish.swimSpeed * (1 + fish.fleeBoost * 1.45) * step
      fish.tailFinAngle = Math.sin(fish.swimPhase) * 0.45

      fish.x += (fish.vx + Math.sin(fish.swimPhase * 0.8) * 0.3) * step

      const shoreY = getWaterShoreY(fish.x, w, h, this.currentScrollProgress, this.globalTime)
      const availableDepth = Math.max(30, h - shoreY - 40)
      const targetY =
        shoreY + 24 + fish.depthRatio * availableDepth + Math.sin(this.globalTime * 1.6 + fish.swimPhase * 0.35) * 6.5
      const prevY = fish.y
      fish.y += (targetY - fish.y) * (1 - Math.exp(-4.2 * dt))
      fish.vy = step > 0.01 ? (fish.y - prevY) / step : 0

      if ((fish.direction === 1 && fish.x > w + 90) || (fish.direction === -1 && fish.x < -90)) {
        this.pondFishes[i] = this.createPondFish(w, h, false)
      }
    }

    // 4.5 丰饶水下生态更新（浮游光屑、远景小鱼苗群、夜间月光水母、沉水漂叶、水草氧气泡串）
    if (underwaterProgress > 0.02 || pondBedProgress > 0.02) {
      // A. 水下浮游微粒慢漂
      for (const p of this.underwaterPlanktons) {
        p.x += (p.vx + Math.sin(this.globalTime * 0.9 + p.phase) * 0.14) * step
        p.y += (p.vy + Math.cos(this.globalTime * 0.7 + p.phase) * 0.12) * step
        const shoreY = getWaterShoreY(p.x, w, h, this.currentScrollProgress, this.globalTime)
        if (p.x > w + 12) p.x = -12
        if (p.x < -12) p.x = w + 12
        if (p.y < shoreY + 10) p.y = h - 20
        if (p.y > h - 10) p.y = shoreY + 16
      }

      // B. 远景小鱼苗群同步起伏穿梭
      for (let i = 0; i < this.minnowSchools.length; i++) {
        const sc = this.minnowSchools[i]
        sc.wavePhase += 0.03 * step
        sc.x += sc.vx * step
        const shoreY = getWaterShoreY(sc.x, w, h, this.currentScrollProgress, this.globalTime)
        const avail = Math.max(40, h - shoreY - 80)
        const targetY = shoreY + 34 + sc.depthRatio * avail + Math.sin(sc.wavePhase) * 18
        const prevY = sc.y
        sc.y += (targetY - sc.y) * (1 - Math.exp(-3.2 * dt))
        sc.vy = step > 0.01 ? (sc.y - prevY) / step : 0

        if ((sc.direction === 1 && sc.x > w + 160) || (sc.direction === -1 && sc.x < -160)) {
          this.minnowSchools[i] = this.createMinnowSchool(w, h, false)
        }
      }

      // C. 夜晚寒潭月光小水母脉冲浮游
      if (isNight) {
        for (const j of this.moonJellyfishes) {
          j.pulsePhase += j.pulseSpeed * step
          // 伞盖收缩瞬间产生温和向上推进，随后舒张缓慢滑行下沉
          const thrust = Math.max(0, Math.cos(j.pulsePhase))
          const targetVy = -0.34 * thrust + 0.09
          j.vy += (targetVy - j.vy) * (1 - Math.exp(-3.5 * dt))
          j.x += (j.vx + Math.sin(this.globalTime * 0.6 + j.pulsePhase * 0.3) * 0.16) * step
          j.y += j.vy * step
          j.tilt = Math.sin(this.globalTime * 0.7 + j.pulsePhase * 0.25) * 0.16

          const shoreY = getWaterShoreY(j.x, w, h, this.currentScrollProgress, this.globalTime)
          if (j.y < shoreY + 42) {
            j.y = shoreY + 42
            j.vy = 0.18
          }
          if (j.y > h - 65) {
            j.y = h - 65
            j.vy = -0.22
          }
          if (j.x < 40) j.vx = Math.abs(j.vx) + 0.05
          if (j.x > w - 40) j.vx = -Math.abs(j.vx) - 0.05
        }
      }

      // D. 沉水落花/细叶随暗流极缓飘降
      for (let i = 0; i < this.sunkenDriftLeaves.length; i++) {
        const lf = this.sunkenDriftLeaves[i]
        lf.swayPhase += 0.025 * step
        lf.rotation += lf.rotSpeed * step
        lf.x += (lf.vx + Math.sin(lf.swayPhase) * 0.25) * step
        lf.y += lf.vy * step
        const shoreY = getWaterShoreY(lf.x, w, h, this.currentScrollProgress, this.globalTime)
        if (lf.y > h - 16 || lf.x > w + 24) {
          this.sunkenDriftLeaves[i] = this.createSunkenDriftLeaf(w, h, false)
          this.sunkenDriftLeaves[i].y = shoreY + 12
        }
      }

      // E. 两侧高水草丛定时冒出细密氧气泡串
      this.weedBubbleTimer += dt
      if (this.weedBubbleTimer > 1.35 && this.pondBubbles.length < 34) {
        this.weedBubbleTimer = 0
        const origins = [0.05, 0.11, 0.88, 0.95]
        const ox = origins[Math.floor(Math.random() * origins.length)] * w
        for (let k = 0; k < 2; k++) {
          this.pondBubbles.push({
            x: ox + (Math.random() - 0.5) * 14,
            y: h - 18 - k * 9,
            vy: -(0.55 + Math.random() * 0.45),
            radius: 1.0 + Math.random() * 1.2,
            alpha: 0.62,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.04 + Math.random() * 0.02
          })
        }
      }
    }

    // 5. 落水微澜涟漪与飞溅水珠
    for (let i = this.waterRipples.length - 1; i >= 0; i--) {
      const r = this.waterRipples[i]
      r.radius += r.growthSpeed * step
      r.alpha = (1 - r.radius / r.maxRadius) * r.maxAlpha
      if (r.radius >= r.maxRadius || r.alpha <= 0.01) {
        this.waterRipples.splice(i, 1)
      }
    }

    for (let i = this.waterSplashes.length - 1; i >= 0; i--) {
      const sp = this.waterSplashes[i]
      sp.x += sp.vx * step
      sp.y += sp.vy * step
      sp.vy += 0.12 * step
      sp.alpha -= 0.038 * step
      if (sp.alpha <= 0 || sp.y > h) {
        this.waterSplashes.splice(i, 1)
      }
    }

    // 6. 导航栏铜钱入水脱落与沉底摊平物理模拟（100% 保持原契约）
    this.updateFallingCoin(w, h, step, dt, isNight)

    // 7. 桌宠双向场景联动（100% 保持 petSceneBridge 契约）
    this.syncPetSceneBridge(w, h, isNight, currentWindFlow, underwaterProgress, pondBedProgress)
  }

  private updateFallingCoin(w: number, h: number, step: number, dt: number, isNight: boolean) {
    const coinPos = getCoinPosition()
    if (coinPos.active) {
      const shoreYAtCoin = getWaterShoreY(coinPos.x, w, h, this.currentScrollProgress, this.globalTime)
      const distanceToWater = shoreYAtCoin - coinPos.y
      const SUBMERGE_TRIGGER_DISTANCE = 85

      if (distanceToWater <= SUBMERGE_TRIGGER_DISTANCE) {
        setCoinSubmergedState(true)
        if (!this.fallingCoin) {
          this.fallingCoin = {
            x: coinPos.x,
            y: coinPos.y,
            vx: 0,
            vy: 2.2,
            state: 'falling',
            targetBedY: h - (20 + Math.random() * 8),
            splashed: false,
            alpha: 1.0,
            flattenProgress: 0,
            spinAngle: 0,
            spinVel: 0,
            glint: 0.45
          }
        }
      } else if (distanceToWater > SUBMERGE_TRIGGER_DISTANCE + 40) {
        setCoinSubmergedState(false)
        if (this.fallingCoin) {
          this.fallingCoin = null
        }
      }
    }

    if (this.fallingCoin) {
      const c = this.fallingCoin
      const shoreY = getWaterShoreY(c.x, w, h, this.currentScrollProgress, this.globalTime)

      // 水平滑行阻力、旋转阻尼与金芒自然衰减
      c.glint = Math.max(0, c.glint - dt * 1.25)
      c.spinAngle += c.spinVel * step
      c.spinVel *= Math.pow(0.94, step)
      if (Math.abs(c.spinVel) < 0.002) c.spinVel = 0

      if (Math.abs(c.vx) > 0.02) {
        c.x += c.vx * step
        c.vx *= Math.pow(c.state === 'falling' ? 0.975 : 0.91, step)
        if (c.x < 56) {
          c.x = 56
          c.vx = Math.abs(c.vx) * 0.55
        } else if (c.x > w - 56) {
          c.x = w - 56
          c.vx = -Math.abs(c.vx) * 0.55
        }
      } else {
        c.vx = 0
      }

      if (c.state === 'falling') {
        if (c.splashed) {
          // 水下缓沉重力（被桌宠拨起后呈抛物弧线优雅落回池底）
          c.vy = Math.min(1.65, c.vy + 0.085 * step)
        }
        c.y += c.vy * step

        // 防止被桌宠顶出水面之上
        if (c.splashed && c.y < shoreY + 12) {
          c.y = shoreY + 12
          if (c.vy < 0) c.vy *= -0.25
        }

        if (c.y >= shoreY && !c.splashed) {
          c.splashed = true
          c.vy = 1.35

          this.waterRipples.push({
            x: c.x,
            y: shoreY,
            radius: 3,
            maxRadius: 38,
            alpha: 0.9,
            maxAlpha: 0.9,
            growthSpeed: 0.65,
            mode: isNight ? 'night' : 'day',
            color: isNight ? 'rgba(254, 240, 138, 0.95)' : 'rgba(245, 158, 11, 0.9)'
          })

          for (let k = 0; k < 4; k++) {
            this.waterSplashes.push({
              x: c.x + (Math.random() - 0.5) * 8,
              y: shoreY,
              vx: (Math.random() - 0.5) * 1.6,
              vy: -(Math.random() * 1.8 + 0.8),
              radius: 1.2,
              alpha: 0.85,
              color: 'rgba(254, 240, 138, 0.9)'
            })
          }

          this.pondBubbles.push({
            x: c.x - 3,
            y: shoreY + 6,
            vy: -(Math.random() * 0.6 + 0.4),
            radius: 1.8,
            alpha: 0.8,
            wobblePhase: Math.random() * Math.PI,
            wobbleSpeed: 0.04
          })
        }

        if (c.y >= c.targetBedY) {
          c.y = c.targetBedY
          c.state = 'flattening'
          c.vy = 0
        }
      } else if (c.state === 'flattening') {
        c.flattenProgress += (1 - c.flattenProgress) * (1 - Math.exp(-4.6 * dt))
        if (c.flattenProgress >= 0.99) {
          c.flattenProgress = 1
          c.state = 'resting'
        }
      }
    }
  }

  private syncPetSceneBridge(
    w: number,
    h: number,
    isNight: boolean,
    currentWindFlow: number,
    underwaterProgress: number,
    pondBedProgress: number
  ) {
    const petCommands = drainPetSceneCommands()
    for (const cmd of petCommands) {
      if (cmd.type === 'ripple') {
        const maxAlpha = isNight ? 0.85 : 0.62
        this.waterRipples.push({
          x: cmd.x,
          y: cmd.y,
          radius: 3,
          maxRadius: (26 + Math.random() * 14) * Math.max(0.6, cmd.strength),
          alpha: maxAlpha,
          maxAlpha,
          growthSpeed: (0.62 + cmd.strength * 0.25) * this.sessionWindIntensity,
          mode: isNight ? 'night' : 'day',
          color:
            cmd.color || (isNight ? 'rgba(165, 243, 252, 0.85)' : 'rgba(214, 240, 248, 0.7)')
        })
      } else if (cmd.type === 'splash') {
        const count = Math.min(14, Math.max(1, cmd.count))
        for (let k = 0; k < count; k++) {
          this.waterSplashes.push({
            x: cmd.x + (Math.random() - 0.5) * 14,
            y: cmd.y,
            vx: (Math.random() - 0.5) * 2.8 * cmd.strength,
            vy: -(Math.random() * 2.6 + 1.1) * Math.min(1.8, cmd.strength),
            radius: Math.random() * 1.1 + 0.8,
            alpha: 0.85,
            color: isNight ? 'rgba(165, 243, 252, 0.9)' : 'rgba(254, 249, 195, 0.88)'
          })
        }
      } else if (cmd.type === 'bubble') {
        const count = Math.min(6, Math.max(1, cmd.count))
        for (let k = 0; k < count; k++) {
          this.pondBubbles.push({
            x: cmd.x + (Math.random() - 0.5) * 12,
            y: cmd.y + (Math.random() - 0.5) * 6,
            vy: -(Math.random() * 0.75 + 0.45),
            radius: Math.random() * 2.0 + 1.3,
            alpha: 0.78,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.045 + Math.random() * 0.025
          })
        }
      } else if (cmd.type === 'disturb') {
        if (cmd.kind === 'petal' && this.dayNatureItems[cmd.index]) {
          const item = this.dayNatureItems[cmd.index]
          const pushDir = item.x >= cmd.petX ? 1 : -1
          item.state = 'airborne'
          item.vx = pushDir * (1.6 + Math.random() * 1.2)
          item.vy = -(1.4 + Math.random() * 1.0)
          item.rotSpeed = (Math.random() > 0.5 ? 1 : -1) * 0.12
          for (let k = 0; k < 3; k++) {
            this.waterSplashes.push({
              x: item.x,
              y: item.y,
              vx: (Math.random() - 0.5) * 2.2,
              vy: -(Math.random() * 1.8 + 0.6),
              radius: 1.0,
              alpha: 0.8,
              color: 'rgba(253, 224, 71, 0.9)'
            })
          }
        } else if (cmd.kind === 'bamboo' && this.nightNatureItems[cmd.index]) {
          const item = this.nightNatureItems[cmd.index]
          const pushDir = item.x >= cmd.petX ? 1 : -1
          item.state = 'airborne'
          item.vx = pushDir * (1.5 + Math.random() * 1.1)
          item.vy = -(1.3 + Math.random() * 0.9)
          item.rotSpeed = (Math.random() > 0.5 ? 1 : -1) * 0.11
        } else if (cmd.kind === 'firefly' && this.nightFireflies[cmd.index]) {
          const f = this.nightFireflies[cmd.index]
          const pushDir = f.x >= cmd.petX ? 1 : -1
          f.vx = pushDir * (1.2 + Math.random() * 0.8)
          f.vy = -(1.1 + Math.random() * 0.8)
          f.alpha = Math.min(1, f.maxAlpha + 0.25)
        } else if (cmd.kind === 'fish' && this.pondFishes[cmd.index]) {
          const fish = this.pondFishes[cmd.index]
          const fleeDir: 1 | -1 = fish.x >= cmd.petX ? 1 : -1
          fish.direction = fleeDir
          fish.fleeBoost = 1.6
          this.pondBubbles.push({
            x: fish.x,
            y: fish.y,
            vy: -(Math.random() * 0.6 + 0.5),
            radius: 1.8,
            alpha: 0.8,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.05
          })
        } else if (cmd.kind === 'coin' && this.fallingCoin) {
          // 桌宠轻拍/拨弄落水古铜钱：翻起弧线滑行、旋转、迸发金芒与池底上升气泡
          const c = this.fallingCoin
          let pushDir = c.x >= cmd.petX ? 1 : -1
          if (c.x < 120) pushDir = 1
          if (c.x > w - 120) pushDir = -1
          c.vx = pushDir * (2.6 + Math.random() * 1.6)
          c.vy = -(1.55 + Math.random() * 0.8)
          c.state = 'falling'
          c.splashed = true
          c.flattenProgress = Math.max(0.12, c.flattenProgress * 0.3)
          c.spinVel = pushDir * (0.2 + Math.random() * 0.12)
          c.glint = 1.0

          this.waterRipples.push({
            x: c.x,
            y: c.y,
            radius: 4,
            maxRadius: 42,
            alpha: 0.88,
            maxAlpha: 0.88,
            growthSpeed: 0.72,
            mode: isNight ? 'night' : 'day',
            color: isNight ? 'rgba(254, 240, 138, 0.92)' : 'rgba(245, 158, 11, 0.88)'
          })

          for (let k = 0; k < 4; k++) {
            this.waterSplashes.push({
              x: c.x + (Math.random() - 0.5) * 10,
              y: c.y - 2,
              vx: (Math.random() - 0.5) * 2.4 + pushDir * 0.8,
              vy: -(Math.random() * 2.0 + 0.8),
              radius: 1.25,
              alpha: 0.9,
              color: 'rgba(254, 240, 138, 0.95)'
            })
          }

          for (let k = 0; k < 3; k++) {
            this.pondBubbles.push({
              x: c.x + (Math.random() - 0.5) * 14,
              y: c.y - 2,
              vy: -(Math.random() * 0.7 + 0.5),
              radius: 1.5 + Math.random() * 1.4,
              alpha: 0.85,
              wobblePhase: Math.random() * Math.PI * 2,
              wobbleSpeed: 0.05
            })
          }
        }
      }
    }

    const interactiveTargets: SceneTargetEntity[] = []
    if (underwaterProgress > 0.25) {
      for (let i = 0; i < this.pondFishes.length; i++) {
        const fish = this.pondFishes[i]
        if (fish.x > 20 && fish.x < w - 20 && fish.y > 40 && fish.y < h - 20) {
          interactiveTargets.push({ kind: 'fish', index: i, x: fish.x, y: fish.y, vx: fish.vx, vy: fish.vy })
        }
      }
    } else if (!isNight) {
      for (let i = 0; i < this.dayNatureItems.length; i++) {
        const item = this.dayNatureItems[i]
        if (item.alpha > 0.35 && item.x > 30 && item.x < w - 30 && item.y > h * 0.45 && item.y < h - 16) {
          interactiveTargets.push({ kind: 'petal', index: i, x: item.x, y: item.y, vx: item.vx, vy: item.vy })
        }
      }
    } else {
      for (let i = 0; i < this.nightFireflies.length; i++) {
        const f = this.nightFireflies[i]
        if (f.alpha > 0.35 && f.x > 30 && f.x < w - 30 && f.y > h * 0.35 && f.y < h - 20) {
          interactiveTargets.push({ kind: 'firefly', index: i, x: f.x, y: f.y, vx: f.vx, vy: f.vy })
        }
      }
      for (let i = 0; i < this.nightNatureItems.length; i++) {
        const item = this.nightNatureItems[i]
        if (item.alpha > 0.35 && item.x > 30 && item.x < w - 30 && item.y > h * 0.5 && item.y < h - 16) {
          interactiveTargets.push({ kind: 'bamboo', index: i, x: item.x, y: item.y, vx: item.vx, vy: item.vy })
        }
      }
    }

    if (this.fallingCoin && this.fallingCoin.alpha > 0.3) {
      interactiveTargets.push({
        kind: 'coin',
        index: 0,
        x: this.fallingCoin.x,
        y: this.fallingCoin.y,
        vx: this.fallingCoin.vx,
        vy: this.fallingCoin.vy
      })
    }

    updateSceneEnvironment(
      {
        width: w,
        height: h,
        time: this.globalTime,
        isNight,
        scrollProgress: this.currentScrollProgress,
        underwaterProgress,
        pondBedProgress,
        windFlow: currentWindFlow,
        fallingCoin: this.fallingCoin
          ? { x: this.fallingCoin.x, y: this.fallingCoin.y, state: this.fallingCoin.state }
          : null
      },
      interactiveTargets
    )
  }

  private render() {
    if (!this.ctx) return
    const ctx = this.ctx
    const w = this.width
    const h = this.height
    const isNight = isDark.value

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const underwaterProgress = clamp((this.currentScrollProgress - 0.25) / 0.23, 0, 1)
    const surfaceEntityAlpha = 1 - underwaterProgress
    const pondBedProgress = clamp((this.currentScrollProgress - 0.68) / 0.32, 0, 1)

    // 1. 广阔通透水体与摇曳弧形碎波
    drawWaterSurface(ctx, w, h, this.currentScrollProgress, this.globalTime, isNight)

    // 2. 水下透射天光柱（随滚动潜入水下渐显）
    if (underwaterProgress > 0.04) {
      drawUnderwaterGodRays(
        ctx,
        w,
        h,
        this.currentScrollProgress,
        this.globalTime,
        isNight,
        underwaterProgress
      )
      // 2.2 两侧睡莲长茎与水面下透光莲叶底影（串联水面与池底）
      drawUnderwaterLotusStems(
        ctx,
        w,
        h,
        this.currentScrollProgress,
        this.globalTime,
        isNight,
        underwaterProgress,
        this.lotusStems
      )
      // 2.5 水下悬浮浮游光屑 & 远景迷你小鱼苗群
      drawUnderwaterPlankton(ctx, this.underwaterPlanktons, isNight, this.globalTime, underwaterProgress)
      drawMinnowSchools(ctx, this.minnowSchools, isNight, this.globalTime, underwaterProgress)
    }

    // 3. 池塘底生态（交织焦散网、高低复合水草群、覆苔卧石、多石色卵石、贝壳残叶）
    if (pondBedProgress > 0) {
      drawPondBed(ctx, w, h, this.globalTime, isNight, pondBedProgress, this.pondPebbles, this.pondRocks)
    }

    // 4. 日月倒影与摇曳碎光波带
    if (surfaceEntityAlpha > 0.01) {
      ctx.save()
      ctx.globalAlpha = surfaceEntityAlpha
      if (!isNight) {
        drawSunReflection(ctx, w, h, this.currentScrollProgress, this.globalTime)
      } else {
        drawMoonReflection(ctx, w, h, this.currentScrollProgress, this.globalTime)
      }
      ctx.restore()
    }

    // 5. 落叶/飞花水底浅影与 1:1 镜面倒影
    if (surfaceEntityAlpha > 0.01) {
      ctx.save()
      ctx.globalAlpha = surfaceEntityAlpha
      if (!isNight) {
        for (const item of this.dayNatureItems) {
          renderItemShadowAndReflection(ctx, item, false, this.globalTime)
        }
      } else {
        for (const item of this.nightNatureItems) {
          renderItemShadowAndReflection(ctx, item, true, this.globalTime)
        }
      }
      ctx.restore()
    }

    // 6. 空中飘飞与水面浮游实体（阳光光尘 / 樱桃柳叶 / 修竹夜昙 / 萤火虫）
    if (surfaceEntityAlpha > 0.01) {
      ctx.save()
      ctx.globalAlpha = surfaceEntityAlpha
      if (!isNight) {
        drawSunDusts(ctx, this.sunDusts)
        for (const item of this.dayNatureItems) {
          if (item.alpha <= 0.01) continue
          ctx.save()
          ctx.translate(item.x, item.y)
          ctx.rotate(item.rotation)
          const cosRoll = Math.cos(item.rollAngle)
          const cosPitch = Math.cos(item.pitchAngle)
          const isBack = cosRoll < 0
          const scaleX = (Math.abs(cosRoll) < 0.08 ? 0.08 : cosRoll) * item.depth
          const scaleY = (Math.abs(cosPitch) < 0.15 ? 0.15 : cosPitch) * item.depth
          ctx.scale(scaleX, scaleY)
          ctx.globalAlpha = item.alpha * (0.6 + item.depth * 0.3) * surfaceEntityAlpha
          renderDayItemShape(ctx, item, isBack)
          ctx.restore()
        }
      } else {
        for (const item of this.nightNatureItems) {
          if (item.alpha <= 0.01) continue
          ctx.save()
          ctx.translate(item.x, item.y)
          ctx.rotate(item.rotation)
          const cosRoll = Math.cos(item.rollAngle)
          const cosPitch = Math.cos(item.pitchAngle)
          const isBack = cosRoll < 0
          const scaleX = (Math.abs(cosRoll) < 0.08 ? 0.08 : cosRoll) * item.depth
          const scaleY = (Math.abs(cosPitch) < 0.15 ? 0.15 : cosPitch) * item.depth
          ctx.scale(scaleX, scaleY)
          ctx.globalAlpha = item.alpha * (0.65 + item.depth * 0.3) * surfaceEntityAlpha
          renderNightItemShape(ctx, item, isBack)
          ctx.restore()
        }
        drawNightFireflies(ctx, this.nightFireflies)
      }
      ctx.restore()
    }

    // 7. 水面微澜涟漪与晶莹飞溅水珠
    if (surfaceEntityAlpha > 0.01) {
      ctx.save()
      ctx.globalAlpha = surfaceEntityAlpha
      drawRipplesAndSplashes(ctx, this.waterRipples, this.waterSplashes)
      ctx.restore()
    }

    // 8. 水下沉水漂叶、夜间月光水母与平视侧视锦鲤 / 幽潭青鱼
    if (underwaterProgress > 0.05) {
      drawSunkenDriftLeaves(ctx, this.sunkenDriftLeaves, isNight, underwaterProgress)
      if (isNight) {
        drawMoonJellyfish(ctx, this.moonJellyfishes, this.globalTime, underwaterProgress)
      }
      for (const fish of this.pondFishes) {
        drawPondFish(ctx, fish, isNight, underwaterProgress)
      }
    }

    // 9. 水下升腾晶莹小气泡
    if (underwaterProgress > 0.05 || pondBedProgress > 0.05) {
      drawPondBubbles(ctx, h, isNight, this.pondBubbles, Math.max(underwaterProgress, pondBedProgress))
    }

    // 10. 落水微雕乾坤通宝古铜钱
    if (this.fallingCoin) {
      drawFallingCoin(ctx, this.fallingCoin, isNight)
    }
  }
}
