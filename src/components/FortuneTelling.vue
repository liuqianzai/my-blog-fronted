<template>
  <div class="relative inline-flex items-center select-none font-sans">
    <!-- 顶部导航栏内精致精工铜钱挂件 (古韵灵运挂坠 · 迎风物理轻摆；水面接近时落入水中) -->
    <div
      ref="coinCharmRef"
      class="relative flex flex-col items-center cursor-pointer group px-1.5 select-none origin-top will-change-transform transition-opacity duration-500"
      :class="isSubmerged ? 'opacity-0 pointer-events-none' : 'opacity-100'"
      :style="coinWindStyle"
      @click="toggleModal"
      title="文王六爻 · 铜钱起卦"
    >
      <!-- 挂环系扣 -->
      <div class="w-1.5 h-1.5 rounded-full bg-red-600/90 shadow-sm border border-red-400/40"></div>

      <!-- 短红绳编织线 (优雅悬挂在导航栏内，不侵入下层内容) -->
      <div
        class="w-[2px] h-3 bg-gradient-to-b from-red-600 via-rose-500 to-red-600 transition-all duration-300"
        :class="isPulling ? 'h-4' : 'group-hover:h-3.5'"
      ></div>

      <!-- 核心精致小铜钱 (外圆内方，光泽流转，悬摆动效) -->
      <div
        class="coin-charm relative w-6 h-6 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-200 p-[1.2px] shadow-md flex items-center justify-center transition-all duration-300 group-hover:scale-110 active:scale-95"
        :class="{ 'translate-y-1': isPulling }"
      >
        <div class="w-full h-full rounded-full bg-gradient-to-br from-amber-800 via-amber-600 to-yellow-900 flex items-center justify-center relative overflow-hidden">
          <!-- 铜钱微小方孔 -->
          <div class="w-1.5 h-1.5 border border-amber-300/80 bg-slate-950 rounded-[0.5px] flex items-center justify-center shadow-inner">
            <span class="w-0.5 h-0.5 bg-amber-400 rounded-full animate-ping"></span>
          </div>
          <!-- 四角微雕铭文字样 -->
          <span class="absolute top-[1px] text-[5px] font-black text-amber-200 leading-none scale-75">乾</span>
          <span class="absolute bottom-[1px] text-[5px] font-black text-amber-200 leading-none scale-75">坤</span>
          <span class="absolute left-[1px] text-[5px] font-black text-amber-200 leading-none scale-75">通</span>
          <span class="absolute right-[1px] text-[5px] font-black text-amber-200 leading-none scale-75">宝</span>

          <!-- 扫光光效 -->
          <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none"></div>
        </div>
      </div>

      <!-- 下垂小流苏束与金珠 (随风摆动) -->
      <div class="w-[1.5px] h-1.5 bg-red-600"></div>
      <div class="w-1 h-1 rounded-full bg-amber-400 shadow-sm"></div>
      <div
        class="w-0.5 h-2 bg-gradient-to-b from-red-600 to-rose-700 rounded-b-full origin-top will-change-transform"
        :style="{ transform: `rotate(${coinSwayAngle * 1.1}deg)` }"
      ></div>

      <!-- 悬浮微提示气泡 -->
      <div class="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-slate-900/95 backdrop-blur-md text-amber-300 text-[11px] px-2.5 py-1 rounded-lg border border-amber-500/30 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none z-50 shadow-xl flex items-center gap-1.5 scale-95 group-hover:scale-100">
        <span>🪙</span>
        <span class="font-medium">文王六爻 · 铜钱起卦</span>
      </div>
    </div>

    <!-- 3D 铜钱占卜法坛按需异步加载（首次点击铜钱后才拉取 Three.js 与周易卦辞数据） -->
    <FortuneTellingModal v-if="hasLoadedModal" :open="isOpen" @close="isOpen = false" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, defineAsyncComponent, onMounted, onUnmounted } from 'vue'
import {
  onWindGust,
  registerCoinPosition,
  unregisterCoinPosition,
  onCoinSubmergedStateChange,
  isCoinSubmerged
} from '../utils/wind'

const FortuneTellingModal = defineAsyncComponent(() => import('./FortuneTellingModal.vue'))

// --- 铜钱挂坠与微风/近距鼠标交互物理模型（静止自动休眠，零空转功耗） ---
const coinCharmRef = ref<HTMLElement | null>(null)
const coinSwayAngle = ref(0)
const isSubmerged = ref(isCoinSubmerged())
const isOpen = ref(false)
const isPulling = ref(false)
const hasLoadedModal = ref(false)

