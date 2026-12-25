<template>
  <!-- 风本无形 · 因物成风：专注模式关闭时自动休眠释放性能，文章详情页自动柔和降噪不干扰阅读 -->
  <div
    v-if="!isFocusMode"
    class="wind-stream-container fixed inset-0 pointer-events-none z-[1] overflow-hidden transition-opacity duration-500"
    :class="isArticleRoute ? 'opacity-45' : 'opacity-100'"
  >
    <canvas ref="canvasRef" class="w-full h-full block"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { WindSceneEngine } from './wind/windEngine'
import { isFocusMode } from '../utils/focusMode'

const route = useRoute()
const canvasRef = ref<HTMLCanvasElement | null>(null)
let engine: WindSceneEngine | null = null

const isArticleRoute = computed(() => route.path.startsWith('/article/'))

function mountEngine() {
  if (isFocusMode.value || !canvasRef.value) return
  if (engine) return
  engine = new WindSceneEngine(canvasRef.value)
  engine.start()
}

function unmountEngine() {
  if (engine) {
    engine.destroy()
    engine = null
  }
}

watch(isFocusMode, async (focused) => {
  if (focused) {
    unmountEngine()
  } else {
    await nextTick()
    mountEngine()
  }
})

onMounted(() => {
  mountEngine()
})

onUnmounted(() => {
  unmountEngine()
})
</script>

<style scoped>
.wind-stream-container {
  user-select: none;
}
</style>
