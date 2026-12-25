<template>
  <div class="max-w-4xl mx-auto py-8 px-1 sm:px-2">
    <div class="flex items-end justify-between flex-wrap gap-3 mb-8">
      <div>
        <h1 class="font-display-serif text-3xl sm:text-4xl font-extrabold text-text-main">分类</h1>
        <p class="text-sm text-text-sub mt-1.5">按专题脉络探索站内沉淀文章</p>
      </div>
      <span v-if="categories.length" class="text-xs sm:text-sm text-text-sub num-tabular">
        共 {{ categories.length }} 个分类，{{ totalPublishedCount }} 篇文章
      </span>
    </div>

    <!-- 骨架屏 -->
    <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div
        v-for="n in 4"
        :key="n"
        class="glass-card rounded-2xl p-6 animate-pulse space-y-3"
      >
        <div class="h-5 w-1/2 rounded bg-gray-200/80 dark:bg-slate-700/80"></div>
        <div class="h-3.5 w-full rounded bg-gray-200/70 dark:bg-slate-700/60"></div>
        <div class="h-3.5 w-2/3 rounded bg-gray-200/70 dark:bg-slate-700/60"></div>
      </div>
    </div>

    <div v-else-if="categories.length" class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <router-link
        v-for="cat in categories"
        :key="cat.id"
        :to="`/categories/${cat.id}`"
        class="category-card relative overflow-hidden block p-6 glass-card rounded-2xl hover:shadow-lg hover:-translate-y-1 transition-all no-underline group"
      >
        <!-- 左侧品牌色细条点缀 -->
        <span class="category-accent-bar absolute left-0 top-5 bottom-5 w-1 rounded-r-full"></span>

        <!-- 右下角淡色首字水印 -->
        <span
          class="font-display-serif pointer-events-none select-none absolute -right-2 -bottom-4 text-7xl font-black opacity-[0.045] dark:opacity-[0.06] text-primary transition-transform duration-300 group-hover:scale-110"
        >
          {{ cat.name.slice(0, 1) }}
        </span>

        <div class="relative z-10 pl-2">
          <div class="flex items-center justify-between gap-3">
            <h2 class="font-display-serif text-xl font-bold text-text-main group-hover:text-primary transition-colors truncate">
              {{ cat.name }}
            </h2>
            <span class="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-primary num-tabular">
              {{ categoryCountMap[cat.id] ?? 0 }} 篇
            </span>
          </div>
          <p class="text-sm text-text-sub mt-2.5 line-clamp-2 leading-relaxed">
            {{ cat.description || '点击查看该分类下的全部已发布文章。' }}
          </p>
        </div>
      </router-link>
    </div>

    <div v-else class="glass-card rounded-2xl text-center py-20 text-text-sub">暂无分类</div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useHead } from '@vueuse/head'
import { getCategories, type Category } from '../api/category'
import { getArticles, type ArticleItem } from '../api/article'
import { getConfigValue } from '../utils/config'

const categories = ref<Category[]>([])
const articles = ref<ArticleItem[]>([])
const totalPublishedCount = ref(0)
const loading = ref(true)

useHead({
  title: () => `分类 · ${getConfigValue('site_title', "Liu Yang's Blog")}`,
})

const categoryCountMap = computed<Record<number, number>>(() => {
  const map: Record<number, number> = {}
  for (const art of articles.value) {
    const cid = art.category?.id ?? art.categoryId
    if (cid) {
      map[cid] = (map[cid] || 0) + 1
    }
  }
  return map
})

async function fetchAllPublishedArticles(): Promise<{ records: ArticleItem[]; total: number }> {
  const pageSize = 200
  const firstRes = await getArticles({ page: 1, size: pageSize }).catch(() => ({
    records: [] as ArticleItem[],
    total: 0,
  }))
  const all = [...(firstRes.records || [])]
  const total = firstRes.total ?? all.length

  if (total > all.length) {
    const totalPages = Math.ceil(total / pageSize)
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        getArticles({ page: i + 2, size: pageSize }).catch(() => ({ records: [] as ArticleItem[] }))
      )
    )
    rest.forEach((res) => all.push(...(res.records || [])))
  }

  return { records: all, total }
}

onMounted(async () => {
  loading.value = true
  try {
    const [cats, articlesRes] = await Promise.all([
      getCategories(),
      fetchAllPublishedArticles(),
    ])
    categories.value = cats
    articles.value = articlesRes.records
    totalPublishedCount.value = articlesRes.total
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.category-accent-bar {
  background: linear-gradient(180deg, var(--brand, #2b5bb8), var(--brand-accent, #0f9f8f));
  opacity: 0.75;
  transition: opacity 0.2s ease;
}

.category-card:hover .category-accent-bar {
  opacity: 1;
}
</style>
