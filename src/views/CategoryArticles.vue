<template>
  <div class="category-articles-page max-w-6xl mx-auto py-8 px-2 sm:px-4">
    <!-- 极简分类页头（无任何按钮，纯信息展示：slug、分类名、简介、篇数与关联标签） -->
    <header class="category-header text-center max-w-2xl mx-auto mb-12">
      <div class="inline-flex items-center justify-center gap-2.5 mb-4 flex-wrap">
        <span
          v-if="category?.slug"
          class="slug-pill font-mono text-xs font-semibold tracking-wider px-3 py-1 rounded-full"
        >
          /{{ category.slug }}
        </span>
        <span class="count-pill text-xs font-semibold px-3 py-1 rounded-full">
          {{ articles.length }} 篇文章
        </span>
      </div>

      <h1 class="text-3xl sm:text-4xl font-extrabold text-text-main tracking-tight">
        {{ category?.name || (loading ? '加载中…' : '未找到该分类') }}
      </h1>

      <p v-if="category?.description" class="text-sm sm:text-base text-text-sub mt-3 leading-relaxed">
        {{ category.description }}
      </p>

      <!-- 当前分类下文章聚合出的标签列表（纯展示） -->
      <div v-if="categoryTags.length" class="flex items-center justify-center flex-wrap gap-2 mt-5">
        <span
          v-for="tag in categoryTags"
          :key="tag.id"
          class="px-2.5 py-0.5 rounded-full text-xs font-medium"
          :style="{ background: tag.color + '1c', color: tag.color }"
        >
          {{ tag.name }}
        </span>
      </div>
    </header>

    <!-- 加载骨架屏：与三列等高网格严格一致 -->
    <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        v-for="n in 6"
        :key="n"
        class="article-card-skeleton rounded-2xl overflow-hidden animate-pulse"
      >
        <div class="aspect-[16/9] bg-gray-200/70 dark:bg-gray-800/70"></div>
        <div class="p-5 space-y-3">
          <div class="h-3 w-1/3 rounded bg-gray-200/70 dark:bg-gray-800/70"></div>
          <div class="h-5 w-4/5 rounded bg-gray-200/70 dark:bg-gray-800/70"></div>
          <div class="h-3 w-full rounded bg-gray-200/60 dark:bg-gray-800/60"></div>
          <div class="h-3 w-2/3 rounded bg-gray-200/60 dark:bg-gray-800/60"></div>
        </div>
      </div>
    </div>

    <!-- 三列等高文章方块网格 -->
    <div
      v-else-if="articles.length"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      <router-link
        v-for="(art, index) in articles"
        :key="art.id"
        :to="`/article/${art.id}`"
        class="article-card group flex flex-col h-full rounded-2xl overflow-hidden no-underline"
        :style="{ '--delay': `${Math.min(index, 11) * 55}ms` }"
        @mousemove="handleCardMouseMove"
        @mouseleave="handleCardMouseLeave"
      >
        <!-- 16:9 顶部封面区（无封面时自动生成柔和渐变占位以保持高度整齐） -->
        <div class="card-cover-wrap relative aspect-[16/9] w-full overflow-hidden shrink-0">
          <img
            v-if="art.cover"
            :src="art.cover"
            :alt="art.title"
            loading="lazy"
            class="card-cover-img w-full h-full object-cover"
          />
          <div
            v-else
            class="card-cover-fallback w-full h-full flex items-center justify-center relative"
            :style="{ background: getFallbackGradient(art.id) }"
          >
            <div class="fallback-grid-pattern absolute inset-0"></div>
            <div class="fallback-orb absolute w-28 h-28 rounded-full blur-2xl opacity-50"></div>
            <span class="fallback-monogram relative z-10 text-4xl font-extrabold select-none tracking-wider">
              {{ getMonogram(art.title) }}
            </span>
          </div>
          <div class="card-cover-scrim absolute inset-0 pointer-events-none"></div>
        </div>

        <!-- 卡片内容区 -->
        <div class="card-body relative z-10 flex-1 flex flex-col p-5">
          <div class="flex items-center justify-between gap-2 text-xs text-text-sub mb-2.5">
            <span class="font-mono">{{ formatDate(art.createTime) }}</span>
            <span>{{ art.viewCount }} 次阅读</span>
          </div>

          <h2 class="card-title text-lg font-bold text-text-main leading-snug line-clamp-2 mb-2.5">
            {{ art.title }}
          </h2>

          <p class="text-sm text-text-sub leading-relaxed line-clamp-3 flex-1">
            {{ art.summary || '点击阅读文章全文内容。' }}
          </p>

          <div
            v-if="art.tags?.length"
            class="flex flex-wrap gap-1.5 mt-4 pt-3.5 border-t border-gray-200/50 dark:border-gray-700/50"
          >
            <span
              v-for="tag in art.tags.slice(0, 4)"
              :key="tag.id"
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              :style="{ background: tag.color + '1c', color: tag.color }"
            >
              {{ tag.name }}
            </span>
          </div>
        </div>
      </router-link>
    </div>

    <!-- 空状态 -->
    <div v-else class="text-center py-24 text-text-sub glass-card rounded-2xl">
      该分类下暂无已发布文章
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@vueuse/head'
import { getCategories, getCategoryDetail, type Category } from '../api/category'
import { getArticles, type ArticleItem } from '../api/article'

