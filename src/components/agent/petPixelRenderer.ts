/**
 * 高精 64×64 昼夜双宠像素 Shimeji 渲染器（精修版 v2）
 *
 * 特点：
 * 1. 基于 64×64 离线烘焙图集（black_cat 玄墨金眸黑猫 / white_fox 青丘月白灵狐），
 *    整数 2× 近邻放大（128×128 CSS px），全程关闭图像插值确保 100% 锐利像素边缘；
 * 2. 动作起始帧重置 + 物理步频同步（walk/trot 与 walkCycle 锁步，彻底消除滑步）；
 * 3. 像素级实时眼动追踪与自然随机眨眼（黑猫招牌大金眸与白狐星眸实时凝视访客鼠标）；
 * 4. 切片波纹浅水倒影 + 浅水踝部波光 + 水下微焦散光斑 + 全套像素微粒子（红心、星芒、水珠、星尘、落地微尘、变身烟雾）。
 */

import {
  FOOT_BASELINE_64,
  PIXEL_ANIM64_META,
  PIXEL_SIZE_64,
  getBakedPixelAtlas64,
  type BakedFrame64,
  type PixelAnim64Name,
  type PixelPetSpecies,
} from './petPixelAtlas64'
import type { PetMicroThought, PetParticle, PetPhysicsState } from './petPhysics'

export const PIXEL_SCALE = 2 // 64 × 2 = 128px，兼具精致细节与轻量屏幕占比
export const PIXEL_DISPLAY_SIZE = PIXEL_SIZE_64 * PIXEL_SCALE
// 脚底基线在第 58 行，距画布底缘 6 行（6 × 2 = 12px）
const FOOT_BOTTOM_PAD = (PIXEL_SIZE_64 - FOOT_BASELINE_64) * PIXEL_SCALE

export interface PixelRenderOptions {
  species: PixelPetSpecies
  mood: string
  isNight: boolean
  isMuted: boolean
  isPetting: boolean
  isHovered: boolean
  suppressMicroThought?: boolean
}

export class PixelPetRenderer {
  private lastAnimName: PixelAnim64Name | null = null
  private animElapsed = 0
  private lastStateTime = 0

  private resolveAnimation(state: PetPhysicsState, opts: PixelRenderOptions): PixelAnim64Name {
    if (state.action === 'drag') return 'drag'
    if (state.action === 'shake') return 'shake'
    if (state.action === 'nap' || (opts.isMuted && !state.underwater)) return 'nap'
    if (state.action === 'swim' || state.underwater) return 'swim'
    if (state.action === 'jump' || state.action === 'pounce' || state.action === 'fall') {
      return state.vy < 40 ? 'jumpUp' : 'jumpDown'
    }
    if (opts.isPetting || (opts.mood === 'HAPPY' && state.grounded && Math.abs(state.vx) < 8)) {
      return 'happy'
    }
    if (state.action === 'stretch') return 'stretch'
    if (state.action === 'lick') return 'lick'
    if (state.action === 'curious') return 'curious'
    if (state.action === 'chase' || state.action === 'trot') return 'trot'
    if (state.action === 'walk') return 'walk'
    if (state.action === 'sit' || state.action === 'perch') return 'sit'
    return 'idle'
  }

