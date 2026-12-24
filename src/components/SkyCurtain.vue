<template>
  <div
    v-if="visible"
    class="curtain-portal-root fixed inset-0 z-[9999] overflow-hidden select-none font-sans"
    :class="{
      'pointer-events-none': isPassingThrough,
      'reduced-fade-out': isReducedFading
    }"
    @mousemove="onPointerMove"
  >
    <!-- ========================================== -->
    <!-- 分支一：黑夜模式（观星裂空） -->
    <!-- ========================================== -->
    <template v-if="curtainIsDark">
      <!-- 上/左裂片（待机与跟拍期单画布完整展示，裂开瞬间按流星轴线分离） -->
      <div class="curtain-shard absolute inset-0" :style="shardTopStyle">
        <div class="absolute inset-0 bg-night" :style="nightCurtainDragStyle">
          <canvas ref="canvasTopRef" class="w-full h-full block"></canvas>
        </div>
      </div>

      <!-- 下/右裂片（仅在裂开阶段显示，零冗余绘制） -->
      <div v-show="nightStage === 'splitting'" class="curtain-shard absolute inset-0" :style="shardBottomStyle">
        <div class="absolute inset-0 bg-night" :style="nightCurtainDragStyle">
          <canvas ref="canvasBottomRef" class="w-full h-full block"></canvas>
        </div>
      </div>

      <!-- 贴合真实流星轨迹的斜切光刃爆闪层 -->
      <svg
        v-if="nightStage === 'splitting' && nightFlash > 0.01"
        class="absolute inset-0 w-full h-full pointer-events-none z-20"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        :style="{ opacity: nightFlash }"
      >
        <defs>
          <linearGradient id="nightRiftGrad" :x1="`${nightRift.x1Pct}%`" y1="0%" :x2="`${nightRift.x2Pct}%`" y2="100%">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.15" />
            <stop offset="30%" stop-color="#e0f2fe" stop-opacity="0.95" />
            <stop offset="55%" stop-color="#ffffff" stop-opacity="1" />
            <stop offset="85%" stop-color="#fde047" stop-opacity="0.8" />
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.15" />
          </linearGradient>
          <filter id="nightRiftGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <!-- 外层柔光 -->
        <line
          :x1="nightRift.x1Pct"
          :y1="nightRift.y1Pct"
          :x2="nightRift.x2Pct"
          :y2="nightRift.y2Pct"
          stroke="#38bdf8"
          :stroke-width="2.6 * nightFlash"
          stroke-opacity="0.45"
          filter="url(#nightRiftGlow)"
        />
        <!-- 核心炽白光刃 -->
        <line
          :x1="nightRift.x1Pct"
          :y1="nightRift.y1Pct"
          :x2="nightRift.x2Pct"
          :y2="nightRift.y2Pct"
          stroke="url(#nightRiftGrad)"
          :stroke-width="0.75 * nightFlash + 0.15"
          filter="url(#nightRiftGlow)"
        />
      </svg>

      <!-- 黑夜克制电影暗角，聚焦中心星海（裂开阶段自动褪去避免边缘痕迹） -->
      <div
        v-if="nightStage !== 'splitting'"
        class="absolute inset-0 pointer-events-none night-vignette"
        :style="nightCurtainDragStyle"
      ></div>

      <!-- 黑夜交互与 HUD 层 -->
      <div
        class="absolute inset-0 z-10 flex flex-col items-center justify-between p-6 sm:p-9 transition-opacity duration-500 pointer-events-auto"
        :class="{
          'cursor-pointer': nightStage === 'idle',
          'curtain-dragging': isDragging
        }"
        :style="[nightHudStyle, { opacity: nightHudOpacity }]"
        @click="onNightScreenClick"
        @mousedown="startDrag"
        @touchstart="startDragTouch"
      >
        <!-- 顶部状态与跳过按钮 -->
        <div class="w-full flex items-center justify-between text-xs tracking-wider font-mono text-white/75 pointer-events-auto hud-stagger-1">
          <div class="flex items-center space-x-2.5">
            <span class="w-2 h-2 rounded-full bg-sky-400 status-dot-breathe shadow-[0_0_10px_rgba(56,189,248,0.85)]"></span>
            <span class="uppercase tracking-[0.22em] text-[11px] sm:text-xs">
              {{ nightStage === 'idle' ? 'NIGHT SKY OBSERVATORY' : 'METEOR RIFT TRANSITION' }}
            </span>
          </div>
          <div class="flex items-center" @click.stop>
            <button
              type="button"
              @click.stop="skipToHome"
              class="px-4 py-1.5 rounded-full text-xs font-medium backdrop-blur-md transition-all duration-200 bg-white/12 hover:bg-white/25 text-white/90 hover:text-white border border-white/20"
            >
              跳过
            </button>
          </div>
        </div>

        <!-- 居中封面标题 -->
        <div class="text-center max-w-xl mx-auto pointer-events-none px-4">
          <div
            class="transition-transform duration-700 ease-out"
            :class="nightStage === 'tracking' ? 'scale-[1.04]' : 'scale-100'"
          >
            <h1 class="hud-stagger-2 text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight drop-shadow-[0_4px_28px_rgba(125,211,252,0.28)]">
              {{ siteTitle }}
            </h1>
            <div class="hud-stagger-2 mx-auto my-4 w-12 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-sky-300/75 to-transparent"></div>
            <p class="hud-stagger-3 text-xs sm:text-sm md:text-base text-slate-200/80 font-light max-w-md mx-auto leading-relaxed">
              {{ nightStage === 'idle' ? '星河静默流转，轻触夜空唤醒流星，或向上拉开幕布进入。' : '流星划破苍穹，主页正在眼前展开' }}
            </p>
          </div>
        </div>

        <!-- 底部上拉引导 -->
        <div
          v-if="nightStage === 'idle'"
          class="hud-stagger-4 flex flex-col items-center justify-center pointer-events-auto cursor-grab active:cursor-grabbing group pb-2"
          @click.stop="openCurtainDirectly"
        >
          <div class="flex flex-col items-center text-xs space-y-1.5 transition-transform duration-300 group-hover:-translate-y-1 text-white/75 group-hover:text-white">
            <svg class="w-4 h-4 gentle-float" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M5 15l7-7 7 7" />
            </svg>
            <span class="tracking-[0.2em] font-medium text-[11px] sm:text-xs">向上拉动或点击直接进入</span>
          </div>
          <div class="mt-2.5 w-16 h-1 rounded-full backdrop-blur-md transition-all duration-300 group-hover:w-24 bg-white/35 group-hover:bg-white/65"></div>
        </div>
        <div v-else class="h-12"></div>
      </div>
    </template>

    <!-- ========================================== -->
    <!-- 分支二：白天模式（晨曦果园 + 落点光圈揭幕） -->
    <!-- ========================================== -->
    <template v-else>
      <div
        class="absolute inset-0 bg-day overflow-hidden"
        :class="{
          'curtain-dragging': isDragging,
          'cursor-pointer': dayStage === 'idle'
        }"
        :style="dayRootStyle"
        @click="onDayScreenClick"
        @mousedown="startDrag"
        @touchstart="startDragTouch"
      >
        <!-- 晨曦果园 Canvas 主场景 -->
        <canvas ref="canvasDayRef" class="absolute inset-0 w-full h-full block pointer-events-none"></canvas>

        <!-- 左上角柔焦晨曦光核（与黑夜观象台大气光晕风格统一，无生硬圆边） -->
        <div class="absolute inset-0 pointer-events-none overflow-hidden">
          <div class="absolute -top-14 -left-14 md:-top-8 md:-left-4 w-64 h-64 md:w-80 md:h-80 rounded-full sun-atmosphere sun-glow-breathe"></div>
        </div>

        <!-- 白天极轻柔电影边缘景深微框 -->
        <div class="absolute inset-0 pointer-events-none day-vignette"></div>

        <!-- 白天交互与 HUD 层 -->
        <div
          class="absolute inset-0 z-10 flex flex-col items-center justify-between p-6 sm:p-9 pointer-events-none transition-opacity duration-500"
          :style="{ opacity: dayHudOpacity }"
        >
          <!-- 顶部状态与跳过按钮 -->
          <div class="w-full flex items-center justify-between text-xs tracking-wider font-mono text-slate-700/85 pointer-events-auto hud-stagger-1">
            <div class="flex items-center space-x-2.5">
              <span class="w-2 h-2 rounded-full bg-amber-500 status-dot-breathe shadow-[0_0_10px_rgba(245,158,11,0.75)]"></span>
              <span class="uppercase tracking-[0.22em] font-semibold text-[11px] sm:text-xs">
                {{ dayStage === 'idle' ? 'SUNLIT ORCHARD' : 'INSPIRATION IN MOTION' }}
              </span>
            </div>
            <div class="flex items-center" @click.stop>
              <button
                type="button"
                @click.stop="skipToHome"
                class="px-4 py-1.5 rounded-full text-xs font-medium backdrop-blur-md transition-all duration-200 bg-white/75 hover:bg-white text-slate-700 hover:text-slate-900 border border-white/80 shadow-sm"
              >
                跳过
              </button>
            </div>
          </div>

          <!-- 居中封面标题 -->
          <div
            class="max-w-xl mx-auto text-center my-auto px-4 transition-transform duration-700 ease-out"
            :style="{ transform: `scale(${dayStage === 'tracking' ? 1.04 : 1})` }"
          >
            <h1 class="hud-stagger-2 text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-slate-800 drop-shadow-[0_2px_18px_rgba(255,255,255,0.92)]">
              {{ siteTitle }}
            </h1>
            <div class="hud-stagger-2 mx-auto my-4 w-12 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-amber-500/65 to-transparent"></div>
            <p class="hud-stagger-3 text-xs sm:text-sm md:text-base text-slate-600/90 max-w-md mx-auto leading-relaxed">
              {{ daySubtitle }}
            </p>
          </div>

          <!-- 底部上拉引导（贴合深松绿前景草坡，与黑夜底部轻盈光条对称统一） -->
          <div
            v-if="dayStage === 'idle'"
            class="hud-stagger-4 flex flex-col items-center justify-center pointer-events-auto cursor-grab active:cursor-grabbing group pb-2"
            @click.stop="openCurtainDirectly"
          >
            <div class="flex flex-col items-center text-xs space-y-1.5 transition-transform duration-300 group-hover:-translate-y-1 text-white/85 group-hover:text-white drop-shadow-[0_1px_6px_rgba(12,39,31,0.5)]">
              <svg class="w-4 h-4 gentle-float" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M5 15l7-7 7 7" />
              </svg>
              <span class="tracking-[0.2em] font-medium text-[11px] sm:text-xs">向上拉动或点击直接进入</span>
            </div>
            <div class="mt-2.5 w-16 h-1 rounded-full backdrop-blur-md transition-all duration-300 group-hover:w-24 bg-white/45 group-hover:bg-white/80"></div>
          </div>
          <div v-else class="h-12"></div>
        </div>
      </div>

      <!-- 白天苹果落点扩张的暖金晨光波环 -->
      <div
        v-if="dayStage === 'revealing'"
        class="absolute inset-0 pointer-events-none z-20"
        :style="dayRevealHaloStyle"
      ></div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { isDark } from '../utils/theme'