const route = useRoute()

const category = ref<Category | null>(null)
const articles = ref<ArticleItem[]>([])
const loading = ref(true)

const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg, rgba(49, 95, 189, 0.22) 0%, rgba(15, 159, 143, 0.18) 100%)',
  'linear-gradient(135deg, rgba(99, 102, 241, 0.22) 0%, rgba(56, 189, 248, 0.18) 100%)',
  'linear-gradient(135deg, rgba(14, 165, 233, 0.22) 0%, rgba(16, 185, 129, 0.18) 100%)',
  'linear-gradient(135deg, rgba(139, 92, 246, 0.22) 0%, rgba(236, 72, 153, 0.16) 100%)',
  'linear-gradient(135deg, rgba(59, 130, 246, 0.22) 0%, rgba(168, 85, 247, 0.18) 100%)',
  'linear-gradient(135deg, rgba(20, 184, 166, 0.22) 0%, rgba(59, 130, 246, 0.18) 100%)',
]

useHead({
  title: () => (category.value?.name ? `${category.value.name} · 分类` : '分类文章'),
  meta: [
    {
      name: 'description',
      content: () => category.value?.description || `${category.value?.name || ''} 分类下的全部文章`,
    },
  ],
})

const categoryTags = computed(() => {
  const tagMap = new Map<number, { id: number; name: string; color: string }>()
  for (const art of articles.value) {
    for (const tag of art.tags || []) {
      if (!tagMap.has(tag.id)) {
        tagMap.set(tag.id, tag)
      }
    }
  }
  return Array.from(tagMap.values())
})

function parseCategoryId(raw: unknown): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw
  const num = Number(val)
  return Number.isInteger(num) && num > 0 ? num : null
}

function formatDate(time?: string) {
  if (!time) return ''
  return time.slice(0, 10)
}

function getFallbackGradient(id: number) {
  return FALLBACK_GRADIENTS[Math.abs(id) % FALLBACK_GRADIENTS.length]
}

function getMonogram(title?: string) {
  const trimmed = (title || '').trim()
  if (!trimmed) return 'A'
  return trimmed.slice(0, 1).toUpperCase()
}

function handleCardMouseMove(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--x', `${e.clientX - rect.left}px`)
  el.style.setProperty('--y', `${e.clientY - rect.top}px`)
}

function handleCardMouseLeave(e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  el.style.removeProperty('--x')
  el.style.removeProperty('--y')
}

let loadSeq = 0

async function fetchCategoryData() {
  const categoryId = parseCategoryId(route.params.id)
  if (!categoryId) {
    category.value = null
    articles.value = []
    loading.value = false
    return
  }

  const seq = ++loadSeq
  loading.value = true

  try {
    const [catInfo, articlesRes] = await Promise.all([
      getCategoryDetail(categoryId).catch(async () => {
        const list = await getCategories().catch(() => [] as Category[])
        return list.find((c) => c.id === categoryId) || null
      }),
      getArticles({ categoryId, page: 1, size: 200 }).catch(() => ({ records: [] as ArticleItem[] })),
    ])

    if (seq !== loadSeq) return
    category.value = catInfo
    articles.value = articlesRes.records || []
  } finally {
    if (seq === loadSeq) {
      loading.value = false
    }
  }
}

watch(() => route.params.id, () => {
  fetchCategoryData()
})

onMounted(() => {
  fetchCategoryData()
})
</script>

<style scoped>
.category-header {
  animation: fade-up 460ms ease both;
}

