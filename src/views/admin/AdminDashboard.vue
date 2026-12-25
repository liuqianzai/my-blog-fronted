<template>
  <div class="space-y-6">
    <!-- 顶部欢迎标题与主操作 -->
    <div class="flex items-center justify-between flex-wrap gap-3">
      <div>
        <h1 class="text-xl font-bold text-slate-800 dark:text-slate-100">仪表盘</h1>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
          站点内容发布、读者评论与阅读统计概览
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <router-link
          to="/admin/articles/create"
          class="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-xl text-xs font-medium transition shadow-sm no-underline"
        >
          新建文章
        </router-link>
        <router-link
          to="/admin/articles?action=batchImport"
          class="bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-3.5 py-2 rounded-xl text-xs font-medium hover:border-primary hover:text-primary transition no-underline"
        >
          批量导入
        </router-link>
      </div>
    </div>

    <!-- 骨架屏 -->
    <template v-if="loading">
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div
          v-for="n in 4"
          :key="'primary-' + n"
          class="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-5 animate-pulse space-y-3"
        >
          <div class="flex items-center justify-between">
            <div class="h-3.5 w-16 rounded bg-slate-200 dark:bg-slate-800"></div>
            <div class="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800"></div>
          </div>
          <div class="h-8 w-20 rounded bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-3 w-32 rounded bg-slate-100 dark:bg-slate-800/70"></div>
        </div>
      </div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          v-for="n in 4"
          :key="'secondary-' + n"
          class="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-4 animate-pulse space-y-2"
        >
          <div class="h-3 w-14 rounded bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-6 w-12 rounded bg-slate-200 dark:bg-slate-800"></div>
        </div>
      </div>
    </template>

    <template v-else>
      <!-- 第一梯队：4 项核心 KPI 指标卡片 -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <router-link
          v-for="card in primaryCards"
          :key="card.label"
          :to="card.to"
          class="block bg-white dark:bg-slate-900 rounded-2xl border p-5 hover:shadow-md hover:-translate-y-0.5 transition-all no-underline group"
          :class="
            card.highlight
              ? 'border-amber-300/90 dark:border-amber-700/70 ring-1 ring-amber-200/60 dark:ring-amber-900/40'
              : 'border-gray-200/80 dark:border-slate-800 hover:border-primary/50'
          "
        >
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1 min-w-0">
              <div class="flex items-center gap-2">
                <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 group-hover:text-primary transition-colors">
                  {{ card.label }}
                </p>
                <span
                  v-if="card.highlight"
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300"
                >
                  待处理
                </span>
              </div>
              <p class="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight num-tabular pt-0.5">
                {{ card.value }}
              </p>
            </div>
            <span
              class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              :class="card.iconBgClass"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
                <path v-if="card.icon === 'articles'" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                <path v-else-if="card.icon === 'views'" d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                <path v-else-if="card.icon === 'comments'" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                <path v-else d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <p class="text-xs text-slate-400 dark:text-slate-500 mt-3 num-tabular truncate">
            {{ card.subtext }}
          </p>
        </router-link>
      </div>

      <!-- 第二梯队：内容结构细分条 -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <router-link
          v-for="item in secondaryCards"
          :key="item.label"
          :to="item.to"
          class="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 px-5 py-4 flex items-center justify-between gap-3 hover:border-primary/50 hover:shadow-xs transition no-underline group"
        >
          <div class="min-w-0">
            <p class="text-xs text-slate-500 dark:text-slate-400 group-hover:text-primary transition-colors">
              {{ item.label }}
            </p>
            <p class="text-xl font-bold text-slate-800 dark:text-slate-100 mt-0.5 num-tabular">
              {{ item.value }}
            </p>
          </div>
          <span
            class="w-2.5 h-2.5 rounded-full shrink-0"
            :class="item.dotClass"
          ></span>
        </router-link>
      </div>
    </template>

    <!-- 快捷工作入口区 -->
    <section class="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-primary"></span>
          <h2 class="text-sm font-bold text-slate-800 dark:text-slate-100">常用快捷入口</h2>
        </div>
        <span class="text-xs text-slate-400 dark:text-slate-500">直达高频管理操作</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <router-link
          v-for="action in quickActions"
          :key="action.label"
          :to="action.to"
          class="flex items-center gap-3.5 p-3.5 rounded-xl border border-gray-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-primary/50 transition no-underline group"
        >
          <span class="w-9 h-9 rounded-xl bg-primary/10 dark:bg-primary/20 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
              <path v-if="action.icon === 'create'" d="M12 4v16m8-8H4" />
              <path v-else-if="action.icon === 'import'" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              <path v-else-if="action.icon === 'comments'" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              <path v-else-if="action.icon === 'categories'" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
              <path v-else-if="action.icon === 'pages'" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2" />
              <path v-else d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
          </span>
          <div class="min-w-0">
            <p class="text-sm font-semibold text-slate-800 dark:text-slate-100 group-hover:text-primary transition-colors">
              {{ action.label }}
            </p>
            <p class="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {{ action.description }}
            </p>
          </div>
        </router-link>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { getDashboardStats, type DashboardStats } from '../../api/dashboard'

