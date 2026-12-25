<template>
  <div class="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
    <!-- 移动端抽屉遮罩 -->
    <div
      v-if="mobileMenuOpen"
      class="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs md:hidden"
      @click="mobileMenuOpen = false"
    ></div>

    <!-- 左侧导航栏（桌面端常驻，移动端抽屉滑入） -->
    <aside
      class="fixed md:static inset-y-0 left-0 z-50 w-64 bg-slate-900 dark:bg-slate-950 text-slate-100 flex flex-col shrink-0 border-r border-slate-800/90 transition-transform duration-200 md:translate-x-0"
      :class="mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- 侧栏品牌头部 -->
      <div class="h-14 flex items-center justify-between px-4 border-b border-slate-800/90 shrink-0">
        <router-link to="/admin/dashboard" class="flex items-center gap-2.5 group no-underline min-w-0">
          <span class="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white shadow-sm shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </span>
          <span class="font-bold tracking-wide text-sm text-white group-hover:text-blue-300 transition truncate">
            管理后台
          </span>
        </router-link>
        <div class="flex items-center gap-2 shrink-0">
          <router-link
            to="/"
            class="text-xs font-medium text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-slate-800 transition no-underline"
          >
            返回前台
          </router-link>
          <button
            type="button"
            class="md:hidden text-xs font-medium text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-slate-800 transition"
            @click="mobileMenuOpen = false"
          >
            关闭
          </button>
        </div>
      </div>

      <!-- 分组导航菜单 -->
      <nav class="flex-1 px-3 py-4 space-y-5 overflow-y-auto custom-scrollbar">
        <div v-for="group in navGroups" :key="group.title" class="space-y-1">
          <div class="px-3 text-[11px] font-semibold tracking-wider text-slate-500 select-none">
            {{ group.title }}
          </div>
          <router-link
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition no-underline group"
            :class="
              isNavActive(item.path)
                ? 'bg-slate-800/95 text-white font-semibold shadow-xs'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
            "
          >
            <span
              v-if="isNavActive(item.path)"
              class="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-400"
            ></span>

            <!-- 统一线性 SVG 图标 -->
            <svg
              class="w-[18px] h-[18px] shrink-0 transition-colors"
              :class="isNavActive(item.path) ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              viewBox="0 0 24 24"
            >
              <path v-if="item.icon === 'dashboard'" d="M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-6H3v6zm10-10h8V3h-8v8z" />
              <path v-else-if="item.icon === 'articles'" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              <path v-else-if="item.icon === 'categories'" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
              <path v-else-if="item.icon === 'tags'" d="M7 7h.01M7 3h5a2 2 0 011.414.586l7 7a2 2 0 010 2.828l-5.172 5.172a2 2 0 01-2.828 0l-7-7A2 2 0 015 10V5a2 2 0 012-2z" />
              <path v-else-if="item.icon === 'comments'" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              <path v-else-if="item.icon === 'pages'" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2" />
              <path v-else-if="item.icon === 'links'" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              <path v-else d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span class="truncate">{{ item.label }}</span>
          </router-link>
        </div>
      </nav>

      <!-- 侧栏底部站点标识 -->
      <div class="p-3.5 border-t border-slate-800/90 shrink-0">
        <div class="px-2 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span class="truncate">{{ getConfigValue('site_title', "Liu Yang's Blog") }}</span>
          <span class="font-mono shrink-0">v1.0</span>
        </div>
      </div>
    </aside>

    <!-- 右侧工作区 -->
    <div class="flex-1 flex flex-col min-w-0">
      <header class="h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-gray-200/80 dark:border-slate-800 flex items-center justify-between px-4 sm:px-6 shrink-0 transition-colors duration-200 gap-3 sticky top-0 z-30">
        <!-- 左侧：移动端菜单按钮 + 面包屑导航 -->
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            class="md:hidden px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition shrink-0"
            @click="mobileMenuOpen = true"
          >
            菜单
          </button>

          <nav aria-label="面包屑导航" class="flex items-center gap-1.5 text-sm min-w-0 truncate">
            <template v-for="(crumb, index) in breadcrumbs" :key="crumb.label + index">
              <span v-if="index > 0" class="text-slate-300 dark:text-slate-600 select-none">/</span>
              <router-link
                v-if="crumb.to && index < breadcrumbs.length - 1"
                :to="crumb.to"
                class="text-slate-500 dark:text-slate-400 hover:text-primary transition no-underline truncate"
              >
                {{ crumb.label }}
              </router-link>
              <span
                v-else
                class="font-semibold text-slate-800 dark:text-slate-100 truncate"
              >
                {{ crumb.label }}
              </span>
            </template>
          </nav>
        </div>

        <!-- 右侧：主题切换胶囊 + 用户信息 + 退出 -->
        <div class="flex items-center gap-2 sm:gap-3.5 shrink-0">
          <div class="inline-flex items-center p-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs shadow-inner shrink-0">
            <button
              type="button"
              @click="setThemeMode('light')"
              :class="[
                'px-2 py-1 rounded-full flex items-center gap-1 transition-all duration-200 select-none cursor-pointer',
                themeMode === 'light'
                  ? 'bg-white dark:bg-slate-700 text-amber-500 font-semibold shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              ]"
              title="浅色模式"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <span class="hidden sm:inline">浅色</span>
            </button>
            <button
              type="button"
              @click="setThemeMode('auto')"
              :class="[
                'px-2 py-1 rounded-full flex items-center gap-1 transition-all duration-200 select-none cursor-pointer',
                themeMode === 'auto'
                  ? 'bg-white dark:bg-slate-700 text-primary font-semibold shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              ]"
              :title="`自动模式：结合日出(${sunriseTimeStr})与日落(${sunsetTimeStr})`"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path class="text-amber-500" fill="currentColor" stroke="none" d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
                <path class="text-amber-500" stroke="currentColor" d="M12 4V2M4.93 4.93L3.51 3.51M4 12H2M4.93 19.07l-1.42 1.42M12 20v2" />
                <path class="text-indigo-400" fill="currentColor" stroke="none" d="M12 3a9 9 0 0 1 9 9 9 9 0 0 0 6-8.5A8.5 8.5 0 0 0 12 3z" />
              </svg>
              <span class="hidden sm:inline">自动</span>
            </button>
            <button
              type="button"
              @click="setThemeMode('dark')"
              :class="[
                'px-2 py-1 rounded-full flex items-center gap-1 transition-all duration-200 select-none cursor-pointer',
                themeMode === 'dark'
                  ? 'bg-white dark:bg-slate-700 text-indigo-400 font-semibold shadow-xs'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              ]"
              title="深色模式"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
              <span class="hidden sm:inline">深色</span>
            </button>
          </div>

          <div class="hidden sm:flex items-center gap-2 pl-1 border-l border-slate-200 dark:border-slate-800">
            <span class="w-7 h-7 rounded-full bg-primary/10 dark:bg-primary/20 text-primary text-xs font-bold flex items-center justify-center shrink-0">
              {{ (auth.nickname || '管').slice(0, 1) }}
            </span>
            <span class="text-xs font-medium text-slate-600 dark:text-slate-300 max-w-[100px] truncate">
              {{ auth.nickname }}
            </span>
          </div>

          <button
            type="button"
            @click="handleLogout"
            class="text-xs font-medium text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 px-2.5 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition"
          >
            退出
          </button>
        </div>
      </header>

      <main class="flex-1 p-4 sm:p-6 overflow-auto bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
        <div class="max-w-7xl mx-auto">
          <router-view />
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@vueuse/head'
import { useAuthStore } from '../../store/auth'
import { themeMode, setThemeMode, sunriseTimeStr, sunsetTimeStr } from '../../utils/theme'
import { loadConfigs, getConfigValue } from '../../utils/config'

