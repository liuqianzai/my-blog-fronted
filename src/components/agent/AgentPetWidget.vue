<template>
  <div class="fixed inset-0 pointer-events-none z-40 select-none overflow-hidden">
    <!-- 锐利像素 Shimeji 渲染层（关闭插值平滑，保持 100% 清晰像素风） -->
    <canvas
      ref="pixelCanvasRef"
      class="w-full h-full block pointer-events-none"
      style="image-rendering: pixelated"
    ></canvas>

    <!-- 快捷纯文本操作浮标（点击或右键桌宠呼出，气泡展示时自动隐藏） -->
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 scale-95 translate-y-1"
      enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 scale-100 translate-y-0"
      leave-to-class="opacity-0 scale-95 translate-y-1"
    >
      <div
        v-if="quickMenuVisible && !agentStore.bubbleVisible"
        class="absolute pointer-events-auto flex flex-wrap items-center justify-center gap-1 max-w-[calc(100vw-24px)] px-2 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-gray-200/90 dark:border-slate-700/80 shadow-xl backdrop-blur-xl"
        :style="quickMenuStyle"
        @pointerdown.stop
      >
        <button
          type="button"
          class="px-2.5 py-1 rounded-lg text-xs font-medium text-white transition-colors whitespace-nowrap"
          :class="
            activeSpecies === 'black_cat'
              ? 'bg-amber-600 hover:bg-amber-700'
              : 'bg-sky-600 hover:bg-sky-700'
          "
          @click="handleOpenChatFromMenu"
        >
          与助手聊聊
        </button>
        <button
          type="button"
          class="px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
          :class="
            activeSpecies === 'black_cat'
              ? 'text-amber-700 bg-amber-50 hover:bg-amber-100 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700'
              : 'text-sky-700 bg-sky-50 hover:bg-sky-100 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700'
          "
          @click="handleExploreFromMenu"
        >
          探索好文
        </button>
        <span class="hidden sm:inline-block w-px h-3.5 bg-gray-200 dark:bg-slate-700 mx-0.5"></span>
        <button
          type="button"
          class="px-2 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
          :class="
            activeSpecies === 'black_cat'
              ? 'text-sky-700 bg-sky-50 hover:bg-sky-100 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700'
              : 'text-amber-700 bg-amber-50 hover:bg-amber-100 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700'
          "
          @click="handleSwitchSpecies"
        >
          {{ activeSpecies === 'black_cat' ? '切换白狐' : '切换黑猫' }}
        </button>
        <button
          type="button"
          class="px-2 py-1 rounded-lg text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          @click="handleResetPosition"
        >
          归位
        </button>
        <button
          type="button"
          class="px-2 py-1 rounded-lg text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          @click="handleToggleMute"
        >
          {{ agentStore.isMuted ? '恢复互动' : '今日静音' }}
        </button>
        <button
          type="button"
          class="px-2 py-1 rounded-lg text-xs font-medium text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:text-gray-400 dark:hover:text-rose-400 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          @click="handleHidePet"
        >
          暂时隐藏
        </button>
      </div>
    </transition>

    <!-- 智能自适应跟随气泡卡片（支持视口边界钳位与顶边自动下翻） -->
    <transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0 -translate-y-2 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 -translate-y-2 scale-95"
    >
      <div
        v-if="agentStore.bubbleVisible && agentStore.currentBubble"
        class="absolute pointer-events-auto w-[332px] sm:w-[356px] max-w-[calc(100vw-2rem)] rounded-2xl p-4 shadow-2xl backdrop-blur-xl border transition-shadow duration-200"
        :class="bubbleThemeClasses"
        :style="bubblePositionStyle"
        @mouseenter="pauseDismissTimer"
        @mouseleave="resumeDismissTimer"
        @pointerdown.stop
      >
        <div
          class="absolute w-3.5 h-3.5 rotate-45"
          :class="bubbleFlipBelow ? ['-top-2 border-l border-t', arrowThemeClasses] : ['-bottom-2 border-r border-b', arrowThemeClasses]"
          :style="{ left: `${arrowLeft}px` }"
        ></div>

        <!-- 顶部信息行 -->
        <div class="flex items-center justify-between pb-2 mb-2 border-b border-gray-100 dark:border-slate-800">
          <div class="flex items-center gap-2">
            <span
              class="px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider"
              :class="moodBadgeClasses"
            >
              {{ moodBadgeLabel }}
            </span>
            <span class="text-xs font-semibold text-gray-800 dark:text-gray-200">
              {{ petDisplayName }}
            </span>
          </div>
          <button
            type="button"
            class="text-xs text-gray-400 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-300 px-1.5 py-0.5 rounded transition-colors"
            @click="agentStore.dismissBubble()"
          >
            收起
          </button>
        </div>

        <!-- 气泡台词 -->
        <p class="text-xs sm:text-sm text-gray-700 dark:text-gray-200 leading-relaxed mb-3">
          {{ agentStore.currentBubble.bubbleText }}
        </p>

        <!-- 关联推荐文章微卡片 -->
        <div
          v-if="agentStore.currentBubble.relatedArticle"
          class="mb-3 p-2.5 rounded-xl bg-gray-50/85 dark:bg-slate-800/85 border border-gray-100 dark:border-slate-700/60 hover:border-blue-400 dark:hover:border-blue-500 cursor-pointer transition-all group"
          @click="handleNavigateArticle(agentStore.currentBubble.relatedArticle.id)"
        >
          <div class="flex gap-2.5 items-start">
            <img
              v-if="agentStore.currentBubble.relatedArticle.cover"
              :src="agentStore.currentBubble.relatedArticle.cover"
              :alt="agentStore.currentBubble.relatedArticle.title"
              class="w-14 h-14 rounded-lg object-cover flex-shrink-0"
            />
            <div class="flex-1 min-w-0">
              <div class="text-xs font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 line-clamp-1 transition-colors">
                {{ agentStore.currentBubble.relatedArticle.title }}
              </div>
              <p class="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5">
                {{ agentStore.currentBubble.relatedArticle.summary || agentStore.currentBubble.relatedArticle.matchReason }}
              </p>
              <div class="flex items-center gap-2 mt-1.5 text-[10px] text-gray-400">
                <span v-if="agentStore.currentBubble.relatedArticle.categoryName" class="text-blue-600 dark:text-blue-400 font-medium">
                  {{ agentStore.currentBubble.relatedArticle.categoryName }}
                </span>
                <span>{{ agentStore.currentBubble.relatedArticle.viewCount }} 次阅读</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 纯文本操作按钮组 -->
        <div class="flex flex-wrap items-center justify-end gap-1.5 pt-1">
          <template v-for="(action, idx) in agentStore.currentBubble.suggestActions" :key="idx">
            <button
              type="button"
              class="px-2.5 py-1 rounded-lg text-xs transition-all font-medium"
              :class="getActionBtnClass(action.actionCode)"
              @click="handleAction(action)"
            >
              {{ action.label }}
            </button>
          </template>
        </div>

        <!-- 倒计时细进度条 -->
        <div
          v-if="agentStore.currentBubble.autoDismissSec > 0"
          class="absolute bottom-0 left-0 right-0 h-[2px] bg-gray-100 dark:bg-slate-800 rounded-b-2xl overflow-hidden"
        >
          <div
            class="h-full transition-all linear"
            :class="activeSpecies === 'black_cat' ? 'bg-amber-500 dark:bg-amber-400' : 'bg-sky-500 dark:bg-sky-400'"
            :style="{ width: `${dismissProgressPercent}%` }"
          ></div>
        </div>
      </div>
    </transition>

    <!-- 透明交互热区（紧贴 64×64 双宠坐标，支持拖拽抛掷、揉头撒娇、轻戳抚摸、双击跳跃与右键菜单） -->
    <div
      class="absolute pointer-events-auto touch-none"
      :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
      :style="hitboxStyle"
      @pointerdown="onPetPointerDown"
      @pointermove="onHitboxPointerMove"
      @mouseenter="isHovered = true"
      @mouseleave="onHitboxMouseLeave"
      @dblclick="onPetDoubleClick"
      @contextmenu.prevent="toggleQuickMenu"
    >
      <div
        v-if="agentStore.isMuted"
        class="absolute -top-2 right-1 px-1.5 py-0.5 bg-slate-700/90 text-white text-[9px] leading-none rounded-full border border-white/80 dark:border-slate-800 shadow-sm pointer-events-none"
      >
        静音
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus/es/components/message/index'
import { useAgentStore } from '../../store/agent'
import type { AgentSuggestActionVO } from '../../api/agent'
import { isDark } from '../../utils/theme'
import { onWindGust } from '../../utils/wind'
import { updatePetScenePresence } from '../../utils/petSceneBridge'
import { PetPhysicsEngine } from './petPhysics'
import { PetAIController } from './petAI'
import { PixelPetRenderer } from './petPixelRenderer'
import type { PixelPetSpecies } from './petPixelAtlas64'