import { getConfigValue } from '../utils/config'
import { NightSceneEngine, type NightStage, type NightRiftLine } from './curtain/nightScene'
import { DaySceneEngine, type DayStage } from './curtain/dayScene'

const visible = ref(false)
// 锁定幕布开启瞬间的昼夜分支，避免开屏播放期间主题异步切换导致画布卸载白屏
const curtainIsDark = ref(isDark.value)
const siteTitle = computed(() => getConfigValue('site_title', "Liu Yang's Blog"))
const isReducedFading = ref(false)

// 黑夜状态
const canvasTopRef = ref<HTMLCanvasElement | null>(null)
const canvasBottomRef = ref<HTMLCanvasElement | null>(null)
const nightStage = ref<NightStage>('idle')
const nightSplitProgress = ref(0)
const nightFlash = ref(0)
const nightRift = ref<NightRiftLine>({
  x1Pct: 90,
  y1Pct: 0,
  x2Pct: 10,
  y2Pct: 100,
  nx: -0.78,
  ny: -0.62
})
let nightEngine: NightSceneEngine | null = null

// 白天状态
const canvasDayRef = ref<HTMLCanvasElement | null>(null)
const dayStage = ref<DayStage>('idle')
const dayRevealProgress = ref(0)
const dayRevealOrigin = ref({ xPct: 72, yPct: 82 })
const isHoveringApple = ref(false)
let dayEngine: DaySceneEngine | null = null

