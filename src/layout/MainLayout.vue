<template>
  <div class="min-h-screen bg-background relative">
    <WindStreamlines />
    <NavBar @open-search="openSearchModal" />
    <div
      v-if="scrollPercent > 0"
      class="fixed top-0 left-0 h-[3px] z-[60] transition-all duration-100"
      :style="{
        width: scrollPercent + '%',
        background: 'linear-gradient(90deg, var(--brand, #2B5BB8), var(--brand-accent, #0F9F8F))',
      }"
    ></div>
    <main class="container mx-auto px-4 pt-28 pb-12 relative z-10">
      <router-view></router-view>
    </main>

    <footer class="py-8 text-center text-text-sub text-sm border-t border-gray-100 dark:border-gray-800 relative z-[5]">
      © {{ currentYear }} {{ getConfigValue('site_title', "Liu Yang's Blog") }} · Powered by Spring Boot & Vue 3
    </footer>

    <!-- 全局返回顶部悬浮按钮 -->
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-2 scale-95"
    >
      <button
        v-if="showBackToTop"
        type="button"
        @click="scrollToTop"
        class="fixed right-5 bottom-36 lg:bottom-20 z-30 px-3 py-2 rounded-full text-xs font-medium bg-white/85 dark:bg-slate-900/85 text-gray-700 dark:text-gray-200 border border-gray-200/80 dark:border-slate-700/80 shadow-lg backdrop-blur-md hover:text-primary dark:hover:text-blue-400 hover:border-blue-300 transition-all"
      >
        返回顶部
      </button>
    </transition>

    <!-- 全局 Ctrl+K 搜索面板（按需懒加载） -->
    <SearchModal v-if="hasOpenedSearch" :open="searchModalOpen" @close="searchModalOpen = false" />
  </div>
</template>

<script setup lang="ts">
import { ref, defineAsyncComponent, onMounted, onUnmounted } from 'vue'
import NavBar from '../components/NavBar.vue'
import WindStreamlines from '../components/WindStreamlines.vue'
import { getConfigValue } from '../utils/config'

const SearchModal = defineAsyncComponent(() => import('../components/SearchModal.vue'))

const currentYear = new Date().getFullYear()
const scrollPercent = ref(0)
const showBackToTop = ref(false)
const searchModalOpen = ref(false)
const hasOpenedSearch = ref(false)

function openSearchModal() {
  hasOpenedSearch.value = true
  searchModalOpen.value = true
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const updateScroll = () => {
  const winScroll = document.documentElement.scrollTop || window.scrollY || 0
  const height = document.documentElement.scrollHeight - document.documentElement.clientHeight
  scrollPercent.value = height > 0 ? (winScroll / height) * 100 : 0
  showBackToTop.value = winScroll > 400
}

function handleGlobalKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (searchModalOpen.value) {
      searchModalOpen.value = false
    } else {
      openSearchModal()
    }
  }
}

onMounted(() => {
  window.addEventListener('scroll', updateScroll, { passive: true })
  window.addEventListener('keydown', handleGlobalKeydown)
})

onUnmounted(() => {
  window.removeEventListener('scroll', updateScroll)
  window.removeEventListener('keydown', handleGlobalKeydown)
})
</script>
