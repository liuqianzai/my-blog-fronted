/**
 * 64×64 高精像素双宠离线烘焙图集引擎（物理动作精修版 v3）
 *
 * 双宠设定（昼夜自动联动，亦支持手动切换）：
 * - 白天常驻：black_cat（博主头像同款「金眸圆眼玄墨黑猫」，丝绒玄黑毛色 + 超大琥珀金眸 O O + 细腻颊毛须芒 + 丝滑 S 弯猫尾 + 粉嫩肉垫）
 * - 夜晚常驻：white_fox（青丘月白灵狐，月白瓷毛 + 头顶软绒 + 流畅云絮渐晕蓬松大尾 + 朱红丝带项圈金铃 + 额间灵印 + 双段屈膝步态）
 *
 * 生物力学与物理校准：
 * 1. 游泳（swim）：严格遵循四足狗刨推进力学——前/后肢均按「前伸入水 -> 底部向后划水推进 -> 屈膝高收前移复位」顺时针椭圆轨迹划动，对角肢反相交替，尾巴顺水流水平波荡；
 * 2. 行走/小跑（walk/trot）：重心起伏与支撑相位对齐（中立过步最高、最大跨距最低），前肢腕部前屈、后肢膝部前收/跗部后撑，杜绝反关节弯折；
 * 3. 腾跃/下落（jumpUp/jumpDown）：补齐四足双侧层次，起跳前爪收胸后肢蹬伸，下落前爪前探缓冲、尾巴上扬平衡；
 * 4. 拖拽（drag）/ 抖毛（shake）/ 伸懒腰（stretch）/ 舔爪（lick）：头躯反相扭转、弧线蹬腿不裁底边、同步预烘焙自然眨眼帧消除方块伪影。
 */

export type PixelPetSpecies = 'black_cat' | 'white_fox'

export type PixelAnim64Name =
  | 'idle'
  | 'walk'
  | 'trot'
  | 'sit'
  | 'lick'
  | 'stretch'
  | 'nap'
  | 'jumpUp'
  | 'jumpDown'
  | 'drag'
  | 'swim'
  | 'happy'
  | 'curious'
  | 'shake'

export type PixelExprMode = 'normal' | 'blink' | 'happy' | 'sleep' | 'drag' | 'curious'

export interface BakedFrame64 {
  canvas: HTMLCanvasElement
  blinkCanvas?: HTMLCanvasElement
  headX: number
  headY: number
  expr: PixelExprMode
  tiltedCurious?: boolean
}

export const PIXEL_SIZE_64 = 64
export const FOOT_BASELINE_64 = 58

type RGB = readonly [number, number, number]
// [highlight, midtone, shadow, selOutBorder]
type ColorRamp = readonly [RGB, RGB, RGB, RGB]
type PaletteMap = Record<number, ColorRamp>

const BAYER2: readonly [readonly [number, number], readonly [number, number]] = [
  [-0.375, 0.125],
  [0.375, -0.125],
]

// ==========================================
// 调色板 1：青丘月白灵狐（夜晚主宠，亦兼容白天切换）
// ==========================================
const FOX_PALETTE_NIGHT: PaletteMap = {
  1: [[254, 254, 255], [238, 244, 252], [188, 204, 228], [38, 52, 84]],     // 月白瓷毛
  2: [[255, 254, 248], [236, 242, 252], [184, 198, 224], [42, 56, 88]],     // 胸腹软绒
  3: [[254, 200, 222], [244, 134, 178], [198, 86, 140],  [104, 44, 84]],    // 樱粉内耳
  4: [[200, 242, 255], [130, 214, 252], [60, 166, 228],  [22, 76, 126]],    // 天青冰蓝尾段
  5: [[172, 246, 255], [56, 189, 248],  [14, 122, 192],  [12, 56, 102]],    // 灵气苍青尾梢/耳尖
  6: [[104, 120, 148], [70, 84, 114],   [42, 52, 76],    [20, 28, 46]],     // 墨灰小狐袜
  7: [[251, 113, 133], [244, 63, 94],   [174, 22, 62],   [94, 14, 40]],     // 朱红丝绳项圈
  8: [[254, 249, 195], [253, 224, 71],  [202, 138, 24],  [112, 68, 16]],    // 金属小金铃
  9: [[40, 50, 74],    [18, 24, 40],    [10, 14, 26],    [10, 14, 26]],     // 深邃眼眸/鼻尖
  10: [[228, 250, 255],[125, 211, 252], [56, 189, 248],  [18, 76, 128]],    // 额间发光灵印
  11: [[254, 190, 206],[251, 152, 178], [238, 122, 156], [238, 122, 156]],  // 粉嫩腮红
  12: [[255, 255, 255],[255, 255, 255], [232, 246, 255], [255, 255, 255]],  // 纯白高光点
  13: [[206, 246, 255],[125, 218, 255], [56, 189, 248],  [56, 189, 248]],   // 眼底灵青眸光
}

const FOX_PALETTE_DAY: PaletteMap = {
  1: [[255, 254, 252], [248, 247, 245], [216, 223, 236], [58, 70, 96]],
  2: [[255, 253, 246], [247, 242, 234], [220, 216, 224], [68, 78, 102]],
  3: [[255, 216, 224], [253, 164, 175], [236, 114, 142], [136, 60, 86]],
  4: [[224, 245, 255], [174, 224, 252], [114, 186, 236], [36, 90, 134]],
  5: [[130, 216, 254], [56, 189, 248],  [14, 130, 199],  [16, 66, 112]],
  6: [[110, 124, 148], [76, 90, 114],   [46, 56, 76],    [26, 34, 50]],
  7: [[251, 113, 133], [225, 29, 72],   [168, 18, 56],   [98, 14, 38]],
  8: [[254, 244, 164], [251, 191, 36],  [202, 130, 14],  [112, 62, 12]],
  9: [[48, 58, 78],    [24, 32, 48],    [12, 18, 30],    [12, 18, 30]],
  10: [[190, 234, 254],[56, 189, 248],  [2, 132, 199],   [14, 72, 120]],
  11: [[254, 205, 211],[253, 174, 186], [251, 152, 168], [251, 152, 168]],
  12: [[255, 255, 255],[255, 255, 255], [240, 249, 255], [255, 255, 255]],
  13: [[188, 240, 255],[102, 208, 252], [56, 182, 244],  [56, 182, 244]],
}

// ==========================================
// 调色板 2：博主头像同款「金眸圆眼玄墨黑猫」（白天主宠，夜晚切换时带微凉丝绒高光）
// ==========================================
const CAT_PALETTE_DAY: PaletteMap = {
  1: [[66, 73, 96],    [32, 36, 50],    [16, 18, 27],    [7, 8, 14]],       // 丝绒玄黑猫毛
  2: [[76, 84, 108],   [40, 44, 60],    [22, 25, 36],    [10, 12, 18]],     // 胸腹柔炭黑
  3: [[108, 76, 94],   [74, 52, 68],    [48, 34, 46],    [18, 12, 20]],     // 暗梅内耳
  4: [[254, 230, 138], [246, 192, 68],  [202, 136, 28],  [124, 74, 12]],    // 招牌琥珀大金环
  5: [[255, 249, 204], [254, 228, 124], [238, 176, 54],  [140, 88, 16]],    // 亮金眼弧光
  6: [[22, 24, 34],    [9, 10, 16],     [4, 4, 8],       [4, 4, 8]],        // 超大圆瞳孔
  7: [[255, 255, 255], [255, 255, 255], [242, 246, 255], [255, 255, 255]],  // 眸中双高光点
  8: [[254, 192, 204], [244, 140, 162], [206, 98, 124],  [112, 48, 68]],    // 粉肉垫/小鼻尖
  9: [[124, 134, 160], [92, 102, 128],  [68, 76, 98],    [42, 48, 64]],     // 细腻胡须微光
}

const CAT_PALETTE_NIGHT: PaletteMap = {
  1: [[86, 96, 128],   [44, 50, 72],    [22, 26, 42],    [11, 14, 24]],
  2: [[96, 108, 140],  [52, 58, 82],    [28, 32, 50],    [14, 18, 28]],
  3: [[122, 88, 112],  [84, 60, 80],    [54, 38, 54],    [24, 16, 26]],
  4: [[255, 238, 156], [252, 206, 82],  [216, 152, 38],  [132, 82, 16]],
  5: [[255, 252, 214], [254, 234, 140], [242, 188, 66],  [148, 96, 18]],
  6: [[20, 22, 34],    [8, 10, 16],     [3, 4, 8],       [3, 4, 8]],
  7: [[255, 255, 255], [255, 255, 255], [242, 248, 255], [255, 255, 255]],
  8: [[254, 196, 210], [244, 146, 170], [208, 104, 132], [116, 52, 74]],
  9: [[146, 158, 188], [108, 120, 148], [78, 88, 114],   [48, 56, 76]],
}

/**
 * Catmull-Rom 平滑样条点采样（狐尾与猫尾的流畅曲线）
 */
