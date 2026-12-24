/**
 * 桌宠混合介质物理与次级弹簧动画引擎
 *
 * 支持：
 * 1. 陆地重力、弹性落地 Squash & Stretch、左右视口壁反弹
 * 2. 水面入水减速、浅水涉水涟漪、潜入水下浮力与流体阻尼
 * 3. DOM 卡片边缘栖息（Shimeji 平台检测与滚屏贴合）
 * 4. 拖拽钟摆摆动、出手抛掷速度采样、6 节弹簧物理大尾巴、弹簧双耳与颈间金铃
 */

import {
  getSceneEnvironment,
  getSceneWaterShoreY,
  emitPetWaterRipple,
  emitPetWaterSplash,
  emitPetWaterBubble,
  emitPetDisturbEntity,
  updatePetScenePresence,
} from '../../utils/petSceneBridge'
import { getCoinPosition, isCoinSubmerged, triggerWindGust } from '../../utils/wind'

export type PetActionState =
  | 'idle'
  | 'walk'
  | 'trot'
  | 'sit'
  | 'lick'
  | 'stretch'
  | 'nap'
  | 'jump'
  | 'pounce'
  | 'drag'
  | 'fall'
  | 'swim'
  | 'chase'
  | 'perch'
  | 'curious'
  | 'shake'

export interface PetPlatform {
  el: HTMLElement
  left: number
  right: number
  top: number
}

export interface PetParticle {
  kind: 'heart' | 'sparkle' | 'zzz' | 'note' | 'question' | 'droplet' | 'stardust' | 'dust' | 'poof'
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  scale: number
  color: string
  text?: string
}

export interface PetMicroThought {
  text: string
  age: number
  life: number
}

export interface PetPhysicsState {
  // 锚点坐标（脚底中心点，视口坐标系）
  x: number
  y: number
  vx: number
  vy: number
  facing: 1 | -1
  action: PetActionState

  // 接触与介质状态
  grounded: boolean
  inWater: boolean
  underwater: boolean
  wasInWater: boolean
  wasUnderwater: boolean
  shakeTimer: number
  perchedEl: HTMLElement | null
  perchedOffsetX: number

  // 动画相位与计时
  time: number
  walkCycle: number
  swimCycle: number
  stepRippleCooldown: number
  bubbleCooldown: number

  // 弹性形变 Squash & Stretch
  scaleX: number
  scaleY: number
  scaleVelX: number
  scaleVelY: number

  // 身体倾角（拖拽钟摆 / 跑动前倾 / 潜泳俯仰）
  bodyTilt: number
  bodyTiltVel: number

  // 3D 空间平滑转向角（0 表示正面朝向访客，+π/2 朝右，-π/2 朝左）
  yaw3D: number
  yaw3DVel: number

  // 弹簧双耳与颈铃
  earLeftAngle: number
  earLeftVel: number
  earRightAngle: number
  earRightVel: number
  bellAngle: number
  bellVel: number

  // 6 节弹簧物理链大尾巴
  tailAngles: number[]
  tailVels: number[]

  // 视线追踪（归一化偏移 -1..1）
  lookX: number
  lookY: number
  targetLookX: number
  targetLookY: number
  screenLookX: number
  screenLookY: number
  targetScreenLookX: number
  targetScreenLookY: number

  // 眨眼状态
  blinkTimer: number
  blinkProgress: number // 0: 睁眼, 1: 闭眼

  // 外界风场瞬间偏角
  windPush: number

  // 互动粒子（爱心、星芒、zZ、问号、水珠、星尘）与非侵入微情绪短语
  particles: PetParticle[]
  microThought: PetMicroThought | null
  cursorNearTimer: number
  lastCursorX: number
  lastCursorY: number
}

const TAIL_SEGMENTS = 6
const GRAVITY = 1550 // px/s^2
const WATER_GRAVITY = 120 // 水下微弱下沉力
const FLOOR_MARGIN = 14
const SIDE_MARGIN = 46

// DOM 栖息平台选择器（排除导航栏与隐藏元素）
const PLATFORM_SELECTORS = '.note-content, .aside-panel, .article-card, .category-card, .friend-card'

interface DragSample {
  x: number
  y: number
  t: number
}

export class PetPhysicsEngine {
  public state: PetPhysicsState
  private dragSamples: DragSample[] = []
  private cachedPlatforms: PetPlatform[] = []
  private lastPlatformScan = 0
  private prevY = 0
  private prevVy = 0
  private prevFacing: 1 | -1 = -1
  private coinBumpCooldown = 0
  private hangingCoinTouchCooldown = 0