interface NavItem {
  path: string
  label: string
  icon: 'dashboard' | 'articles' | 'categories' | 'tags' | 'comments' | 'pages' | 'links' | 'configs'
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const mobileMenuOpen = ref(false)

const navGroups: NavGroup[] = [
  {
    title: '概览',
    items: [{ path: '/admin/dashboard', label: '仪表盘', icon: 'dashboard' }],
  },
  {
    title: '内容管理',
    items: [
      { path: '/admin/articles', label: '文章管理', icon: 'articles' },
      { path: '/admin/categories', label: '分类管理', icon: 'categories' },
      { path: '/admin/tags', label: '标签管理', icon: 'tags' },
    ],
  },
  {
    title: '互动与站点',
    items: [
      { path: '/admin/comments', label: '评论管理', icon: 'comments' },
      { path: '/admin/pages', label: '页面管理', icon: 'pages' },
      { path: '/admin/friend-links', label: '友链管理', icon: 'links' },
    ],
  },
  {
    title: '系统设置',
    items: [{ path: '/admin/configs', label: '系统配置', icon: 'configs' }],
  },
]

const flatNavItems = navGroups.flatMap((group) => group.items)

function isNavActive(path: string): boolean {
  return route.path === path || route.path.startsWith(`${path}/`)
}

const breadcrumbs = computed<Array<{ label: string; to?: string }>>(() => {
  const trail: Array<{ label: string; to?: string }> = [
    { label: '管理后台', to: '/admin/dashboard' },
  ]
  if (route.path === '/admin/articles/create') {
    trail.push({ label: '文章管理', to: '/admin/articles' })
    trail.push({ label: '新建文章' })
    return trail
  }
  if (/^\/admin\/articles\/\d+\/edit$/.test(route.path)) {
    trail.push({ label: '文章管理', to: '/admin/articles' })
    trail.push({ label: '编辑文章' })
    return trail
  }
  const matched = flatNavItems.find((item) => isNavActive(item.path))
  if (matched) {
    trail.push({ label: matched.label })
  }
  return trail
})

const currentSectionLabel = computed(() => {
  return breadcrumbs.value[breadcrumbs.value.length - 1]?.label || '管理后台'
})

useHead({
  title: () => `${currentSectionLabel.value} · 管理后台`,
})

watch(
  () => route.fullPath,
  () => {
    mobileMenuOpen.value = false
  }
)

onMounted(() => {
  loadConfigs()
})

function handleLogout() {
  auth.logout()
  router.push('/')
}
</script>