function sampleSmoothCurve(
  pts: readonly (readonly [number, number])[],
  samplesPerSeg = 8,
): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = []
  const n = pts.length
  if (n < 2) return out
  const totalSegs = n - 1
  for (let i = 0; i < totalSegs; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(n - 1, i + 2)]
    const steps = i === totalSegs - 1 ? samplesPerSeg : samplesPerSeg - 1
    for (let s = 0; s <= steps; s++) {
      const t = s / samplesPerSeg
      const t2 = t * t
      const t3 = t2 * t
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
      const globalT = (i + t) / totalSegs
      out.push([x, y, globalT])
    }
  }
  return out
}

/**
 * 四足狗刨划水生物力学计算（角色朝向右 +X 游动）：
 * - θ = 0      : 前伸入水（+X）
 * - θ = π/2    : 下沉至最深处并向后推水（dx/dθ < 0 -> 产生向前推力！）
 * - θ = π      : 划水结束抬起（-X）
 * - θ = 3π/2   : 屈膝贴腹高收前移复位（dx/dθ > 0 -> 低水阻复位！）
 */
function calcDogPaddle(
  theta: number,
  baseX: number,
  baseY: number,
  reachX: number,
  depthY: number,
  isFront: boolean,
): { pawX: number; pawY: number; bendX: number } {
  const cosT = Math.cos(theta)
  const sinT = Math.sin(theta)
  const pawX = baseX + cosT * reachX
  const pawY = baseY + sinT * depthY
  // 复位期（sinT < 0）屈曲收拢，推水期（sinT > 0）舒展后蹬
  const recover = Math.max(0, -sinT)
  const power = Math.max(0, sinT)
  const bendX = isFront
    ? recover * 2.2 - power * 0.6 // 前肢复位微屈腕，划水向下舒展
    : recover * 2.6 - power * 1.1 // 后肢复位屈膝前收，蹬水向后伸直
  return { pawX, pawY, bendX }
}

/**
 * 64×64 纯整数像素深度缓冲画布
 */
class PixelBuffer64 {
  public readonly size = PIXEL_SIZE_64
  public readonly mat: Uint8Array
  public readonly shade: Float32Array
  public readonly depth: Float32Array

  constructor() {
    const n = PIXEL_SIZE_64 * PIXEL_SIZE_64
    this.mat = new Uint8Array(n)
    this.shade = new Float32Array(n)
    this.depth = new Float32Array(n)
    this.depth.fill(-999)
  }

  public setPx(x: number, y: number, matId: number, light = 0, z = 0) {
    const ix = Math.round(x)
    const iy = Math.round(y)
    if (ix < 0 || ix >= PIXEL_SIZE_64 || iy < 0 || iy >= PIXEL_SIZE_64) return
    const idx = iy * PIXEL_SIZE_64 + ix
    if (z >= this.depth[idx]) {
      this.mat[idx] = matId
      this.shade[idx] = light
      this.depth[idx] = z
    }
  }

  public fillEllipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    matId: number,
    z = 0,
    rot = 0,
    shadeBias = 0,
  ) {
    const ca = Math.cos(-rot)
    const sa = Math.sin(-rot)
    const pad = Math.ceil(Math.max(rx, ry)) + 1
    const y0 = Math.max(0, Math.floor(cy - pad))
    const y1 = Math.min(PIXEL_SIZE_64 - 1, Math.ceil(cy + pad))
    const x0 = Math.max(0, Math.floor(cx - pad))
    const x1 = Math.min(PIXEL_SIZE_64 - 1, Math.ceil(cx + pad))
    const safeRx = Math.max(0.5, rx)
    const safeRy = Math.max(0.5, ry)

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx
        const dy = y - cy
        const lx = dx * ca - dy * sa
        const ly = dx * sa + dy * ca
        const nx = lx / safeRx
        const ny = ly / safeRy
        const d2 = nx * nx + ny * ny
        if (d2 <= 1) {
          const nz = Math.sqrt(Math.max(0, 1 - d2))
          const light = -nx * 0.38 - ny * 0.72 + nz * 0.52 + shadeBias
          this.setPx(x, y, matId, light, z)
        }
      }
    }
  }

  public fillCapsule(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r0: number,
    r1: number,
    matId: number,
    z = 0,
    sockT?: number,
    sockMat = 6,
  ) {
    const steps = Math.max(10, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2.4))
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const cx = x0 + (x1 - x0) * t
      const cy = y0 + (y1 - y0) * t
      const r = r0 + (r1 - r0) * t
      const m = sockT !== undefined && t >= sockT ? sockMat : matId
      this.fillEllipse(cx, cy, r, r, m, z + t * 0.01)
    }
  }

  /**
   * 双段关节腿（按真实四足生物力学弯折膝/肘/跗关节，并绘制圆润爪尖）
   */
  public fillArticulatedLeg(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    bendX: number,
    rTop: number,
    rMid: number,
    rPaw: number,
    matId: number,
    z = 0,
    sockT?: number,
    sockMat = 6,
    pawDir = 1,
  ) {
    const mx = (x0 + x1) * 0.5 + bendX
    const my = (y0 + y1) * 0.5
    this.fillCapsule(x0, y0, mx, my, rTop, rMid, matId, z)
    this.fillCapsule(
      mx,
      my,
      x1,
      y1,
      rMid,
      rPaw,
      matId,
      z + 0.02,
      sockT !== undefined ? Math.max(0, (sockT - 0.5) * 2) : undefined,
      sockMat,
    )
    const pawMat = sockT !== undefined ? sockMat : matId
    this.fillEllipse(x1 + 0.9 * pawDir, y1 + 0.2, rPaw * 0.92, rPaw * 0.72, pawMat, z + 0.04)
  }

  public fillTriangle(
    p0: readonly [number, number],
    p1: readonly [number, number],
    p2: readonly [number, number],
    matId: number,
    z = 0,
    tipMat?: number,
    tipRatio = 0.36,
  ) {
    const minx = Math.max(0, Math.floor(Math.min(p0[0], p1[0], p2[0])))
    const maxx = Math.min(PIXEL_SIZE_64 - 1, Math.ceil(Math.max(p0[0], p1[0], p2[0])))
    const miny = Math.max(0, Math.floor(Math.min(p0[1], p1[1], p2[1])))
    const maxy = Math.min(PIXEL_SIZE_64 - 1, Math.ceil(Math.max(p0[1], p1[1], p2[1])))

    const [ax, ay] = p0
    const [bx, by] = p1
    const [cx, cy] = p2
    const denom = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if (Math.abs(denom) < 1e-5) return

    for (let y = miny; y <= maxy; y++) {
      for (let x = minx; x <= maxx; x++) {
        const w0 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / denom
        const w1 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / denom
        const w2 = 1 - w0 - w1
        if (w0 >= -0.02 && w1 >= -0.02 && w2 >= -0.02) {
          const m = tipMat !== undefined && w0 > 1 - tipRatio ? tipMat : matId
          const light = 0.24 + (w0 - 0.35) * 0.52 - (w2 - w1) * 0.24
          this.setPx(x, y, m, light, z)
        }
      }
    }
  }

  /**
   * 烘焙为 64×64 离屏 Canvas（含 4 阶色偏、Bayer 抖动、景深叠线与 Sel-Out 彩色外描边）
   */
  public bakeToCanvas(palette: PaletteMap, isDarkCoat: boolean): HTMLCanvasElement {
    const S = PIXEL_SIZE_64
    const canvas = document.createElement('canvas')
    canvas.width = S
    canvas.height = S
    const ctx = canvas.getContext('2d')!
    const imgData = ctx.createImageData(S, S)
    const data = imgData.data

    // Pass 1: 内部 4 阶色偏阴影 + 2×2 Bayer 有序抖动
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const idx = y * S + x
        const m = this.mat[idx]
        if (m === 0) continue
        const ramp = palette[m]
        if (!ramp) continue
        const [hi, mid, sh] = ramp
        const val = this.shade[idx] + BAYER2[y & 1][x & 1] * 0.14
        const c = val > 0.34 ? hi : val > -0.18 ? mid : sh
        const o = idx * 4
        data[o] = c[0]
        data[o + 1] = c[1]
        data[o + 2] = c[2]
        data[o + 3] = 255
      }
    }

    // Pass 1.5: 前后部件叠压景深线
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const idx = y * S + x
        const m = this.mat[idx]
        if (m === 0 || (isDarkCoat && m > 2) || (!isDarkCoat && m >= 9)) continue
        const z0 = this.depth[idx]
        let hasDeep = false
        const dirs = isDarkCoat
          ? ([[0, 1], [-1, 0]] as const)
          : ([[0, 1], [-1, 0], [1, 0]] as const)
        for (const [dx, dy] of dirs) {
          const nx = x + dx
          const ny = y + dy
          if (nx >= 0 && nx < S && ny >= 0 && ny < S) {
            const nIdx = ny * S + nx
            if (this.mat[nIdx] !== 0 && z0 - this.depth[nIdx] >= 1.35) {
              if (!isDarkCoat || this.mat[nIdx] <= 2) {
                hasDeep = true
                break
              }
            }
          }
        }
        if (hasDeep) {
          const ramp = palette[m]
          const o = idx * 4
          if (isDarkCoat) {
            const hi = ramp[0]
            data[o] = hi[0]
            data[o + 1] = hi[1]
            data[o + 2] = hi[2]
          } else {
            const sh = ramp[2]
            const br = ramp[3]
            data[o] = Math.round(sh[0] * 0.58 + br[0] * 0.42)
            data[o + 1] = Math.round(sh[1] * 0.58 + br[1] * 0.42)
            data[o + 2] = Math.round(sh[2] * 0.58 + br[2] * 0.42)
          }
        }
      }
    }

    // Pass 2: Pro Sel-Out 1px 选择性彩色外轮廓
    const nb = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const idx = y * S + x
        if (this.mat[idx] !== 0) continue
        let bestM = 0
        let bestZ = -9999
        for (const [dx, dy] of nb) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || nx >= S || ny < 0 || ny >= S) continue
          const nIdx = ny * S + nx
          const nm = this.mat[nIdx]
          if (nm === 0 || (isDarkCoat && nm === 9) || (!isDarkCoat && nm >= 11)) continue
          if (this.depth[nIdx] > bestZ) {
            bestZ = this.depth[nIdx]
            bestM = nm
          }
        }
        if (bestM !== 0 && palette[bestM]) {
          const br = palette[bestM][3]
          const o = idx * 4
          data[o] = br[0]
          data[o + 1] = br[1]
          data[o + 2] = br[2]
          data[o + 3] = 255
        }
      }
    }

    ctx.putImageData(imgData, 0, 0)
    return canvas
  }
}