// 通用拖拽与手势状态
const dragProgress = ref(0)
const isDragging = ref(false)
let dragStartY = 0
let pointerDownPos = { x: 0, y: 0 }
let dragAnimFrame: number | null = null
let wheelAccumulator = 0
let wheelResetTimer: number | null = null

const isPassingThrough = computed(() => {
  if (isReducedFading.value) return true
  if (curtainIsDark.value) {
    return nightStage.value === 'splitting' || nightStage.value === 'ended'
  }
  return dayStage.value === 'revealing' || dayStage.value === 'ended'
})

const daySubtitle = computed(() => {
  if (dayStage.value !== 'idle') {
    return '苹果自枝头轻落，灵感随晨光漫开'
  }
  if (isHoveringApple.value) {
    return '轻点这颗苹果，开启今日的阅读时光'
  }
  return '清风拂过树梢，点击任意苹果或向上拉开幕布进入。'
})

// 缓动函数
function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4)
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// ==========================================
// 黑夜模式动态样式
// ==========================================
const nightCurtainDragStyle = computed(() => {
  if (nightStage.value === 'idle' && dragProgress.value > 0) {
    return {
      transform: `translate3d(0, -${dragProgress.value * 100}%, 0)`,
      opacity: 1 - dragProgress.value * 0.35
    }
  }
  return {}
})

