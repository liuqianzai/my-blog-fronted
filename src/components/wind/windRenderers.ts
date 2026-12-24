import {
  getWaterBaseLevel,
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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function replaceRgbaAlpha(rgba: string, nextAlpha: number): string {
  return rgba.replace(/[\d.]+\)$/, `${clamp(nextAlpha, 0, 1).toFixed(3)})`)
}

// ==========================================
// 1. 自然落花与树叶形态（与晨曦/观象台色盘统一，零 shadowBlur）
// ==========================================

export function drawPetal(
  ctx: CanvasRenderingContext2D,
  size: number,
  isPeach: boolean,
  isBack: boolean
) {
  ctx.beginPath()
  // 带精致微缺口的真实樱/桃花瓣轮廓
  ctx.moveTo(0, -size * 0.92)
  ctx.bezierCurveTo(size * 0.35, -size * 1.15, size * 0.95, -size * 0.55, size * 0.72, size * 0.25)
  ctx.bezierCurveTo(size * 0.52, size * 0.78, size * 0.16, size * 0.98, 0, size)
  ctx.bezierCurveTo(-size * 0.16, size * 0.98, -size * 0.52, size * 0.78, -size * 0.72, size * 0.25)
  ctx.bezierCurveTo(-size * 0.95, -size * 0.55, -size * 0.35, -size * 1.15, 0, -size * 0.92)
  ctx.closePath()

  const grad = ctx.createLinearGradient(0, size, 0, -size)
  if (isPeach) {
    if (isBack) {
      grad.addColorStop(0, '#fff5f5')
      grad.addColorStop(0.52, '#f9c2cb')
      grad.addColorStop(1, '#df8298')
    } else {
      grad.addColorStop(0, '#ffeff1')
      grad.addColorStop(0.52, '#f29eb0')
      grad.addColorStop(1, '#d1657e')
    }
  } else {
    if (isBack) {
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.52, '#fce1ec')
      grad.addColorStop(1, '#e6a3be')
    } else {
      grad.addColorStop(0, '#fffafc')
      grad.addColorStop(0.52, '#f6c4d8')
      grad.addColorStop(1, '#d988ab')
    }
  }
  ctx.fillStyle = grad
  ctx.fill()
}

export function drawLeaf(
  ctx: CanvasRenderingContext2D,
  size: number,
  isGold: boolean,
  isBack: boolean
) {
  ctx.beginPath()
  ctx.moveTo(0, -size * 1.08)
  ctx.quadraticCurveTo(size * 0.76, -size * 0.08, 0, size * 1.05)
  ctx.quadraticCurveTo(-size * 0.76, -size * 0.08, 0, -size * 1.08)
  ctx.closePath()

  const grad = ctx.createLinearGradient(0, -size, 0, size)
  if (isGold) {
    if (isBack) {
      grad.addColorStop(0, '#fef9e0')
      grad.addColorStop(0.52, '#ecc365')
      grad.addColorStop(1, '#b88230')
    } else {
      grad.addColorStop(0, '#fef3c7')
      grad.addColorStop(0.52, '#e3ad45')
      grad.addColorStop(1, '#a96e20')
    }
  } else {
    if (isBack) {
      grad.addColorStop(0, '#e2f2dc')
      grad.addColorStop(0.52, '#86ba78')
      grad.addColorStop(1, '#397554')
    } else {
      grad.addColorStop(0, '#cde8c4')
      grad.addColorStop(0.52, '#629f64')
      grad.addColorStop(1, '#2a5f45')
    }
  }
  ctx.fillStyle = grad
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(0, -size * 0.74)
  ctx.lineTo(0, size * 0.74)
  ctx.strokeStyle = isGold ? 'rgba(146, 84, 18, 0.34)' : 'rgba(26, 74, 52, 0.34)'
  ctx.lineWidth = Math.max(0.6, size * 0.075)
  ctx.stroke()
}

export function drawBambooLeaf(ctx: CanvasRenderingContext2D, size: number, isBack: boolean) {
  const length = size * 2.35
  const width = size * 0.44

  ctx.beginPath()
  ctx.moveTo(0, -length * 0.5)
  ctx.bezierCurveTo(width * 1.28, -length * 0.18, width * 1.02, length * 0.22, 0, length * 0.5)
  ctx.bezierCurveTo(-width * 1.02, length * 0.22, -width * 1.28, -length * 0.18, 0, -length * 0.5)
  ctx.closePath()

  const grad = ctx.createLinearGradient(0, -length * 0.5, 0, length * 0.5)
  if (isBack) {
    grad.addColorStop(0, 'rgba(20, 128, 120, 0.84)')
    grad.addColorStop(0.5, 'rgba(45, 178, 168, 0.74)')
    grad.addColorStop(1, 'rgba(15, 96, 94, 0.88)')
  } else {
    grad.addColorStop(0, 'rgba(11, 74, 66, 0.94)')
    grad.addColorStop(0.45, 'rgba(22, 134, 126, 0.88)')
    grad.addColorStop(1, 'rgba(7, 46, 48, 0.96)')
  }
  ctx.fillStyle = grad
  ctx.fill()

  // 清冷月辉叶缘轮廓线（无 shadowBlur 开销）
  ctx.strokeStyle = isBack ? 'rgba(165, 243, 252, 0.58)' : 'rgba(204, 251, 241, 0.46)'
  ctx.lineWidth = 0.7
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(0, -length * 0.44)
  ctx.lineTo(0, length * 0.44)
  ctx.strokeStyle = 'rgba(204, 251, 241, 0.36)'
  ctx.lineWidth = 0.6
  ctx.stroke()
}

export function drawNightPetal(ctx: CanvasRenderingContext2D, size: number, isBack: boolean) {
  ctx.beginPath()
  ctx.moveTo(0, -size * 1.1)
  ctx.bezierCurveTo(size * 0.86, -size * 0.6, size * 0.76, size * 0.5, 0, size * 1.0)
  ctx.bezierCurveTo(-size * 0.76, size * 0.5, -size * 0.86, -size * 0.6, 0, -size * 1.1)
  ctx.closePath()

  const grad = ctx.createLinearGradient(0, size * 1.0, 0, -size * 1.1)
  if (isBack) {
    grad.addColorStop(0, 'rgba(241, 245, 249, 0.86)')
    grad.addColorStop(0.5, 'rgba(186, 230, 253, 0.76)')
    grad.addColorStop(1, 'rgba(196, 181, 253, 0.78)')
  } else {
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.94)')
    grad.addColorStop(0.5, 'rgba(224, 242, 254, 0.86)')
    grad.addColorStop(1, 'rgba(165, 243, 252, 0.88)')
  }
  ctx.fillStyle = grad
  ctx.fill()

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)'
  ctx.lineWidth = 0.65
  ctx.stroke()
}

export function renderDayItemShape(
  ctx: CanvasRenderingContext2D,
  item: DayNatureItem,
  isBack: boolean
) {
  if (item.kind === 'sakura' || item.kind === 'peach') {
    drawPetal(ctx, item.baseSize, item.kind === 'peach', isBack)
  } else {
    drawLeaf(ctx, item.baseSize, item.kind === 'leaf-gold', isBack)
  }
}

export function renderNightItemShape(
  ctx: CanvasRenderingContext2D,
  item: NightNatureItem,
  isBack: boolean
) {
  if (item.kind === 'bamboo') {
    drawBambooLeaf(ctx, item.baseSize, isBack)
  } else {
    drawNightPetal(ctx, item.baseSize, isBack)
  }
}

// ==========================================
// 2. 通透广阔水体、柔边岸浪与潋滟波光（与昼夜入场色盘统一）
// ==========================================