// =========================================================================
// 角色一：青丘月白灵狐 64×64 完整动作绘制器（默认夜晚常驻）
// =========================================================================

function drawFoxTail(
  buf: PixelBuffer64,
  pts: readonly (readonly [number, number])[],
  radii: readonly number[],
  zBase = -2.0,
) {
  const curve = sampleSmoothCurve(pts, 7)
  const rMaxIdx = radii.length - 1
  for (const [cx, cy, gt] of curve) {
    const rPos = gt * rMaxIdx
    const idx0 = Math.min(rMaxIdx, Math.floor(rPos))
    const idx1 = Math.min(rMaxIdx, idx0 + 1)
    const frac = rPos - idx0
    const r = radii[idx0] + (radii[idx1] - radii[idx0]) * frac
    const m = gt < 0.42 ? 1 : gt < 0.72 ? 4 : 5
    buf.fillEllipse(cx, cy, r, r * 0.94, m, zBase + gt * 0.3, 0, 0.08)
  }
  const tip = curve[curve.length - 1]
  if (tip) {
    buf.setPx(tip[0] + 1, tip[1] - 1, 12, 0.9, zBase + 0.45)
  }
}

function drawFoxCollarBell(buf: PixelBuffer64, cx: number, cy: number, bellDx = 0, z = 3.2) {
  buf.fillCapsule(cx - 7, cy - 1, cx + 6, cy + 2, 2.0, 2.0, 7, z)
  buf.fillCapsule(cx - 7, cy, cx - 14 + bellDx * 0.8, cy + 4.5, 1.5, 0.9, 7, z - 1.5)
  buf.fillCapsule(cx - 6, cy + 1, cx - 12 + bellDx * 0.6, cy + 7.5, 1.3, 0.8, 7, z - 1.6)
  const bx = cx + 3.5 + bellDx
  const by = cy + 4.5
  buf.fillEllipse(bx, by, 3.0, 3.0, 8, z + 0.3, 0, 0.2)
  buf.setPx(bx - 1, by - 1, 12, 1.0, z + 0.45)
  buf.setPx(bx, by + 1.2, 9, -0.3, z + 0.42)
}

function drawFoxHead(
  buf: PixelBuffer64,
  hx: number,
  hy: number,
  expr: PixelExprMode = 'normal',
  earShift = 0,
  z = 4.0,
) {
  const rTilt = expr === 'curious' ? 3.2 : expr === 'drag' ? 4.2 : earShift
  const lTilt = expr === 'curious' ? -1.4 : expr === 'drag' ? -4.5 : -earShift

  // 右耳（偏前）
  buf.fillTriangle(
    [hx + 10 + rTilt, hy - 21 + Math.abs(rTilt) * 0.45],
    [hx + 2, hy - 7],
    [hx + 12, hy - 4],
    1,
    z - 0.5,
    5,
    0.38,
  )
  buf.fillTriangle(
    [hx + 9 + rTilt * 0.8, hy - 16 + Math.abs(rTilt) * 0.38],
    [hx + 4, hy - 7],
    [hx + 10, hy - 5],
    3,
    z - 0.4,
  )

  // 头部轮廓 + 头顶小软绒 + 双层蓬松颊毛 + 微尖狐吻
  buf.fillEllipse(hx, hy, 12.2, 10.2, 1, z, 0, 0.1)
  buf.fillTriangle([hx - 1, hy - 12.5], [hx - 3.5, hy - 8.5], [hx + 2.5, hy - 8.5], 1, z + 0.15)
  buf.fillTriangle([hx - 16.0, hy + 2.2], [hx - 9, hy - 2.2], [hx - 9, hy + 6.5], 1, z + 0.05)
  buf.fillTriangle([hx - 14.2, hy + 5.2], [hx - 9, hy + 1.5], [hx - 7.5, hy + 7.2], 1, z + 0.04)
  buf.fillTriangle([hx + 15.2, hy + 2.4], [hx + 8, hy - 2.0], [hx + 8, hy + 6.5], 1, z + 0.05)
  buf.fillEllipse(hx + 7.2, hy + 3.2, 6.4, 4.4, 2, z + 0.15, 0, 0.16)

  // 左耳（主轮廓）
  buf.fillTriangle(
    [hx - 10 + lTilt, hy - 22 + Math.abs(lTilt) * 0.45],
    [hx - 12, hy - 5],
    [hx - 2, hy - 8],
    1,
    z + 0.3,
    5,
    0.38,
  )
  buf.fillTriangle(
    [hx - 9 + lTilt * 0.8, hy - 17 + Math.abs(lTilt) * 0.38],
    [hx - 10, hy - 6],
    [hx - 4, hy - 8],
    3,
    z + 0.35,
  )

  // 额间莲瓣灵印
  const gx = Math.round(hx + 2)
  const gy = Math.round(hy - 6)
  for (const [dx, dy] of [
    [0, -2],
    [-1, -1],
    [0, -1],
    [1, -1],
    [0, 0],
    [0, 1],
  ] as const) {
    buf.setPx(gx + dx, gy + dy, 10, dy <= -1 ? 0.55 : 0.05, z + 0.6)
  }
  buf.setPx(gx, gy - 1, 12, 1.0, z + 0.65)

  // 粉嫩腮红
  for (const dx of [-1, 0, 1]) {
    buf.setPx(hx - 4 + dx, hy + 4, 11, 0.2, z + 0.5)
    buf.setPx(hx + 10 + dx, hy + 4, 11, 0.2, z + 0.5)
  }

  // 5×6 动漫高光像素眼
  const exL = Math.round(hx - 1)
  const exR = Math.round(hx + 8)
  const eyL = Math.round(hy + (expr === 'curious' ? -1 : 0))
  const eyR = Math.round(hy + (expr === 'curious' ? 1 : 0))

  if (expr === 'sleep' || expr === 'blink') {
    for (const [cx, cy] of [
      [exL, eyL],
      [exR, eyR],
    ] as const) {
      for (const [dx, dy] of [
        [-2, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
        [2, 0],
      ] as const) {
        buf.setPx(cx + dx, cy + dy, 9, -0.4, z + 0.8)
      }
    }
  } else if (expr === 'happy') {
    for (const [cx, cy] of [
      [exL, eyL],
      [exR, eyR],
    ] as const) {
      for (const [dx, dy] of [
        [-2, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
        [2, 1],
      ] as const) {
        buf.setPx(cx + dx, cy + dy, 9, -0.4, z + 0.8)
      }
    }
  } else if (expr === 'drag') {
    for (const [dx, dy] of [
      [-2, -2],
      [-1, -1],
      [0, 0],
      [-1, 1],
      [-2, 2],
    ] as const) {
      buf.setPx(exL + dx, eyL + dy, 9, -0.4, z + 0.8)
    }
    for (const [dx, dy] of [
      [2, -2],
      [1, -1],
      [0, 0],
      [1, 1],
      [2, 2],
    ] as const) {
      buf.setPx(exR + dx, eyR + dy, 9, -0.4, z + 0.8)
    }
  } else {
    const eyes: readonly [number, number, number][] = [
      [exL, eyL, 4],
      [exR, eyR, 3],
    ]
    for (const [cx, cy, wEye] of eyes) {
      const x0 = cx - Math.floor(wEye / 2)
      for (let dx = 0; dx < wEye; dx++) {
        buf.setPx(x0 + dx, cy - 3, 9, -0.5, z + 0.85)
      }
      buf.setPx(x0 - 1, cy - 2, 9, -0.5, z + 0.85)
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = 0; dx < wEye; dx++) {
          const isLower = dy === 2 || (dy === 1 && dx >= 1)
          buf.setPx(x0 + dx, cy + dy, isLower ? 13 : 9, isLower ? 0.35 : -0.5, z + 0.8)
        }
      }
      buf.setPx(x0, cy - 2, 12, 1.0, z + 0.92)
      buf.setPx(x0, cy - 1, 12, 1.0, z + 0.92)
      buf.setPx(x0 + wEye - 1, cy + 1, 12, 1.0, z + 0.92)
    }
  }

  // 鼻尖与嘴部
  const nx = Math.round(hx + 11)
  const ny = Math.round(hy + 2)
  buf.setPx(nx, ny, 9, -0.5, z + 0.9)
  buf.setPx(nx + 1, ny, 9, -0.5, z + 0.9)
  buf.setPx(nx, ny - 1, 12, 0.9, z + 0.95)

  if (expr === 'drag') {
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      buf.setPx(hx + 8 + dx, hy + 5 + dy, 3, -0.1, z + 0.85)
    }
  } else {
    for (const [dx, dy] of [
      [-2, 0],
      [-1, 1],
      [0, 0],
      [1, 1],
      [2, 0],
    ] as const) {
      buf.setPx(hx + 8 + dx, hy + 5 + dy, 9, -0.3, z + 0.85)
    }
  }
}