let angularVel = 0
let mouseDragBias = 0
let lastMouseX = -9999
let lastMoveTime = 0
let unbindWindListener: (() => void) | null = null
let unbindSubmergeListener: (() => void) | null = null
let swingAnimId: number | null = null

const coinWindStyle = computed(() => ({
  transform: `rotate(${coinSwayAngle.value.toFixed(2)}deg)`,
  transformOrigin: 'top center',
}))

function ensureSwingLoopRunning() {
  if (swingAnimId === null) {
    swingAnimId = requestAnimationFrame(updateCoinSwingPhysics)
  }
}

function handlePointerNearCoin(e: MouseEvent) {
  if (isOpen.value || !coinCharmRef.value) return

  const now = performance.now()
  const dt = Math.max(now - lastMoveTime, 16)
  const mx = e.clientX
  const my = e.clientY

  if (lastMouseX === -9999) {
    lastMouseX = mx
    lastMoveTime = now
    return
  }

  const dMouseX = mx - lastMouseX
  const rect = coinCharmRef.value.getBoundingClientRect()
  const coinCenterX = rect.left + rect.width / 2
  const coinCenterY = rect.top + rect.height / 2

  const distToCoin = Math.hypot(mx - coinCenterX, my - coinCenterY)
  const INFLUENCE_RADIUS = 120

  if (distToCoin < INFLUENCE_RADIUS) {
    const weight = (INFLUENCE_RADIUS - distToCoin) / INFLUENCE_RADIUS
    const speedX = dMouseX / dt
    const impulse = speedX * weight * 0.85
    angularVel = Math.max(-1.8, Math.min(1.8, angularVel + impulse))

    const relOffsetRatio = (mx - coinCenterX) / INFLUENCE_RADIUS
    mouseDragBias = relOffsetRatio * 1.5 * weight
    ensureSwingLoopRunning()
  }

  lastMouseX = mx
  lastMoveTime = now
}

function updateCoinSwingPhysics() {
  const stiffness = 0.05
  const damping = 0.93

  const accel = -stiffness * (coinSwayAngle.value - mouseDragBias)
  angularVel = (angularVel + accel) * damping
  coinSwayAngle.value += angularVel

  coinSwayAngle.value = Math.max(-2.8, Math.min(2.8, coinSwayAngle.value))
  mouseDragBias *= 0.88

  if (Math.abs(coinSwayAngle.value) < 0.01 && Math.abs(angularVel) < 0.01 && Math.abs(mouseDragBias) < 0.01) {
    coinSwayAngle.value = 0
    angularVel = 0
    mouseDragBias = 0
    swingAnimId = null
    return
  }

  swingAnimId = requestAnimationFrame(updateCoinSwingPhysics)
}

function toggleModal() {
  isPulling.value = true
  setTimeout(() => {
    isPulling.value = false
  }, 220)

  hasLoadedModal.value = true
  isOpen.value = !isOpen.value
}

function syncCoinPos() {
  if (coinCharmRef.value) {
    const rect = coinCharmRef.value.getBoundingClientRect()
    registerCoinPosition(rect.left + rect.width / 2, rect.bottom)
  }
}

onMounted(() => {
  unbindWindListener = onWindGust((strength, dirX) => {
    const impulse = dirX * strength * 0.45
    angularVel = Math.max(-1.2, Math.min(1.2, angularVel + impulse))
    ensureSwingLoopRunning()
  })

  unbindSubmergeListener = onCoinSubmergedStateChange((submerged) => {
    isSubmerged.value = submerged
  })

  syncCoinPos()
  window.addEventListener('resize', syncCoinPos)
  window.addEventListener('mousemove', handlePointerNearCoin, { passive: true })
})

onUnmounted(() => {
  unregisterCoinPosition()
  window.removeEventListener('resize', syncCoinPos)
  window.removeEventListener('mousemove', handlePointerNearCoin)

  if (unbindWindListener) {
    unbindWindListener()
    unbindWindListener = null
  }
  if (unbindSubmergeListener) {
    unbindSubmergeListener()
    unbindSubmergeListener = null
  }
  if (swingAnimId !== null) {
    cancelAnimationFrame(swingAnimId)
    swingAnimId = null
  }
})
</script>

<style scoped>
.coin-charm {
  transform-origin: top center;
}
</style>