  constructor(initialX?: number, initialY?: number) {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280
    const h = typeof window !== 'undefined' ? window.innerHeight : 720
    const startX = initialX ?? Math.max(SIDE_MARGIN + 20, w - 130)
    const startY = initialY ?? h - FLOOR_MARGIN

    this.state = {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      facing: -1,
      action: 'idle',
      grounded: true,
      inWater: false,
      underwater: false,
      wasInWater: false,
      wasUnderwater: false,
      shakeTimer: 0,
      perchedEl: null,
      perchedOffsetX: 0,
      time: 0,
      walkCycle: 0,
      swimCycle: 0,
      stepRippleCooldown: 0,
      bubbleCooldown: 0,
      scaleX: 1,
      scaleY: 1,
      scaleVelX: 0,
      scaleVelY: 0,
      bodyTilt: 0,
      bodyTiltVel: 0,
      yaw3D: -Math.PI * 0.42,
      yaw3DVel: 0,
      earLeftAngle: 0,
      earLeftVel: 0,
      earRightAngle: 0,
      earRightVel: 0,
      bellAngle: 0,
      bellVel: 0,
      tailAngles: new Array(TAIL_SEGMENTS).fill(0),
      tailVels: new Array(TAIL_SEGMENTS).fill(0),
      lookX: 0,
      lookY: 0,
      targetLookX: 0,
      targetLookY: 0,
      screenLookX: 0,
      screenLookY: 0,
      targetScreenLookX: 0,
      targetScreenLookY: 0,
      blinkTimer: 2.2 + Math.random() * 2.5,
      blinkProgress: 0,
      windPush: 0,
      particles: [],
      microThought: null,
      cursorNearTimer: 0,
      lastCursorX: -999,
      lastCursorY: -999,
    }
    this.prevY = startY
  }

  /**
   * 施加瞬时弹性挤压/拉伸脉冲（起跳、落地、被戳）
   */
  public applySquash(sx: number, sy: number) {
    this.state.scaleX = sx
    this.state.scaleY = sy
    this.state.scaleVelX = 0
    this.state.scaleVelY = 0
  }

  /**
   * 触发一阵外界微风推力
   */
  public applyWindGust(strength: number, dirX: number) {
    const dir = dirX === 0 ? 1 : Math.sign(dirX)
    this.state.windPush = Math.max(-1.6, Math.min(1.6, dir * strength * 1.15))
    this.state.earLeftVel += dir * strength * 4.5
    this.state.earRightVel += dir * strength * 4.5
    this.state.bellVel += dir * strength * 6.0
  }

  /**
   * 展示极简非侵入式悬浮微情绪短语（约 2 秒后自动淡出，不抢焦点）
   */
  public showMicroThought(text: string, duration = 2.1) {
    this.state.microThought = {
      text,
      age: 0,
      life: duration,
    }
  }