const router = useRouter()
const agentStore = useAgentStore()

const pixelCanvasRef = ref<HTMLCanvasElement | null>(null)
const isHovered = ref(false)
const isDragging = ref(false)
const isPetting = ref(false)
const quickMenuVisible = ref(false)

// 昼夜双宠状态：白天默认头像金眸黑猫，夜晚默认青丘月白灵狐，并支持手动切换
const manualSpecies = ref<PixelPetSpecies | null>(null)
const activeSpecies = computed<PixelPetSpecies>(
  () => manualSpecies.value ?? (isDark.value ? 'white_fox' : 'black_cat'),
)
const petDisplayName = computed(() =>
  activeSpecies.value === 'black_cat' ? '金眸黑猫助手' : '月白灵狐助手',
)

// 物理引擎、场景感知 AI 与 64×64 像素精灵渲染器
const physics = new PetPhysicsEngine()
const ai = new PetAIController()
const pixelRenderer = new PixelPetRenderer()

const petUiX = ref(physics.state.x)
const petUiY = ref(physics.state.y)
const viewportW = ref(typeof window !== 'undefined' ? window.innerWidth : 1280)
const viewportH = ref(typeof window !== 'undefined' ? window.innerHeight : 720)

let animFrameId: number | null = null
let lastFrameTime = 0
let unregisterWind: (() => void) | null = null
let pettingTimer: ReturnType<typeof setTimeout> | null = null