const nightHudStyle = computed(() => {
  if (nightStage.value === 'idle' && dragProgress.value > 0) {
    return {
      transform: `translate3d(0, -${dragProgress.value * 100}%, 0)`
    }
  }
  return {}
})

const nightHudOpacity = computed(() => {
  if (nightStage.value === 'splitting') return Math.max(0, 1 - nightSplitProgress.value * 3.2)
  if (nightStage.value === 'ended') return 0
  return 1
})

const shardTopStyle = computed(() => {
  if (nightStage.value !== 'splitting') return {}
  const { x1Pct, x2Pct, nx, ny } = nightRift.value
  const eased = easeOutQuart(nightSplitProgress.value)
  const dist = eased * 112
  const dx = nx * dist
  const dy = ny * dist
  const rot = eased * -2.8
  const scale = 1 + eased * 0.04

  return {
    clipPath: `polygon(-2% -2%, ${x1Pct.toFixed(2)}% -2%, ${x2Pct.toFixed(2)}% 102%, -2% 102%)`,
    transform: `translate3d(${dx.toFixed(2)}%, ${dy.toFixed(2)}%, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
    opacity: Math.max(0, 1 - eased * 0.35)
  }
})

const shardBottomStyle = computed(() => {
  if (nightStage.value !== 'splitting') return {}
  const { x1Pct, x2Pct, nx, ny } = nightRift.value
  const eased = easeOutQuart(nightSplitProgress.value)
  const dist = eased * 112
  const dx = -nx * dist
  const dy = -ny * dist
  const rot = eased * 2.8
  const scale = 1 + eased * 0.04

  return {
    clipPath: `polygon(${x1Pct.toFixed(2)}% -2%, 102% -2%, 102% 102%, ${x2Pct.toFixed(2)}% 102%)`,
    transform: `translate3d(${dx.toFixed(2)}%, ${dy.toFixed(2)}%, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
    opacity: Math.max(0, 1 - eased * 0.35)
  }
})

// ==========================================
// 白天模式动态样式（含落点晨雾光圈遮罩）
// ==========================================
const dayRootStyle = computed(() => {
  if (dayStage.value === 'idle' && dragProgress.value > 0) {
    return {
      transform: `translate3d(0, -${dragProgress.value * 100}%, 0)`,
      opacity: 1 - dragProgress.value * 0.35
    }
  }
  if (dayStage.value === 'revealing') {
    const p = easeInOutCubic(dayRevealProgress.value)
    const { xPct, yPct } = dayRevealOrigin.value
    const innerR = Math.max(0, p * 145 - 16)
    const outerR = Math.min(165, p * 145 + 14)
    const mask = `radial-gradient(circle at ${xPct.toFixed(1)}% ${yPct.toFixed(1)}%, transparent ${innerR.toFixed(1)}%, rgba(0, 0, 0, 0.5) ${((innerR + outerR) / 2).toFixed(1)}%, black ${outerR.toFixed(1)}%)`

    return {
      maskImage: mask,
      webkitMaskImage: mask,
      transform: `scale(${(1 + p * 0.045).toFixed(3)})`,
      opacity: Math.max(0, 1 - Math.max(0, (p - 0.72) / 0.28))
    }
  }
  return {}
})

const dayRevealHaloStyle = computed(() => {
  const p = easeInOutCubic(dayRevealProgress.value)
  const { xPct, yPct } = dayRevealOrigin.value
  const ringCenter = p * 145
  const ringInner = Math.max(0, ringCenter - 10)
  const ringOuter = ringCenter + 14
  const haloAlpha = Math.max(0, (1 - p * 1.15) * 0.55)

  return {
    background: `radial-gradient(circle at ${xPct.toFixed(1)}% ${yPct.toFixed(1)}%, transparent ${ringInner.toFixed(1)}%, rgba(254, 240, 138, ${haloAlpha.toFixed(3)}) ${ringCenter.toFixed(1)}%, transparent ${ringOuter.toFixed(1)}%)`
  }
})

const dayHudOpacity = computed(() => {
  if (dayStage.value === 'revealing') return Math.max(0, 1 - dayRevealProgress.value * 2.8)
  if (dayStage.value === 'ended') return 0
  return 1
})

// ==========================================
// 交互事件编排
// ==========================================
function onPointerMove(e: MouseEvent) {
  if (curtainIsDark.value) {
    nightEngine?.setPointer(e.clientX, e.clientY)
  } else {
    dayEngine?.setPointer(e.clientX, e.clientY)
  }
}

function onNightScreenClick(e: MouseEvent) {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y)
  if (dist > 14 || nightStage.value !== 'idle') return
  if (prefersReducedMotion()) {
    triggerReducedMotionFinish()
    return
  }
  nightEngine?.triggerMeteorSequence(e.clientX, e.clientY)
}

