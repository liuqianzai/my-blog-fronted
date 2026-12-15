<template>
  <div class="max-w-4xl mx-auto py-8">
    <div class="flex items-center justify-between flex-wrap gap-3 mb-8">
      <h1 class="text-3xl font-extrabold text-text-main">分类</h1>
      <span v-if="categories.length" class="text-sm text-text-sub">
        共 {{ categories.length }} 个分类，{{ totalPublishedCount }} 篇文章
      </span>
    </div>

    <div v-if="categories.length" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <router-link
        v-for="cat in categories"
        :key="cat.id"
        :to="`/categories/${cat.id}`"
        class="category-card block p-6 glass-card rounded-2xl hover:shadow-lg hover:-translate-y-1 transition-all no-underline group"
      >
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-xl font-bold text-text-main group-hover:text-primary transition-colors truncate">
            {{ cat.name }}
          </h2>
          <span class="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-primary">
            {{ categoryCountMap[cat.id] ?? 0 }} 篇
          </span>
        </div>
        <p v-if="cat.slug" class="text-xs font-mono text-primary/70 mt-1.5">
          /{{ cat.slug }}
        </p>
        <p class="text-sm text-text-sub mt-2 line-clamp-2">{{ cat.description || '暂无描述' }}</p>
      </router-link>
    </div>

    <div v-else-if="!loading" class="text-center py-20 text-text-sub">暂无分类</div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { getCategories, type Category } from '../api/category'
import { getArticles, type ArticleItem } from '../api/article'

const categories = ref<Category[]>([])
const articles = ref<ArticleItem[]>([])
const loading = ref(true)

const totalPublishedCount = computed(() => articles.value.length)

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

onMounted(async () => {
  loading.value = true
  try {
    const [cats, articlesRes] = await Promise.all([
      getCategories(),
      getArticles({ page: 1, size: 1000 }).catch(() => ({ records: [] as ArticleItem[] })),
    ])
    categories.value = cats
    articles.value = articlesRes.records || []
  } finally {
    loading.value = false
  }
})
</script>