// 指针拖拽状态
let activePointerId: number | null = null
let dragStartClientX = 0
let dragStartClientY = 0
let dragOffsetX = 0
let dragOffsetY = 0
let pointerMoved = false
let lastTapTime = 0

// 揉头手势识别（鼠标在宠头区域左右来回滑动触发撒娇与 GOOD 彩蛋）
let rubLastX = 0
let rubLastDir = 0
let rubReversals = 0
let rubWindowStart = 0
let lastRubTrigger = 0
let stardustCooldown = 0

// 气泡倒计时状态
const dismissProgressPercent = ref(100)
let dismissTimer: ReturnType<typeof setInterval> | null = null
let remainingMs = 0
let totalMs = 0
let isTimerPaused = false

// --- 热区、菜单与气泡自适应定位（适配 64×64 @ 2× = 128×128 画幅） ---
const hitboxStyle = computed(() => ({
  left: `${Math.round(petUiX.value - 54)}px`,
  top: `${Math.round(petUiY.value - 102)}px`,
  width: '108px',
  height: '104px',
}))

const bubbleWidth = computed(() => Math.min(356, viewportW.value - 32))
const bubbleFlipBelow = computed(() => petUiY.value < 320)

const bubbleLeft = computed(() => {
  const bw = bubbleWidth.value
  const target = petUiX.value - bw / 2
  return Math.max(16, Math.min(viewportW.value - bw - 16, target))
})

const bubblePositionStyle = computed(() => {
  if (bubbleFlipBelow.value) {
    return {
      left: `${Math.round(bubbleLeft.value)}px`,
      top: `${Math.round(petUiY.value + 16)}px`,
    }
  }
  return {
    left: `${Math.round(bubbleLeft.value)}px`,
    bottom: `${Math.round(Math.max(20, viewportH.value - petUiY.value + 114))}px`,
  }
})

const arrowLeft = computed(() => {
  const rel = petUiX.value - bubbleLeft.value - 7
  return Math.max(18, Math.min(bubbleWidth.value - 32, rel))
})

const quickMenuStyle = computed(() => {
  const menuEstWidth = 408
  const left = Math.max(12, Math.min(viewportW.value - menuEstWidth - 12, petUiX.value - menuEstWidth / 2))
  if (petUiY.value < 170) {
    return {
      left: `${Math.round(left)}px`,
      top: `${Math.round(petUiY.value + 14)}px`,
    }
  }
  return {
    left: `${Math.round(left)}px`,
    bottom: `${Math.round(Math.max(18, viewportH.value - petUiY.value + 112))}px`,
  }
})

// --- 样式类 ---
const bubbleThemeClasses = computed(
  () => 'bg-white/95 dark:bg-slate-900/95 border-gray-200/90 dark:border-slate-700/80',
)
const arrowThemeClasses = computed(
  () => 'bg-white dark:bg-slate-900 border-gray-200/90 dark:border-slate-700/80',
)