  /**
   * 触发出水抖干毛发动作并甩出像素水珠
   */
  public triggerShake(duration = 0.68) {
    this.state.action = 'shake'
    this.state.shakeTimer = duration
    this.state.vx *= 0.2
    this.applySquash(1.08, 0.94)
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 === 0 ? 1 : -1
      this.state.particles.push({
        kind: 'droplet',
        x: this.state.x + dir * (10 + Math.random() * 14),
        y: this.state.y - (32 + Math.random() * 26),
        vx: dir * (58 + Math.random() * 68),
        vy: -(85 + Math.random() * 80),
        age: 0,
        life: 0.58 + Math.random() * 0.24,
        scale: 0.75 + Math.random() * 0.35,
        color: '#7dd3fc',
      })
    }
  }

  /**
   * 落地/起跳/转身时发射极轻像素烟尘（仅干燥陆地或卡片表面）
   */
  public spawnLandingDust(count = 4) {
    if (this.state.inWater || this.state.underwater) return
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1
      this.state.particles.push({
        kind: 'dust',
        x: this.state.x + side * (8 + Math.random() * 14),
        y: this.state.y - 2 - Math.random() * 4,
        vx: side * (28 + Math.random() * 34),
        vy: -(12 + Math.random() * 18),
        age: 0,
        life: 0.36 + Math.random() * 0.16,
        scale: 0.7 + Math.random() * 0.45,
        color: '#cbd5e1',
      })
    }
  }

  /**
   * 昼夜双宠切换时的轻柔像素变身烟雾与星芒环
   */
  public spawnTransformPoof(toWhiteFox: boolean) {
    const cx = this.state.x
    const cy = this.state.y - 44
    const poofColor = toWhiteFox ? '#e0f2fe' : '#fef3c7'
    const sparkleColor = toWhiteFox ? '#38bdf8' : '#f59e0b'
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.random() * 0.25
      const spd = 48 + Math.random() * 34
      this.state.particles.push({
        kind: 'poof',
        x: cx + Math.cos(ang) * 10,
        y: cy + Math.sin(ang) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        age: 0,
        life: 0.48 + Math.random() * 0.16,
        scale: 0.95 + Math.random() * 0.45,
        color: poofColor,
      })
    }
    for (let i = 0; i < 3; i++) {
      this.state.particles.push({
        kind: 'sparkle',
        x: cx + (Math.random() - 0.5) * 44,
        y: cy + (Math.random() - 0.5) * 38,
        vx: (Math.random() - 0.5) * 26,
        vy: -(24 + Math.random() * 26),
        age: 0,
        life: 0.75 + Math.random() * 0.25,
        scale: 0.8 + Math.random() * 0.35,
        color: sparkleColor,
      })
    }
  }

  /**
   * 发射视觉微粒子（爱心、星芒、zZ、问号、水珠、星尘、微尘、烟雾）
   */
  public spawnParticle(
    kind: PetParticle['kind'],
    offsetX = 0,
    offsetY = -66,
    customText?: string,
  ) {
    const colorMap: Record<PetParticle['kind'], string> = {
      heart: '#fb7185',
      sparkle: '#38bdf8',
      zzz: '#93c5fd',
      note: '#f59e0b',
      question: '#a855f7',
      droplet: '#7dd3fc',
      stardust: '#bae6fd',
      dust: '#cbd5e1',
      poof: '#e2e8f0',
    }
    const isDroplet = kind === 'droplet'
    const isStardust = kind === 'stardust'
    this.state.particles.push({
      kind,
      x: this.state.x + offsetX,
      y: this.state.y + offsetY,
      vx: isDroplet
        ? (Math.random() > 0.5 ? 1 : -1) * (50 + Math.random() * 55)
        : isStardust
          ? (Math.random() - 0.5) * 16 - this.state.facing * 12
          : (Math.random() - 0.5) * 24 + (kind === 'zzz' ? 14 : 0),
      vy: isDroplet
        ? -(75 + Math.random() * 65)
        : isStardust
          ? -(10 + Math.random() * 16)
          : -(32 + Math.random() * 24),
      age: 0,
      life: kind === 'zzz' ? 1.8 : isDroplet ? 0.62 : isStardust ? 0.92 : 1.15,
      scale: isStardust ? 0.55 + Math.random() * 0.35 : 0.7 + Math.random() * 0.45,
      color: colorMap[kind],
      text: customText,
    })
  }

  /**
   * 开始拖拽（拎起小狐狸后颈）
   */
  public beginDrag() {
    this.state.action = 'drag'
    this.state.grounded = false
    this.state.perchedEl = null
    this.state.vx = 0
    this.state.vy = 0
    this.dragSamples = []
    this.applySquash(0.88, 1.15)
  }

  /**
   * 更新拖拽目标位置并记录出手速度样本
   */
  public moveDrag(targetFootX: number, targetFootY: number) {
    const w = window.innerWidth
    const h = window.innerHeight
    const clampedX = Math.max(SIDE_MARGIN, Math.min(w - SIDE_MARGIN, targetFootX))
    const clampedY = Math.max(82, Math.min(h - FLOOR_MARGIN, targetFootY))

    const dx = clampedX - this.state.x
    this.state.x = clampedX
    this.state.y = clampedY

    // 根据拖拽水平速度驱动钟摆晃动（向右拖时悬挂躯干因惯性向左后方滞后，对应画布顺时针正倾角）
    this.state.bodyTiltVel += Math.max(-16, Math.min(16, dx * 0.28))
    this.state.bellVel += Math.max(-22, Math.min(22, dx * 0.45))
    if (Math.abs(dx) > 3) {
      this.state.facing = dx > 0 ? 1 : -1
    }

    const now = performance.now()
    this.dragSamples.push({ x: clampedX, y: clampedY, t: now })
    if (this.dragSamples.length > 6) {
      this.dragSamples.shift()
    }
  }

  /**
   * 结束拖拽并赋予真实抛掷初速度
   */
  public endDrag(wasDragged: boolean) {
    if (!wasDragged) {
      this.state.action = this.state.underwater ? 'swim' : 'idle'
      return
    }

    // 计算最近 90ms 内的平均抛掷速度
    let throwVx = 0
    let throwVy = 0
    const now = performance.now()
    if (this.dragSamples.length >= 2) {
      const oldest =
        this.dragSamples.find((s) => now - s.t <= 110) || this.dragSamples[0]
      const newest = this.dragSamples[this.dragSamples.length - 1]
      const dt = (newest.t - oldest.t) / 1000
      if (dt > 0.008) {
        throwVx = ((newest.x - oldest.x) / dt) * 0.65
        throwVy = ((newest.y - oldest.y) / dt) * 0.65
      }
    }

    // 限速防止飞出屏幕失控
    this.state.vx = Math.max(-720, Math.min(720, throwVx))
    this.state.vy = Math.max(-680, Math.min(680, throwVy))
    this.state.action = this.state.underwater ? 'swim' : 'fall'
    this.state.grounded = false
    this.scanPlatforms(true)
  }

  /**
   * 触发主动腾跃（双击、欢呼、起卦吉兆或扑向目标）
   */
  public triggerJump(vx = 0, jumpSpeed = 520, action: 'jump' | 'pounce' = 'jump') {
    this.state.perchedEl = null
    this.state.grounded = false
    this.state.vx = vx
    this.state.vy = -jumpSpeed
    this.state.action = action
    this.applySquash(0.84, 1.22)
    this.state.earLeftVel -= 6
    this.state.earRightVel -= 6

    if (this.state.inWater) {
      const shoreY = getSceneWaterShoreY(this.state.x)
      emitPetWaterRipple(this.state.x, Math.max(shoreY, this.state.y - 4), 1.05)
      emitPetWaterSplash(this.state.x, Math.max(shoreY, this.state.y - 4), 5, 0.9)
    } else {
      this.spawnLandingDust(3)
    }
  }

  /**
   * 归位至右下角水岸安全位置
   */
  public resetToHomeCorner() {
    const w = window.innerWidth
    const h = window.innerHeight
    this.state.perchedEl = null
    this.state.x = Math.max(SIDE_MARGIN + 20, w - 120)
    this.state.y = h - FLOOR_MARGIN
    this.state.vx = 0
    this.state.vy = 0
    this.state.facing = -1
    this.state.grounded = true
    this.state.action = 'idle'
    this.applySquash(1.16, 0.86)
  }

  /**
   * 更新鼠标目标视线
   */
  public setLookTarget(mouseX: number, mouseY: number, active: boolean) {
    if (!active) {
      this.state.targetLookX = 0
      this.state.targetLookY = 0
      this.state.targetScreenLookX = 0
      this.state.targetScreenLookY = 0
      return
    }
    const headX = this.state.x
    const headY = this.state.y - 52
    const dx = mouseX - headX
    const dy = mouseY - headY
    const dist = Math.hypot(dx, dy)
    const moveDist = Math.hypot(mouseX - this.state.lastCursorX, mouseY - this.state.lastCursorY)
    this.state.lastCursorX = mouseX
    this.state.lastCursorY = mouseY
    if (dist > 175 || moveDist > 26) {
      this.state.cursorNearTimer = 0
    }
    if (dist < 420) {
      const localDx = dx * this.state.facing
      this.state.targetLookX = Math.max(-1, Math.min(1, localDx / 180))
      this.state.targetLookY = Math.max(-1, Math.min(1, dy / 180))
      this.state.targetScreenLookX = Math.max(-1, Math.min(1, dx / 220))
      this.state.targetScreenLookY = Math.max(-1, Math.min(1, dy / 220))
    } else {
      this.state.targetLookX = 0
      this.state.targetLookY = 0
      this.state.targetScreenLookX = 0
      this.state.targetScreenLookY = 0
    }
  }

  /**
   * 轻量节流扫描当前视口内可栖息的 DOM 卡片顶边
   */
  public scanPlatforms(force = false): PetPlatform[] {
    const now = performance.now()
    if (!force && now - this.lastPlatformScan < 350) {
      return this.cachedPlatforms
    }
    this.lastPlatformScan = now
    const list: PetPlatform[] = []
    if (typeof document === 'undefined') return list

    const w = window.innerWidth
    const h = window.innerHeight
    const nodes = document.querySelectorAll<HTMLElement>(PLATFORM_SELECTORS)
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i]
      const rect = el.getBoundingClientRect()
      // 仅收集完全在安全高度内、宽度足够的卡片顶边
      if (
        rect.width >= 140 &&
        rect.height >= 40 &&
        rect.top >= 110 &&
        rect.top <= h - 90 &&
        rect.right > 60 &&
        rect.left < w - 60
      ) {
        list.push({
          el,
          left: rect.left + 28,
          right: rect.right - 28,
          top: rect.top,
        })
      }
    }
    this.cachedPlatforms = list
    return list
  }

  /**
   * 获取附近可跳上的卡片平台（供自主 AI 选择跃上栖息）
   */
  public findNearbyPerchPlatform(maxHorizDist = 220, maxHeightAbove = 190): PetPlatform | null {
    const platforms = this.scanPlatforms(false)
    let best: PetPlatform | null = null
    let bestScore = Infinity
    for (const p of platforms) {
      const clampedX = Math.max(p.left, Math.min(p.right, this.state.x))
      const dx = Math.abs(clampedX - this.state.x)
      const dy = this.state.y - p.top // 正值表示平台在桌宠上方
      if (dx <= maxHorizDist && dy >= 24 && dy <= maxHeightAbove) {
        const score = dx + dy * 0.8
        if (score < bestScore) {
          bestScore = score
          best = p
        }
      }
    }
    return best
  }

  /**
   * 每帧物理推进（dt 单位：秒）
   */
  public step(rawDt: number, petMood: string) {
    const dt = Math.min(0.045, Math.max(0.001, rawDt))
    const s = this.state
    const w = window.innerWidth
    const h = window.innerHeight
    const floorY = h - FLOOR_MARGIN

    s.time += dt
    s.stepRippleCooldown = Math.max(0, s.stepRippleCooldown - dt)
    s.bubbleCooldown = Math.max(0, s.bubbleCooldown - dt)
    this.coinBumpCooldown = Math.max(0, this.coinBumpCooldown - dt)
    this.hangingCoinTouchCooldown = Math.max(0, this.hangingCoinTouchCooldown - dt)
    this.prevY = s.y
    this.prevVy = s.vy

    // 1. 感知水景环境
    const env = getSceneEnvironment()
    const shoreY = getSceneWaterShoreY(s.x)
    const isDeepUnderwater = env.active && env.underwaterProgress >= 0.36 && s.y > shoreY + 14
    const isTouchingWater = env.active && s.y >= shoreY - 4

    s.wasInWater = s.inWater
    s.wasUnderwater = s.underwater
    s.inWater = isTouchingWater
    s.underwater = isDeepUnderwater

    // 刚从深水浮出回到水面：立刻甩干毛发！
    if (s.wasUnderwater && !s.underwater && s.action !== 'drag') {
      this.triggerShake(0.68)
    }

    // 抖毛计时与零星水珠
    if (s.action === 'shake') {
      s.shakeTimer = Math.max(0, s.shakeTimer - dt)
      if (Math.random() < dt * 9) {
        this.spawnParticle('droplet', (Math.random() - 0.5) * 32, -46)
      }
      if (s.shakeTimer <= 0) {
        s.action = 'idle'
      }
    }

    // 鼠标在桌宠近旁静置计时（供 AI 触发歪头好奇对视）
    const cursorDist = Math.hypot(s.lastCursorX - s.x, s.lastCursorY - (s.y - 52))
    if (cursorDist > 36 && cursorDist < 165 && s.action !== 'drag') {
      s.cursorNearTimer = Math.min(5, s.cursorNearTimer + dt)
    } else if (cursorDist >= 165) {
      s.cursorNearTimer = Math.max(0, s.cursorNearTimer - dt * 2)
    }

    // 阵风自然衰减 + 跟随环境微风
    const ambientWind = env.active ? (env.windFlow - 1.0) * 0.35 : 0
    s.windPush += (ambientWind - s.windPush) * Math.min(1, dt * 3.5)

    // 2. 栖息在 DOM 卡片上的同步维护
    if (s.perchedEl && s.action !== 'drag') {
      const rect = s.perchedEl.getBoundingClientRect()
      const stillValid =
        rect.width >= 100 &&
        rect.top >= 88 &&
        rect.top <= floorY - 12 &&
        !s.underwater
      if (stillValid) {
        s.y = rect.top
        const relMin = Math.max(26, SIDE_MARGIN - rect.left)
        const relMax = Math.min(rect.width - 26, w - SIDE_MARGIN - rect.left)
        if (s.action === 'walk' && Math.abs(s.vx) > 2) {
          s.perchedOffsetX += s.vx * dt
          s.walkCycle += dt * (5.5 + Math.abs(s.vx) * 0.045)
          if (s.perchedOffsetX <= relMin) {
            s.perchedOffsetX = relMin
            s.vx = 0
            s.action = 'perch'
          } else if (s.perchedOffsetX >= relMax) {
            s.perchedOffsetX = relMax
            s.vx = 0
            s.action = 'perch'
          }
        }
        const clampedRel = Math.max(relMin, Math.min(relMax, s.perchedOffsetX))
        s.perchedOffsetX = clampedRel
        s.x = rect.left + clampedRel
        s.vy = 0
        s.grounded = true
      } else {
        // 卡片滑出视口或被水淹没：自然脱离下落/入水
        s.perchedEl = null
        s.grounded = false
        s.action = s.underwater ? 'swim' : 'fall'
      }
    }

    // 3. 介质与空间运动积分
    if (s.action === 'drag') {
      // 拖拽中不施加重力，仅做轻柔钟摆阻尼并限制最大摆幅防止倒翻
      const swingTarget = 0
      const k = 42
      const c = 6.2
      s.bodyTiltVel += ((swingTarget - s.bodyTilt) * k - s.bodyTiltVel * c) * dt
      s.bodyTilt = Math.max(-0.55, Math.min(0.55, s.bodyTilt + s.bodyTiltVel * dt))
    } else if (s.underwater) {
      // === 水下浮力潜泳介质 ===
      s.perchedEl = null
      s.grounded = false
      if (s.action === 'fall' || s.action === 'jump' || s.action === 'walk' || s.action === 'trot') {
        s.action = 'swim'
      }

      // 刚落入深水瞬间：入水阻力缓冲 + 水泡
      if (!s.wasInWater) {
        s.vy *= 0.35
        emitPetWaterRipple(s.x, shoreY, 1.35)
        emitPetWaterSplash(s.x, shoreY, 8, 1.2)
        emitPetWaterBubble(s.x, s.y - 24, 4)
      }

      // 流体阻力与微弱浮力起伏
      const drag = Math.pow(0.08, dt)
      s.vx *= drag
      s.vy = s.vy * drag + (WATER_GRAVITY * 0.15 + Math.sin(s.time * 2.2) * 18) * dt

      s.x += s.vx * dt
      s.y += s.vy * dt

      // 水面顶界与池底底界约束（保持头顶完全没于水线之下，池底留出划水余量）
      const topLimit = Math.min(floorY - 12, Math.max(108, shoreY + 58))
      const bottomLimit = floorY - 6
      if (s.y < topLimit) {
        s.y = topLimit
        if (s.vy < 0) s.vy *= -0.2
      }
      if (s.y > bottomLimit) {
        s.y = bottomLimit
        if (s.vy > 0) s.vy = 0
        s.grounded = true
      }

      // 潜泳周期与水下吐泡（悬停轻踩水，加速追鱼时划水频率加快）
      const speed = Math.hypot(s.vx, s.vy)
      s.swimCycle += dt * (2.8 + Math.min(5.2, speed * 0.032))
      if (s.bubbleCooldown <= 0) {
        emitPetWaterBubble(s.x + s.facing * 16, s.y - 40, 1)
        s.bubbleCooldown = 1.4 + Math.random() * 1.8
      }
    } else if (!s.perchedEl) {
      // === 空气 / 浅水池岸介质 ===
      if (!s.grounded) {
        s.vy += GRAVITY * dt
      }

      s.x += s.vx * dt
      s.y += s.vy * dt

      // 入水瞬间溅起真实水花与涟漪（仅在高空落下穿过水面线时触发）
      if (env.active && this.prevY < shoreY && s.y >= shoreY && s.vy > 110) {
        const impactStrength = Math.min(1.8, s.vy / 380)
        emitPetWaterRipple(s.x, shoreY, impactStrength)
        emitPetWaterSplash(s.x, shoreY, Math.round(5 + impactStrength * 5), impactStrength)
        s.vy *= 0.72 // 水面轻微缓冲
      }

      // 检测是否可栖息在 DOM 卡片顶边（仅下落时）
      if (s.vy > 0 && (s.action === 'fall' || s.action === 'jump' || s.action === 'pounce')) {
        const platforms = this.scanPlatforms(false)
        for (const p of platforms) {
          if (
            s.x >= p.left &&
            s.x <= p.right &&
            this.prevY <= p.top + 10 &&
            s.y >= p.top
          ) {
            s.y = p.top
            s.vy = 0
            s.vx *= 0.25
            s.grounded = true
            s.perchedEl = p.el
            s.perchedOffsetX = s.x - (p.left - 28)
            s.action = 'perch'
            this.applySquash(1.18, 0.84)
            this.spawnLandingDust(4)
            break
          }
        }
      }

      // 落地碰撞与弹性回弹
      if (!s.perchedEl && s.y >= floorY) {
        s.y = floorY
        if (s.vy > 190) {
          const bounceStrength = Math.min(1.6, s.vy / 460)
          s.vy = -s.vy * 0.28
          s.vx *= 0.62
          this.applySquash(1 + 0.22 * bounceStrength, 1 - 0.18 * bounceStrength)
          if (s.inWater) {
            emitPetWaterRipple(s.x, Math.max(shoreY, s.y - 6), bounceStrength)
            emitPetWaterSplash(s.x, Math.max(shoreY, s.y - 6), 5, bounceStrength * 0.8)
          } else {
            this.spawnLandingDust(5)
          }
        } else {
          if (!s.grounded) {
            this.applySquash(1.15, 0.86)
            if (s.inWater) {
              emitPetWaterRipple(s.x, Math.max(shoreY, s.y - 4), 0.75)
            } else {
              this.spawnLandingDust(3)
            }
          }
          s.vy = 0
          s.grounded = true
          if (s.action === 'fall' || s.action === 'jump' || s.action === 'pounce') {
            s.vx *= 0.3
            s.action = 'idle'
          }
        }
      }

      // 地面水平摩擦（非主动行走时自然停步）
      if (s.grounded && s.action !== 'walk' && s.action !== 'trot' && s.action !== 'chase') {
        s.vx *= Math.pow(0.002, dt)
        if (Math.abs(s.vx) < 2) s.vx = 0
      }

      // 步态周期与浅水踏步涟漪
      if (s.grounded && Math.abs(s.vx) > 8) {
        const strideRate = Math.min(14, 5.5 + Math.abs(s.vx) * 0.045)
        s.walkCycle += dt * strideRate
        if (s.inWater && s.stepRippleCooldown <= 0) {
          emitPetWaterRipple(s.x, Math.max(shoreY + 4, s.y - 4), 0.55)
          if (Math.random() < 0.35) {
            emitPetWaterSplash(s.x, Math.max(shoreY + 4, s.y - 4), 2, 0.45)
          }
          s.stepRippleCooldown = 0.42
        }
      }
    }

    // 4. 左右视口壁弹性反弹
    if (s.action !== 'drag') {
      if (s.x < SIDE_MARGIN) {
        s.x = SIDE_MARGIN
        if (s.vx < 0) {
          s.vx = -s.vx * 0.5
          s.facing = 1
        }
      } else if (s.x > w - SIDE_MARGIN) {
        s.x = w - SIDE_MARGIN
        if (s.vx > 0) {
          s.vx = -s.vx * 0.5
          s.facing = -1
        }
      }
    }

    // 4.5. 转向轻弹挤压（转身瞬间增加动画手感）
    if (s.facing !== this.prevFacing) {
      if (s.grounded && s.action !== 'drag') {
        this.applySquash(0.88, 1.08)
        if (!s.inWater && Math.abs(s.vx) > 25) {
          this.spawnLandingDust(2)
        }
      }
      this.prevFacing = s.facing
    }

    // 4.6. 近距触碰落水铜钱物理联动（如访客拖拽松手丢到铜钱旁或路过碰触，自然拨动铜钱泛起金芒）
    if (env.fallingCoin && s.action !== 'drag' && this.coinBumpCooldown <= 0) {
      const coinDx = env.fallingCoin.x - s.x
      const coinDy = env.fallingCoin.y - (s.y - 18)
      if (Math.hypot(coinDx, coinDy) < 34) {
        this.coinBumpCooldown = 1.65
        emitPetDisturbEntity('coin', 0, s.x, s.y - 18)
        this.applySquash(1.16, 0.86)
        this.spawnParticle('sparkle', coinDx * 0.5, -26)
      }
    }

    // 4.7. 拖拽或跃起触碰顶部导航栏铜钱挂坠：轻拨令真实挂坠迎风摇曳并泛起星芒
    if (this.hangingCoinTouchCooldown <= 0 && !isCoinSubmerged()) {
      const hangCoin = getCoinPosition()
      if (hangCoin.active) {
        const dx = hangCoin.x - s.x
        const dy = hangCoin.y - (s.y - 54)
        if (Math.hypot(dx, dy) < 58) {
          this.hangingCoinTouchCooldown = 1.8
          const dir = dx === 0 ? s.facing : Math.sign(dx)
          triggerWindGust(1.15, dir)
          this.spawnParticle('sparkle', dx * 0.6, -58)
          this.showMicroThought('叮当！', 1.5)
        }
      }
    }

    // 5. 更新次级弹簧物理（形变、倾角、双耳、颈铃、6 节大尾巴）
    this.stepSecondarySprings(dt, petMood)

    // 6. 更新自然眨眼与视线平滑插值
    this.stepEyesAndBlink(dt)

    // 7. 更新微粒子与非侵入微情绪短语
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const p = s.particles[i]
      p.age += dt
      if (p.kind === 'droplet') {
        p.x += p.vx * dt
        p.vy += 460 * dt
        p.y += p.vy * dt
      } else if (p.kind === 'dust' || p.kind === 'poof') {
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vx *= Math.pow(0.06, dt)
        p.vy *= Math.pow(0.12, dt)
      } else if (p.kind === 'stardust') {
        p.x += p.vx * dt + Math.sin(p.age * 5) * 4 * dt
        p.y += p.vy * dt
        p.vy *= Math.pow(0.75, dt)
      } else {
        p.x += p.vx * dt + Math.sin(p.age * 4) * 8 * dt
        p.y += p.vy * dt
        p.vy *= Math.pow(0.55, dt)
      }
      if (p.age >= p.life) {
        s.particles.splice(i, 1)
      }
    }

    if (s.microThought) {
      s.microThought.age += dt
      if (s.microThought.age >= s.microThought.life) {
        s.microThought = null
      }
    }

    // 8. 同步当前存在状态至场景桥接层
    updatePetScenePresence({
      active: true,
      x: s.x,
      y: s.y,
      vx: s.vx,
      vy: s.vy,
      inWater: s.inWater,
    })
  }

  private stepSecondarySprings(dt: number, petMood: string) {
    const s = this.state

    // A. Squash & Stretch 弹簧回归 (1, 1)
    const sqK = 190
    const sqC = 14
    s.scaleVelX += ((1 - s.scaleX) * sqK - s.scaleVelX * sqC) * dt
    s.scaleVelY += ((1 - s.scaleY) * sqK - s.scaleVelY * sqC) * dt
    s.scaleX = Math.max(0.72, Math.min(1.32, s.scaleX + s.scaleVelX * dt))
    s.scaleY = Math.max(0.72, Math.min(1.32, s.scaleY + s.scaleVelY * dt))

    // B. 身体倾角（非拖拽时根据速度/潜泳/思考自然倾斜）
    if (s.action !== 'drag') {
      let targetTilt = 0
      if (s.underwater) {
        targetTilt = Math.max(-0.26, Math.min(0.26, (s.vy / 260) * s.facing))
      } else if (s.action === 'walk' || s.action === 'trot' || s.action === 'chase') {
        targetTilt = Math.min(0.14, Math.abs(s.vx) / 1400) * s.facing
      } else if (s.action === 'jump' || s.action === 'pounce') {
        targetTilt = Math.max(-0.22, Math.min(0.22, (s.vy / 1500) * s.facing))
      }
      s.bodyTiltVel += ((targetTilt - s.bodyTilt) * 80 - s.bodyTiltVel * 10) * dt
      s.bodyTilt += s.bodyTiltVel * dt
    }

    // B2. 3D 空间平滑转向（行进时偏 3/4 侧面凸显修长身姿，端坐/栖息/拖拽时微微转向镜头与访客对视）
    let targetYaw = s.facing * (Math.PI * 0.44)
    if (s.action === 'drag') {
      targetYaw = s.facing * 0.22
    } else if (s.action === 'sit' || s.action === 'perch') {
      targetYaw = s.facing * 0.56
    } else if (s.action === 'nap') {
      targetYaw = s.facing * 0.65
    } else if (s.action === 'idle') {
      targetYaw = s.facing * 0.78
    } else if (s.action === 'walk' || s.action === 'trot' || s.action === 'chase' || s.action === 'swim') {
      targetYaw = s.facing * (Math.PI * 0.46)
    }
    const yawK = 72
    const yawC = 13.5
    s.yaw3DVel += ((targetYaw - s.yaw3D) * yawK - s.yaw3DVel * yawC) * dt
    s.yaw3D += s.yaw3DVel * dt

    // C. 双耳惯性弹簧（响应垂直加速度、阵风、随机抖耳与心情）
    const verticalAcc = (s.vy - this.prevVy) / dt
    const earAccelPush = Math.max(-0.35, Math.min(0.35, verticalAcc * 0.00018))
    const windEar = s.windPush * 0.22 * s.facing
    const moodEarOffset =
      s.action === 'nap'
        ? -0.28
        : s.action === 'drag'
          ? -0.38
          : petMood === 'THINKING'
            ? 0.14
            : 0

    // 偶发可爱抖耳
    if (s.action === 'idle' || s.action === 'sit' || s.action === 'perch') {
      if (Math.random() < dt * 0.35) {
        s.earLeftVel += (Math.random() > 0.5 ? 1 : -1) * 5.2
      }
      if (Math.random() < dt * 0.3) {
        s.earRightVel += (Math.random() > 0.5 ? 1 : -1) * 5.2
      }
    }

    const earK = 140
    const earC = 11
    const targetL = moodEarOffset + earAccelPush + windEar
    const targetR = -moodEarOffset * 0.6 + earAccelPush + windEar
    s.earLeftVel += ((targetL - s.earLeftAngle) * earK - s.earLeftVel * earC) * dt
    s.earRightVel += ((targetR - s.earRightAngle) * earK - s.earRightVel * earC) * dt
    s.earLeftAngle = Math.max(-0.55, Math.min(0.55, s.earLeftAngle + s.earLeftVel * dt))
    s.earRightAngle = Math.max(-0.55, Math.min(0.55, s.earRightAngle + s.earRightVel * dt))

    // D. 颈间小金铃钟摆弹簧
    const bellTarget = -s.vx * 0.0014 * s.facing + s.windPush * 0.25 * s.facing
    s.bellVel += ((bellTarget - s.bellAngle) * 110 - s.bellVel * 7.5) * dt
    s.bellAngle = Math.max(-0.7, Math.min(0.7, s.bellAngle + s.bellVel * dt))

    // E. 6 节弹簧物理链大尾巴
    const wagFreq =
      petMood === 'HAPPY' || petMood === 'ENERGETIC'
        ? 9.5
        : s.action === 'chase' || s.action === 'trot'
          ? 7.5
          : s.underwater
            ? 4.2
            : s.action === 'nap'
              ? 1.2
              : 2.6
    const wagAmp =
      petMood === 'HAPPY' || petMood === 'ENERGETIC'
        ? 0.28
        : s.action === 'nap'
          ? 0.04
          : s.action === 'drag'
            ? 0.08
            : s.underwater
              ? 0.22
              : 0.14

    const baseLift =
      s.action === 'drag'
        ? -0.65
        : s.action === 'nap'
          ? -0.42
          : s.action === 'perch'
            ? -0.55
            : s.underwater
              ? -0.15
              : 0.22

    for (let i = 0; i < TAIL_SEGMENTS; i++) {
      const phase = s.time * wagFreq - i * 0.55
      const wave = Math.sin(phase) * wagAmp * (0.65 + i * 0.16)
      const windTail = s.windPush * 0.12 * s.facing * (i + 1) * 0.25
      const velDrag = -s.vx * 0.0005 * s.facing
      const targetAngle = (i === 0 ? baseLift : 0.16) + wave + windTail + velDrag

      const stiffness = 95 - i * 8
      const damping = 9.5 - i * 0.5
      s.tailVels[i] += ((targetAngle - s.tailAngles[i]) * stiffness - s.tailVels[i] * damping) * dt
      s.tailAngles[i] = Math.max(-0.95, Math.min(0.95, s.tailAngles[i] + s.tailVels[i] * dt))
    }
  }

  private stepEyesAndBlink(dt: number) {
    const s = this.state
    const lookSpeed = Math.min(1, dt * 8)
    s.lookX += (s.targetLookX - s.lookX) * lookSpeed
    s.lookY += (s.targetLookY - s.lookY) * lookSpeed
    s.screenLookX += (s.targetScreenLookX - s.screenLookX) * lookSpeed
    s.screenLookY += (s.targetScreenLookY - s.screenLookY) * lookSpeed

    s.blinkTimer -= dt
    if (s.blinkTimer <= 0) {
      // 完成一次 160ms 的自然眨眼
      const blinkDuration = 0.16
      const elapsed = -s.blinkTimer
      if (elapsed < blinkDuration) {
        s.blinkProgress = Math.sin((elapsed / blinkDuration) * Math.PI)
      } else {
        s.blinkProgress = 0
        // 偶发双眨眼更灵动
        s.blinkTimer = Math.random() < 0.2 ? 0.14 : 2.6 + Math.random() * 3.4
      }
    } else {
      s.blinkProgress = 0
    }
  }

  /**
   * 视口尺寸变化时将桌宠钳位在可视安全区内
   */
  public clampToViewport() {
    const w = window.innerWidth
    const h = window.innerHeight
    this.state.x = Math.max(SIDE_MARGIN, Math.min(w - SIDE_MARGIN, this.state.x))
    if (this.state.y > h - FLOOR_MARGIN) {
      this.state.y = h - FLOOR_MARGIN
    }
  }
}