interface RawBuiltFrame {
  buf: PixelBuffer64
  headX: number
  headY: number
  expr: PixelExprMode
  tiltedCurious?: boolean
}

function buildFoxFrame(
  anim: PixelAnim64Name,
  frameIdx: number,
  totalFrames: number,
  forceBlink = false,
): RawBuiltFrame {
  const buf = new PixelBuffer64()
  const phase = (frameIdx / Math.max(1, totalFrames)) * Math.PI * 2
  const s = Math.sin(phase)
  const c = Math.cos(phase)

  let headX = 41
  let headY = 25
  let expr: PixelExprMode = 'normal'
  let tiltedCurious = false

  if (anim === 'idle' || anim === 'curious') {
    const breath = s * 0.7
    expr = forceBlink ? 'blink' : anim === 'curious' ? 'curious' : 'normal'
    tiltedCurious = anim === 'curious'
    const tailWag = s * 2.5
    drawFoxTail(
      buf,
      [
        [20, 42],
        [11, 36 + tailWag * 0.3],
        [8 + tailWag * 0.4, 24],
        [14 + tailWag, 14],
        [22 + tailWag * 1.1, 11],
      ],
      [4.5, 7.6, 9.4, 7.5, 2.8],
    )
    buf.fillArticulatedLeg(23, 44, 21, 56, -1.1, 3.8, 3.1, 2.5, 1, -0.8, 0.56)
    buf.fillArticulatedLeg(37, 43, 39, 56, -0.3, 3.6, 3.0, 2.4, 1, -0.8, 0.56)
    buf.fillEllipse(30, 42 + breath * 0.5, 12.5, 8.2, 1, 1.0, -0.06)
    buf.fillEllipse(39, 40 + breath * 0.5, 7.6, 7.5, 2, 1.5, 0, 0.2)
    buf.fillArticulatedLeg(25, 45, 24, 57, -1.1, 4.1, 3.3, 2.6, 1, 2.0, 0.56)
    buf.fillArticulatedLeg(39, 44, 41, 57, -0.3, 3.8, 3.1, 2.5, 1, 2.0, 0.56)
    drawFoxCollarBell(buf, 39, 36 + breath * 0.4, s * 0.5)
    headX = 41
    headY = 25 + breath
    drawFoxHead(buf, headX, headY, expr, anim === 'idle' && frameIdx === 2 ? 1.6 : 0)
  } else if (anim === 'walk' || anim === 'trot') {
    const fast = anim === 'trot'
    const stride = fast ? 8.2 : 6.0
    const lift = fast ? 4.4 : 3.0
    // 重心起伏相位校准：中立过步（|c|=1）最高，双足全展支撑（c=0）最低
    const bob = -Math.abs(c) * (fast ? 1.8 : 1.1)
    expr = forceBlink ? 'blink' : 'normal'

    const flLift = Math.max(0, c)
    const frLift = Math.max(0, -c)
    const rlLift = Math.max(0, -c)
    const rrLift = Math.max(0, c)

    const flX = 39 + s * stride
    const flY = 57 - flLift * lift
    const frX = 37 - s * stride
    const frY = 56 - frLift * lift
    const rlX = 24 - s * stride
    const rlY = 57 - rlLift * lift
    const rrX = 23 + s * stride
    const rrY = 56 - rrLift * lift

    // 真实关节弯折：前肢支撑近直微肘后、摆动腕前屈；后肢支撑跗后撑、摆动膝前收
    const flBend = -0.4 + flLift * 2.0
    const frBend = -0.4 + frLift * 2.0
    const rlBend = -1.2 + rlLift * 2.3
    const rrBend = -1.2 + rrLift * 2.3

    drawFoxTail(
      buf,
      [
        [19, 41 + bob],
        [10, 38 + bob + s * 1.4],
        [6, 28 + bob + c * 1.8],
        [10, 19 + bob + s * 2.0],
        [18, 16 + bob + s * 2.4],
      ],
      [4.5, 7.6, 9.2, 7.2, 2.6],
    )
    buf.fillArticulatedLeg(23, 43 + bob, rrX, rrY, rrBend, 3.8, 3.0, 2.4, 1, -0.8, 0.56)
    buf.fillArticulatedLeg(37, 42 + bob, frX, frY, frBend, 3.5, 2.9, 2.4, 1, -0.8, 0.56)
    buf.fillEllipse(30, 41 + bob, 13.0, 7.8, 1, 1.0, fast ? 0.07 : 0.03)
    buf.fillEllipse(39, 39 + bob, 7.3, 7.0, 2, 1.5, 0, 0.18)
    buf.fillArticulatedLeg(24, 44 + bob, rlX, rlY, rlBend, 4.1, 3.3, 2.6, 1, 2.0, 0.56)
    buf.fillArticulatedLeg(39, 43 + bob, flX, flY, flBend, 3.8, 3.1, 2.5, 1, 2.0, 0.56)
    drawFoxCollarBell(buf, 40, 35 + bob, -s * 1.5)
    headX = fast ? 44 : 43
    headY = 24 + bob * 0.85
    drawFoxHead(buf, headX, headY, expr, fast ? -1.5 : 0)
  } else if (anim === 'sit' || anim === 'happy' || anim === 'lick') {
    const wag = s * (anim === 'happy' ? 4.4 : 2.3)
    const hop = anim === 'happy' ? -Math.abs(s) * 2.6 : 0
    expr = anim === 'happy' || anim === 'lick' ? 'happy' : forceBlink ? 'blink' : 'normal'

    drawFoxTail(
      buf,
      [
        [22, 50 + hop],
        [12, 46 + hop],
        [8 + wag * 0.4, 34 + hop],
        [13 + wag, 23 + hop],
        [21 + wag * 1.1, 19 + hop],
      ],
      [5.0, 8.2, 9.6, 7.8, 2.8],
    )
    buf.fillEllipse(28, 49 + hop, 10.5, 8.5, 1, 0.5)
    buf.fillEllipse(33, 42 + hop, 9.2, 11.2, 1, 1.2, -0.18)
    buf.fillEllipse(38, 41 + hop, 6.9, 7.6, 2, 1.7, 0, 0.2)
    buf.fillArticulatedLeg(37, 45 + hop, 40, 57 + hop, -0.2, 3.5, 2.9, 2.5, 1, 2.2, 0.54)
    buf.fillCapsule(24, 51 + hop, 31, 57 + hop, 4.2, 2.8, 1, 1.9, 0.55)

    const lickNod = anim === 'lick' ? Math.sin(phase * 2) * 1.2 : 0
    if (anim === 'lick') {
      const pawY = 31.5 + Math.sin(phase * 2) * 2.4
      const pawX = 45.5 + Math.cos(phase * 2) * 1.6
      buf.fillArticulatedLeg(40, 41, pawX, pawY, 1.4, 3.2, 2.8, 2.5, 1, 4.6, 0.52)
    } else {
      buf.fillArticulatedLeg(40, 45 + hop, 44, 57 + hop, -0.2, 3.3, 2.8, 2.4, 1, 1.6, 0.54)
    }

    drawFoxCollarBell(buf, 36, 36 + hop + lickNod * 0.3, wag * 0.25)
    headX = 37 + (anim === 'lick' ? 1 : 0)
    headY = 25 + hop + lickNod
    drawFoxHead(buf, headX, headY, expr, anim === 'happy' ? -s * 1.8 : 0)
  } else if (anim === 'stretch') {
    // 真实伸懒腰：后臀微抬稳立、前胸贴低、前爪沿地面平稳前伸
    const k = Math.sin((frameIdx / Math.max(1, totalFrames - 1)) * Math.PI)
    const dip = k * 8.0
    const rumpLift = -k * 2.2
    expr = k > 0.35 ? 'happy' : forceBlink ? 'blink' : 'normal'
    drawFoxTail(
      buf,
      [
        [20, 38 + rumpLift],
        [14, 26 + rumpLift],
        [16, 15 + rumpLift * 0.7],
        [23, 9],
        [30, 11],
      ],
      [4.8, 7.8, 9.2, 7.2, 2.8],
    )
    buf.fillArticulatedLeg(21, 38 + rumpLift, 21, 56, -1.2, 4.2, 3.3, 2.6, 1, 1.8, 0.56)
    buf.fillArticulatedLeg(24, 38 + rumpLift, 24, 56, -1.0, 3.8, 3.0, 2.4, 1, -0.8, 0.56)
    buf.fillCapsule(22, 37 + rumpLift, 38, 43 + dip, 8.6, 7.0, 1, 1.0)
    buf.fillEllipse(40, 43 + dip, 6.4, 5.8, 2, 1.4, 0, 0.16)
    buf.fillArticulatedLeg(39, 44 + dip, 46 + k * 7.5, 57, -1.5 * k, 3.5, 2.8, 2.4, 1, 2.0, 0.58)
    buf.fillArticulatedLeg(37, 45 + dip, 43 + k * 7.0, 56, -1.3 * k, 3.2, 2.6, 2.3, 1, -0.5, 0.58)
    drawFoxCollarBell(buf, 41, 38 + dip, 0)
    headX = 43 + k * 2.2
    headY = 27 + dip * 0.85
    drawFoxHead(buf, headX, headY, expr)
  } else if (anim === 'nap') {
    const breath = s * 0.9
    expr = 'sleep'
    buf.fillEllipse(30, 48 + breath * 0.4, 16.5, 10.2 - breath * 0.3, 1, 0.8)
    buf.fillEllipse(38, 46 + breath * 0.3, 11.5, 8.5, 1, 1.5)
    drawFoxCollarBell(buf, 39, 47, 0, 2.6)
    headX = 39
    headY = 39 + breath * 0.35
    drawFoxHead(buf, headX, headY, 'sleep', 0, 3.0)
    drawFoxTail(
      buf,
      [
        [15, 49],
        [19, 55],
        [30, 56],
        [42, 54],
        [49 + s * 1.2, 49],
      ],
      [6.2, 8.0, 8.4, 6.8, 3.0],
      4.2,
    )
  } else if (anim === 'jumpUp') {
    // 补齐四足层次：后肢双腿向后下方蹬伸，前肢双腿屈腕收于胸前蓄势
    expr = forceBlink ? 'blink' : 'normal'
    drawFoxTail(
      buf,
      [
        [19, 40],
        [11, 45],
        [7, 52],
        [13, 56],
      ],
      [4.5, 7.4, 8.4, 3.0],
    )
    buf.fillArticulatedLeg(23, 41, 15, 53, -1.2, 3.7, 3.0, 2.4, 1, -0.8, 0.55)
    buf.fillArticulatedLeg(37, 37, 46, 42, 2.0, 3.3, 2.7, 2.3, 1, -0.8, 0.55)
    buf.fillCapsule(22, 40, 38, 34, 8.5, 7.6, 1, 1.0)
    buf.fillEllipse(39, 34, 6.6, 6.2, 2, 1.4, 0, 0.16)
    buf.fillArticulatedLeg(21, 42, 11, 55, -1.4, 4.0, 3.2, 2.5, 1, 2.0, 0.55)
    buf.fillArticulatedLeg(39, 38, 49, 43, 2.4, 3.6, 2.9, 2.4, 1, 2.0, 0.55)
    drawFoxCollarBell(buf, 40, 31, -1.6)
    headX = 44
    headY = 21
    drawFoxHead(buf, headX, headY, expr, -2)
  } else if (anim === 'jumpDown') {
    // 补齐四足层次：前肢双腿前探缓冲着陆，后肢微收，尾巴高扬维持平衡
    expr = forceBlink ? 'blink' : 'normal'
    drawFoxTail(
      buf,
      [
        [20, 38],
        [13, 28],
        [10, 17],
        [16, 11],
      ],
      [4.5, 7.5, 8.8, 3.0],
    )
    buf.fillArticulatedLeg(24, 41, 20, 52, -1.4, 3.7, 3.0, 2.4, 1, -0.8, 0.55)
    buf.fillArticulatedLeg(37, 41, 44, 54, 0.6, 3.4, 2.8, 2.4, 1, -0.8, 0.55)
    buf.fillEllipse(31, 39, 12.6, 8.0, 1, 1.0, 0.16)
    buf.fillEllipse(40, 39, 6.5, 6.0, 2, 1.4, 0, 0.16)
    buf.fillArticulatedLeg(22, 42, 16, 54, -1.6, 4.0, 3.2, 2.5, 1, 2.0, 0.55)
    buf.fillArticulatedLeg(39, 42, 48, 56, 0.8, 3.6, 2.9, 2.5, 1, 2.0, 0.55)
    drawFoxCollarBell(buf, 40, 35, 1.2)
    headX = 43
    headY = 25
    drawFoxHead(buf, headX, headY, expr, 1.5)
  } else if (anim === 'drag') {
    // 整体上移 3px 杜绝底边裁切，四肢做弧线轻踢扑腾
    const flail = s * 3.4
    const kickX = c * 2.2
    expr = 'drag'
    drawFoxTail(
      buf,
      [
        [31, 45],
        [25 + flail * 0.4, 51],
        [21 + flail * 0.6, 55],
      ],
      [4.4, 7.0, 3.6],
      -1.5,
    )
    buf.fillEllipse(32, 38, 9.4, 12.0, 1, 1.0)
    buf.fillEllipse(32, 35, 6.4, 6.6, 2, 1.4)
    buf.fillArticulatedLeg(25, 37, 17 + kickX, 44 + flail, -1.6, 3.2, 2.7, 2.4, 1, 2.0, 0.5, -1)
    buf.fillArticulatedLeg(39, 37, 47 - kickX, 44 - flail, 1.6, 3.2, 2.7, 2.4, 1, 2.0, 0.5, 1)
    buf.fillArticulatedLeg(27, 46, 22 - kickX, 54 - flail, -1.2, 3.4, 2.8, 2.5, 1, 2.0, 0.5, -1)
    buf.fillArticulatedLeg(37, 46, 42 + kickX, 54 + flail, 1.2, 3.4, 2.8, 2.5, 1, 2.0, 0.5, 1)
    drawFoxCollarBell(buf, 32, 30, flail * 0.4)
    headX = 31
    headY = 19
    drawFoxHead(buf, headX, headY, 'drag')
  } else if (anim === 'swim') {
    // 严格校准狗刨物理：前伸入水 -> 底部向后推水（产生向前推力）-> 屈膝高收前移复位
    const bob = s * 1.1
    const wave = s * 2.4
    expr = forceBlink ? 'blink' : 'normal'

    // 对角肢协调划水（前近 + 后远 同相，前远 + 后近 反相）
    const fl = calcDogPaddle(phase, 41, 47.5 + bob, 4.6, 3.2, true)
    const fr = calcDogPaddle(phase + Math.PI, 39, 46.5 + bob, 4.4, 3.0, true)
    const rr = calcDogPaddle(phase, 23, 47.0 + bob, 5.2, 3.2, false)
    const rl = calcDogPaddle(phase + Math.PI, 21, 48.0 + bob, 5.4, 3.4, false)

    // 尾巴在水流中呈水平拖曳波浪，不违背水阻竖直朝天
    drawFoxTail(
      buf,
      [
        [21, 38 + bob],
        [14, 39 + bob + wave * 0.45],
        [8, 37 + bob - wave * 0.65],
        [5, 34 + bob + wave * 0.75],
      ],
      [4.5, 7.2, 8.2, 3.4],
      -1.0,
    )
    buf.fillArticulatedLeg(24, 41 + bob, rr.pawX, rr.pawY, rr.bendX, 3.6, 2.9, 2.4, 1, -0.8, 0.55)
    buf.fillArticulatedLeg(38, 40 + bob, fr.pawX, fr.pawY, fr.bendX, 3.4, 2.8, 2.4, 1, -0.8, 0.55)
    buf.fillEllipse(32, 38 + bob, 13.0, 7.2, 1, 1.0, 0.03)
    buf.fillEllipse(41, 37 + bob, 6.8, 6.0, 2, 1.5, 0, 0.16)
    buf.fillArticulatedLeg(22, 41 + bob, rl.pawX, rl.pawY, rl.bendX, 3.9, 3.1, 2.5, 1, 2.0, 0.55)
    buf.fillArticulatedLeg(40, 40 + bob, fl.pawX, fl.pawY, fl.bendX, 3.6, 2.9, 2.5, 1, 2.0, 0.55)
    drawFoxCollarBell(buf, 42, 34 + bob, -wave * 0.35)
    headX = 46
    headY = 26 + bob * 0.7
    drawFoxHead(buf, headX, headY, expr, -1.2)
  } else if (anim === 'shake') {
    // 真实出水甩毛：头部与躯干/尾巴反相扭转，四肢微张抓地稳固
    const jitter = s * 2.5
    expr = 'drag'
    drawFoxTail(
      buf,
      [
        [20, 42],
        [12, 35 - jitter * 0.8],
        [9 + jitter * 1.1, 24],
        [15 - jitter * 1.2, 15],
        [22 - jitter * 0.8, 13],
      ],
      [4.6, 7.8, 9.4, 7.6, 2.8],
    )
    buf.fillArticulatedLeg(23, 44, 20, 56, -1.2, 3.8, 3.1, 2.5, 1, -0.8, 0.56)
    buf.fillArticulatedLeg(37, 43, 40, 56, 0.4, 3.6, 3.0, 2.4, 1, -0.8, 0.56)
    buf.fillEllipse(30 - jitter * 0.45, 42, 12.6, 8.4, 1, 1.0)
    buf.fillEllipse(39 - jitter * 0.25, 40, 7.2, 7.2, 2, 1.4, 0, 0.16)
    buf.fillArticulatedLeg(25, 45, 23, 57, -1.2, 4.1, 3.3, 2.6, 1, 2.0, 0.56)
    buf.fillArticulatedLeg(39, 44, 42, 57, 0.5, 3.8, 3.1, 2.5, 1, 2.0, 0.56)
    drawFoxCollarBell(buf, 39 + jitter * 0.6, 36, jitter * 1.1)
    headX = 41 + jitter
    headY = 26
    drawFoxHead(buf, headX, headY, 'drag', -jitter * 1.5)
  }

  return { buf, headX, headY, expr, tiltedCurious }
}

