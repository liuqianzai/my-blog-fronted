<template>
  <SkyCurtain v-if="shouldMountSkyCurtain" />
  <router-view />
  <template v-if="agentStore.enabled && !isPetSuppressedRoute">
    <template v-if="!agentStore.isHidden">
      <AgentPetWidget />
      <AgentChatDrawer v-if="hasOpenedChat" />
    </template>
    <button
      v-else
      type="button"
      class="fixed bottom-5 right-5 z-40 px-3 py-1.5 rounded-full text-xs font-medium bg-white/80 dark:bg-slate-900/80 text-gray-600 dark:text-gray-300 border border-gray-200/80 dark:border-slate-700/80 shadow-md backdrop-blur-md hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 transition-all"
      @click="agentStore.showPet()"
    >
      唤出灵宠
    </button>
  </template>
</template>

<script setup lang="ts">
import { ref, computed, defineAsyncComponent, watch, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAgentStore } from './store/agent'
import { isFocusMode } from './utils/focusMode'

const SkyCurtain = defineAsyncComponent(() => import('./components/SkyCurtain.vue'))
const AgentPetWidget = defineAsyncComponent(() => import('./components/agent/AgentPetWidget.vue'))
const AgentChatDrawer = defineAsyncComponent(() => import('./components/agent/AgentChatDrawer.vue'))

const route = useRoute()
const agentStore = useAgentStore()

// 登录页、管理后台以及专注阅读模式下隐藏桌宠与唤出按钮，避免遮挡阅读或编辑区
const isPetSuppressedRoute = computed(
  () => route.path === '/login' || route.path.startsWith('/admin') || isFocusMode.value
)
const hasOpenedChat = ref(false)
watch(
  () => agentStore.chatDrawerVisible,
  (visible) => {
    if (visible) hasOpenedChat.value = true
  },
  { immediate: true },
)
const shouldMountSkyCurtain =
  typeof window !== 'undefined' &&
  (window.location.pathname === '/' || window.location.pathname === '/index.html') &&
  sessionStorage.getItem('sky_curtain_played') !== 'true'

let pageEnterTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => route.path,
  (newPath) => {
    if (pageEnterTimer) {
      clearTimeout(pageEnterTimer)
      pageEnterTimer = null
    }
    if (!agentStore.enabled || agentStore.isHidden) return
    // 仅针对前台普通页面在落地稳定后执行冷启动感知（受前端防抖与后端3分钟冷却双重约束）
    if (!newPath.startsWith('/admin') && newPath !== '/login' && !newPath.startsWith('/article/')) {
      const scene = newPath === '/' ? 'HOME' : newPath.replace('/', '').toUpperCase()
      pageEnterTimer = setTimeout(() => {
        agentStore.triggerPageEnter(scene)
      }, 2400)
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  if (pageEnterTimer) {
    clearTimeout(pageEnterTimer)
    pageEnterTimer = null
  }
})
</script>

<style>
/* 全局样式已在 main.css 中，这里可以保持空白 */
</style>