const moodBadgeClasses = computed(() => {
  switch (agentStore.petMood) {
    case 'HAPPY':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
    case 'THINKING':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
    case 'ENERGETIC':
      return 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300'
    case 'GUIDE':
      return 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300'
    default:
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
  }
})

const moodBadgeLabel = computed(() => {
  switch (agentStore.petMood) {
    case 'HAPPY':
      return '心境吉兆'
    case 'THINKING':
      return '卦象求索'
    case 'ENERGETIC':
      return '重磅上新'
    case 'GUIDE':
      return '深度研读'
    default:
      return activeSpecies.value === 'black_cat' ? '昼猫值守' : '夜狐巡游'
  }
})

function getActionBtnClass(actionCode: string) {
  if (actionCode === 'NAVIGATE_ARTICLE') {
    return 'bg-blue-600 hover:bg-blue-700 text-white'
  }
  if (actionCode === 'OPEN_CHAT') {
    return 'bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-blue-300'
  }
  return 'bg-gray-100 hover:bg-gray-200 text-gray-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-gray-400'
}

// --- 鼠标/触摸统一交互 ---
function onPetPointerDown(e: PointerEvent) {
  if (e.pointerType === 'mouse' && e.button !== 0) return

  activePointerId = e.pointerId
  isDragging.value = true
  pointerMoved = false
  dragStartClientX = e.clientX
  dragStartClientY = e.clientY
  dragOffsetX = e.clientX - physics.state.x
  dragOffsetY = e.clientY - physics.state.y

  physics.beginDrag()

  window.addEventListener('pointermove', onWindowPointerMove)
  window.addEventListener('pointerup', onWindowPointerUp)
  window.addEventListener('pointercancel', onWindowPointerUp)
}

function onWindowPointerMove(e: PointerEvent) {
  if (!isDragging.value || e.pointerId !== activePointerId) return
  const dist = Math.hypot(e.clientX - dragStartClientX, e.clientY - dragStartClientY)
  if (dist > 6) {
    pointerMoved = true
    quickMenuVisible.value = false
  }
  if (pointerMoved) {
    physics.moveDrag(e.clientX - dragOffsetX, e.clientY - dragOffsetY)
  }
}

function onWindowPointerUp(e: PointerEvent) {
  if (!isDragging.value || e.pointerId !== activePointerId) return
  isDragging.value = false
  activePointerId = null

  window.removeEventListener('pointermove', onWindowPointerMove)
  window.removeEventListener('pointerup', onWindowPointerUp)
  window.removeEventListener('pointercancel', onWindowPointerUp)

  physics.endDrag(pointerMoved)

  if (!pointerMoved) {
    const now = performance.now()
    if (e.pointerType !== 'mouse' && now - lastTapTime < 300) {
      lastTapTime = 0
      onPetDoubleClick()
      return
    }
    lastTapTime = now
    handlePetClick()
  } else {
    ai.resetDecision(1.4)
  }
}

function handlePetClick() {
  ai.reactToPetting(physics, activeSpecies.value)
  triggerPettingHighlight(1100)

  if (agentStore.isMuted) {
    quickMenuVisible.value = !quickMenuVisible.value
    return
  }

  if (agentStore.bubbleVisible) {
    quickMenuVisible.value = false
    agentStore.openChat(agentStore.currentBubble?.contextToken)
  } else {
    quickMenuVisible.value = !quickMenuVisible.value
  }
}

function triggerPettingHighlight(durationMs = 1100) {
  isPetting.value = true
  if (pettingTimer) clearTimeout(pettingTimer)
  pettingTimer = setTimeout(() => {
    isPetting.value = false
  }, durationMs)
}

function onHitboxPointerMove(e: PointerEvent) {
  if (isDragging.value || e.pointerType !== 'mouse') return
  const now = performance.now()
  if (now - lastRubTrigger < 2000) return

  const dx = e.clientX - rubLastX
  if (Math.abs(dx) < 5) return
  const dir = dx > 0 ? 1 : -1
  rubLastX = e.clientX

  if (now - rubWindowStart > 950) {
    rubWindowStart = now
    rubReversals = 0
    rubLastDir = dir
    return
  }

  if (rubLastDir !== 0 && dir !== rubLastDir) {
    rubReversals++
    rubLastDir = dir
    if (rubReversals >= 3) {
      lastRubTrigger = now
      rubReversals = 0
      ai.reactToRubbing(physics, activeSpecies.value)
      triggerPettingHighlight(1350)
    }
  } else if (rubLastDir === 0) {
    rubLastDir = dir
  }
}