// =========================================================================
// 角色二：博主头像同款「金眸圆眼玄墨黑猫」64×64 完整动作绘制器（白天常驻）
// =========================================================================

function drawCatTail(
  buf: PixelBuffer64,
  pts: readonly (readonly [number, number])[],
  zBase = -1.5,
) {
  const curve = sampleSmoothCurve(pts, 7)
  for (const [cx, cy, gt] of curve) {
    const r = 3.15 - gt * 0.72
    buf.fillEllipse(cx, cy, r, r, 1, zBase + gt * 0.25, 0, 0.14)
  }
}

function drawCatHead(
  buf: PixelBuffer64,
  hx: number,
  hy: number,
  expr: PixelExprMode = 'normal',
  earShift = 0,
  z = 4.0,
) {
  const rTilt = expr === 'curious' ? 2.8 : expr === 'drag' ? 4.0 : earShift
  const lTilt = expr === 'curious' ? -1.4 : expr === 'drag' ? -4.0 : -earShift

  // 警觉娇巧猫耳
  buf.fillTriangle(
    [hx + 11 + rTilt, hy - 16.5 + Math.abs(rTilt) * 0.38],
    [hx + 3, hy - 7],
    [hx + 12, hy - 3],
    1,
    z - 0.3,
  )
  buf.fillTriangle(
    [hx + 10 + rTilt * 0.8, hy - 13 + Math.abs(rTilt) * 0.3],
    [hx + 5, hy - 7],
    [hx + 10, hy - 5],
    3,
    z - 0.2,
  )

  buf.fillTriangle(
    [hx - 10 + lTilt, hy - 17.5 + Math.abs(lTilt) * 0.38],
    [hx - 12, hy - 4],
    [hx - 2, hy - 7],
    1,
    z + 0.25,
  )
  buf.fillTriangle(
    [hx - 9 + lTilt * 0.8, hy - 13.5 + Math.abs(lTilt) * 0.3],
    [hx - 10, hy - 5],
    [hx - 4, hy - 7],
    3,
    z + 0.3,
  )

  // 圆润黑猫脸蛋 + 两侧小小软绒颊毛
  buf.fillEllipse(hx, hy, 12.6, 10.6, 1, z, 0, 0.1)
  buf.fillEllipse(hx + 2, hy + 3.2, 11.4, 6.8, 1, z + 0.05, 0, 0.08)
  buf.fillTriangle([hx - 14.2, hy + 2.6], [hx - 10, hy], [hx - 10, hy + 5.5], 1, z + 0.06)
  buf.fillTriangle([hx + 14.5, hy + 2.8], [hx + 10, hy + 0.5], [hx + 10, hy + 5.8], 1, z + 0.06)

  // 极细 2px 猫须点缀
  buf.setPx(hx - 14, hy + 1, 9, 0.1, z + 0.4)
  buf.setPx(hx - 15, hy + 1, 9, -0.1, z + 0.4)
  buf.setPx(hx - 14, hy + 4, 9, 0.1, z + 0.4)
  buf.setPx(hx - 15, hy + 5, 9, -0.1, z + 0.4)
  buf.setPx(hx + 14, hy + 2, 9, 0.1, z + 0.4)
  buf.setPx(hx + 15, hy + 2, 9, -0.1, z + 0.4)
  buf.setPx(hx + 14, hy + 5, 9, 0.1, z + 0.4)
  buf.setPx(hx + 15, hy + 6, 9, -0.1, z + 0.4)

  // 博主头像灵魂：超大圆亮琥珀金眼 O O！
  const exL = Math.round(hx - 2)
  const exR = Math.round(hx + 7)
  const eyL = Math.round(hy + (expr === 'curious' ? -1 : 0))
  const eyR = Math.round(hy + (expr === 'curious' ? 1 : 0))

  if (expr === 'sleep' || expr === 'blink') {
    for (const [cx, cy] of [
      [exL, eyL],
      [exR, eyR],
    ] as const) {
      for (const [dx, dy] of [
        [-2, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
        [2, 0],
      ] as const) {
        buf.setPx(cx + dx, cy + dy, 4, 0.25, z + 0.8)
      }
    }
  } else if (expr === 'happy') {
    for (const [cx, cy] of [
      [exL, eyL],
      [exR, eyR],
    ] as const) {
      for (const [dx, dy] of [
        [-2, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
        [2, 1],
      ] as const) {
        buf.setPx(cx + dx, cy + dy, 5, 0.6, z + 0.8)
      }
    }
  } else if (expr === 'drag') {
    for (const [dx, dy] of [
      [-2, -2],
      [-1, -1],
      [0, 0],
      [-1, 1],
      [-2, 2],
    ] as const) {
      buf.setPx(exL + dx, eyL + dy, 5, 0.6, z + 0.8)
    }
    for (const [dx, dy] of [
      [2, -2],
      [1, -1],
      [0, 0],
      [1, 1],
      [2, 2],
    ] as const) {
      buf.setPx(exR + dx, eyR + dy, 5, 0.6, z + 0.8)
    }
  } else {
    for (const [cx, cy] of [
      [exL, eyL],
      [exR, eyR],
    ] as const) {
      buf.fillEllipse(cx, cy, 3.6, 3.7, 4, z + 0.7, 0, 0.28)
      buf.fillEllipse(cx, cy, 2.2, 2.3, 6, z + 0.8, 0, -0.2)
      buf.setPx(cx - 1, cy + 3, 5, 0.7, z + 0.82)
      buf.setPx(cx, cy + 3, 5, 0.85, z + 0.82)
      buf.setPx(cx + 1, cy + 3, 5, 0.7, z + 0.82)
      buf.setPx(cx - 1, cy - 1, 7, 1.0, z + 0.9)
      buf.setPx(cx + 1, cy + 1, 7, 1.0, z + 0.9)
    }
  }

  // 小粉鼻尖与小猫嘴
  buf.setPx(hx + 3, hy + 4, 8, 0.05, z + 0.85)
  if (expr === 'drag') {
    buf.setPx(hx + 3, hy + 6, 8, 0.35, z + 0.85)
    buf.setPx(hx + 4, hy + 6, 8, 0.35, z + 0.85)
  } else {
    buf.setPx(hx + 2, hy + 5, 3, 0.5, z + 0.85)
    buf.setPx(hx + 3, hy + 6, 3, 0.25, z + 0.85)
    buf.setPx(hx + 4, hy + 5, 3, 0.5, z + 0.85)
  }
}

function buildCatFrame(
  anim: PixelAnim64Name,
  frameIdx: number,
  totalFrames: number,
  forceBlink = false,
): RawBuiltFrame {
  const buf = new PixelBuffer64()
  const phase = (frameIdx / Math.max(1, totalFrames)) * Math.PI * 2
  const s = Math.sin(phase)
  const c = Math.cos(phase)

  let headX = 41
  let headY = 26
  let expr: PixelExprMode = 'normal'
  let tiltedCurious = false

  if (anim === 'idle' || anim === 'curious') {
    const breath = s * 0.6
    expr = forceBlink ? 'blink' : anim === 'curious' ? 'curious' : 'normal'
    tiltedCurious = anim === 'curious'
    const tipWag = s * 3.0
    drawCatTail(buf, [
      [21, 43],
      [13, 39],
      [9, 28],
      [14 + tipWag * 0.6, 18],
      [21 + tipWag, 16],
    ])
    buf.fillArticulatedLeg(24, 44, 22, 56, -1.0, 3.6, 3.0, 2.5, 2, -0.8)
    buf.fillArticulatedLeg(37, 43, 39, 56, -0.2, 3.5, 2.9, 2.4, 2, -0.8)
    buf.fillEllipse(31, 42 + breath * 0.4, 12.2, 8.2, 1, 1.0, 0, 0.08)
    buf.fillEllipse(39, 41 + breath * 0.4, 6.8, 6.8, 2, 1.3, 0, 0.08)
    buf.fillArticulatedLeg(26, 45, 25, 57, -1.0, 3.9, 3.1, 2.6, 1, 2.0)
    buf.fillArticulatedLeg(39, 44, 41, 57, -0.2, 3.6, 3.0, 2.5, 1, 2.0)
    headX = 41
    headY = 26 + breath
    drawCatHead(buf, headX, headY, expr, anim === 'idle' && frameIdx === 2 ? 1.5 : 0)
  } else if (anim === 'walk' || anim === 'trot') {
    const fast = anim === 'trot'
    const stride = fast ? 8.0 : 5.8
    const lift = fast ? 4.3 : 2.9
    // 重心起伏相位校准：过步最高、最大跨距最低
    const bob = -Math.abs(c) * (fast ? 1.7 : 1.0)
    expr = forceBlink ? 'blink' : 'normal'

    const flLift = Math.max(0, c)
    const frLift = Math.max(0, -c)
    const rlLift = Math.max(0, -c)
    const rrLift = Math.max(0, c)

    const flX = 39 + s * stride
    const flY = 57 - flLift * lift
    const frX = 37 - s * stride
    const frY = 56 - frLift * lift
    const rlX = 24 - s * stride
    const rlY = 57 - rlLift * lift
    const rrX = 23 + s * stride
    const rrY = 56 - rrLift * lift

    // 猫科柔韧关节弯折：前肢支撑近直微肘后、摆动腕前屈；后肢支撑跗后撑、摆动膝前收
    const flBend = -0.35 + flLift * 1.9
    const frBend = -0.35 + frLift * 1.9
    const rlBend = -1.1 + rlLift * 2.2
    const rrBend = -1.1 + rrLift * 2.2

    drawCatTail(buf, [
      [19, 42 + bob],
      [11, 37 + bob + s * 1.3],
      [8, 26 + bob],
      [13, 19 + bob + s * 1.8],
      [20, 18 + bob + s * 2.2],
    ])
    buf.fillArticulatedLeg(23, 43 + bob, rrX, rrY, rrBend, 3.6, 2.9, 2.4, 2, -0.8)
    buf.fillArticulatedLeg(37, 42 + bob, frX, frY, frBend, 3.4, 2.8, 2.4, 2, -0.8)
    buf.fillEllipse(31, 41 + bob, 12.8, 7.8, 1, 1.0, fast ? 0.07 : 0.03, 0.08)
    buf.fillArticulatedLeg(24, 44 + bob, rlX, rlY, rlBend, 3.9, 3.1, 2.6, 1, 2.0)
    buf.fillArticulatedLeg(39, 43 + bob, flX, flY, flBend, 3.6, 3.0, 2.5, 1, 2.0)
    headX = fast ? 44 : 43
    headY = 25 + bob * 0.85
    drawCatHead(buf, headX, headY, expr, fast ? -1.4 : 0)
  } else if (anim === 'sit' || anim === 'happy' || anim === 'lick') {
    const wag = s * (anim === 'happy' ? 4.5 : 2.5)
    const hop = anim === 'happy' ? -Math.abs(s) * 2.4 : 0
    expr = anim === 'happy' || anim === 'lick' ? 'happy' : forceBlink ? 'blink' : 'normal'

    drawCatTail(buf, [
      [21, 52 + hop],
      [12, 49 + hop],
      [10 + wag * 0.4, 38 + hop],
      [15 + wag, 29 + hop],
    ])
    buf.fillEllipse(29, 49 + hop, 10.6, 8.6, 1, 0.6, 0, 0.08)
    buf.fillEllipse(34, 42 + hop, 9.6, 11.2, 1, 1.2, -0.12, 0.08)
    buf.fillArticulatedLeg(37, 45 + hop, 39, 57 + hop, -0.2, 3.4, 2.9, 2.5, 1, 2.2)
    buf.fillCapsule(25, 51 + hop, 31, 57 + hop, 4.0, 2.7, 1, 1.9)

    const lickNod = anim === 'lick' ? Math.sin(phase * 2) * 1.1 : 0
    if (anim === 'lick') {
      const pawY = 32.0 + Math.sin(phase * 2) * 2.3
      const pawX = 44.5 + Math.cos(phase * 2) * 1.5
      buf.fillArticulatedLeg(39, 42, pawX, pawY, 1.4, 3.1, 2.7, 2.4, 1, 4.6)
      // 精致三瓣小粉肉垫
      buf.setPx(pawX, pawY, 8, 0.35, 4.8)
      buf.setPx(pawX - 1, pawY - 1, 8, 0.2, 4.8)
      buf.setPx(pawX + 1, pawY - 1, 8, 0.2, 4.8)
    } else {
      buf.fillArticulatedLeg(41, 45 + hop, 44, 57 + hop, -0.2, 3.4, 2.9, 2.5, 2, 1.8)
    }

    headX = 38 + (anim === 'lick' ? 1 : 0)
    headY = 25 + hop + lickNod
    drawCatHead(buf, headX, headY, expr, anim === 'happy' ? -s * 1.5 : 0)
  } else if (anim === 'stretch') {
    // 猫式伸懒腰：臀部高翘稳立、前胸贴地、前爪平贴地面滑前伸展
    const k = Math.sin((frameIdx / Math.max(1, totalFrames - 1)) * Math.PI)
    const dip = k * 8.2
    const rumpLift = -k * 2.4
    expr = k > 0.35 ? 'happy' : forceBlink ? 'blink' : 'normal'
    drawCatTail(buf, [
      [20, 36 + rumpLift],
      [16, 23 + rumpLift],
      [19, 13 + rumpLift * 0.6],
      [25, 10],
    ])
    buf.fillArticulatedLeg(21, 38 + rumpLift, 21, 56, -1.0, 3.9, 3.1, 2.6, 1, 1.8)
    buf.fillArticulatedLeg(24, 38 + rumpLift, 24, 56, -0.8, 3.6, 2.9, 2.4, 2, -0.8)
    buf.fillCapsule(22, 37 + rumpLift, 39, 43 + dip, 8.4, 6.8, 1, 1.0)
    buf.fillArticulatedLeg(39, 44 + dip, 46 + k * 7.5, 57, -1.6 * k, 3.4, 2.8, 2.4, 1, 2.0)
    buf.fillArticulatedLeg(37, 45 + dip, 43 + k * 7.0, 56, -1.4 * k, 3.2, 2.6, 2.3, 2, -0.5)
    headX = 43 + k * 2.2
    headY = 28 + dip * 0.85
    drawCatHead(buf, headX, headY, expr)
  } else if (anim === 'nap') {
    const breath = s * 0.85
    expr = 'sleep'
    buf.fillEllipse(30, 48 + breath * 0.4, 16.2, 10.0 - breath * 0.3, 1, 0.8, 0, 0.08)
    buf.fillEllipse(38, 46 + breath * 0.3, 11.2, 8.4, 1, 1.5, 0, 0.08)
    headX = 39
    headY = 39 + breath * 0.35
    drawCatHead(buf, headX, headY, 'sleep', 0, 3.0)
    drawCatTail(
      buf,
      [
        [15, 49],
        [19, 55],
        [32, 56],
        [45 + s * 1.1, 54],
      ],
      4.2,
    )
  } else if (anim === 'jumpUp') {
    // 补齐四足层次：猫科弹跳后肢蹬伸、前肢双爪收于胸前
    expr = forceBlink ? 'blink' : 'normal'
    drawCatTail(buf, [
      [19, 40],
      [11, 45],
      [8, 53],
      [14, 56],
    ])
    buf.fillArticulatedLeg(23, 41, 16, 53, -1.2, 3.5, 2.9, 2.4, 2, -0.8)
    buf.fillArticulatedLeg(37, 37, 46, 42, 1.9, 3.2, 2.6, 2.3, 2, -0.8)
    buf.fillCapsule(22, 40, 38, 34, 8.3, 7.3, 1, 1.0)
    buf.fillArticulatedLeg(21, 42, 12, 55, -1.4, 3.8, 3.0, 2.5, 1, 2.0)
    buf.fillArticulatedLeg(39, 38, 49, 43, 2.3, 3.5, 2.8, 2.4, 1, 2.0)
    headX = 44
    headY = 22
    drawCatHead(buf, headX, headY, expr, -2)
  } else if (anim === 'jumpDown') {
    // 补齐四足层次：猫科落地前双爪前探缓冲，尾巴高翘平衡
    expr = forceBlink ? 'blink' : 'normal'
    drawCatTail(buf, [
      [20, 38],
      [13, 27],
      [11, 17],
      [17, 13],
    ])
    buf.fillArticulatedLeg(24, 41, 20, 52, -1.3, 3.5, 2.9, 2.4, 2, -0.8)
    buf.fillArticulatedLeg(37, 41, 44, 54, 0.5, 3.3, 2.7, 2.4, 2, -0.8)
    buf.fillEllipse(31, 39, 12.4, 7.8, 1, 1.0, 0.16, 0.08)
    buf.fillArticulatedLeg(22, 42, 16, 54, -1.5, 3.8, 3.0, 2.5, 1, 2.0)
    buf.fillArticulatedLeg(39, 42, 48, 56, 0.7, 3.5, 2.8, 2.5, 1, 2.0)
    headX = 43
    headY = 25
    drawCatHead(buf, headX, headY, expr, 1.5)
  } else if (anim === 'drag') {
    // 整体上移 3px 杜绝底边裁切，四肢弧线轻踢露出超萌三瓣粉肉垫
    const flail = s * 3.4
    const kickX = c * 2.2
    expr = 'drag'
    drawCatTail(
      buf,
      [
        [31, 45],
        [26 + flail * 0.4, 51],
        [22 + flail * 0.6, 55],
      ],
      -1.5,
    )
    buf.fillEllipse(32, 38, 9.4, 11.8, 1, 1.0, 0, 0.08)
    const lpX = 17 + kickX
    const lpY = 44 + flail
    const rpX = 47 - kickX
    const rpY = 44 - flail
    const lbX = 22 - kickX
    const lbY = 54 - flail
    const rbX = 42 + kickX
    const rbY = 54 + flail
    buf.fillArticulatedLeg(25, 38, lpX, lpY, -1.5, 3.1, 2.6, 2.4, 1, 2.0, undefined, 6, -1)
    buf.fillArticulatedLeg(39, 38, rpX, rpY, 1.5, 3.1, 2.6, 2.4, 1, 2.0, undefined, 6, 1)
    buf.fillArticulatedLeg(27, 46, lbX, lbY, -1.2, 3.2, 2.7, 2.4, 1, 2.0, undefined, 6, -1)
    buf.fillArticulatedLeg(37, 46, rbX, rbY, 1.2, 3.2, 2.7, 2.4, 1, 2.0, undefined, 6, 1)
    for (const [px, py] of [
      [lpX, lpY],
      [rpX, rpY],
      [lbX, lbY],
      [rbX, rbY],
    ] as const) {
      buf.setPx(px, py, 8, 0.4, 2.5)
      buf.setPx(px - 1, py - 1, 8, 0.2, 2.5)
      buf.setPx(px + 1, py - 1, 8, 0.2, 2.5)
    }
    headX = 32
    headY = 19
    drawCatHead(buf, headX, headY, 'drag')
  } else if (anim === 'swim') {
    // 严格校准小猫狗刨物理：前伸入水 -> 底部向后划水推力 -> 屈膝高收前移复位！
    const bob = s * 1.1
    const wave = s * 2.4
    expr = forceBlink ? 'blink' : 'normal'

    const fl = calcDogPaddle(phase, 41, 47.5 + bob, 4.5, 3.2, true)
    const fr = calcDogPaddle(phase + Math.PI, 39, 46.5 + bob, 4.3, 3.0, true)
    const rr = calcDogPaddle(phase, 23, 47.0 + bob, 5.0, 3.2, false)
    const rl = calcDogPaddle(phase + Math.PI, 21, 48.0 + bob, 5.2, 3.4, false)

    // 猫尾在水下顺水流水平摇曳平衡，不再僵硬竖直朝天
    drawCatTail(
      buf,
      [
        [21, 38 + bob],
        [14, 39 + bob + wave * 0.45],
        [8, 37 + bob - wave * 0.65],
        [5, 34 + bob + wave * 0.75],
      ],
      -1.0,
    )
    buf.fillArticulatedLeg(24, 41 + bob, rr.pawX, rr.pawY, rr.bendX, 3.4, 2.8, 2.3, 2, -0.8)
    buf.fillArticulatedLeg(38, 40 + bob, fr.pawX, fr.pawY, fr.bendX, 3.3, 2.7, 2.3, 2, -0.8)
    buf.fillEllipse(32, 38 + bob, 12.8, 7.2, 1, 1.0, 0.03, 0.08)
    buf.fillArticulatedLeg(22, 41 + bob, rl.pawX, rl.pawY, rl.bendX, 3.7, 3.0, 2.4, 1, 2.0)
    buf.fillArticulatedLeg(40, 40 + bob, fl.pawX, fl.pawY, fl.bendX, 3.5, 2.9, 2.4, 1, 2.0)
    headX = 46
    headY = 26 + bob * 0.7
    drawCatHead(buf, headX, headY, expr, -1.2)
  } else if (anim === 'shake') {
    // 真实出水甩毛：头与躯干/猫尾反相高频扭转，四肢扎稳
    const jitter = s * 2.5
    expr = 'drag'
    drawCatTail(buf, [
      [21, 43],
      [13, 38 - jitter * 0.8],
      [10 + jitter * 1.1, 27],
      [16 - jitter * 1.2, 18],
    ])
    buf.fillArticulatedLeg(24, 44, 21, 56, -1.0, 3.6, 3.0, 2.5, 2, -0.8)
    buf.fillArticulatedLeg(37, 43, 40, 56, 0.4, 3.5, 2.9, 2.4, 2, -0.8)
    buf.fillEllipse(31 - jitter * 0.45, 42, 12.4, 8.2, 1, 1.0, 0, 0.08)
    buf.fillArticulatedLeg(26, 45, 24, 57, -1.0, 3.9, 3.1, 2.6, 1, 2.0)
    buf.fillArticulatedLeg(39, 44, 42, 57, 0.5, 3.6, 3.0, 2.5, 1, 2.0)
    headX = 41 + jitter
    headY = 26
    drawCatHead(buf, headX, headY, 'drag', -jitter * 1.5)
  }

  return { buf, headX, headY, expr, tiltedCurious }
}

// =========================================================================
// 动画帧数与帧率配置 + 惰性缓存图集构建器
// =========================================================================

export const PIXEL_ANIM64_META: Record<PixelAnim64Name, { fps: number; count: number }> = {
  idle: { fps: 3.2, count: 6 },
  walk: { fps: 10.5, count: 8 },
  trot: { fps: 13.5, count: 8 },
  sit: { fps: 3.0, count: 6 },
  lick: { fps: 5.5, count: 6 },
  stretch: { fps: 4.0, count: 6 },
  nap: { fps: 2.2, count: 4 },
  jumpUp: { fps: 6.0, count: 1 },
  jumpDown: { fps: 6.0, count: 1 },
  drag: { fps: 11.0, count: 4 },
  swim: { fps: 9.0, count: 8 }, // 8 帧狗刨循环更顺滑流畅
  happy: { fps: 8.0, count: 4 },
  curious: { fps: 3.0, count: 4 },
  shake: { fps: 14.0, count: 4 },
}

export type BakedAtlas64 = Record<PixelAnim64Name, BakedFrame64[]>

const atlasCache = new Map<string, BakedAtlas64>()

/**
 * 获取或按需烘焙指定物种与昼夜模式的 64×64 完整像素动画图集（含同步眨眼帧）
 */
export function getBakedPixelAtlas64(
  species: PixelPetSpecies,
  isNight: boolean,
): BakedAtlas64 {
  const key = `${species}_${isNight ? 'night' : 'day'}`
  const existing = atlasCache.get(key)
  if (existing) return existing

  const palette =
    species === 'black_cat'
      ? isNight
        ? CAT_PALETTE_NIGHT
        : CAT_PALETTE_DAY
      : isNight
        ? FOX_PALETTE_NIGHT
        : FOX_PALETTE_DAY
  const isDarkCoat = species === 'black_cat'

  const atlas = {} as BakedAtlas64
  const animNames = Object.keys(PIXEL_ANIM64_META) as PixelAnim64Name[]
  for (const name of animNames) {
    const { count } = PIXEL_ANIM64_META[name]
    const frames: BakedFrame64[] = []
    for (let i = 0; i < count; i++) {
      const built =
        species === 'black_cat'
          ? buildCatFrame(name, i, count, false)
          : buildFoxFrame(name, i, count, false)

      let blinkCanvas: HTMLCanvasElement | undefined
      if (built.expr === 'normal' || built.expr === 'curious') {
        const blinkBuilt =
          species === 'black_cat'
            ? buildCatFrame(name, i, count, true)
            : buildFoxFrame(name, i, count, true)
        blinkCanvas = blinkBuilt.buf.bakeToCanvas(palette, isDarkCoat)
      }

      frames.push({
        canvas: built.buf.bakeToCanvas(palette, isDarkCoat),
        blinkCanvas,
        headX: built.headX,
        headY: built.headY,
        expr: built.expr,
        tiltedCurious: built.tiltedCurious,
      })
    }
    atlas[name] = frames
  }

  atlasCache.set(key, atlas)
  return atlas
}
