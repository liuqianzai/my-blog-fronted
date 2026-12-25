<template>
  <Teleport to="body">
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4"
        @click.self="closeModal"
      >
        <div
          class="w-full max-w-2xl rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-gray-200/80 dark:border-slate-700/80 shadow-2xl overflow-hidden backdrop-blur-xl"
          @keydown="handleModalKeydown"
        >
          <!-- 顶部搜索输入栏 -->
          <div class="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 dark:border-slate-800">
            <svg
              class="w-5 h-5 text-gray-400 dark:text-slate-400 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
              />
            </svg>
            <input
              ref="inputRef"
              v-model="keyword"
              type="text"
              placeholder="搜索文章标题或摘要..."
              class="flex-1 bg-transparent text-sm sm:text-base text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none"
            />
            <button
              v-if="keyword"
              type="button"
              @click="clearKeyword"
              class="px-2 py-1 text-xs text-gray-500 hover:text-gray-800 dark:text-slate-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
            >
              清空
            </button>
            <button
              type="button"
              @click="closeModal"
              class="px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-slate-300 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg transition"
            >
              关闭
            </button>
          </div>

          <!-- 内容主体区 -->
          <div class="max-h-[60vh] overflow-y-auto custom-scrollbar p-3 sm:p-4 space-y-4">
            <!-- 正在搜索 -->
            <div v-if="loading" class="py-10 text-center text-sm text-gray-400 dark:text-slate-400">
              正在检索文章...
            </div>

            <!-- 搜索结果列表 -->
            <template v-else-if="keyword.trim()">
              <div v-if="results.length" class="space-y-1.5">
                <div class="flex items-center justify-between px-2 pb-1 text-xs text-gray-400 dark:text-slate-400">
                  <span>共找到 {{ total }} 篇相关文章</span>
                  <button
                    v-if="total > results.length"
                    type="button"
                    @click="goToFullSearch"
                    class="text-primary hover:underline font-medium"
                  >
                    查看全部结果
                  </button>
                </div>

                <button
                  v-for="(item, idx) in results"
                  :key="item.id"
                  type="button"
                  @click="navigateToArticle(item)"
                  @mouseenter="activeIndex = idx"
                  class="w-full text-left p-3 rounded-xl transition flex flex-col gap-1 border"
                  :class="
                    activeIndex === idx
                      ? 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/60'
                      : 'bg-transparent border-transparent hover:bg-gray-50 dark:hover:bg-slate-800/60'
                  "
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-semibold text-sm text-gray-900 dark:text-gray-100 line-clamp-1">
                      {{ item.title }}
                    </span>
                    <span class="text-[11px] font-mono text-gray-400 dark:text-slate-400 shrink-0">
                      {{ item.createTime?.slice(0, 10) }}
                    </span>
                  </div>
                  <p v-if="item.summary" class="text-xs text-gray-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {{ item.summary }}
                  </p>
                  <div class="flex items-center gap-2 mt-0.5 text-[11px] text-gray-400 dark:text-slate-500">
                    <span v-if="item.category" class="text-primary font-medium">{{ item.category.name }}</span>
                    <span>{{ item.viewCount }} 次阅读</span>
                  </div>
                </button>
              </div>

              <div v-else class="py-12 text-center text-sm text-gray-400 dark:text-slate-400">
                未找到包含「{{ keyword.trim() }}」的文章
              </div>
            </template>

            <!-- 空输入状态：最近搜索 + 分类快捷入口 -->
            <template v-else>
              <div v-if="recentSearches.length" class="space-y-2">
                <div class="flex items-center justify-between px-1">
                  <span class="text-xs font-semibold text-gray-500 dark:text-slate-400">最近搜索</span>
                  <button
                    type="button"
                    @click="clearRecentSearches"
                    class="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 transition"
                  >
                    清空历史
                  </button>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="term in recentSearches"
                    :key="term"
                    type="button"
                    @click="applyRecentTerm(term)"
                    class="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-primary transition"
                  >
                    {{ term }}
                  </button>
                </div>
              </div>

              <div v-if="categories.length" class="space-y-2">
                <div class="px-1 text-xs font-semibold text-gray-500 dark:text-slate-400">按分类浏览</div>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="cat in categories"
                    :key="cat.id"
                    type="button"
                    @click="navigateToCategory(cat.id)"
                    class="px-3 py-1.5 rounded-xl text-xs font-medium bg-gray-50 dark:bg-slate-800/80 border border-gray-200/70 dark:border-slate-700/70 text-gray-700 dark:text-slate-200 hover:border-primary/60 hover:text-primary transition"
                  >
                    {{ cat.name }}
                  </button>
                </div>
              </div>

              <div v-if="!recentSearches.length && !categories.length" class="py-10 text-center text-xs text-gray-400 dark:text-slate-500">
                输入关键词开始检索全站文章
              </div>
            </template>
          </div>

          <!-- 底部快捷键说明 -->
          <div class="px-4 py-2.5 bg-gray-50/80 dark:bg-slate-950/60 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gray-400 dark:text-slate-500">
            <span>上下键选择 · 回车打开 · ESC 关闭</span>
            <button
              v-if="keyword.trim()"
              type="button"
              @click="goToFullSearch"
              class="text-primary hover:underline font-medium"
            >
              在首页查看全部
            </button>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { getArticles, type ArticleItem } from '../api/article'