const loading = ref(true)
const stats = ref<DashboardStats>({
  totalArticles: 0,
  publishedArticles: 0,
  hiddenArticles: 0,
  totalTags: 0,
  totalCategories: 0,
  totalComments: 0,
  pendingComments: 0,
  totalViews: 0,
})

const primaryCards = computed(() => [
  {
    label: '文章总数',
    value: stats.value.totalArticles,
    subtext: `已发布 ${stats.value.publishedArticles} 篇 · 草稿 ${stats.value.hiddenArticles} 篇`,
    to: '/admin/articles',
    icon: 'articles',
    iconBgClass: 'bg-blue-50 dark:bg-blue-950/60 text-primary',
    highlight: false,
  },
  {
    label: '总阅读量',
    value: stats.value.totalViews,
    subtext: '全部文章累计阅读次数',
    to: '/admin/articles',
    icon: 'views',
    iconBgClass: 'bg-teal-50 dark:bg-teal-950/60 text-accent',
    highlight: false,
  },
  {
    label: '评论总数',
    value: stats.value.totalComments,
    subtext: '站内读者留言与讨论总计',
    to: '/admin/comments',
    icon: 'comments',
    iconBgClass: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400',
    highlight: false,
  },
  {
    label: '待审核评论',
    value: stats.value.pendingComments,
    subtext: stats.value.pendingComments > 0 ? '存在待审核评论，点击立即处理' : '当前暂无积压待审核评论',
    to: '/admin/comments?approved=false',
    icon: 'pending',
    iconBgClass:
      stats.value.pendingComments > 0
        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
        : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
    highlight: stats.value.pendingComments > 0,
  },
])

const secondaryCards = computed(() => [
  {
    label: '已发布文章',
    value: stats.value.publishedArticles,
    to: '/admin/articles?status=true',
    dotClass: 'bg-emerald-500',
  },
  {
    label: '草稿文章',
    value: stats.value.hiddenArticles,
    to: '/admin/articles?status=false',
    dotClass: 'bg-slate-400',
  },
  {
    label: '分类数',
    value: stats.value.totalCategories,
    to: '/admin/categories',
    dotClass: 'bg-primary',
  },
  {
    label: '标签数',
    value: stats.value.totalTags,
    to: '/admin/tags',
    dotClass: 'bg-accent',
  },
])

const quickActions = [
  { label: '新建文章', description: '撰写新博文或直接导入 Markdown', to: '/admin/articles/create', icon: 'create' },
  { label: '批量导入', description: '拖入多个 Markdown 或文件夹快速建稿', to: '/admin/articles?action=batchImport', icon: 'import' },
  { label: '审核评论', description: '查看并处理待审核的读者留言', to: '/admin/comments?approved=false', icon: 'comments' },
  { label: '分类管理', description: '维护专栏分类并支持拖拽调整归属', to: '/admin/categories', icon: 'categories' },
  { label: '页面管理', description: '编辑关于页与其他独立自定义页面', to: '/admin/pages', icon: 'pages' },
  { label: '系统配置', description: '调整站点标题、个人简介与社交链接', to: '/admin/configs', icon: 'configs' },
]

onMounted(async () => {
  try {
    stats.value = await getDashboardStats()
  } finally {
    loading.value = false
  }
})
</script>