export function drawWaterSurface(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scrollProgress: number,
  time: number,
  isNight: boolean
) {
  const baseLevel = getWaterBaseLevel(h, scrollProgress)
  const waterHeight = getWaterHeight(h, scrollProgress)
  if (waterHeight <= 0) return

  const underwaterFactor = clamp((scrollProgress - 0.28) / 0.22, 0, 1)

  ctx.save()

  // 1. 有机水湾主水体
  ctx.beginPath()
  const step = 20
  ctx.moveTo(0, getWaterShoreY(0, w, h, scrollProgress, time))
  for (let x = step; x <= w + step; x += step) {
    const cx = Math.min(w, x)
    ctx.lineTo(cx, getWaterShoreY(cx, w, h, scrollProgress, time))
  }
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.closePath()

  const p = scrollProgress
  const grad = ctx.createLinearGradient(0, baseLevel, 0, h)
  if (!isNight) {
    // 晨曦清透天青碧水（低饱和、通透不抢正文阅读）
    grad.addColorStop(0, `rgba(196, 228, 236, ${0.22 + 0.08 * p})`)
    grad.addColorStop(0.28, `rgba(138, 202, 220, ${0.30 + 0.10 * p})`)
    grad.addColorStop(0.66, `rgba(74, 162, 194, ${0.38 + 0.13 * p})`)
    grad.addColorStop(1, `rgba(38, 118, 154, ${0.46 + 0.15 * p})`)
  } else {
    // 深靛观象台寒潭冷蓝
    grad.addColorStop(0, `rgba(14, 22, 48, ${0.08 + 0.08 * p})`)
    grad.addColorStop(0.28, `rgba(14, 34, 66, ${0.20 + 0.10 * p})`)
    grad.addColorStop(0.66, `rgba(14, 88, 118, ${0.26 + 0.12 * p})`)
    grad.addColorStop(1, `rgba(7, 36, 62, ${0.36 + 0.15 * p})`)
  }
  ctx.fillStyle = grad
  ctx.fill()

  // 裁剪在水体内部绘制近岸柔光带与摇曳粼粼碎波
  ctx.save()
  ctx.clip()

  // 1.5 近岸天光柔雾过渡带（使水湾界面温润通透）
  const rimGrad = ctx.createLinearGradient(0, baseLevel - 18, 0, baseLevel + 46)
  if (!isNight) {
    rimGrad.addColorStop(0, `rgba(255, 253, 245, ${0.26 - 0.1 * underwaterFactor})`)
    rimGrad.addColorStop(0.55, `rgba(214, 240, 248, ${0.14 - 0.05 * underwaterFactor})`)
    rimGrad.addColorStop(1, 'rgba(214, 240, 248, 0)')
  } else {
    rimGrad.addColorStop(0, `rgba(165, 243, 252, ${0.14 - 0.05 * underwaterFactor})`)
    rimGrad.addColorStop(0.6, `rgba(56, 189, 248, ${0.06 - 0.02 * underwaterFactor})`)
    rimGrad.addColorStop(1, 'rgba(56, 189, 248, 0)')
  }
  ctx.fillStyle = rimGrad
  ctx.fillRect(0, baseLevel - 28, w, 90)

  // 2. 全域多层透视摇曳弧形水光波带（两头虚化渐隐，彻底告别机械短直线）
  const waveLayers = 6
  const surfaceShimmerFade = 1 - underwaterFactor * 0.68
  for (let layer = 0; layer < waveLayers; layer++) {
    const layerProgress = (layer + 0.5) / waveLayers
    const layerY = baseLevel + 24 + layerProgress * (waterHeight - 44)
    const waveCount = 5 + layer * 2
    const segW = w / waveCount

    for (let s = 0; s < waveCount; s++) {
      const cx = (s + 0.5) * segW + Math.sin(time * 0.72 + s * 1.6 + layer * 1.2) * 24
      const segLen = segW * (0.28 + 0.24 * Math.sin(time * 1.1 + s * 2.1 + layer))
      const cy = layerY + Math.sin(time * 1.35 + s * 1.7 + layer) * 2.4
      const arch = Math.sin(time * 1.6 + s * 2.3 + layer) * 2.2

      const alphaPulse = (0.16 + 0.15 * Math.sin(time * 1.85 + s * 1.3 + layer)) * surfaceShimmerFade
      const baseAlpha = alphaPulse * (0.45 + layerProgress * 0.45)

      const x1 = cx - segLen * 0.5
      const x2 = cx + segLen * 0.5
      const wGrad = ctx.createLinearGradient(x1, cy, x2, cy)
      if (isNight) {
        wGrad.addColorStop(0, 'rgba(165, 243, 252, 0)')
        wGrad.addColorStop(0.5, `rgba(186, 230, 253, ${baseAlpha})`)
        wGrad.addColorStop(1, 'rgba(165, 243, 252, 0)')
      } else {
        wGrad.addColorStop(0, 'rgba(255, 253, 242, 0)')
        wGrad.addColorStop(0.5, `rgba(255, 253, 242, ${baseAlpha * 1.15})`)
        wGrad.addColorStop(1, 'rgba(255, 253, 242, 0)')
      }

      ctx.beginPath()
      ctx.moveTo(x1, cy)
      ctx.quadraticCurveTo(cx, cy + arch, x2, cy)
      ctx.strokeStyle = wGrad
      ctx.lineWidth = 0.75 + layerProgress * 0.8
      ctx.lineCap = 'round'
      ctx.stroke()
    }
  }

  ctx.restore()

  // 3. 曲线水岸高光水线与微浪柔沫
  ctx.beginPath()
  ctx.moveTo(0, getWaterShoreY(0, w, h, scrollProgress, time))
  for (let x = step; x <= w + step; x += step) {
    const cx = Math.min(w, x)
    ctx.lineTo(cx, getWaterShoreY(cx, w, h, scrollProgress, time))
  }
  const shoreAlpha = isNight
    ? 0.55 - 0.2 * underwaterFactor
    : 0.58 - 0.2 * underwaterFactor
  ctx.strokeStyle = isNight
    ? `rgba(125, 211, 252, ${shoreAlpha})`
    : `rgba(74, 162, 194, ${shoreAlpha})`
  ctx.lineWidth = 1.9 - 0.4 * underwaterFactor
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(0, getWaterShoreY(0, w, h, scrollProgress, time))
  for (let x = step; x <= w + step; x += step) {
    const cx = Math.min(w, x)
    ctx.lineTo(cx, getWaterShoreY(cx, w, h, scrollProgress, time))
  }
  ctx.strokeStyle = `rgba(255, 254, 248, ${0.84 - 0.28 * underwaterFactor})`
  ctx.lineWidth = 0.95
  ctx.stroke()

  if (underwaterFactor < 0.85) {
    const subWaveAlpha = 1 - underwaterFactor / 0.85
    ctx.beginPath()
    ctx.moveTo(0, getWaterShoreY(0, w, h, scrollProgress, time) + 7)
    for (let x = step; x <= w + step; x += step) {
      const cx = Math.min(w, x)
      const shoreY = getWaterShoreY(cx, w, h, scrollProgress, time)
      const waveSub = Math.sin(cx * 0.015 + time * 1.5) * 2.2
      ctx.lineTo(cx, shoreY + 7 + waveSub)
    }
    ctx.strokeStyle = isNight
      ? `rgba(165, 243, 252, ${0.34 * subWaveAlpha})`
      : `rgba(255, 253, 244, ${0.55 * subWaveAlpha})`
    ctx.lineWidth = 0.8
    ctx.stroke()
  }

  ctx.restore()
}

// ==========================================
// 3. 水下透射丁达尔天光柱（随滚动潜入水下时显现）
// ==========================================

export function drawUnderwaterGodRays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scrollProgress: number,
  time: number,
  isNight: boolean,
  underwaterProgress: number
) {
  if (underwaterProgress <= 0.04) return

  const baseLevel = getWaterBaseLevel(h, scrollProgress)
  const raySpecs = [
    { xRatio: 0.16, topW: 52, spread: 145, skew: 95, alpha: 0.11, phase: 0.2 },
    { xRatio: 0.36, topW: 68, spread: 185, skew: 120, alpha: 0.13, phase: 1.4 },
    { xRatio: 0.58, topW: 60, spread: 160, skew: 105, alpha: 0.10, phase: 2.7 },
    { xRatio: 0.78, topW: 74, spread: 195, skew: 130, alpha: 0.12, phase: 3.9 },
    { xRatio: 0.92, topW: 46, spread: 125, skew: 80, alpha: 0.09, phase: 5.1 }
  ]

  ctx.save()
  // 裁剪在水面曲线下方，光柱自波浪水面透射而入
  ctx.beginPath()
  const step = 24
  ctx.moveTo(0, getWaterShoreY(0, w, h, scrollProgress, time))
  for (let x = step; x <= w + step; x += step) {
    const cx = Math.min(w, x)
    ctx.lineTo(cx, getWaterShoreY(cx, w, h, scrollProgress, time))
  }
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.clip()

  for (const r of raySpecs) {
    const sway = Math.sin(time * 0.65 + r.phase) * 28
    const pulse = (0.72 + 0.28 * Math.sin(time * 0.9 + r.phase * 1.4)) * underwaterProgress
    const topX = r.xRatio * w + sway * 0.4
    const topY = baseLevel - 16
    const botX = topX + r.skew + sway
    const botY = h + 20

    const grad = ctx.createLinearGradient(topX, topY, botX, botY)
    if (!isNight) {
      grad.addColorStop(0, `rgba(255, 251, 224, ${r.alpha * pulse})`)
      grad.addColorStop(0.45, `rgba(214, 245, 248, ${r.alpha * 0.52 * pulse})`)
      grad.addColorStop(1, 'rgba(214, 245, 248, 0)')
    } else {
      grad.addColorStop(0, `rgba(186, 230, 253, ${r.alpha * 0.92 * pulse})`)
      grad.addColorStop(0.45, `rgba(56, 189, 248, ${r.alpha * 0.42 * pulse})`)
      grad.addColorStop(1, 'rgba(14, 116, 144, 0)')
    }

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(topX - r.topW * 0.5, topY)
    ctx.lineTo(topX + r.topW * 0.5, topY)
    ctx.lineTo(botX + r.spread * 0.5, botY)
    ctx.lineTo(botX - r.spread * 0.5, botY)
    ctx.closePath()
    ctx.fill()
  }

  ctx.restore()
}

// ==========================================
// 4. 升级版日月水中倒影与摇曳碎光波带（告别等距死板横线，零 shadowBlur）
// ==========================================

