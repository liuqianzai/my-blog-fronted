/**
 * 桌宠与博客风流水景（WindStreamlines）双向场景交互桥接层
 *
 * 职责：
 * 1. 水景 -> 桌宠：实时同步水位曲线、潜入水下/池底进度、风场强弱及可交互自然实体（花瓣、竹叶、萤火虫、游鱼、落水铜钱）
 * 2. 桌宠 -> 水景：下发真实水面涟漪、飞溅水花、水下升腾气泡、惊鱼/拍叶/戏萤反馈指令
 */

export type SceneEntityKind = 'petal' | 'bamboo' | 'firefly' | 'fish' | 'coin'

export interface SceneTargetEntity {
  kind: SceneEntityKind
  index: number
  x: number
  y: number
  vx: number
  vy: number
}

export interface SceneEnvironmentSnapshot {
  active: boolean
  width: number
  height: number
  time: number
  isNight: boolean
  scrollProgress: number
  underwaterProgress: number
  pondBedProgress: number
  windFlow: number
  fallingCoin: {
    x: number
    y: number
    state: 'falling' | 'flattening' | 'resting'
  } | null
}

export type PetSceneCommand =
  | {
      type: 'ripple'
      x: number
      y: number
      strength: number
      color?: string
    }
  | {
      type: 'splash'
      x: number
      y: number
      count: number
      strength: number
    }
  | {
      type: 'bubble'
      x: number
      y: number
      count: number
    }
  | {
      type: 'disturb'
      kind: SceneEntityKind
      index: number
      petX: number
      petY: number
    }

const envSnapshot: SceneEnvironmentSnapshot = {
  active: false,
  width: typeof window !== 'undefined' ? window.innerWidth : 1280,
  height: typeof window !== 'undefined' ? window.innerHeight : 720,
  time: 0,
  isNight: false,
  scrollProgress: 0,
  underwaterProgress: 0,
  pondBedProgress: 0,
  windFlow: 1.0,
  fallingCoin: null,
}

let shoreSampler: ((x: number) => number) | null = null
let sceneTargets: SceneTargetEntity[] = []
const commandQueue: PetSceneCommand[] = []
const MAX_COMMAND_QUEUE = 48

// 桌宠当前视口位置同步（供水景按需感知避让或微扰）
let petPositionState = {
  active: false,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  inWater: false,
}

/**
 * 由 WindStreamlines 注册水岸曲线采样器
 */
export function registerWaterShoreSampler(fn: ((x: number) => number) | null) {
  shoreSampler = fn
  if (!fn) {
    envSnapshot.active = false
    sceneTargets = []
  }
}

/**
 * 由 WindStreamlines 每帧同步水文环境状态与可交互目标
 */
export function updateSceneEnvironment(
  snapshot: Omit<SceneEnvironmentSnapshot, 'active'>,
  targets: SceneTargetEntity[],
) {
  envSnapshot.active = true
  envSnapshot.width = snapshot.width
  envSnapshot.height = snapshot.height
  envSnapshot.time = snapshot.time
  envSnapshot.isNight = snapshot.isNight
  envSnapshot.scrollProgress = snapshot.scrollProgress
  envSnapshot.underwaterProgress = snapshot.underwaterProgress
  envSnapshot.pondBedProgress = snapshot.pondBedProgress
  envSnapshot.windFlow = snapshot.windFlow
  envSnapshot.fallingCoin = snapshot.fallingCoin
  sceneTargets = targets
}

/**
 * 读取当前水景环境只读快照
 */
export function getSceneEnvironment(): Readonly<SceneEnvironmentSnapshot> {
  return envSnapshot
}

/**
 * 获取指定 x 坐标处的实时水岸高度（未挂载水景时返回默认安全水面线）
 */
export function getSceneWaterShoreY(x: number): number {
  if (shoreSampler && envSnapshot.active) {
    return shoreSampler(x)
  }
  const h = typeof window !== 'undefined' ? window.innerHeight : 720
  return h * 0.72
}

/**
 * 读取当前场景中可供桌宠追踪互动的自然实体快照
 */
export function getSceneTargetEntities(): readonly SceneTargetEntity[] {
  return sceneTargets
}

/**
 * 同步桌宠当前状态到桥接层
 */
export function updatePetScenePresence(state: {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  inWater: boolean
}) {
  petPositionState = state
}

export function getPetScenePresence() {
  return petPositionState
}

function enqueueCommand(cmd: PetSceneCommand) {
  if (!envSnapshot.active) return
  if (commandQueue.length >= MAX_COMMAND_QUEUE) {
    commandQueue.shift()
  }
  commandQueue.push(cmd)
}

/**
 * 桌宠在真实水面上激起一圈波纹涟漪
 */
export function emitPetWaterRipple(x: number, y: number, strength = 1.0, color?: string) {
  enqueueCommand({ type: 'ripple', x, y, strength, color })
}

/**
 * 桌宠落水或戏水时激起飞溅晶莹水珠
 */
export function emitPetWaterSplash(x: number, y: number, count = 5, strength = 1.0) {
  enqueueCommand({ type: 'splash', x, y, count, strength })
}

/**
 * 桌宠潜泳或吐泡时在水下生成晶莹上升气泡
 */
export function emitPetWaterBubble(x: number, y: number, count = 2) {
  enqueueCommand({ type: 'bubble', x, y, count })
}

/**
 * 桌宠扑中花瓣/竹叶、惊动游鱼或戏弄萤火虫时下发物理扰动
 */
export function emitPetDisturbEntity(
  kind: SceneEntityKind,
  index: number,
  petX: number,
  petY: number,
) {
  enqueueCommand({ type: 'disturb', kind, index, petX, petY })
}

/**
 * 由 WindStreamlines 每帧批量取出并清空桌宠发出的场景指令
 */
export function drainPetSceneCommands(): PetSceneCommand[] {
  if (commandQueue.length === 0) return []
  return commandQueue.splice(0, commandQueue.length)
}