import { getCategories, type Category } from '../api/category'

const RECENT_STORAGE_KEY = 'blog_recent_searches'
const MAX_RECENT_COUNT = 6

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const router = useRouter()
const inputRef = ref<HTMLInputElement | null>(null)
const keyword = ref('')
const loading = ref(false)
const results = ref<ArticleItem[]>([])
const total = ref(0)
const activeIndex = ref(0)
const categories = ref<Category[]>([])
const recentSearches = ref<string[]>(loadRecentSearches())

let searchTimer: ReturnType<typeof setTimeout> | null = null
let searchSeq = 0
let loadedCategories = false

function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string').slice(0, MAX_RECENT_COUNT) : []
  } catch {
    return []
  }
}

function saveRecentSearch(term: string) {
  const clean = term.trim()
  if (!clean) return
  const next = [clean, ...recentSearches.value.filter((item) => item !== clean)].slice(0, MAX_RECENT_COUNT)
  recentSearches.value = next
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // 忽略本地存储受限异常
  }
}

function clearRecentSearches() {
  recentSearches.value = []
  try {
    localStorage.removeItem(RECENT_STORAGE_KEY)
  } catch {
    // ignore
  }
}

function clearKeyword() {
  keyword.value = ''
  results.value = []
  total.value = 0
  activeIndex.value = 0
  inputRef.value?.focus()
}

function closeModal() {
  emit('close')
}

async function runSearch(term: string) {
  const clean = term.trim()
  if (!clean) {
    results.value = []
    total.value = 0
    loading.value = false
    return
  }

  const seq = ++searchSeq
  loading.value = true
  try {
    const res = await getArticles({ keyword: clean, page: 1, size: 8 })
    if (seq !== searchSeq) return
    results.value = res.records || []
    total.value = res.total ?? results.value.length
    activeIndex.value = 0
  } catch {
    if (seq !== searchSeq) return
    results.value = []
    total.value = 0
  } finally {
    if (seq === searchSeq) {
      loading.value = false
    }
  }
}

function applyRecentTerm(term: string) {
  keyword.value = term
  runSearch(term)
  inputRef.value?.focus()
}

function navigateToArticle(item: ArticleItem) {
  if (keyword.value.trim()) {
    saveRecentSearch(keyword.value)
  }
  closeModal()
  router.push(`/article/${item.id}`)
}

function navigateToCategory(categoryId: number) {
  closeModal()
  router.push(`/categories/${categoryId}`)
}

function goToFullSearch() {
  const clean = keyword.value.trim()
  if (!clean) return
  saveRecentSearch(clean)
  closeModal()
  router.push({ path: '/', query: { keyword: clean } })
}

function handleModalKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault()
    closeModal()
    return
  }
  if (!results.value.length) {
    if (e.key === 'Enter' && keyword.value.trim()) {
      e.preventDefault()
      goToFullSearch()
    }
    return
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    activeIndex.value = (activeIndex.value + 1) % results.value.length
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const target = results.value[activeIndex.value]
    if (target) {
      navigateToArticle(target)
    }
  }
}

watch(keyword, (val) => {
  if (searchTimer) clearTimeout(searchTimer)
  if (!val.trim()) {
    results.value = []
    total.value = 0
    loading.value = false
    return
  }
  searchTimer = setTimeout(() => {
    runSearch(val)
  }, 240)
})

watch(
  () => props.open,
  async (opened) => {
    if (!opened) return
    recentSearches.value = loadRecentSearches()
    if (!loadedCategories) {
      loadedCategories = true
      getCategories()
        .then((list) => {
          categories.value = list || []
        })
        .catch(() => {
          loadedCategories = false
        })
    }
    await nextTick()
    inputRef.value?.focus()
  },
  { immediate: true }
)

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>