export function drawSunReflection(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scrollProgress: number,
  time: number
) {
  const sunX = Math.min(w - 60, Math.max(w * 0.88, (w + 1120) / 2 - 20))
  const shoreY = getWaterShoreY(sunX, w, h, scrollProgress, time)
  const sunY = shoreY + 46

  ctx.save()

  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 88)
  glow.addColorStop(0, 'rgba(255, 248, 206, 0.44)')
  glow.addColorStop(0.45, 'rgba(253, 224, 130, 0.16)')
  glow.addColorStop(1, 'rgba(245, 180, 60, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(sunX, sunY, 88, 0, Math.PI * 2)
  ctx.fill()

  ctx.beginPath()
  ctx.ellipse(sunX, sunY, 27, 11, 0, 0, Math.PI * 2)
  const coreGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 27)
  coreGrad.addColorStop(0, 'rgba(255, 255, 246, 0.85)')
  coreGrad.addColorStop(0.55, 'rgba(254, 240, 138, 0.48)')
  coreGrad.addColorStop(1, 'rgba(245, 180, 60, 0)')
  ctx.fillStyle = coreGrad
  ctx.fill()

  // 透视摇曳碎金波带（两头虚化 + 轻弧波动 + 微闪碎金星点）
  const waveRows = 12
  for (let i = 0; i < waveRows; i++) {
    const progress = i / waveRows
    const currentY = sunY - 18 + i * 7.8
    if (currentY > h - 4) continue
    const widthFactor = 0.55 + progress * 1.15
    const waveLen = (32 + 16 * Math.sin(time * 2.1 + i * 1.4)) * widthFactor
    const shiftX = Math.sin(time * 1.6 + i * 1.1) * (4 + progress * 4)
    const arch = Math.cos(time * 2.0 + i) * 1.4
    const alpha = (0.42 + 0.24 * Math.sin(time * 2.4 + i * 1.3)) * (1 - progress * 0.42)

    const x1 = sunX - waveLen * 0.5 + shiftX
    const x2 = sunX + waveLen * 0.5 + shiftX
    const rGrad = ctx.createLinearGradient(x1, currentY, x2, currentY)
    rGrad.addColorStop(0, 'rgba(255, 253, 232, 0)')
    rGrad.addColorStop(0.5, `rgba(255, 253, 232, ${alpha})`)
    rGrad.addColorStop(1, 'rgba(255, 253, 232, 0)')

    ctx.beginPath()
    ctx.moveTo(x1, currentY)
    ctx.quadraticCurveTo(sunX + shiftX, currentY + arch, x2, currentY)
    ctx.strokeStyle = rGrad
    ctx.lineWidth = 1.0 + 0.8 * progress
    ctx.lineCap = 'round'
    ctx.stroke()

    // 偶发跃动碎金水光小星点
    if (i % 3 === 1) {
      const sparkle = Math.pow(0.5 + 0.5 * Math.sin(time * 3.1 + i * 2.2), 3)
      if (sparkle > 0.25) {
        const sx = sunX + shiftX + Math.sin(i * 4.1) * waveLen * 0.28
        ctx.fillStyle = `rgba(255, 255, 245, ${sparkle * 0.85})`
        ctx.beginPath()
        ctx.arc(sx, currentY, 1.4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  ctx.restore()
}

export function drawMoonReflection(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scrollProgress: number,
  time: number
) {
  const moonX = Math.min(w - 60, Math.max(w * 0.88, (w + 1120) / 2 - 20))
  const shoreY = getWaterShoreY(moonX, w, h, scrollProgress, time)
  const moonY = shoreY + 46

  ctx.save()

  const glow = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, 85)
  glow.addColorStop(0, 'rgba(186, 230, 253, 0.4)')
  glow.addColorStop(0.45, 'rgba(56, 189, 248, 0.14)')
  glow.addColorStop(1, 'rgba(14, 116, 144, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(moonX, moonY, 85, 0, Math.PI * 2)
  ctx.fill()

  ctx.beginPath()
  ctx.ellipse(moonX, moonY, 24, 9.5, 0, 0, Math.PI * 2)
  const coreGrad = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, 24)
  coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.88)')
  coreGrad.addColorStop(0.55, 'rgba(224, 242, 254, 0.52)')
  coreGrad.addColorStop(1, 'rgba(56, 189, 248, 0)')
  ctx.fillStyle = coreGrad
  ctx.fill()

  const waveRows = 12
  for (let i = 0; i < waveRows; i++) {
    const progress = i / waveRows
    const currentY = moonY - 18 + i * 7.8
    if (currentY > h - 4) continue
    const widthFactor = 0.55 + progress * 1.1
    const waveLen = (28 + 15 * Math.sin(time * 2.0 + i * 1.5)) * widthFactor
    const shiftX = Math.sin(time * 1.5 + i * 1.1) * (3.6 + progress * 3.6)
    const arch = Math.cos(time * 1.8 + i) * 1.3
    const alpha = (0.45 + 0.25 * Math.sin(time * 2.2 + i * 1.4)) * (1 - progress * 0.42)

    const x1 = moonX - waveLen * 0.5 + shiftX
    const x2 = moonX + waveLen * 0.5 + shiftX
    const rGrad = ctx.createLinearGradient(x1, currentY, x2, currentY)
    rGrad.addColorStop(0, 'rgba(224, 242, 254, 0)')
    rGrad.addColorStop(0.5, `rgba(240, 249, 255, ${alpha})`)
    rGrad.addColorStop(1, 'rgba(224, 242, 254, 0)')

    ctx.beginPath()
    ctx.moveTo(x1, currentY)
    ctx.quadraticCurveTo(moonX + shiftX, currentY + arch, x2, currentY)
    ctx.strokeStyle = rGrad
    ctx.lineWidth = 1.0 + 0.7 * progress
    ctx.lineCap = 'round'
    ctx.stroke()

    if (i % 3 === 1) {
      const sparkle = Math.pow(0.5 + 0.5 * Math.sin(time * 2.8 + i * 2.4), 3)
      if (sparkle > 0.25) {
        const sx = moonX + shiftX + Math.cos(i * 3.7) * waveLen * 0.26
        ctx.fillStyle = `rgba(240, 249, 255, ${sparkle * 0.85})`
        ctx.beginPath()
        ctx.arc(sx, currentY, 1.35, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  ctx.restore()
}

// ==========================================
// 5. 落花/竹叶的水底暗影与 1:1 镜面倒影
// ==========================================

export function renderItemShadowAndReflection(
  ctx: CanvasRenderingContext2D,
  item: DayNatureItem | NightNatureItem,
  isNight: boolean,
  time: number
) {
  if (item.alpha <= 0.01) return

  const cosRoll = Math.cos(item.rollAngle)
  const cosPitch = Math.cos(item.pitchAngle)
  const isBack = cosRoll < 0
  const scaleX = (Math.abs(cosRoll) < 0.08 ? 0.08 : cosRoll) * item.depth
  const scaleY = (Math.abs(cosPitch) < 0.15 ? 0.15 : cosPitch) * item.depth

  const heightProgress = clamp(item.y / Math.max(1, item.waterY), 0, 1)
  const waterSurfaceX = item.x + Math.sin(time * 2.2 + item.x * 0.04) * 2.0
  const isFloating = item.state === 'floating'
  const waterSurfaceY = isFloating ? item.y : item.waterY + (1 - heightProgress) * 10

  // 白天落叶入水后不再有暗影，保持澄澈透明
  const shouldDrawShadow = isNight ? true : !isFloating
  if (shouldDrawShadow) {
    ctx.save()
    const shadowOffsetX = isNight ? 3 : 4
    const shadowOffsetY = isFloating ? 11 : 11 + (1 - heightProgress) * 5
    ctx.translate(waterSurfaceX + shadowOffsetX, waterSurfaceY + shadowOffsetY)
    ctx.rotate(item.rotation)

    const shadowSpread = isFloating ? 1.0 : 1.35 - heightProgress * 0.35
    ctx.scale(item.depth * 0.95 * shadowSpread, item.depth * 0.38 * shadowSpread)

    const shadowBaseAlpha = isNight ? 0.32 : 0.18
    const shadowAlpha = item.alpha * shadowBaseAlpha * (0.4 + 0.6 * heightProgress)

    ctx.beginPath()
    ctx.ellipse(0, 0, item.baseSize * 1.15, item.baseSize * 0.65, 0, 0, Math.PI * 2)
    ctx.fillStyle = isNight ? `rgba(3, 7, 18, ${shadowAlpha})` : `rgba(15, 23, 42, ${shadowAlpha})`
    ctx.fill()
    ctx.restore()
  }

  // 1:1 镜面倒影
  const waveDistort = Math.sin(time * 2.5 + item.x * 0.08) * (isFloating ? 0.6 : 1.2)
  const refY = isFloating ? item.y + 1.2 + waveDistort : waterSurfaceY + waveDistort
  const refAlpha = isFloating ? item.alpha * 0.42 : item.alpha * (0.22 + 0.26 * heightProgress)

  if (refAlpha > 0.01) {
    ctx.save()
    ctx.translate(waterSurfaceX, refY)
    ctx.scale(1, -1)
    ctx.rotate(item.rotation)
    ctx.scale(scaleX, scaleY)
    ctx.globalAlpha *= refAlpha * (0.6 + item.depth * 0.3)

    if (item.kind === 'bamboo' || item.kind === 'night-petal') {
      renderNightItemShape(ctx, item as NightNatureItem, isBack)
    } else {
      renderDayItemShape(ctx, item as DayNatureItem, isBack)
    }

    ctx.restore()
  }
}

// ==========================================
// 6. 升级版池塘底（交织焦散网 + 柔性 S 型双层水草 + 自然石色鹅卵石 + 贝壳残叶）
// ==========================================

export function drawPondBed(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  isNight: boolean,
  pondProgress: number,
  pondPebbles: PondPebble[],
  pondRocks: PondRock[] = []
) {
  if (pondProgress <= 0.01) return

  ctx.save()

  // 1. 塘底温润泥沙沉积层渐变
  const bedHeight = 76
  const bedGrad = ctx.createLinearGradient(0, h - bedHeight, 0, h)
  if (!isNight) {
    bedGrad.addColorStop(0, 'rgba(64, 152, 184, 0)')
    bedGrad.addColorStop(0.35, `rgba(96, 168, 184, ${0.11 * pondProgress})`)
    bedGrad.addColorStop(0.75, `rgba(176, 158, 134, ${0.18 * pondProgress})`)
    bedGrad.addColorStop(1, `rgba(132, 114, 92, ${0.30 * pondProgress})`)
  } else {
    bedGrad.addColorStop(0, 'rgba(7, 36, 62, 0)')
    bedGrad.addColorStop(0.35, `rgba(14, 92, 118, ${0.12 * pondProgress})`)
    bedGrad.addColorStop(0.75, `rgba(14, 24, 46, ${0.24 * pondProgress})`)
    bedGrad.addColorStop(1, `rgba(3, 7, 18, ${0.40 * pondProgress})`)
  }
  ctx.fillStyle = bedGrad
  ctx.fillRect(0, h - bedHeight, w, bedHeight)

  // 2. 双层交织流动焦散光网（Caustics Mesh）
  const causticRows = [
    { yOff: 26, amp: 7, freq: 0.012, speed: 1.15, phase: 0, alpha: 0.12 },
    { yOff: 18, amp: 6, freq: 0.015, speed: -0.95, phase: 2.1, alpha: 0.1 },
    { yOff: 11, amp: 4.5, freq: 0.019, speed: 1.35, phase: 4.0, alpha: 0.085 }
  ]
  for (const row of causticRows) {
    ctx.beginPath()
    const stepX = 18
    for (let x = 0; x <= w + stepX; x += stepX) {
      const y =
        h -
        row.yOff +
        Math.sin(x * row.freq + time * row.speed + row.phase) * row.amp +
        Math.cos(x * row.freq * 1.7 - time * row.speed * 0.7) * (row.amp * 0.45)
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = isNight
      ? `rgba(165, 243, 252, ${row.alpha * pondProgress})`
      : `rgba(255, 250, 210, ${row.alpha * 1.25 * pondProgress})`
    ctx.lineWidth = 1.35
    ctx.stroke()
  }

  // 交织焦散微光斑节点
  const causticSpots = 8
  const segW = w / causticSpots
  for (let c = 0; c < causticSpots; c++) {
    const cx = (c + 0.5) * segW + Math.sin(time * 0.85 + c * 1.7) * 22
    const cy = h - 18 + Math.cos(time * 1.05 + c * 2.1) * 6
    const rx = segW * 0.28
    const ry = 8
    const pulse = (0.06 + 0.05 * Math.sin(time * 1.9 + c * 1.4)) * pondProgress

    const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx)
    if (!isNight) {
      cg.addColorStop(0, `rgba(255, 251, 215, ${pulse * 1.4})`)
      cg.addColorStop(1, 'rgba(255, 251, 215, 0)')
    } else {
      cg.addColorStop(0, `rgba(165, 243, 252, ${pulse * 1.2})`)
      cg.addColorStop(1, 'rgba(165, 243, 252, 0)')
    }
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(1, ry / rx)
    ctx.fillStyle = cg
    ctx.beginPath()
    ctx.arc(0, 0, rx, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 3. 左右高挑、中段错落的复合水生植物群（修长苦草 + 细密羽状金鱼藻，自然围合画面不抢正文中心）
  const weedClumps = [
    { xRatio: 0.04, height: 158, blades: 5, speed: 0.92, phase: 0.1, kind: 'tall' as const },
    { xRatio: 0.11, height: 118, blades: 4, speed: 1.05, phase: 1.3, kind: 'feather' as const },
    { xRatio: 0.21, height: 64, blades: 3, speed: 0.95, phase: 2.1, kind: 'short' as const },
    { xRatio: 0.37, height: 48, blades: 3, speed: 1.1, phase: 3.4, kind: 'short' as const },
    { xRatio: 0.61, height: 50, blades: 3, speed: 1.02, phase: 4.5, kind: 'short' as const },
    { xRatio: 0.78, height: 74, blades: 3, speed: 0.96, phase: 1.8, kind: 'short' as const },
    { xRatio: 0.88, height: 126, blades: 4, speed: 1.08, phase: 2.6, kind: 'feather' as const },
    { xRatio: 0.95, height: 168, blades: 5, speed: 0.88, phase: 3.9, kind: 'tall' as const }
  ]

  for (const clump of weedClumps) {
    const baseX = clump.xRatio * w
    const baseY = h + 4
    const heightScale = w < 768 ? 0.65 : 1.0

    for (let b = 0; b < clump.blades; b++) {
      const bladeH = clump.height * heightScale * (0.68 + (b % 3) * 0.18)
      const bladePhase = clump.phase + b * 0.92
      const ox = (b - (clump.blades - 1) * 0.5) * (clump.kind === 'tall' ? 6.5 : 4.8)
      const wave1 = Math.sin(time * clump.speed + bladePhase) * (10 + bladeH * 0.08)
      const wave2 = Math.sin(time * clump.speed * 1.12 + bladePhase - 1.3) * (15 + bladeH * 0.12)

      const x0 = baseX + ox
      const y0 = baseY
      const c1x = x0 + wave1 * 0.45
      const c1y = y0 - bladeH * 0.36
      const c2x = x0 + wave2 * 0.86
      const c2y = y0 - bladeH * 0.72
      const tipX = x0 + wave2
      const tipY = y0 - bladeH

      const isBackBlade = b % 2 === 0

      if (clump.kind === 'feather' && !isBackBlade) {
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY)
        ctx.strokeStyle = isNight
          ? `rgba(45, 184, 174, ${0.46 * pondProgress})`
          : `rgba(56, 134, 88, ${0.52 * pondProgress})`
        ctx.lineWidth = 1.35
        ctx.stroke()

        const pairs = Math.max(5, Math.floor(bladeH / 16))
        for (let p = 1; p <= pairs; p++) {
          const t = p / (pairs + 1)
          const inv = 1 - t
          const px =
            inv * inv * inv * x0 +
            3 * inv * inv * t * c1x +
            3 * inv * t * t * c2x +
            t * t * t * tipX
          const py =
            inv * inv * inv * y0 +
            3 * inv * inv * t * c1y +
            3 * inv * t * t * c2y +
            t * t * t * tipY
          const leafLen = (7.5 - t * 3.2) * heightScale
          const leafAlpha = (0.42 + t * 0.2) * pondProgress
          ctx.fillStyle = isNight
            ? `rgba(94, 224, 212, ${leafAlpha})`
            : `rgba(116, 188, 122, ${leafAlpha})`

          for (const side of [-1, 1] as const) {
            ctx.save()
            ctx.translate(px, py)
            ctx.rotate(side * (0.68 - t * 0.16) + Math.sin(time * 1.4 + p) * 0.08)
            ctx.beginPath()
            ctx.ellipse(side * leafLen * 0.55, 0, leafLen * 0.65, leafLen * 0.24, 0, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }
        }
      } else {
        const halfBase = (clump.kind === 'tall' ? 3.2 : 2.2) + (b % 2) * 0.7
        ctx.beginPath()
        ctx.moveTo(x0 - halfBase, y0)
        ctx.bezierCurveTo(c1x - halfBase * 0.72, c1y, c2x - halfBase * 0.35, c2y, tipX, tipY)
        ctx.bezierCurveTo(c2x + halfBase * 0.35, c2y, c1x + halfBase * 0.72, c1y, x0 + halfBase, y0)
        ctx.closePath()

        const weedGrad = ctx.createLinearGradient(x0, y0, tipX, tipY)
        if (!isNight) {
          if (isBackBlade) {
            weedGrad.addColorStop(0, `rgba(20, 76, 56, ${0.40 * pondProgress})`)
            weedGrad.addColorStop(1, `rgba(74, 146, 98, ${0.50 * pondProgress})`)
          } else {
            weedGrad.addColorStop(0, `rgba(32, 104, 70, ${0.46 * pondProgress})`)
            weedGrad.addColorStop(0.55, `rgba(82, 162, 104, ${0.54 * pondProgress})`)
            weedGrad.addColorStop(1, `rgba(164, 218, 148, ${0.62 * pondProgress})`)
          }
        } else {
          if (isBackBlade) {
            weedGrad.addColorStop(0, `rgba(10, 68, 74, ${0.36 * pondProgress})`)
            weedGrad.addColorStop(1, `rgba(28, 128, 132, ${0.46 * pondProgress})`)
          } else {
            weedGrad.addColorStop(0, `rgba(14, 98, 102, ${0.42 * pondProgress})`)
            weedGrad.addColorStop(0.6, `rgba(36, 164, 158, ${0.50 * pondProgress})`)
            weedGrad.addColorStop(1, `rgba(125, 228, 218, ${0.56 * pondProgress})`)
          }
        }
        ctx.fillStyle = weedGrad
        ctx.fill()
      }
    }
  }

  // 3.5 错落分布的覆苔池底卧石（压住水草根部，建立地貌层次）
  for (const rock of pondRocks) {
    const rx = rock.xRatio * w
    const ry = h - rock.yOffset
    const rw = rock.width
    const rh = rock.height

    ctx.save()
    ctx.translate(rx, ry)

    ctx.beginPath()
    ctx.ellipse(2, rh * 0.34, rw * 0.62, rh * 0.22, 0, 0, Math.PI * 2)
    ctx.fillStyle = isNight
      ? `rgba(3, 7, 18, ${0.42 * pondProgress})`
      : `rgba(42, 58, 66, ${0.26 * pondProgress})`
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(-rw * 0.54, rh * 0.28)
    ctx.bezierCurveTo(-rw * 0.56, -rh * 0.35, -rw * 0.16, -rh * 0.58, rw * 0.08, -rh * 0.48)
    ctx.bezierCurveTo(rw * 0.38, -rh * 0.36, rw * 0.56, -rh * 0.05, rw * 0.52, rh * 0.28)
    ctx.quadraticCurveTo(0, rh * 0.42, -rw * 0.54, rh * 0.28)
    ctx.closePath()

    const rGrad = ctx.createLinearGradient(-rw * 0.2, -rh * 0.55, rw * 0.3, rh * 0.35)
    if (!isNight) {
      rGrad.addColorStop(0, `rgba(154, 168, 164, ${0.78 * pondProgress})`)
      rGrad.addColorStop(0.55, `rgba(104, 122, 124, ${0.82 * pondProgress})`)
      rGrad.addColorStop(1, `rgba(68, 86, 92, ${0.86 * pondProgress})`)
    } else {
      rGrad.addColorStop(0, `rgba(52, 82, 104, ${0.74 * pondProgress})`)
      rGrad.addColorStop(0.55, `rgba(28, 48, 70, ${0.82 * pondProgress})`)
      rGrad.addColorStop(1, `rgba(12, 24, 42, ${0.88 * pondProgress})`)
    }
    ctx.fillStyle = rGrad
    ctx.fill()

    if (rock.mossRatio > 0.2) {
      ctx.save()
      ctx.clip()
      const mossGrad = ctx.createLinearGradient(0, -rh * 0.58, 0, -rh * 0.02)
      if (!isNight) {
        mossGrad.addColorStop(0, `rgba(116, 174, 108, ${0.72 * pondProgress})`)
        mossGrad.addColorStop(1, `rgba(54, 114, 78, ${0.18 * pondProgress})`)
      } else {
        mossGrad.addColorStop(0, `rgba(45, 168, 158, ${0.56 * pondProgress})`)
        mossGrad.addColorStop(1, `rgba(15, 92, 98, ${0.14 * pondProgress})`)
      }
      ctx.fillStyle = mossGrad
      ctx.beginPath()
      ctx.ellipse(-rw * 0.06, -rh * 0.38, rw * 0.44 * rock.mossRatio, rh * 0.3, -0.1, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    ctx.restore()
  }

  // 4. 自然圆润不规则鹅卵石（多色阶石质 + 软影 + 水光高光）
  for (const pebble of pondPebbles) {
    const px = pebble.xRatio * w
    const py = h - pebble.yOffset
    const rx = pebble.radiusX
    const ry = pebble.radiusY
    const k = pebble.bumpiness

    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(pebble.rotation)

    // 软阴影
    ctx.beginPath()
    ctx.ellipse(1.8, 3.2, rx * 1.06, ry * 0.78, 0, 0, Math.PI * 2)
    ctx.fillStyle = isNight
      ? `rgba(3, 7, 18, ${0.32 * pondProgress})`
      : `rgba(58, 72, 82, ${0.2 * pondProgress})`
    ctx.fill()

    // 自然微不规则卵石轮廓（四段平滑曲线，比纯椭圆更真实）
    ctx.beginPath()
    ctx.moveTo(-rx, 0)
    ctx.bezierCurveTo(-rx, -ry * (1.05 + k), rx * 0.35, -ry * (1.12 - k), rx, -ry * 0.12)
    ctx.bezierCurveTo(rx * 1.04, ry * 0.85, rx * 0.18, ry * (1.08 + k * 0.5), -rx * 0.15, ry * 0.96)
    ctx.bezierCurveTo(-rx * 0.88, ry * 0.9, -rx * 1.02, ry * 0.4, -rx, 0)
    ctx.closePath()

    const pGrad = ctx.createLinearGradient(-rx, -ry, rx, ry)
    if (!isNight) {
      if (pebble.tone === 'warm') {
        pGrad.addColorStop(0, `rgba(216, 198, 174, ${0.65 * pondProgress})`)
        pGrad.addColorStop(1, `rgba(154, 134, 112, ${0.72 * pondProgress})`)
      } else if (pebble.tone === 'slate') {
        pGrad.addColorStop(0, `rgba(176, 192, 200, ${0.62 * pondProgress})`)
        pGrad.addColorStop(1, `rgba(116, 134, 146, ${0.72 * pondProgress})`)
      } else if (pebble.tone === 'moss') {
        pGrad.addColorStop(0, `rgba(166, 192, 168, ${0.62 * pondProgress})`)
        pGrad.addColorStop(1, `rgba(104, 134, 112, ${0.72 * pondProgress})`)
      } else {
        pGrad.addColorStop(0, `rgba(232, 224, 210, ${0.64 * pondProgress})`)
        pGrad.addColorStop(1, `rgba(178, 168, 152, ${0.7 * pondProgress})`)
      }
    } else {
      const baseL = Math.floor(52 + pebble.shade * 36)
      pGrad.addColorStop(0, `rgba(${baseL + 16}, ${baseL + 32}, ${baseL + 48}, ${0.58 * pondProgress})`)
      pGrad.addColorStop(1, `rgba(${baseL - 16}, ${baseL - 4}, ${baseL + 10}, ${0.72 * pondProgress})`)
    }
    ctx.fillStyle = pGrad
    ctx.fill()

    // 顶端柔和湿润高光
    ctx.beginPath()
    ctx.ellipse(-rx * 0.26, -ry * 0.34, rx * 0.42, ry * 0.28, -0.15, 0, Math.PI * 2)
    ctx.fillStyle = isNight
      ? `rgba(224, 242, 254, ${0.22 * pondProgress})`
      : `rgba(255, 253, 244, ${0.38 * pondProgress})`
    ctx.fill()

    ctx.restore()
  }

  // 5. 古雅小贝壳
  const pondShells = [
    { xRatio: 0.22, yOff: 12, size: 7.0, rot: -0.25 },
    { xRatio: 0.63, yOff: 9, size: 8.5, rot: 0.38 },
    { xRatio: 0.88, yOff: 14, size: 6.5, rot: -0.55 }
  ]
  for (const shell of pondShells) {
    const sx = shell.xRatio * w
    const sy = h - shell.yOff
    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(shell.rot)
    ctx.scale(1.0, 0.6)

    ctx.beginPath()
    ctx.moveTo(0, shell.size * 0.5)
    ctx.quadraticCurveTo(-shell.size * 0.9, -shell.size * 0.5, 0, -shell.size * 0.9)
    ctx.quadraticCurveTo(shell.size * 0.9, -shell.size * 0.5, 0, shell.size * 0.5)
    ctx.closePath()

    const shellGrad = ctx.createLinearGradient(0, shell.size * 0.5, 0, -shell.size * 0.9)
    if (!isNight) {
      shellGrad.addColorStop(0, `rgba(254, 243, 199, ${0.75 * pondProgress})`)
      shellGrad.addColorStop(0.6, `rgba(253, 230, 138, ${0.66 * pondProgress})`)
      shellGrad.addColorStop(1, `rgba(252, 210, 214, ${0.58 * pondProgress})`)
    } else {
      shellGrad.addColorStop(0, `rgba(241, 245, 249, ${0.65 * pondProgress})`)
      shellGrad.addColorStop(0.6, `rgba(203, 213, 225, ${0.56 * pondProgress})`)
      shellGrad.addColorStop(1, `rgba(186, 230, 253, ${0.50 * pondProgress})`)
    }
    ctx.fillStyle = shellGrad
    ctx.fill()

    ctx.strokeStyle = isNight
      ? `rgba(148, 163, 184, ${0.38 * pondProgress})`
      : `rgba(196, 128, 42, ${0.34 * pondProgress})`
    ctx.lineWidth = 0.55
    for (const r of [-0.6, -0.2, 0.2, 0.6]) {
      ctx.beginPath()
      ctx.moveTo(0, shell.size * 0.45)
      ctx.lineTo(r * shell.size * 0.8, -shell.size * 0.75)
      ctx.stroke()
    }
    ctx.restore()
  }

  // 6. 石英晶砂微闪
  const sandSpecks = [
    { xRatio: 0.12, yOff: 8, r: 1.2, phase: 0.5 },
    { xRatio: 0.35, yOff: 16, r: 1.0, phase: 1.8 },
    { xRatio: 0.48, yOff: 7, r: 1.4, phase: 3.2 },
    { xRatio: 0.58, yOff: 20, r: 0.9, phase: 2.1 },
    { xRatio: 0.78, yOff: 11, r: 1.3, phase: 4.5 },
    { xRatio: 0.85, yOff: 5, r: 1.1, phase: 0.9 }
  ]
  for (const sp of sandSpecks) {
    const spX = sp.xRatio * w
    const spY = h - sp.yOff
    const twinkle = (0.5 + 0.5 * Math.sin(time * 2.2 + sp.phase)) * pondProgress
    if (twinkle > 0.05) {
      ctx.beginPath()
      ctx.arc(spX, spY, sp.r, 0, Math.PI * 2)
      ctx.fillStyle = isNight
        ? `rgba(224, 242, 254, ${twinkle * 0.75})`
        : `rgba(254, 240, 138, ${twinkle * 0.85})`
      ctx.fill()
    }
  }

  // 7. 池底沉睡残叶
  const sleepingLeaves = [
    { xRatio: 0.18, yOff: 18, rot: 0.35, size: 7.5, type: 'leaf' },
    { xRatio: 0.52, yOff: 14, rot: -0.45, size: 6.8, type: 'petal' },
    { xRatio: 0.84, yOff: 22, rot: 0.82, size: 8.0, type: 'leaf' }
  ]
  for (const sl of sleepingLeaves) {
    ctx.save()
    ctx.translate(sl.xRatio * w, h - sl.yOff)
    ctx.rotate(sl.rot)
    ctx.scale(1.0, 0.45)
    ctx.globalAlpha = 0.28 * pondProgress

    if (!isNight) {
      if (sl.type === 'leaf') drawLeaf(ctx, sl.size, true, true)
      else drawPetal(ctx, sl.size, false, true)
    } else {
      if (sl.type === 'leaf') drawBambooLeaf(ctx, sl.size, true)
      else drawNightPetal(ctx, sl.size, true)
    }
    ctx.restore()
  }

  ctx.restore()
}

// ==========================================
// 7. 平视侧视（Side-View）灵动锦鲤 / 幽潭青鱼
//    单侧鱼眼、顶部背鳍、腹侧胸/腹/臀鳍、水平摆尾透视伸缩，完全匹配水下剖面视角
// ==========================================

export function drawPondFish(
  ctx: CanvasRenderingContext2D,
  fish: PondFish,
  isNight: boolean,
  waterAlpha: number
) {
  if (waterAlpha <= 0.01) return
  ctx.save()
  ctx.translate(fish.x, fish.y)
  ctx.scale(fish.direction, 1)

  // 根据垂直游动趋势施加极轻柔的俯仰角（抬头/低头），不扭曲躯干
  const pitch = clamp(fish.vy * 0.14, -0.22, 0.22)
  ctx.rotate(pitch)

  const s = fish.size
  const ph = fish.swimPhase
  // 真实水平摆尾在侧视图下的透视变化（尾鳍朝向/背离镜头时呈现伸缩与微偏）
  const tailSwing = Math.sin(ph)
  const tailScaleX = 0.72 + Math.cos(ph) * 0.28
  const tailSwayY = tailSwing * s * 0.08
  const finWave = Math.sin(ph - 0.8)

  // 配色表（背亮腹润，贴合上方天光照射）
  const isKohaku = !isNight && fish.colorType === 'kohaku'
  const finPrimary = isNight
    ? `rgba(186, 230, 253, ${0.46 * waterAlpha})`
    : isKohaku
      ? `rgba(255, 245, 238, ${0.56 * waterAlpha})`
      : `rgba(254, 240, 168, ${0.52 * waterAlpha})`
  const finTip = isNight
    ? `rgba(125, 211, 252, ${0.12 * waterAlpha})`
    : isKohaku
      ? `rgba(248, 172, 160, ${0.14 * waterAlpha})`
      : `rgba(245, 178, 62, ${0.12 * waterAlpha})`
  const finRayStroke = isNight
    ? `rgba(224, 242, 254, ${0.26 * waterAlpha})`
    : `rgba(255, 252, 244, ${0.34 * waterAlpha})`

  // 1. 顶部飘逸背鳍（Dorsal Fin，位于躯干后上方）
  ctx.save()
  const dorsalGrad = ctx.createLinearGradient(0, -s * 0.24, -s * 0.35, -s * 0.66)
  dorsalGrad.addColorStop(0, finPrimary)
  dorsalGrad.addColorStop(1, finTip)
  ctx.beginPath()
  ctx.moveTo(s * 0.22, -s * 0.3)
  ctx.bezierCurveTo(
    s * 0.06,
    -s * 0.62,
    -s * 0.28,
    -s * 0.64 + finWave * s * 0.04,
    -s * 0.46,
    -s * 0.4 + finWave * s * 0.06
  )
  ctx.quadraticCurveTo(-s * 0.36, -s * 0.24, -s * 0.26, -s * 0.2)
  ctx.closePath()
  ctx.fillStyle = dorsalGrad
  ctx.fill()
  ctx.restore()

  // 2. 腹侧后方的臀鳍（Anal Fin）与腹鳍（Pelvic Fin）
  ctx.save()
  ctx.fillStyle = finPrimary
  // 臀鳍
  ctx.beginPath()
  ctx.moveTo(-s * 0.22, s * 0.22)
  ctx.quadraticCurveTo(-s * 0.38, s * 0.44 + finWave * s * 0.03, -s * 0.56, s * 0.32 + finWave * s * 0.04)
  ctx.quadraticCurveTo(-s * 0.46, s * 0.16, -s * 0.44, s * 0.14)
  ctx.closePath()
  ctx.fill()
  // 腹鳍
  ctx.beginPath()
  ctx.moveTo(s * 0.1, s * 0.27)
  ctx.quadraticCurveTo(-s * 0.04, s * 0.47, -s * 0.18, s * 0.4 + finWave * s * 0.03)
  ctx.quadraticCurveTo(-s * 0.1, s * 0.26, -s * 0.05, s * 0.25)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // 3. 竖向展开的半透明纱状燕尾鳍（Caudal Fin，水平摆尾透视伸缩）
  ctx.save()
  ctx.translate(-s * 0.78, tailSwayY * 0.35)
  ctx.scale(tailScaleX, 1)

  const tailGrad = ctx.createLinearGradient(0, 0, -s * 0.88, 0)
  tailGrad.addColorStop(0, finPrimary)
  tailGrad.addColorStop(1, finTip)

  ctx.beginPath()
  ctx.moveTo(s * 0.04, -s * 0.07)
  ctx.bezierCurveTo(
    -s * 0.26,
    -s * 0.24,
    -s * 0.58,
    -s * 0.56 + tailSwayY * 0.4,
    -s * 0.84,
    -s * 0.46 + tailSwayY * 0.6
  )
  ctx.bezierCurveTo(
    -s * 0.66,
    -s * 0.16,
    -s * 0.52,
    0,
    -s * 0.66,
    s * 0.16
  )
  ctx.bezierCurveTo(
    -s * 0.58,
    s * 0.56 + tailSwayY * 0.4,
    -s * 0.26,
    s * 0.24,
    s * 0.04,
    s * 0.07
  )
  ctx.closePath()
  ctx.fillStyle = tailGrad
  ctx.fill()

  // 尾鳍柔和放射鳍条微纹
  ctx.strokeStyle = finRayStroke
  ctx.lineWidth = 0.6
  for (const ty of [-0.34, -0.14, 0.14, 0.34]) {
    ctx.beginPath()
    ctx.moveTo(-s * 0.04, 0)
    ctx.quadraticCurveTo(-s * 0.36, ty * s * 0.45, -s * 0.66, ty * s + tailSwayY * 0.35)
    ctx.stroke()
  }
  ctx.restore()

  // 4. 优雅修长的平视侧身鱼体轮廓（圆润鱼吻 + 微拱鱼背 + 收窄尾柄 + 流畅鱼腹）
  ctx.beginPath()
  ctx.moveTo(s * 0.94, s * 0.02)
  // 上唇至拱背至尾柄上缘
  ctx.bezierCurveTo(s * 0.9, -s * 0.18, s * 0.52, -s * 0.36, s * 0.12, -s * 0.33)
  ctx.bezierCurveTo(-s * 0.28, -s * 0.3, -s * 0.56, -s * 0.14, -s * 0.8, -s * 0.07 + tailSwayY * 0.3)
  // 尾柄下缘至圆润鱼腹至下颌
  ctx.lineTo(-s * 0.8, s * 0.07 + tailSwayY * 0.3)
  ctx.bezierCurveTo(-s * 0.54, s * 0.14, -s * 0.22, s * 0.32, s * 0.18, s * 0.3)
  ctx.bezierCurveTo(s * 0.58, s * 0.28, s * 0.88, s * 0.16, s * 0.94, s * 0.02)
  ctx.closePath()

  // 背腹垂直立体受光渐变（上方天光映亮鱼背，下方鱼腹温润柔和）
  const bodyGrad = ctx.createLinearGradient(0, -s * 0.36, 0, s * 0.32)
  if (isNight) {
    if (fish.colorType === 'cyan') {
      bodyGrad.addColorStop(0, `rgba(224, 242, 254, ${0.88 * waterAlpha})`)
      bodyGrad.addColorStop(0.42, `rgba(56, 189, 248, ${0.74 * waterAlpha})`)
      bodyGrad.addColorStop(1, `rgba(14, 92, 124, ${0.62 * waterAlpha})`)
    } else {
      bodyGrad.addColorStop(0, `rgba(240, 249, 255, ${0.88 * waterAlpha})`)
      bodyGrad.addColorStop(0.45, `rgba(125, 211, 252, ${0.72 * waterAlpha})`)
      bodyGrad.addColorStop(1, `rgba(12, 74, 110, ${0.60 * waterAlpha})`)
    }
  } else if (isKohaku) {
    bodyGrad.addColorStop(0, `rgba(255, 253, 249, ${0.94 * waterAlpha})`)
    bodyGrad.addColorStop(0.55, `rgba(252, 240, 232, ${0.88 * waterAlpha})`)
    bodyGrad.addColorStop(1, `rgba(232, 212, 202, ${0.74 * waterAlpha})`)
  } else {
    bodyGrad.addColorStop(0, `rgba(255, 248, 208, ${0.92 * waterAlpha})`)
    bodyGrad.addColorStop(0.45, `rgba(242, 186, 62, ${0.82 * waterAlpha})`)
    bodyGrad.addColorStop(1, `rgba(196, 118, 28, ${0.68 * waterAlpha})`)
  }
  ctx.fillStyle = bodyGrad
  ctx.fill()

  // 裁剪在鱼身内部绘制红白锦鲤的有机绯红花斑与柔光鳞韵
  ctx.save()
  ctx.clip()

  if (isKohaku) {
    // 头部至前背的一块优雅不规则丹顶/肩斑
    ctx.fillStyle = `rgba(222, 72, 52, ${0.86 * waterAlpha})`
    ctx.beginPath()
    ctx.moveTo(s * 0.72, -s * 0.36)
    ctx.bezierCurveTo(s * 0.76, -s * 0.04, s * 0.42, s * 0.06, s * 0.16, -s * 0.02)
    ctx.bezierCurveTo(s * 0.02, -s * 0.08, s * 0.04, -s * 0.38, s * 0.72, -s * 0.36)
    ctx.closePath()
    ctx.fill()

    // 后背延续至身侧的第二块自然流云绯斑
    ctx.beginPath()
    ctx.moveTo(-s * 0.06, -s * 0.36)
    ctx.bezierCurveTo(-s * 0.02, -s * 0.02, -s * 0.34, s * 0.08, -s * 0.56, -s * 0.04)
    ctx.bezierCurveTo(-s * 0.62, -s * 0.14, -s * 0.52, -s * 0.36, -s * 0.06, -s * 0.36)
    ctx.closePath()
    ctx.fill()
  }

  // 鱼背上方一缕细润水光高光带
  ctx.beginPath()
  ctx.moveTo(s * 0.76, -s * 0.13)
  ctx.quadraticCurveTo(s * 0.16, -s * 0.28, -s * 0.58, -s * 0.09)
  ctx.strokeStyle = isNight
    ? `rgba(240, 249, 255, ${0.46 * waterAlpha})`
    : `rgba(255, 254, 248, ${0.58 * waterAlpha})`
  ctx.lineWidth = Math.max(1.0, s * 0.065)
  ctx.lineCap = 'round'
  ctx.stroke()

  // 柔和微弯的侧视鳃盖弧线（Operculum）
  ctx.beginPath()
  ctx.arc(s * 0.42, s * 0.02, s * 0.2, -0.78, 0.82)
  ctx.strokeStyle = isNight
    ? `rgba(14, 74, 108, ${0.42 * waterAlpha})`
    : `rgba(164, 98, 72, ${0.32 * waterAlpha})`
  ctx.lineWidth = Math.max(0.8, s * 0.045)
  ctx.stroke()

  ctx.restore()

  // 5. 近镜头侧的一片半透明划水胸鳍（位于鳃盖后下方，贴合侧面立体感）
  ctx.save()
  ctx.translate(s * 0.36, s * 0.14)
  ctx.rotate(0.28 + Math.sin(ph * 0.95) * 0.22)
  const pecGrad = ctx.createLinearGradient(0, 0, -s * 0.42, s * 0.2)
  pecGrad.addColorStop(0, finPrimary)
  pecGrad.addColorStop(1, finTip)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(-s * 0.14, s * 0.26, -s * 0.42, s * 0.24, -s * 0.44, s * 0.04)
  ctx.bezierCurveTo(-s * 0.32, -s * 0.05, -s * 0.12, -s * 0.04, 0, 0)
  ctx.closePath()
  ctx.fillStyle = pecGrad
  ctx.fill()
  ctx.restore()

  // 6. 单侧一只精致灵动鱼眼（头部前上方）
  const eyeX = s * 0.66
  const eyeY = -s * 0.075
  const eyeR = s * 0.088

  // 浅润眼白/虹膜外圈
  ctx.beginPath()
  ctx.arc(eyeX, eyeY, eyeR * 1.18, 0, Math.PI * 2)
  ctx.fillStyle = isNight
    ? `rgba(186, 230, 253, ${0.52 * waterAlpha})`
    : `rgba(255, 251, 242, ${0.78 * waterAlpha})`
  ctx.fill()

  // 深邃瞳孔
  ctx.beginPath()
  ctx.arc(eyeX + eyeR * 0.12, eyeY, eyeR * 0.78, 0, Math.PI * 2)
  ctx.fillStyle = isNight
    ? `rgba(15, 23, 42, ${0.9 * waterAlpha})`
    : `rgba(24, 34, 48, ${0.9 * waterAlpha})`
  ctx.fill()

  // 晶莹高光点
  ctx.beginPath()
  ctx.arc(eyeX + eyeR * 0.32, eyeY - eyeR * 0.28, eyeR * 0.28, 0, Math.PI * 2)
  ctx.fillStyle = `rgba(255, 255, 255, ${0.92 * waterAlpha})`
  ctx.fill()

  // 7. 白天锦鲤嘴角一缕极细优雅小鲤须
  if (!isNight) {
    ctx.beginPath()
    ctx.moveTo(s * 0.88, s * 0.07)
    ctx.quadraticCurveTo(s * 0.98, s * 0.16, s * 0.91, s * 0.22 + finWave * s * 0.02)
    ctx.strokeStyle = isKohaku
      ? `rgba(235, 195, 180, ${0.62 * waterAlpha})`
      : `rgba(245, 200, 96, ${0.65 * waterAlpha})`
    ctx.lineWidth = Math.max(0.65, s * 0.035)
    ctx.lineCap = 'round'
    ctx.stroke()
  }

  ctx.restore()
}

// ==========================================
// 8. 空气微尘、萤火虫、涟漪水花、气泡与落水古铜钱（零 shadowBlur）
// ==========================================

export function drawSunDusts(ctx: CanvasRenderingContext2D, sunDusts: SunDust[]) {
  for (const d of sunDusts) {
    if (d.alpha <= 0.01) continue
    const pulse = 0.7 + 0.3 * Math.sin(d.pulsePhase)
    const a = d.alpha * pulse * 0.62
    const haloR = d.radius * 2.8

    const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, haloR)
    g.addColorStop(0, `rgba(255, 252, 232, ${a})`)
    g.addColorStop(0.5, `rgba(253, 224, 120, ${a * 0.45})`)
    g.addColorStop(1, 'rgba(253, 224, 120, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(d.x, d.y, haloR, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawNightFireflies(ctx: CanvasRenderingContext2D, fireflies: NightFirefly[]) {
  for (const f of fireflies) {
    if (f.alpha <= 0.01) continue
    const pulse = 0.55 + 0.45 * Math.sin(f.pulsePhase)
    const a = f.alpha * pulse
    const haloR = f.radius * 4.2

    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, haloR)
    if (f.colorTheme === 'cyan') {
      g.addColorStop(0, `rgba(224, 242, 254, ${a})`)
      g.addColorStop(0.38, `rgba(56, 189, 248, ${a * 0.45})`)
      g.addColorStop(1, 'rgba(56, 189, 248, 0)')
    } else if (f.colorTheme === 'gold') {
      g.addColorStop(0, `rgba(255, 253, 232, ${a})`)
      g.addColorStop(0.38, `rgba(250, 204, 21, ${a * 0.45})`)
      g.addColorStop(1, 'rgba(250, 204, 21, 0)')
    } else {
      g.addColorStop(0, `rgba(239, 246, 255, ${a})`)
      g.addColorStop(0.38, `rgba(96, 165, 250, ${a * 0.45})`)
      g.addColorStop(1, 'rgba(96, 165, 250, 0)')
    }

    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(f.x, f.y, haloR, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawRipplesAndSplashes(
  ctx: CanvasRenderingContext2D,
  ripples: WaterRipple[],
  splashes: WaterSplash[]
) {
  for (const r of ripples) {
    if (r.alpha <= 0.01) continue
    ctx.save()

    ctx.beginPath()
    ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.32, 0, 0, Math.PI * 2)

    if (r.mode === 'day') {
      ctx.strokeStyle = `rgba(214, 240, 248, ${r.alpha * 0.65})`
      ctx.lineWidth = 0.75
      ctx.stroke()

      if (r.radius > 6) {
        ctx.beginPath()
        ctx.ellipse(r.x, r.y, r.radius * 0.52, r.radius * 0.52 * 0.32, 0, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(254, 243, 199, ${r.alpha * 0.36})`
        ctx.lineWidth = 0.55
        ctx.stroke()
      }
    } else {
      ctx.strokeStyle = replaceRgbaAlpha(r.color, r.alpha)
      ctx.lineWidth = 0.9
      ctx.stroke()

      if (r.radius > 8) {
        ctx.beginPath()
        ctx.ellipse(r.x, r.y, r.radius * 0.54, r.radius * 0.54 * 0.32, 0, 0, Math.PI * 2)
        ctx.strokeStyle = replaceRgbaAlpha(r.color, r.alpha * 0.5)
        ctx.lineWidth = 0.6
        ctx.stroke()
      }
    }

    ctx.restore()
  }

  for (const sp of splashes) {
    if (sp.alpha <= 0.01) continue
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2)
    ctx.fillStyle = replaceRgbaAlpha(sp.color, sp.alpha)
    ctx.fill()
  }
}

export function drawPondBubbles(
  ctx: CanvasRenderingContext2D,
  h: number,
  isNight: boolean,
  bubbles: PondBubble[],
  alphaFactor = 1.0
) {
  if (alphaFactor <= 0.01) return
  for (const b of bubbles) {
    if (b.y > h || b.alpha <= 0.01) continue
    ctx.save()
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2)
    ctx.strokeStyle = isNight
      ? `rgba(186, 230, 253, ${b.alpha * 0.72 * alphaFactor})`
      : `rgba(255, 255, 255, ${b.alpha * 0.84 * alphaFactor})`
    ctx.lineWidth = 0.75
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(b.x - b.radius * 0.35, b.y - b.radius * 0.35, b.radius * 0.3, 0, Math.PI * 2)
    ctx.fillStyle = isNight
      ? `rgba(255, 255, 255, ${b.alpha * 0.6 * alphaFactor})`
      : `rgba(254, 240, 138, ${b.alpha * 0.68 * alphaFactor})`
    ctx.fill()
    ctx.restore()
  }
}

export function drawFallingCoin(
  ctx: CanvasRenderingContext2D,
  coin: FallingCoin,
  isNight: boolean
) {
  if (coin.alpha <= 0.01) return
  ctx.save()
  ctx.translate(coin.x, coin.y)

  const flattenScaleY = 1.0 - 0.62 * coin.flattenProgress
  ctx.scale(1.0, flattenScaleY)

  const coinR = 12

  // 触碰激起古铜流光金晕
  if (coin.glint > 0.02) {
    const glowR = coinR * (1.8 + coin.glint * 0.9)
    const glintGrad = ctx.createRadialGradient(0, 0, coinR * 0.3, 0, 0, glowR)
    glintGrad.addColorStop(0, `rgba(254, 240, 138, ${0.58 * coin.glint})`)
    glintGrad.addColorStop(0.55, `rgba(251, 191, 36, ${0.24 * coin.glint})`)
    glintGrad.addColorStop(1, 'rgba(251, 191, 36, 0)')
    ctx.beginPath()
    ctx.arc(0, 0, glowR, 0, Math.PI * 2)
    ctx.fillStyle = glintGrad
    ctx.fill()
  }

  // 触底柔和微影
  if (coin.flattenProgress > 0.1) {
    ctx.beginPath()
    ctx.arc(1.5, 3, coinR * 1.05, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(3, 7, 18, ${0.26 * coin.flattenProgress})`
    ctx.fill()
  }

  // 旋转铜钱本体（被桌宠拨弄时在水中灵活翻滚打转）
  ctx.rotate(coin.spinAngle || 0)

  // 上部编织红绳与挂环
  if (coin.flattenProgress < 0.95) {
    const ropeAlpha = 1 - coin.flattenProgress * 0.7
    ctx.save()
    ctx.globalAlpha = ropeAlpha
    ctx.beginPath()
    ctx.arc(0, -coinR - 10, 2.5, 0, Math.PI * 2)
    ctx.fillStyle = '#dc2626'
    ctx.fill()
    ctx.strokeStyle = '#f87171'
    ctx.lineWidth = 0.6
    ctx.stroke()

    ctx.beginPath()
    ctx.rect(-1, -coinR - 8, 2, 8)
    ctx.fillStyle = '#ef4444'
    ctx.fill()
    ctx.restore()
  }

  // 外圈双层金辉
  ctx.beginPath()
  ctx.arc(0, 0, coinR, 0, Math.PI * 2)
  const outerGrad = ctx.createLinearGradient(-coinR, -coinR, coinR, coinR)
  outerGrad.addColorStop(0, '#f59e0b')
  outerGrad.addColorStop(0.5, '#fbbf24')
  outerGrad.addColorStop(1, '#d97706')
  ctx.fillStyle = outerGrad
  ctx.fill()

  // 内盘深色青铜底盘
  ctx.beginPath()
  ctx.arc(0, 0, coinR - 1.2, 0, Math.PI * 2)
  const innerGrad = ctx.createLinearGradient(-coinR, -coinR, coinR, coinR)
  if (isNight) {
    innerGrad.addColorStop(0, '#78350f')
    innerGrad.addColorStop(0.5, '#451a03')
    innerGrad.addColorStop(1, '#1e1b4b')
  } else {
    innerGrad.addColorStop(0, '#92400e')
    innerGrad.addColorStop(0.5, '#78350f')
    innerGrad.addColorStop(1, '#451a03')
  }
  ctx.fillStyle = innerGrad
  ctx.fill()

  // 内方孔与灵动微光
  const sq = 3.2
  ctx.beginPath()
  ctx.rect(-sq, -sq, sq * 2, sq * 2)
  ctx.fillStyle = isNight ? '#0a0a0f' : '#020617'
  ctx.fill()
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)'
  ctx.lineWidth = 0.7
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, 1.0, 0, Math.PI * 2)
  ctx.fillStyle = '#fde047'
  ctx.fill()

  // 四角微雕铭文
  ctx.save()
  ctx.fillStyle = '#fef08a'
  ctx.font = 'bold 5px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('乾', 0, -coinR * 0.58)
  ctx.fillText('坤', 0, coinR * 0.58)
  ctx.fillText('通', -coinR * 0.58, 0)
  ctx.fillText('宝', coinR * 0.58, 0)
  ctx.restore()

  // 下垂小金珠与红流苏
  if (coin.flattenProgress < 0.95) {
    const tasselAlpha = 1 - coin.flattenProgress * 0.75
    ctx.save()
    ctx.globalAlpha = tasselAlpha
    ctx.beginPath()
    ctx.arc(0, coinR + 3.5, 1.8, 0, Math.PI * 2)
    ctx.fillStyle = '#facc15'
    ctx.fill()

    ctx.beginPath()
    ctx.rect(-0.8, coinR + 5.5, 1.6, 6)
    ctx.fillStyle = '#dc2626'
    ctx.fill()
    ctx.restore()
  }

  // 被轻拍瞬间的斜向高光闪耀
  if (coin.glint > 0.15) {
    ctx.save()
    ctx.globalAlpha = coin.glint * 0.85
    ctx.strokeStyle = '#fef9c3'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(-coinR * 0.7, -coinR * 0.4)
    ctx.lineTo(coinR * 0.5, -coinR * 0.8)
    ctx.stroke()
    ctx.restore()
  }

  ctx.restore()
}

// ==========================================
// 9. 丰饶水下生态渲染器：睡莲长茎与莲叶底影、水下浮游光屑、小鱼苗群、月光水母、沉水漂叶
// ==========================================

export function drawUnderwaterLotusStems(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scrollProgress: number,
  time: number,
  isNight: boolean,
  underwaterProgress: number,
  stems: LotusStem[]
) {
  if (underwaterProgress <= 0.04) return

  ctx.save()
  for (const st of stems) {
    const sway = Math.sin(time * 0.85 + st.swayPhase) * 14
    const baseX = st.baseXRatio * w
    const baseY = h + 16
    const topX = st.topXRatio * w + sway * 0.65
    const shoreY = getWaterShoreY(topX, w, h, scrollProgress, time)
    const topY = shoreY + 4

    const c1x = baseX + sway * 0.45 + (topX - baseX) * 0.35
    const c1y = baseY - (baseY - topY) * 0.36
    const c2x = topX - sway * 0.35
    const c2y = topY + (baseY - topY) * 0.32

    const stemGrad = ctx.createLinearGradient(baseX, baseY, topX, topY)
    if (!isNight) {
      stemGrad.addColorStop(0, `rgba(26, 86, 62, ${0.38 * underwaterProgress})`)
      stemGrad.addColorStop(0.6, `rgba(54, 128, 86, ${0.32 * underwaterProgress})`)
      stemGrad.addColorStop(1, `rgba(116, 178, 120, ${0.42 * underwaterProgress})`)
    } else {
      stemGrad.addColorStop(0, `rgba(12, 62, 72, ${0.38 * underwaterProgress})`)
      stemGrad.addColorStop(0.6, `rgba(24, 108, 118, ${0.32 * underwaterProgress})`)
      stemGrad.addColorStop(1, `rgba(94, 198, 204, ${0.38 * underwaterProgress})`)
    }

    ctx.beginPath()
    ctx.moveTo(baseX, baseY)
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, topX, topY)
    ctx.strokeStyle = stemGrad
    ctx.lineWidth = 2.1
    ctx.lineCap = 'round'
    ctx.stroke()

    ctx.save()
    ctx.translate(topX, topY)
    const rx = st.padRadiusX * (w < 768 ? 0.7 : 1)
    const ry = st.padRadiusY * (w < 768 ? 0.7 : 1)

    const shadowGrad = ctx.createRadialGradient(0, 6, 2, 0, 6, rx * 1.2)
    shadowGrad.addColorStop(
      0,
      isNight
        ? `rgba(6, 28, 48, ${0.28 * underwaterProgress})`
        : `rgba(24, 78, 66, ${0.18 * underwaterProgress})`
    )
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = shadowGrad
    ctx.beginPath()
    ctx.ellipse(0, 6, rx * 1.2, ry * 1.4, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.ellipse(0, 0, rx, ry, 0, st.notchAngle + 0.25, st.notchAngle + Math.PI * 2 - 0.25)
    ctx.closePath()

    const padGrad = ctx.createRadialGradient(-rx * 0.2, -ry * 0.2, 2, 0, 0, rx)
    if (!isNight) {
      padGrad.addColorStop(0, `rgba(142, 198, 126, ${0.46 * underwaterProgress})`)
      padGrad.addColorStop(0.65, `rgba(74, 146, 98, ${0.42 * underwaterProgress})`)
      padGrad.addColorStop(1, `rgba(42, 102, 74, ${0.35 * underwaterProgress})`)
    } else {
      padGrad.addColorStop(0, `rgba(72, 172, 174, ${0.38 * underwaterProgress})`)
      padGrad.addColorStop(0.65, `rgba(24, 102, 114, ${0.36 * underwaterProgress})`)
      padGrad.addColorStop(1, `rgba(12, 54, 72, ${0.32 * underwaterProgress})`)
    }
    ctx.fillStyle = padGrad
    ctx.fill()

    ctx.strokeStyle = isNight
      ? `rgba(165, 243, 252, ${0.22 * underwaterProgress})`
      : `rgba(232, 246, 196, ${0.28 * underwaterProgress})`
    ctx.lineWidth = 0.65
    for (let v = 0; v < 6; v++) {
      const a = st.notchAngle + 0.6 + (v / 6) * (Math.PI * 2 - 1.1)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(Math.cos(a) * rx * 0.78, Math.sin(a) * ry * 0.78)
      ctx.stroke()
    }

    ctx.restore()
  }
  ctx.restore()
}

export function drawUnderwaterPlankton(
  ctx: CanvasRenderingContext2D,
  planktons: UnderwaterPlankton[],
  isNight: boolean,
  time: number,
  underwaterProgress: number
) {
  if (underwaterProgress <= 0.05) return
  ctx.save()
  for (const p of planktons) {
    const twinkle = 0.45 + 0.55 * Math.sin(time * p.speed + p.phase)
    const a = p.alpha * twinkle * underwaterProgress
    if (a <= 0.02) continue

    const haloR = p.radius * (isNight ? 3.8 : 2.6)
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR)
    if (!isNight) {
      g.addColorStop(0, `rgba(255, 253, 234, ${a})`)
      g.addColorStop(0.5, `rgba(254, 240, 158, ${a * 0.45})`)
      g.addColorStop(1, 'rgba(254, 240, 158, 0)')
    } else {
      g.addColorStop(0, `rgba(224, 248, 255, ${a})`)
      g.addColorStop(0.45, `rgba(56, 212, 248, ${a * 0.5})`)
      g.addColorStop(1, 'rgba(56, 212, 248, 0)')
    }
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function drawMinnowSchools(
  ctx: CanvasRenderingContext2D,
  schools: MinnowSchool[],
  isNight: boolean,
  time: number,
  underwaterProgress: number
) {
  if (underwaterProgress <= 0.05) return

  ctx.save()
  for (const school of schools) {
    const pitch = clamp(school.vy * 0.14, -0.2, 0.2)
    for (const m of school.members) {
      const mx = school.x + m.offsetX * school.direction
      const my = school.y + m.offsetY + Math.sin(time * 2.8 + m.phaseOffset) * 2.2
      const s = m.size
      const tailStretch = 0.72 + Math.cos(time * 9 + m.phaseOffset) * 0.26

      ctx.save()
      ctx.translate(mx, my)
      ctx.scale(school.direction, 1)
      ctx.rotate(pitch)

      ctx.save()
      ctx.translate(-s * 0.78, 0)
      ctx.scale(tailStretch, 1)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(-s * 0.52, -s * 0.34)
      ctx.lineTo(-s * 0.34, 0)
      ctx.lineTo(-s * 0.52, s * 0.34)
      ctx.closePath()
      ctx.fillStyle = isNight
        ? `rgba(186, 230, 253, ${0.34 * underwaterProgress})`
        : `rgba(230, 245, 248, ${0.42 * underwaterProgress})`
      ctx.fill()
      ctx.restore()

      ctx.beginPath()
      ctx.moveTo(s * 0.85, 0)
      ctx.quadraticCurveTo(s * 0.15, -s * 0.34, -s * 0.8, 0)
      ctx.quadraticCurveTo(s * 0.15, s * 0.32, s * 0.85, 0)
      ctx.closePath()
      ctx.fillStyle = isNight
        ? `rgba(165, 224, 248, ${0.46 * underwaterProgress})`
        : `rgba(244, 248, 242, ${0.56 * underwaterProgress})`
      ctx.fill()

      ctx.fillStyle = isNight
        ? `rgba(255, 255, 255, ${0.65 * underwaterProgress})`
        : `rgba(30, 41, 59, ${0.55 * underwaterProgress})`
      ctx.beginPath()
      ctx.arc(s * 0.52, -s * 0.06, Math.max(0.7, s * 0.09), 0, Math.PI * 2)
      ctx.fill()

      ctx.restore()
    }
  }
  ctx.restore()
}

export function drawMoonJellyfish(
  ctx: CanvasRenderingContext2D,
  jellies: MoonJellyfish[],
  time: number,
  underwaterProgress: number
) {
  if (underwaterProgress <= 0.06) return

  ctx.save()
  for (const j of jellies) {
    const a = j.alpha * underwaterProgress
    if (a <= 0.02) continue

    const pulse = Math.sin(j.pulsePhase)
    const bellScaleX = 1 + pulse * 0.11
    const bellScaleY = 1 - pulse * 0.09
    const r = j.size

    const palette =
      j.tint === 'cyan'
        ? { core: 'rgba(224, 250, 255,', rim: 'rgba(56, 189, 248,', tentacle: 'rgba(165, 243, 252,' }
        : j.tint === 'violet'
          ? { core: 'rgba(243, 232, 255,', rim: 'rgba(167, 139, 250,', tentacle: 'rgba(216, 180, 254,' }
          : { core: 'rgba(240, 249, 255,', rim: 'rgba(125, 211, 252,', tentacle: 'rgba(186, 230, 253,' }

    ctx.save()
    ctx.translate(j.x, j.y)
    ctx.rotate(j.tilt)

    for (let t = -2; t <= 2; t++) {
      const tx0 = t * r * 0.28 * bellScaleX
      const ty0 = r * 0.06
      const len = r * (1.75 + (2 - Math.abs(t)) * 0.45)
      const w1 = Math.sin(time * 2.4 + j.pulsePhase - 0.8 + t * 0.6) * r * 0.34
      const w2 = Math.sin(time * 2.4 + j.pulsePhase - 1.8 + t * 0.7) * r * 0.5

      const tGrad = ctx.createLinearGradient(tx0, ty0, tx0 + w2, ty0 + len)
      tGrad.addColorStop(0, `${palette.tentacle} ${(0.45 * a).toFixed(3)})`)
      tGrad.addColorStop(1, `${palette.tentacle} 0)`)

      ctx.beginPath()
      ctx.moveTo(tx0, ty0)
      ctx.bezierCurveTo(tx0 + w1 * 0.5, ty0 + len * 0.38, tx0 + w2 * 0.75, ty0 + len * 0.72, tx0 + w2, ty0 + len)
      ctx.strokeStyle = tGrad
      ctx.lineWidth = t === 0 ? 1.2 : 0.85
      ctx.lineCap = 'round'
      ctx.stroke()
    }

    ctx.save()
    ctx.scale(bellScaleX, bellScaleY)

    const halo = ctx.createRadialGradient(0, -r * 0.25, r * 0.1, 0, -r * 0.15, r * 1.6)
    halo.addColorStop(0, `${palette.rim} ${(0.24 * a).toFixed(3)})`)
    halo.addColorStop(1, `${palette.rim} 0)`)
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(0, -r * 0.15, r * 1.6, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(-r, r * 0.08)
    ctx.bezierCurveTo(-r * 1.04, -r * 0.92, r * 1.04, -r * 0.92, r, r * 0.08)
    ctx.quadraticCurveTo(r * 0.52, r * 0.2, 0, r * 0.08)
    ctx.quadraticCurveTo(-r * 0.52, r * 0.2, -r, r * 0.08)
    ctx.closePath()

    const bellGrad = ctx.createRadialGradient(0, -r * 0.35, r * 0.08, 0, -r * 0.1, r * 1.05)
    bellGrad.addColorStop(0, `${palette.core} ${(0.62 * a).toFixed(3)})`)
    bellGrad.addColorStop(0.55, `${palette.rim} ${(0.34 * a).toFixed(3)})`)
    bellGrad.addColorStop(1, `${palette.rim} ${(0.12 * a).toFixed(3)})`)
    ctx.fillStyle = bellGrad
    ctx.fill()

    ctx.strokeStyle = `${palette.core} ${(0.58 * a).toFixed(3)})`
    ctx.lineWidth = 0.85
    ctx.stroke()

    ctx.fillStyle = `${palette.core} ${(0.55 * a).toFixed(3)})`
    ctx.beginPath()
    ctx.ellipse(-r * 0.18, -r * 0.28, r * 0.16, r * 0.24, -0.25, 0, Math.PI * 2)
    ctx.ellipse(r * 0.18, -r * 0.28, r * 0.16, r * 0.24, 0.25, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
    ctx.restore()
  }
  ctx.restore()
}

export function drawSunkenDriftLeaves(
  ctx: CanvasRenderingContext2D,
  leaves: SunkenDriftLeaf[],
  isNight: boolean,
  underwaterProgress: number
) {
  if (underwaterProgress <= 0.05) return
  ctx.save()
  for (const lf of leaves) {
    const a = lf.alpha * underwaterProgress
    if (a <= 0.02) continue
    ctx.save()
    ctx.translate(lf.x, lf.y)
    ctx.rotate(lf.rotation)
    ctx.scale(1, 0.65)
    ctx.globalAlpha = a
    if (!isNight) {
      if (lf.kind === 'petal') drawPetal(ctx, lf.size, false, false)
      else drawLeaf(ctx, lf.size, false, false)
    } else {
      if (lf.kind === 'petal') drawNightPetal(ctx, lf.size, false)
      else drawBambooLeaf(ctx, lf.size, false)
    }
    ctx.restore()
  }
  ctx.restore()
}