  private resolveFrameIndex(
    animName: PixelAnim64Name,
    frameCount: number,
    state: PetPhysicsState,
  ): number {
    if (frameCount <= 1) return 0
    if (animName === 'walk' || animName === 'trot') {
      // 直接锁定物理步态相位，彻底消除地面滑步
      return Math.floor(Math.max(0, state.walkCycle) * 1.18) % frameCount
    }
    if (animName === 'swim') {
      return Math.floor(Math.max(0, state.swimCycle) * 1.25) % frameCount
    }
    const fps = PIXEL_ANIM64_META[animName].fps
    if (animName === 'stretch') {
      // 伸懒腰单次推进至末帧，不中途循环跳跃
      return Math.min(frameCount - 1, Math.floor(this.animElapsed * fps))
    }
    return Math.floor(this.animElapsed * fps) % frameCount
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: PetPhysicsState,
    opts: PixelRenderOptions,
  ) {
    ctx.clearRect(0, 0, width, height)

    const animName = this.resolveAnimation(state, opts)
    const dt = Math.max(0, Math.min(0.1, state.time - this.lastStateTime))
    this.lastStateTime = state.time
    if (animName !== this.lastAnimName) {
      this.lastAnimName = animName
      this.animElapsed = 0
    } else {
      this.animElapsed += dt
    }

    const atlas = getBakedPixelAtlas64(opts.species, opts.isNight)
    const frames = atlas[animName]
    const frameIndex = this.resolveFrameIndex(animName, frames.length, state)
    const frame = frames[frameIndex]
    const isBlinking = state.blinkProgress > 0.48 && Boolean(frame.blinkCanvas)
    const sprite = isBlinking && frame.blinkCanvas ? frame.blinkCanvas : frame.canvas

    const drawW = PIXEL_DISPLAY_SIZE
    const drawH = PIXEL_DISPLAY_SIZE
    const anchorX = Math.round(state.x)
    const anchorY = Math.round(state.y)

    // 1. 浅水切片波纹像素倒影 / 陆地与卡片边缘接触阴影
    if (state.inWater && !state.underwater && !state.perchedEl && state.action !== 'drag') {
      this.drawSlicedWaterReflection(ctx, sprite, anchorX, anchorY, state, opts)
    } else if (!state.underwater) {
      const floorY = state.perchedEl ? anchorY : height - 14
      const heightAbove = Math.max(0, floorY - anchorY)
      const factor = Math.max(0.2, 1 - heightAbove / 280)
      const sw = Math.round((animName === 'nap' ? 76 : animName === 'stretch' ? 74 : 58) * factor)
      const sh = Math.max(4, Math.round(9 * factor))
      ctx.save()
      ctx.fillStyle = opts.isNight
        ? `rgba(2, 6, 23, ${0.44 * factor})`
        : `rgba(15, 23, 42, ${0.15 * factor})`
      ctx.beginPath()
      ctx.ellipse(anchorX, floorY + 1, sw * 0.5, sh * 0.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // 2. 绘制 64×64 高精锐利像素主体 + 实时眼动追踪与自然眨眼
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.translate(anchorX, anchorY)

    if (state.action === 'drag') {
      ctx.translate(0, -drawH * 0.72)
      ctx.rotate(state.bodyTilt * 0.78)
      ctx.translate(0, drawH * 0.72)
    } else if (state.underwater) {
      // 以躯干质心为支点按弹簧平滑倾角俯仰，消除脚底支点摆尾畸变
      const swimPitch = Math.max(-0.24, Math.min(0.24, state.bodyTilt))
      ctx.translate(0, -drawH * 0.42)
      ctx.rotate(swimPitch)
      ctx.translate(0, drawH * 0.42)
    }

    ctx.scale(state.facing * state.scaleX, state.scaleY)

    // 昼夜双宠专属克制轮廓微光（保证夜晚深色水面背景下的主体辨识度）
    if (opts.isNight && !opts.isMuted) {
      if (opts.species === 'white_fox') {
        ctx.shadowColor =
          opts.mood === 'HAPPY' ? 'rgba(253, 224, 71, 0.44)' : 'rgba(56, 189, 248, 0.42)'
        ctx.shadowBlur = 10
      } else {
        ctx.shadowColor = 'rgba(251, 191, 36, 0.36)'
        ctx.shadowBlur = 9
      }
    } else if (opts.isHovered && state.action !== 'drag') {
      ctx.shadowColor =
        opts.species === 'black_cat' ? 'rgba(245, 158, 11, 0.32)' : 'rgba(56, 189, 248, 0.32)'
      ctx.shadowBlur = 8
    }

    const spriteLeft = -drawW * 0.5
    const spriteTop = -drawH + FOOT_BOTTOM_PAD
    ctx.drawImage(sprite, spriteLeft, spriteTop, drawW, drawH)

    // 关闭阴影后叠绘像素级实时眼神追踪（眨眼已直接使用预烘焙零瑕疵眨眼帧）
    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
    if (!isBlinking) {
      this.drawLiveEyesOverlay(ctx, spriteLeft, spriteTop, frame, state, opts)
    }

    // 水下柔和清波光斑点缀，增强浸没水景的真实感
    if (state.underwater) {
      const shimmerShift = Math.round(Math.sin(state.time * 3.8) * 3) * PIXEL_SCALE
      ctx.fillStyle = 'rgba(186, 230, 253, 0.24)'
      ctx.fillRect(spriteLeft + 26 * PIXEL_SCALE + shimmerShift, spriteTop + 34 * PIXEL_SCALE, 6 * PIXEL_SCALE, 2 * PIXEL_SCALE)
      ctx.fillRect(spriteLeft + 34 * PIXEL_SCALE - shimmerShift, spriteTop + 40 * PIXEL_SCALE, 4 * PIXEL_SCALE, 1 * PIXEL_SCALE)
    }

    ctx.restore()

    // 2.5. 浅水涉水踝部像素水波光丝（让脚踝自然没入水波之中）
    if (state.inWater && !state.underwater && !state.perchedEl && state.action !== 'drag') {
      this.drawAnkleWaterFoam(ctx, anchorX, anchorY, state, opts)
    }

    // 3. 绘制像素风互动微粒子
    this.drawPixelParticles(ctx, state.particles)

    // 4. 绘制极简非侵入式悬浮微情绪短语（无正式气泡/菜单时才展示）
    if (state.microThought && !opts.suppressMicroThought) {
      this.drawMicroThought(ctx, width, anchorX, anchorY, state.microThought, opts)
    }
  }

  /**
   * 切片正弦波纹浅水像素倒影（2px 逐条微荡，模拟真实水波折射）
   */
  private drawSlicedWaterReflection(
    ctx: CanvasRenderingContext2D,
    sprite: HTMLCanvasElement,
    anchorX: number,
    anchorY: number,
    state: PetPhysicsState,
    opts: PixelRenderOptions,
  ) {
    const drawW = PIXEL_DISPLAY_SIZE
    const baseAlpha = opts.isNight ? 0.3 : 0.22
    const sliceSrcH = 2 // 源图每片 2px
    const sliceDestH = Math.max(1, Math.round(sliceSrcH * PIXEL_SCALE * 0.44))

    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.translate(anchorX, anchorY + 2)
    ctx.scale(state.facing * state.scaleX, state.scaleY)

    // 从脚底基线（FOOT_BASELINE_64）向上逐片倒置绘制
    let destY = 0
    for (let srcBottom = FOOT_BASELINE_64; srcBottom >= 8; srcBottom -= sliceSrcH) {
      const sy = Math.max(0, srcBottom - sliceSrcH)
      const sh = srcBottom - sy
      const distRatio = destY / 50
      const alpha = Math.max(0, baseAlpha * (1 - distRatio * 0.82))
      if (alpha <= 0.015) break

      const waveOffset = Math.round(
        Math.sin(state.time * 3.6 + destY * 0.28 + state.x * 0.04) * (1.2 + distRatio * 2.4),
      )
      ctx.globalAlpha = alpha
      ctx.save()
      ctx.translate(waveOffset, destY + sliceDestH)
      ctx.scale(1, -1)
      ctx.drawImage(sprite, 0, sy, PIXEL_SIZE_64, sh, -drawW * 0.5, 0, drawW, sliceDestH)
      ctx.restore()
      destY += sliceDestH
    }
    ctx.restore()
  }

  /**
   * 浅水脚踝水线高光波纹（像素风微亮波丝）
   */
  private drawAnkleWaterFoam(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    anchorY: number,
    state: PetPhysicsState,
    opts: PixelRenderOptions,
  ) {
    const drift = Math.round(Math.sin(state.time * 3.2 + state.x * 0.05) * 3)
    const foamColor = opts.isNight
      ? 'rgba(125, 211, 252, 0.34)'
      : 'rgba(255, 255, 255, 0.58)'
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = foamColor
    ctx.fillRect(anchorX - 24 + drift, anchorY - 2, 16, 2)
    ctx.fillRect(anchorX + 6 - drift, anchorY, 18, 2)
    ctx.fillRect(anchorX - 10 + Math.round(drift * 0.5), anchorY + 3, 20, 2)
    ctx.restore()
  }

  /**
   * 实时像素级眼神追踪 + 自然随机眨眼（精确锁定 64×64 像素网格）
   */
  private drawLiveEyesOverlay(
    ctx: CanvasRenderingContext2D,
    spriteLeft: number,
    spriteTop: number,
    frame: BakedFrame64,
    state: PetPhysicsState,
    opts: PixelRenderOptions,
  ) {
    if (frame.expr !== 'normal' && frame.expr !== 'curious') return

    const S = PIXEL_SCALE
    const px = (x: number, y: number, color: string, w = 1, h = 1) => {
      ctx.fillStyle = color
      ctx.fillRect(spriteLeft + Math.round(x) * S, spriteTop + Math.round(y) * S, w * S, h * S)
    }

    const hx = frame.headX
    const hy = frame.headY
    const gx = Math.max(-1, Math.min(1, Math.round(state.lookX * 1.25)))
    const gy = Math.max(-1, Math.min(1, Math.round(state.lookY * 1.05)))
    if (gx === 0 && gy === 0) return

    if (opts.species === 'black_cat') {
      const exL = Math.round(hx - 2)
      const exR = Math.round(hx + 7)
      const eyL = Math.round(hy + (frame.tiltedCurious ? -1 : 0))
      const eyR = Math.round(hy + (frame.tiltedCurious ? 1 : 0))
      const irisMid = opts.isNight ? '#fcce52' : '#f6c044'
      const irisGlow = opts.isNight ? '#feea8c' : '#fee47c'
      const pupilCol = '#090a10'

      // 招牌大圆金眸实时追随访客鼠标：严格约束在 7×7 金环内，保证外圈金色虹膜绝不溢出！
      for (const [cx, cy] of [
        [exL, eyL],
        [exR, eyR],
      ] as const) {
        // 重铺圆润金色虹膜内底（保留外部完美 Sel-Out 与外圈圆弧）
        px(cx - 2, cy - 2, irisMid, 5, 5)
        px(cx - 3, cy - 1, irisMid, 7, 3)
        px(cx - 1, cy + 2, irisGlow, 3, 1)
        // 3×3 圆润大黑瞳按视线偏移 ±1px，四周始终保留金色眼环
        const pcx = cx + gx
        const pcy = cy + gy
        px(pcx - 1, pcy - 1, pupilCol, 3, 3)
        if (gx === 0) {
          px(pcx - 2, pcy, pupilCol, 5, 1)
        }
        if (gy === 0) {
          px(pcx, pcy - 2, pupilCol, 1, 5)
        }
        // 眸中双星亮白高光点（同样约束在瞳孔/虹膜内）
        px(pcx - 1, pcy - 1, '#ffffff', 1, 1)
        px(Math.min(cx + 2, pcx + 1), Math.min(cy + 2, pcy + 1), '#ffffff', 1, 1)
      }
    } else {
      // 白狐星眸内高光与眼底灵青微光追踪
      const exL = Math.round(hx - 1)
      const exR = Math.round(hx + 8)
      const eyL = Math.round(hy + (frame.tiltedCurious ? -1 : 0))
      const eyR = Math.round(hy + (frame.tiltedCurious ? 1 : 0))
      const inkCol = opts.isNight ? '#121828' : '#182030'
      const celadonCol = opts.isNight ? '#7ddaff' : '#66d0fc'

      for (const [cx, cy, wEye] of [
        [exL, eyL, 4],
        [exR, eyR, 3],
      ] as const) {
        const x0 = cx - Math.floor(wEye / 2)
        px(x0, cy - 2, inkCol, wEye, 5)
        const cyanX = Math.max(x0, Math.min(x0 + wEye - 2, x0 + (gx > 0 ? 1 : 0)))
        px(cyanX, cy + 2, celadonCol, Math.min(2, wEye), 1)
        if (gy >= 0) {
          px(Math.min(x0 + wEye - 1, cyanX + 1), cy + 1, celadonCol, 1, 1)
        }
        const hiX = Math.max(x0, Math.min(x0 + wEye - 1, x0 + (gx > 0 ? 1 : 0)))
        const hiY = Math.max(cy - 2, Math.min(cy, cy - 2 + (gy > 0 ? 1 : 0)))
        px(hiX, hiY, '#ffffff', 1, 2)
        px(x0 + wEye - 1, cy + 1, '#ffffff', 1, 1)
      }
    }
  }

  private drawPixelParticles(ctx: CanvasRenderingContext2D, particles: PetParticle[]) {
    for (const p of particles) {
      const progress = p.age / p.life
      const alpha = progress < 0.16 ? progress / 0.16 : Math.max(0, 1 - (progress - 0.16) / 0.84)
      if (alpha <= 0.01) continue

      const px = Math.round(p.x)
      const py = Math.round(p.y - (p.kind === 'dust' || p.kind === 'poof' ? 0 : 16))
      const u = Math.max(2, Math.round(2.4 * p.scale))

      ctx.save()
      ctx.globalAlpha = alpha
      ctx.imageSmoothingEnabled = false

      if (p.kind === 'heart') {
        ctx.fillStyle = p.color
        const rows = ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..']
        for (let r = 0; r < rows.length; r++) {
          for (let c = 0; c < rows[r].length; c++) {
            if (rows[r][c] === 'X') {
              ctx.fillRect(px + (c - 2) * u, py + (r - 2) * u, u, u)
            }
          }
        }
      } else if (p.kind === 'sparkle') {
        ctx.fillStyle = p.color
        ctx.fillRect(px - u * 0.5, py - u * 2.5, u, u * 5)
        ctx.fillRect(px - u * 2.5, py - u * 0.5, u * 5, u)
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(px - u * 0.5, py - u * 0.5, u, u)
      } else if (p.kind === 'droplet') {
        ctx.fillStyle = p.color
        ctx.fillRect(px - u * 0.5, py - u * 1.5, u, u)
        ctx.fillRect(px - u * 1.5, py - u * 0.5, u * 3, u * 2)
        ctx.fillRect(px - u * 0.5, py + u * 1.5, u, u)
        ctx.fillStyle = '#E0F2FE'
        ctx.fillRect(px - u * 0.5, py - u * 0.5, u, u)
      } else if (p.kind === 'stardust') {
        const twinkle = Math.sin(p.age * 16) > 0 ? 1 : 0.55
        ctx.globalAlpha = alpha * twinkle
        ctx.fillStyle = p.color
        ctx.fillRect(px - u, py, u * 3, u)
        ctx.fillRect(px, py - u, u, u * 3)
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(px, py, u, u)
      } else if (p.kind === 'dust') {
        // 像素微尘小方团（随时间收缩消散）
        const sz = progress > 0.55 ? u : u * 2
        ctx.fillStyle = p.color
        ctx.fillRect(px - Math.round(sz * 0.5), py - Math.round(sz * 0.5), sz, sz)
      } else if (p.kind === 'poof') {
        // 复古像素变身烟团（十字蓬松像素云）
        const sz = progress > 0.65 ? u : u * 2
        ctx.fillStyle = p.color
        ctx.fillRect(px - sz, py - Math.round(sz * 0.5), sz * 2, sz)
        ctx.fillRect(px - Math.round(sz * 0.5), py - sz, sz, sz * 2)
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(px - Math.round(sz * 0.5), py - Math.round(sz * 0.5), sz, sz)
      } else {
        ctx.font = '700 13px monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = p.color
        ctx.fillText(p.text || (p.kind === 'zzz' ? 'z' : '?'), px, py)
      }

      ctx.restore()
    }
  }

  private drawMicroThought(
    ctx: CanvasRenderingContext2D,
    viewportW: number,
    anchorX: number,
    anchorY: number,
    thought: PetMicroThought,
    opts: PixelRenderOptions,
  ) {
    const progress = thought.age / thought.life
    const alpha =
      progress < 0.14
        ? progress / 0.14
        : progress > 0.78
          ? Math.max(0, (1 - progress) / 0.22)
          : 1
    if (alpha <= 0.02) return

    const floatOffset = Math.min(10, thought.age * 7)
    const isGoodEgg = thought.text === 'GOOD'

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = isGoodEgg ? '800 12px monospace' : '600 11px system-ui, -apple-system, sans-serif'
    const textW = Math.ceil(ctx.measureText(thought.text).width)
    const padX = isGoodEgg ? 10 : 8
    const boxW = textW + padX * 2
    const boxH = 22
    const cx = Math.max(boxW * 0.5 + 10, Math.min(viewportW - boxW * 0.5 - 10, anchorX))
    const by = Math.max(18, Math.round(anchorY - 106 - floatOffset))
    const bx = Math.round(cx - boxW * 0.5)

    // 像素风圆角胶囊底板 + 底部小小指向尖角
    const bg = isGoodEgg
      ? '#18181b'
      : opts.isNight
        ? 'rgba(15, 23, 42, 0.9)'
        : 'rgba(255, 255, 255, 0.94)'
    const border = isGoodEgg
      ? '#f59e0b'
      : opts.species === 'black_cat'
        ? opts.isNight
          ? '#fbbf24'
          : '#d97706'
        : '#38bdf8'
    const fg = isGoodEgg ? '#fde047' : opts.isNight ? '#f1f5f9' : '#1e293b'

    ctx.fillStyle = bg
    ctx.strokeStyle = border
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(bx, by, boxW, boxH, 7)
    ctx.fill()
    ctx.stroke()

    // 小小倒三角气泡尾针
    const tailX = Math.max(bx + 8, Math.min(bx + boxW - 8, anchorX))
    ctx.fillStyle = bg
    ctx.beginPath()
    ctx.moveTo(tailX - 4, by + boxH - 1)
    ctx.lineTo(tailX + 4, by + boxH - 1)
    ctx.lineTo(tailX, by + boxH + 4)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = border
    ctx.beginPath()
    ctx.moveTo(tailX - 4, by + boxH)
    ctx.lineTo(tailX, by + boxH + 4)
    ctx.lineTo(tailX + 4, by + boxH)
    ctx.stroke()

    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(thought.text, cx, by + boxH * 0.5 + 0.5)
    ctx.restore()
  }
}