function onDayScreenClick(e: MouseEvent) {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y)
  if (dist > 14 || dayStage.value !== 'idle') return
  if (prefersReducedMotion()) {
    triggerReducedMotionFinish()
    return
  }
  dayEngine?.triggerAppleFall(e.clientX, e.clientY)
}

function isIdle(): boolean {
  return curtainIsDark.value ? nightStage.value === 'idle' : dayStage.value === 'idle'
}

function startDrag(e: MouseEvent) {
  if (!isIdle()) return
  cancelDragAnimation()
  isDragging.value = true
  dragStartY = e.clientY
  pointerDownPos = { x: e.clientX, y: e.clientY }
  window.addEventListener('mousemove', onDragMove)
  window.addEventListener('mouseup', onDragEnd)
}

function startDragTouch(e: TouchEvent) {
  if (!isIdle() || !e.touches.length) return
  cancelDragAnimation()
  isDragging.value = true
  dragStartY = e.touches[0].clientY
  pointerDownPos = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  window.addEventListener('touchmove', onDragTouchMove, { passive: true })
  window.addEventListener('touchend', onDragTouchEnd)
}

function onDragMove(e: MouseEvent) {
  if (!isDragging.value || !isIdle()) return
  const delta = dragStartY - e.clientY
  dragProgress.value = delta > 0 ? Math.min(delta / (window.innerHeight * 0.58), 1) : 0
}

function onDragTouchMove(e: TouchEvent) {
  if (!isDragging.value || !isIdle() || !e.touches.length) return
  const delta = dragStartY - e.touches[0].clientY
  dragProgress.value = delta > 0 ? Math.min(delta / (window.innerHeight * 0.58), 1) : 0
}

