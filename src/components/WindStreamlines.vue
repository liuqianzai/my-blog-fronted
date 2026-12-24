<template>
  <!-- 风本无形 · 因物成风：白天落英触清泉微澜，夜晚修竹入寒潭月波，下滚潜入水底与池塘生态 -->
  <div class="wind-stream-container fixed inset-0 pointer-events-none z-[1] overflow-hidden">
    <canvas ref="canvasRef" class="w-full h-full block"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { WindSceneEngine } from './wind/windEngine'

const canvasRef = ref<HTMLCanvasElement | null>(null)
let engine: WindSceneEngine | null = null

onMounted(() => {
  if (!canvasRef.value) return
  engine = new WindSceneEngine(canvasRef.value)
  engine.start()
})

onUnmounted(() => {
  engine?.destroy()
  engine = null
})
</script>

<style scoped>
.wind-stream-container {
  user-select: none;
}
</style>