function onHitboxMouseLeave() {
  isHovered.value = false
  rubReversals = 0
  rubLastDir = 0
}

function onPetDoubleClick() {
  if (isDragging.value) return
  quickMenuVisible.value = false
  if (physics.state.underwater) {
    physics.state.vy = -220
    physics.spawnParticle('sparkle', 0, -68)
  } else {
    physics.triggerJump(physics.state.facing * 50, 470, 'jump')
    physics.spawnParticle('sparkle', physics.state.facing * 12, -74)
  }
  ai.resetDecision(1.5)
}

function toggleQuickMenu() {
  if (agentStore.bubbleVisible) return
  quickMenuVisible.value = !quickMenuVisible.value
}

function onGlobalPointerDown() {
  if (quickMenuVisible.value) {
    quickMenuVisible.value = false
  }
}

function onGlobalMouseMove(e: MouseEvent) {
  physics.setLookTarget(e.clientX, e.clientY, !isDragging.value)
}

// --- 快捷纯文本菜单操作 ---
function handleOpenChatFromMenu() {
  quickMenuVisible.value = false
  agentStore.openChat(agentStore.currentBubble?.contextToken)
}

function handleExploreFromMenu() {
  quickMenuVisible.value = false
  agentStore.triggerExploreRecommend()
}

function handleSwitchSpecies() {
  quickMenuVisible.value = false
  const next: PixelPetSpecies = activeSpecies.value === 'black_cat' ? 'white_fox' : 'black_cat'
  manualSpecies.value = next
  physics.applySquash(1.22, 0.82)
  physics.spawnTransformPoof(next === 'white_fox')
  physics.showMicroThought(next === 'black_cat' ? 'GOOD' : '月白灵狐登场', 2.0)
}

function handleResetPosition() {
  quickMenuVisible.value = false
  physics.resetToHomeCorner()
  ai.resetDecision(2.0)
}

function handleToggleMute() {
  quickMenuVisible.value = false
  if (agentStore.isMuted) {
    agentStore.unmutePet()
    ElMessage.success(`已恢复${petDisplayName.value}互动提示`)
  } else {
    agentStore.setMuteToday()
    ElMessage.info(`已开启今日静音，${petDisplayName.value}将安静蜷睡不再主动弹窗`)
  }
}

function handleHidePet() {
  quickMenuVisible.value = false
  agentStore.hidePet()
  ElMessage.info('已暂时隐藏桌面灵宠，可随时在右下角重新唤出')
}

// --- 气泡倒计时与操作响应 ---
watch(
  [() => agentStore.bubbleVisible, () => agentStore.currentBubble],
  ([visible, bubble]) => {
    stopDismissTimer()
    if (visible) {
      quickMenuVisible.value = false
    }
    if (visible && bubble && bubble.autoDismissSec > 0) {
      startDismissTimer(bubble.autoDismissSec)
    }
  },
  { deep: true },
)

watch(
  () => agentStore.moodSignalSeq,
  () => {
    ai.reactToAgentEvent(physics, agentStore.petMood, activeSpecies.value)
  },
)

// 昼夜主题切换时自动还原对应主宠（白昼金眸黑猫 / 夜晚月白灵狐）
watch(isDark, (dark) => {
  manualSpecies.value = null
  physics.applySquash(1.2, 0.84)
  physics.spawnTransformPoof(dark)
  physics.showMicroThought(dark ? '月白灵狐巡夜' : '黑猫值班 GOOD', 2.1)
})

function startDismissTimer(seconds: number) {
  totalMs = seconds * 1000
  remainingMs = totalMs
  dismissProgressPercent.value = 100
  isTimerPaused = false

  const stepMs = 50
  dismissTimer = setInterval(() => {
    if (isTimerPaused) return
    remainingMs -= stepMs
    if (remainingMs <= 0) {
      stopDismissTimer()
      agentStore.dismissBubble()
    } else {
      dismissProgressPercent.value = Math.max(0, (remainingMs / totalMs) * 100)
    }
  }, stepMs)
}

function stopDismissTimer() {
  if (dismissTimer) {
    clearInterval(dismissTimer)
    dismissTimer = null
  }
}

function pauseDismissTimer() {
  isTimerPaused = true
}

function resumeDismissTimer() {
  isTimerPaused = false
}

function handleNavigateArticle(articleId?: number) {
  if (!articleId) return
  agentStore.dismissBubble()
  router.push(`/article/${articleId}`)
}

