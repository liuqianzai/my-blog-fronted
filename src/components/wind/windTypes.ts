export interface DayNatureItem {
  kind: 'sakura' | 'peach' | 'leaf-green' | 'leaf-gold'
  x: number
  y: number
  vx: number
  vy: number
  baseSize: number
  rotation: number
  rotSpeed: number
  pitchAngle: number
  pitchSpeed: number
  rollAngle: number
  rollSpeed: number
  swayPhase: number
  swaySpeed: number
  swayAmp: number
  alpha: number
  maxAlpha: number
  depth: number
  lift: number
  state: 'airborne' | 'floating'
  waterY: number
  depthRatio: number
  floatTimer: number
}

export interface NightNatureItem {
  kind: 'bamboo' | 'night-petal'
  x: number
  y: number
  vx: number
  vy: number
  baseSize: number
  rotation: number
  rotSpeed: number
  pitchAngle: number
  pitchSpeed: number
  rollAngle: number
  rollSpeed: number
  swayPhase: number
  swaySpeed: number
  swayAmp: number
  alpha: number
  maxAlpha: number
  depth: number
  lift: number
  state: 'airborne' | 'floating'
  waterY: number
  depthRatio: number
  floatTimer: number
}

export interface WaterRipple {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
  maxAlpha: number
  growthSpeed: number
  mode: 'day' | 'night'
  color: string
}

export interface WaterSplash {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  alpha: number
  color: string
}

export interface SunDust {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  alpha: number
  maxAlpha: number
  pulsePhase: number
  pulseSpeed: number
  depth: number
  seed: number
}

export interface NightFirefly {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  alpha: number
  maxAlpha: number
  pulsePhase: number
  pulseSpeed: number
  colorTheme: 'cyan' | 'gold' | 'azure'
  floatAngle: number
  depth: number
}

export interface PondBubble {
  x: number
  y: number
  vy: number
  radius: number
  alpha: number
  wobblePhase: number
  wobbleSpeed: number
}

export interface PondPebble {
  xRatio: number
  yOffset: number
  radiusX: number
  radiusY: number
  rotation: number
  shade: number
  tone: 'warm' | 'slate' | 'moss' | 'ivory'
  bumpiness: number
}

export interface PondRock {
  xRatio: number
  yOffset: number
  width: number
  height: number
  mossRatio: number
  seed: number
}

export interface LotusStem {
  baseXRatio: number
  topXRatio: number
  padRadiusX: number
  padRadiusY: number
  notchAngle: number
  swayPhase: number
  hasBud: boolean
}

export interface UnderwaterPlankton {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  alpha: number
  phase: number
  speed: number
  depth: number
}

export interface MinnowMember {
  offsetX: number
  offsetY: number
  size: number
  phaseOffset: number
}

export interface MinnowSchool {
  x: number
  y: number
  vx: number
  vy: number
  direction: 1 | -1
  depthRatio: number
  wavePhase: number
  members: MinnowMember[]
}

export interface MoonJellyfish {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  pulsePhase: number
  pulseSpeed: number
  tilt: number
  alpha: number
  tint: 'cyan' | 'violet' | 'ice'
}

export interface SunkenDriftLeaf {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rotation: number
  rotSpeed: number
  swayPhase: number
  alpha: number
  kind: 'petal' | 'leaf'
}

export interface PondFish {
  x: number
  y: number
  vx: number
  baseSpeed: number
  vy: number
  size: number
  depthRatio: number
  swimPhase: number
  swimSpeed: number
  direction: 1 | -1
  colorType: 'kohaku' | 'gold' | 'cyan' | 'azure'
  tailFinAngle: number
  fleeBoost: number
}

export interface FallingCoin {
  x: number
  y: number
  vx: number
  vy: number
  state: 'falling' | 'flattening' | 'resting'
  targetBedY: number
  splashed: boolean
  alpha: number
  flattenProgress: number
  spinAngle: number
  spinVel: number
  glint: number
}

export function getWaterHeight(h: number, scrollProgress: number): number {
  const baseRatio = 0.30
  const maxRatio = 0.95
  const ratio = baseRatio + (maxRatio - baseRatio) * scrollProgress
  return Math.max(180, Math.floor(h * ratio))
}

export function getWaterBaseLevel(h: number, scrollProgress: number): number {
  return h - getWaterHeight(h, scrollProgress)
}

export function getWaterShoreY(
  x: number,
  w: number,
  h: number,
  scrollProgress: number,
  time = 0
): number {
  const baseLevel = getWaterBaseLevel(h, scrollProgress)
  const normX = x / Math.max(1, w)
  const wave1 = Math.sin(normX * Math.PI * 2.2 - 0.4) * 22
  const wave2 = Math.cos(normX * Math.PI * 4.0 + 0.6) * 9
  const breathing = Math.sin(time * 0.8 + normX * 3.5) * 3.2
  return baseLevel + wave1 + wave2 + breathing
}

export function getItemWaterY(
  x: number,
  depthRatio: number,
  w: number,
  h: number,
  scrollProgress: number,
  time = 0
): number {
  const shoreY = getWaterShoreY(x, w, h, scrollProgress, time)
  const availableDepth = h - shoreY - 24
  return shoreY + 16 + depthRatio * Math.max(25, availableDepth)
}

export function getAtmosphericWind(x: number, y: number, t: number) {
  const waveX =
    Math.sin(x * 0.0018 + t * 0.9 + y * 0.0008) * 0.8 +
    Math.cos(x * 0.0035 - t * 0.6) * 0.4
  const waveY =
    Math.sin(x * 0.0022 + t * 1.1) * 0.45 +
    Math.cos(y * 0.0028 - t * 0.7) * 0.25
  return { waveX, waveY }
}