function onDragEnd() {
  isDragging.value = false
  window.removeEventListener('mousemove', onDragMove)
  window.removeEventListener('mouseup', onDragEnd)
  checkDragThreshold()
}

function onDragTouchEnd() {
  isDragging.value = false
  window.removeEventListener('touchmove', onDragTouchMove)
  window.removeEventListener('touchend', onDragTouchEnd)
  checkDragThreshold()
}

function checkDragThreshold() {
  if (dragProgress.value > 0.22) {
    openCurtainDirectly()
  } else if (dragProgress.value > 0) {
    // 丝滑弹簧阻尼回弹
    animateDragTo(0, 280, easeOutCubic)
  }
}

function openCurtainDirectly() {
  if (!isIdle()) return
  if (prefersReducedMotion()) {
    triggerReducedMotionFinish()
    return
  }
  animateDragTo(1, 520, easeOutExpo, finishTransition)
}

function animateDragTo(
  target: number,
  duration: number,
  easing: (t: number) => number,
  onComplete?: () => void
) {
  cancelDragAnimation()
  const start = dragProgress.value
  const startTime = performance.now()

  const step = (now: number) => {
    const t = Math.min((now - startTime) / duration, 1)
    dragProgress.value = start + (target - start) * easing(t)
    if (t < 1) {
      dragAnimFrame = requestAnimationFrame(step)
    } else {
      dragAnimFrame = null
      onComplete?.()
    }
  }
  dragAnimFrame = requestAnimationFrame(step)
}

function cancelDragAnimation() {
  if (dragAnimFrame !== null) {
    cancelAnimationFrame(dragAnimFrame)
    dragAnimFrame = null
  }
}