function handleAction(action: AgentSuggestActionVO) {
  switch (action.actionCode) {
    case 'NAVIGATE_ARTICLE': {
      handleNavigateArticle(action.payload?.articleId)
      break
    }
    case 'OPEN_CHAT': {
      const contextToken = action.payload?.contextToken || agentStore.currentBubble?.contextToken
      agentStore.openChat(contextToken)
      break
    }
    case 'DISMISS_BUBBLE': {
      agentStore.dismissBubble()
      break
    }
    case 'MUTE_PET': {
      agentStore.setMuteToday()
      ElMessage.info('已开启今日静音，今日将不再主动弹窗打扰')
      break
    }
    case 'VIEW_PAGE': {
      const articleId = action.payload?.articleId
      if (articleId) {
        handleNavigateArticle(articleId)
      } else {
        router.push('/')
      }
      break
    }
    default:
      agentStore.dismissBubble()
  }
}

// --- Canvas 尺寸维护与 60fps 主循环 ---
function syncCanvasSize() {
  const canvas = pixelCanvasRef.value
  if (!canvas) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  viewportW.value = window.innerWidth
  viewportH.value = window.innerHeight
  canvas.width = Math.floor(viewportW.value * dpr)
  canvas.height = Math.floor(viewportH.value * dpr)
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = false
  }
  physics.clampToViewport()
}

function tick(now: number) {
  animFrameId = requestAnimationFrame(tick)

  if (document.hidden) {
    lastFrameTime = now
    return
  }

  const dt = lastFrameTime ? (now - lastFrameTime) / 1000 : 0.016
  lastFrameTime = now

  const holdStillForUI =
    agentStore.bubbleVisible || agentStore.chatDrawerVisible || quickMenuVisible.value

  const currentSpecies = activeSpecies.value
  ai.step(Math.min(0.045, dt), physics, {
    isMuted: agentStore.isMuted,
    holdStillForUI,
    species: currentSpecies,
  })
  physics.step(dt, agentStore.petMood)

  // 夜晚月白灵狐快跑或潜泳时在尾梢洒出微光星尘
  stardustCooldown = Math.max(0, stardustCooldown - dt)
  if (
    currentSpecies === 'white_fox' &&
    isDark.value &&
    !agentStore.isMuted &&
    stardustCooldown <= 0 &&
    Math.hypot(physics.state.vx, physics.state.vy) > 65
  ) {
    physics.spawnParticle('stardust', -physics.state.facing * 26, -34)
    stardustCooldown = 0.24
  }

  const nextX = physics.state.x
  const nextY = physics.state.y
  if (Math.abs(nextX - petUiX.value) > 0.25) petUiX.value = nextX
  if (Math.abs(nextY - petUiY.value) > 0.25) petUiY.value = nextY

  const ctx = pixelCanvasRef.value?.getContext('2d')
  if (ctx) {
    pixelRenderer.render(ctx, viewportW.value, viewportH.value, physics.state, {
      species: currentSpecies,
      mood: agentStore.petMood,
      isNight: isDark.value,
      isMuted: agentStore.isMuted,
      isPetting: isPetting.value,
      isHovered: isHovered.value,
      suppressMicroThought: agentStore.bubbleVisible || quickMenuVisible.value,
    })
  }
}

onMounted(() => {
  syncCanvasSize()
  window.addEventListener('resize', syncCanvasSize)
  window.addEventListener('mousemove', onGlobalMouseMove, { passive: true })
  window.addEventListener('pointerdown', onGlobalPointerDown)

  unregisterWind = onWindGust((strength, dirX) => {
    physics.applyWindGust(strength, dirX)
  })

  lastFrameTime = performance.now()
  animFrameId = requestAnimationFrame(tick)
})

onUnmounted(() => {
  stopDismissTimer()
  if (pettingTimer) clearTimeout(pettingTimer)
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId)
    animFrameId = null
  }
  window.removeEventListener('resize', syncCanvasSize)
  window.removeEventListener('mousemove', onGlobalMouseMove)
  window.removeEventListener('pointerdown', onGlobalPointerDown)
  window.removeEventListener('pointermove', onWindowPointerMove)
  window.removeEventListener('pointerup', onWindowPointerUp)
  window.removeEventListener('pointercancel', onWindowPointerUp)
  if (unregisterWind) unregisterWind()
  updatePetScenePresence({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    inWater: false,
  })
})
</script>
