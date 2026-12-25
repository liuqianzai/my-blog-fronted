<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between flex-wrap gap-3">
      <h1 class="text-xl font-bold text-gray-800 dark:text-gray-100">仪表盘</h1>
      <div class="flex flex-wrap items-center gap-2">
        <router-link
          to="/admin/articles/create"
          class="bg-primary text-white px-4 py-2 rounded-lg text-xs font-medium hover:opacity-90 transition shadow-sm no-underline"
        >
          新建文章
        </router-link>
        <router-link
          to="/admin/articles?action=batchImport"
          class="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 px-3.5 py-2 rounded-lg text-xs font-medium hover:border-primary hover:text-primary transition no-underline"
        >
          批量导入
        </router-link>
        <router-link
          to="/admin/comments?approved=false"
          class="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 px-3.5 py-2 rounded-lg text-xs font-medium hover:border-primary hover:text-primary transition no-underline"
        >
          审核评论
        </router-link>
        <router-link
          to="/admin/configs"
          class="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 px-3.5 py-2 rounded-lg text-xs font-medium hover:border-primary hover:text-primary transition no-underline"
        >
          系统配置
        </router-link>
      </div>
    </div>

    <div v-if="loading" class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div
        v-for="n in 8"
        :key="n"
        class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 animate-pulse space-y-2"
      >
        <div class="h-3.5 w-16 rounded bg-gray-200 dark:bg-gray-800"></div>
        <div class="h-7 w-12 rounded bg-gray-200 dark:bg-gray-800"></div>
      </div>
    </div>

    <div v-else class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <router-link
        v-for="card in cards"
        :key="card.label"
        :to="card.to"
        class="block bg-white dark:bg-gray-900 rounded-xl border p-5 hover:shadow-md hover:border-primary/50 transition no-underline group"
        :class="
          card.highlight
            ? 'border-amber-300 dark:border-amber-700/70'
            : 'border-gray-200 dark:border-gray-800'
        "
      >
        <div class="flex items-center justify-between gap-2">
          <p class="text-sm text-gray-500 dark:text-gray-400 group-hover:text-primary transition-colors">
            {{ card.label }}
          </p>
          <span
            v-if="card.highlight"
            class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
          >
            待处理
          </span>
        </div>
        <p class="text-2xl font-bold text-gray-800 dark:text-gray-100 mt-1">{{ card.value }}</p>
      </router-link>
    </div>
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

const cards = computed(() => [
  { label: '文章总数', value: stats.value.totalArticles, to: '/admin/articles', highlight: false },
  { label: '已发布', value: stats.value.publishedArticles, to: '/admin/articles?status=true', highlight: false },
  { label: '草稿', value: stats.value.hiddenArticles, to: '/admin/articles?status=false', highlight: false },
  { label: '标签数', value: stats.value.totalTags, to: '/admin/tags', highlight: false },
  { label: '分类数', value: stats.value.totalCategories, to: '/admin/categories', highlight: false },
  { label: '评论总数', value: stats.value.totalComments, to: '/admin/comments', highlight: false },
  {
    label: '待审核评论',
    value: stats.value.pendingComments,
    to: '/admin/comments?approved=false',
    highlight: stats.value.pendingComments > 0,
  },
  { label: '总阅读量', value: stats.value.totalViews, to: '/admin/articles', highlight: false },
])

onMounted(async () => {
  try {
    stats.value = await getDashboardStats()
  } finally {
    loading.value = false
  }
})
</script>