function onWheel(e: WheelEvent) {
  if (!visible.value || !isIdle()) return
  if (e.deltaY > 0) {
    wheelAccumulator += e.deltaY
    if (wheelResetTimer) window.clearTimeout(wheelResetTimer)
    wheelResetTimer = window.setTimeout(() => {
      wheelAccumulator = 0
    }, 240)
    if (wheelAccumulator >= 55) {
      wheelAccumulator = 0
      openCurtainDirectly()
    }
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (!visible.value) return
  if (e.key === 'Escape') {
    skipToHome()
    return
  }
  if ((e.key === 'Enter' || e.key === ' ') && isIdle()) {
    e.preventDefault()
    if (prefersReducedMotion()) {
      triggerReducedMotionFinish()
      return
    }
    if (curtainIsDark.value) {
      nightEngine?.triggerMeteorSequence()
    } else {
      dayEngine?.triggerAppleFall()
    }
  }
}

function triggerReducedMotionFinish() {
  if (isReducedFading.value) return
  isReducedFading.value = true
  window.setTimeout(() => {
    finishTransition()
  }, 420)
}

function skipToHome() {
  finishTransition()
}

function finishTransition() {
  nightStage.value = 'ended'
  dayStage.value = 'ended'
  visible.value = false
  sessionStorage.setItem('sky_curtain_played', 'true')
  cleanupAll()
}

function cleanupAll() {
  cancelDragAnimation()
  nightEngine?.destroy()
  nightEngine = null
  dayEngine?.destroy()
  dayEngine = null

  window.removeEventListener('wheel', onWheel)
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('mousemove', onDragMove)
  window.removeEventListener('mouseup', onDragEnd)
  window.removeEventListener('touchmove', onDragTouchMove)
  window.removeEventListener('touchend', onDragTouchEnd)
  if (wheelResetTimer) {
    window.clearTimeout(wheelResetTimer)
    wheelResetTimer = null
  }
}

function initActiveScene() {
  if (curtainIsDark.value) {
    if (!canvasTopRef.value || !canvasBottomRef.value) return
    nightEngine = new NightSceneEngine(canvasTopRef.value, canvasBottomRef.value, {
      onStageChange: (s) => {
        nightStage.value = s
      },
      onSplitProgress: (progress, flash) => {
        nightSplitProgress.value = progress
        nightFlash.value = flash
      },
      onRiftReady: (rift) => {
        nightRift.value = rift
      },
      onFinished: () => {
        finishTransition()
      }
    })
    nightEngine.start()
  } else {
    if (!canvasDayRef.value) return
    dayEngine = new DaySceneEngine(canvasDayRef.value, {
      onStageChange: (s) => {
        dayStage.value = s
      },
      onRevealProgress: (progress, xPct, yPct) => {
        dayRevealProgress.value = progress
        dayRevealOrigin.value = { xPct, yPct }
      },
      onHoverAppleChange: (hovering) => {
        isHoveringApple.value = hovering
      },
      onFinished: () => {
        finishTransition()
      }
    })
    dayEngine.start()
  }
}

onMounted(() => {
  const isHomePage = window.location.pathname === '/' || window.location.pathname === '/index.html'
  const alreadyPlayed = sessionStorage.getItem('sky_curtain_played') === 'true'

  if (!isHomePage || alreadyPlayed) {
    visible.value = false
    return
  }

  curtainIsDark.value = isDark.value
  visible.value = true
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('keydown', onKeyDown)

  window.setTimeout(() => {
    initActiveScene()
  }, 40)
})

onUnmounted(() => {
  cleanupAll()
})
</script>

<style scoped>
.bg-night {
  background: radial-gradient(circle at 72% 22%, #191c42 0%, #0c1228 45%, #02040a 100%);
}

.bg-day {
  background: linear-gradient(180deg, #9fc7de 0%, #cde3ef 36%, #eaf2eb 70%, #f7edd5 100%);
}

.sun-atmosphere {
  background: radial-gradient(
    circle,
    rgba(255, 253, 240, 0.9) 0%,
    rgba(254, 243, 199, 0.52) 26%,
    rgba(253, 230, 185, 0.18) 56%,
    rgba(253, 230, 185, 0) 76%
  );
}

.night-vignette {
  background: radial-gradient(
    ellipse at 50% 48%,
    rgba(2, 4, 10, 0) 52%,
    rgba(2, 4, 10, 0.48) 100%
  );
}

.day-vignette {
  background: radial-gradient(
    ellipse at 50% 48%,
    rgba(20, 50, 42, 0) 58%,
    rgba(20, 50, 42, 0.14) 100%
  );
}

.curtain-shard {
  will-change: transform, clip-path, opacity;
}

.curtain-dragging {
  transition: none !important;
}

.reduced-fade-out {
  opacity: 0;
  transition: opacity 420ms ease-out;
}

/* HUD 杂志封面级错峰轻柔入场 */
.hud-stagger-1 {
  animation: hudFadeUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.05s both;
}

.hud-stagger-2 {
  animation: hudFadeUp 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
}

.hud-stagger-3 {
  animation: hudFadeUp 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both;
}

.hud-stagger-4 {
  animation: hudFadeUp 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.4s both;
}

@keyframes hudFadeUp {
  0% {
    opacity: 0;
    transform: translateY(14px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 柔和状态呼吸光点（替代急促 ping） */
.status-dot-breathe {
  animation: dotBreathe 3s ease-in-out infinite;
}

@keyframes dotBreathe {
  0%, 100% {
    opacity: 0.45;
    transform: scale(0.92);
  }
  50% {
    opacity: 1;
    transform: scale(1.12);
  }
}

/* 底部上拉箭头轻柔浮动 */
.gentle-float {
  animation: gentleFloat 2.4s ease-in-out infinite;
}

@keyframes gentleFloat {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

/* 白天朝阳柔和脉动 */
.sun-pulse {
  animation: sunFloat 6s ease-in-out infinite alternate;
}

.sun-glow-breathe {
  animation: glowBreathe 5s ease-in-out infinite alternate;
}

@keyframes sunFloat {
  0% {
    transform: translateY(0px) scale(0.98);
  }
  100% {
    transform: translateY(-7px) scale(1.02);
  }
}

@keyframes glowBreathe {
  0% {
    opacity: 0.35;
    transform: scale(0.96);
  }
  100% {
    opacity: 0.65;
    transform: scale(1.05);
  }
}
</style>