.slug-pill {
  color: var(--blue, #315fbd);
  background: rgba(49, 95, 189, 0.1);
  border: 1px solid rgba(49, 95, 189, 0.18);
}

.count-pill {
  color: var(--muted, #68758a);
  background: var(--paper, rgba(255, 255, 255, 0.72));
  border: 1px solid var(--soft-line, rgba(23, 32, 51, 0.08));
}

.article-card-skeleton {
  background: var(--paper-strong, rgba(255, 255, 255, 0.8));
  border: 1px solid var(--soft-line, rgba(23, 32, 51, 0.08));
}

.article-card {
  position: relative;
  border: 1px solid transparent;
  background:
    linear-gradient(var(--paper-strong, rgba(255, 255, 255, 0.82)), var(--paper-strong, rgba(255, 255, 255, 0.82))) padding-box,
    linear-gradient(135deg, rgba(49, 95, 189, 0.18), rgba(15, 159, 143, 0.12), rgba(255, 255, 255, 0.25)) border-box;
  box-shadow: 0 12px 32px rgba(23, 32, 51, 0.055);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  transition:
    transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 280ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 280ms ease;
  animation: card-enter 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--delay, 0ms);
}

/* 跟随鼠标的光晕 Spotlight 层 */
.article-card::before {
  content: '';
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 300ms ease;
  background: radial-gradient(
    320px circle at var(--x, 50%) var(--y, 50%),
    rgba(49, 95, 189, 0.14),
    rgba(15, 159, 143, 0.05) 38%,
    transparent 65%
  );
  pointer-events: none;
  z-index: 2;
}

/* 悬停时顶部流光细边 */
.article-card::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: radial-gradient(
    260px circle at var(--x, 50%) var(--y, 50%),
    rgba(49, 95, 189, 0.65),
    rgba(15, 159, 143, 0.35) 45%,
    transparent 70%
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  opacity: 0;
  transition: opacity 300ms ease;
  pointer-events: none;
  z-index: 3;
}

.article-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 22px 48px rgba(23, 32, 51, 0.12), 0 4px 14px rgba(49, 95, 189, 0.08);
}

.article-card:hover::before,
.article-card:hover::after {
  opacity: 1;
}

.card-cover-img {
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
}

.article-card:hover .card-cover-img {
  transform: scale(1.06);
}

.card-cover-fallback {
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
}

.article-card:hover .card-cover-fallback {
  transform: scale(1.04);
}

.fallback-grid-pattern {
  background-image: radial-gradient(rgba(49, 95, 189, 0.18) 1px, transparent 1px);
  background-size: 18px 18px;
  opacity: 0.55;
}

.fallback-orb {
  background: radial-gradient(circle, rgba(49, 95, 189, 0.55), transparent 70%);
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 360ms ease;
}

.article-card:hover .fallback-orb {
  transform: scale(1.3);
  opacity: 0.78;
}

.fallback-monogram {
  color: var(--blue, #315fbd);
  opacity: 0.35;
  transition: transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease;
}

.article-card:hover .fallback-monogram {
  transform: scale(1.1);
  opacity: 0.58;
}

.card-cover-scrim {
  background: linear-gradient(to top, rgba(15, 23, 42, 0.14), transparent 50%);
  opacity: 0.6;
  transition: opacity 300ms ease;
}

.article-card:hover .card-cover-scrim {
  opacity: 0.25;
}

.card-title {
  transition: color 220ms ease;
}

.article-card:hover .card-title {
  color: var(--blue, #315fbd);
}

:global(.dark) .article-card {
  background:
    linear-gradient(rgba(17, 24, 39, 0.78), rgba(17, 24, 39, 0.78)) padding-box,
    linear-gradient(135deg, rgba(96, 165, 250, 0.2), rgba(45, 212, 191, 0.12), rgba(255, 255, 255, 0.08)) border-box;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28);
}

:global(.dark) .article-card:hover {
  box-shadow: 0 24px 52px rgba(0, 0, 0, 0.44), 0 0 24px rgba(96, 165, 250, 0.12);
}

:global(.dark) .article-card::before {
  background: radial-gradient(
    320px circle at var(--x, 50%) var(--y, 50%),
    rgba(96, 165, 250, 0.16),
    rgba(45, 212, 191, 0.06) 38%,
    transparent 65%
  );
}

:global(.dark) .slug-pill {
  color: #93c5fd;
  background: rgba(59, 130, 246, 0.16);
  border-color: rgba(96, 165, 250, 0.28);
}

:global(.dark) .fallback-monogram {
  color: #93c5fd;
}

@keyframes fade-up {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes card-enter {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
