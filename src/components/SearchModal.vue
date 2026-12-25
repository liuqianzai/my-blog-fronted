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
        class="fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-sm flex items-start justify-center pt-[9vh] px-4"
        @click.self="closeModal"
      >
        <div
          class="w-full max-w-2xl rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-gray-200/80 dark:border-slate-700/80 shadow-2xl overflow-visible backdrop-blur-xl"
          @keydown="handleModalKeydown"
        >
          <!-- 顶部表达式智能搜索区 -->
          <div class="p-3 sm:p-4 border-b border-gray-100 dark:border-slate-800 flex items-start gap-2">
            <div class="flex-1 min-w-0">
              <ExpressionSearchBar
                ref="searchBarRef"
                v-model="rawInput"
                v-model:category-id="selectedCategoryId"
                v-model:tag-ids="selectedTagIds"
                :categories="categories"
                :tags="tags"
                :show-submit-button="false"
                :compact="true"
                :auto-focus="true"
                placeholder="输入关键词，或键入 /type: 选分类、/tag: 选标签"
                @submit="handleSearchSubmit"
                @filter-change="triggerImmediateSearch"
                @clear="resetSearch"
              />
            </div>
            <button
              type="button"
              @click="closeModal"
              class="px-3 py-2 text-xs font-medium text-gray-600 dark:text-slate-300 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-xl transition shrink-0 mt-0.5"
            >
              关闭
            </button>
          </div>

          <!-- 结果与引导区 -->
          <div class="max-h-[58vh] overflow-y-auto custom-scrollbar p-3 sm:p-4 space-y-4">
            <div v-if="loading" class="py-10 text-center text-sm text-gray-400 dark:text-slate-400">
              正在检索文章...
            </div>

            <!-- 已有关键词或结构化筛选条件时展示实时结果 -->
            <template v-else-if="hasSearchCriteria">
              <div v-if="results.length" class="space-y-1.5">
                <div class="flex items-center justify-between px-2 pb-1 text-xs text-gray-400 dark:text-slate-400">
                  <span class="num-tabular">共找到 {{ total }} 篇匹配文章</span>
                  <button
                    type="button"
                    @click="goToFullSearch"
                    class="text-primary hover:underline font-medium"
                  >
                    在首页查看全部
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
                    <span class="text-[11px] font-mono num-tabular text-gray-400 dark:text-slate-400 shrink-0">
                      {{ item.createTime?.slice(0, 10) }}
                    </span>
                  </div>
                  <p v-if="item.summary" class="text-xs text-gray-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {{ item.summary }}
                  </p>
                  <div class="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-gray-400 dark:text-slate-500">
                    <span v-if="item.category" class="text-primary font-medium">{{ item.category.name }}</span>
                    <span class="num-tabular">{{ item.viewCount }} 次阅读</span>
                    <span
                      v-for="t in (item.tags || []).slice(0, 3)"
                      :key="t.id"
                      class="tag-pill px-2 py-0.5 rounded-full text-[10px] font-semibold"
                      :style="{ '--tag-color': t.color || '#2B5BB8' }"
                    >
                      {{ t.name }}
                    </span>
                  </div>
                </button>
              </div>

              <div v-else class="py-12 text-center text-sm text-gray-400 dark:text-slate-400">
                未找到符合当前筛选条件的文章
              </div>
            </template>

            <!-- 空输入状态：表达式速查 + 最近搜索 + 分类/标签快捷入口 -->
            <template v-else>
              <div class="rounded-xl bg-gray-50/85 dark:bg-slate-800/60 border border-gray-200/60 dark:border-slate-700/60 p-3 text-xs text-text-sub space-y-1.5">
                <div class="font-semibold text-text-main">支持表达式快速组合搜索</div>
                <div class="flex flex-wrap gap-x-4 gap-y-1">
                  <span><code class="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-primary font-mono">/type:</code> 选择文章分类</span>
                  <span><code class="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-primary font-mono">/tag:</code> 叠加标签筛选</span>
                  <span><code class="px-1.5 py-0.5 rounded bg-gray-200/70 dark:bg-slate-700/70 font-mono">/</code> 查看全部语法提示</span>
                </div>
              </div>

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
                <div class="px-1 text-xs font-semibold text-gray-500 dark:text-slate-400">按分类筛选</div>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="cat in categories"
                    :key="cat.id"
                    type="button"
                    @click="pickQuickCategory(cat.id)"
                    class="px-3 py-1.5 rounded-xl text-xs font-medium bg-gray-50 dark:bg-slate-800/80 border border-gray-200/70 dark:border-slate-700/70 text-gray-700 dark:text-slate-200 hover:border-primary/60 hover:text-primary transition"
                  >
                    {{ cat.name }}
                  </button>
                </div>
              </div>

              <div v-if="tags.length" class="space-y-2">
                <div class="px-1 text-xs font-semibold text-gray-500 dark:text-slate-400">热门标签</div>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="tag in tags.slice(0, 14)"
                    :key="tag.id"
                    type="button"
                    @click="pickQuickTag(tag.id)"
                    class="tag-pill px-2.5 py-1 rounded-full text-xs font-semibold transition hover:-translate-y-0.5"
                    :style="{ '--tag-color': tag.color || '#2B5BB8' }"
                  >
                    {{ tag.name }}
                  </button>
                </div>
              </div>
            </template>
          </div>

          <!-- 底部提示栏 -->
          <div class="px-4 py-2.5 rounded-b-2xl bg-gray-50/80 dark:bg-slate-950/60 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gray-400 dark:text-slate-500">
            <span>上下键选择文章 · 回车打开 · ESC 关闭</span>
            <button
              v-if="hasSearchCriteria"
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
import { ref, computed, watch, nextTick, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { getArticles, type ArticleItem, type ArticleQuery } from '../api/article'
import { getCategories, type Category } from '../api/category'
import { getTags, type Tag } from '../api/tag'
import { extractCleanKeyword } from '../utils/searchExpression'
import ExpressionSearchBar from './ExpressionSearchBar.vue'

const RECENT_STORAGE_KEY = 'blog_recent_searches'
const MAX_RECENT_COUNT = 6

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const router = useRouter()
const searchBarRef = ref<InstanceType<typeof ExpressionSearchBar> | null>(null)
const rawInput = ref('')
const selectedCategoryId = ref<number | undefined>(undefined)
const selectedTagIds = ref<number[]>([])
const loading = ref(false)
const results = ref<ArticleItem[]>([])
const total = ref(0)
const activeIndex = ref(0)
const categories = ref<Category[]>([])
const tags = ref<Tag[]>([])
const recentSearches = ref<string[]>(loadRecentSearches())

let searchTimer: ReturnType<typeof setTimeout> | null = null
let searchSeq = 0
let loadedMeta = false

const cleanKeyword = computed(() => extractCleanKeyword(rawInput.value))
const hasSearchCriteria = computed(
  () => Boolean(cleanKeyword.value || selectedCategoryId.value || selectedTagIds.value.length > 0)
)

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
    // ignore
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

function resetSearch() {
  rawInput.value = ''
  selectedCategoryId.value = undefined
  selectedTagIds.value = []
  results.value = []
  total.value = 0
  activeIndex.value = 0
}

function closeModal() {
  emit('close')
}

async function runSearch() {
  if (!hasSearchCriteria.value) {
    results.value = []
    total.value = 0
    loading.value = false
    return
  }

  const seq = ++searchSeq
  loading.value = true
  try {
    const params: ArticleQuery = { page: 1, size: 8 }
    if (cleanKeyword.value) params.keyword = cleanKeyword.value
    if (selectedCategoryId.value) params.categoryId = selectedCategoryId.value
    if (selectedTagIds.value.length === 1) {
      params.tagId = selectedTagIds.value[0]
    } else if (selectedTagIds.value.length > 1) {
      params.tagIds = selectedTagIds.value.join(',')
    }

    const res = await getArticles(params)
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

function triggerImmediateSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  runSearch()
}

function applyRecentTerm(term: string) {
  rawInput.value = term
  triggerImmediateSearch()
  searchBarRef.value?.focus()
}

function pickQuickCategory(catId: number) {
  selectedCategoryId.value = catId
  triggerImmediateSearch()
  searchBarRef.value?.focus()
}

function pickQuickTag(tagId: number) {
  if (!selectedTagIds.value.includes(tagId)) {
    selectedTagIds.value = [...selectedTagIds.value, tagId]
  }
  triggerImmediateSearch()
  searchBarRef.value?.focus()
}

function navigateToArticle(item: ArticleItem) {
  if (cleanKeyword.value) {
    saveRecentSearch(cleanKeyword.value)
  }
  closeModal()
  router.push(`/article/${item.id}`)
}

function goToFullSearch() {
  if (!hasSearchCriteria.value) return
  if (cleanKeyword.value) {
    saveRecentSearch(cleanKeyword.value)
  }
  const query: Record<string, string> = {}
  if (cleanKeyword.value) query.keyword = cleanKeyword.value
  if (selectedCategoryId.value) query.categoryId = String(selectedCategoryId.value)
  if (selectedTagIds.value.length === 1) {
    query.tagId = String(selectedTagIds.value[0])
  } else if (selectedTagIds.value.length > 1) {
    query.tagIds = selectedTagIds.value.join(',')
  }
  closeModal()
  router.push({ path: '/', query })
}

function handleSearchSubmit() {
  if (results.value.length > 0) {
    const target = results.value[activeIndex.value]
    if (target) {
      navigateToArticle(target)
      return
    }
  }
  goToFullSearch()
}

function handleModalKeydown(e: KeyboardEvent) {
  // 若表达式候选下拉正处于展开状态，按键优先由 ExpressionSearchBar 处理
  if (searchBarRef.value?.isDropdownOpen) {
    return
  }
  if (e.key === 'Escape') {
    e.preventDefault()
    closeModal()
    return
  }
  if (!results.value.length) return
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    activeIndex.value = (activeIndex.value + 1) % results.value.length
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length
  } else if (e.key === 'Enter' && (e.target as HTMLElement | null)?.tagName !== 'INPUT') {
    e.preventDefault()
    handleSearchSubmit()
  }
}

watch(cleanKeyword, () => {
  if (searchTimer) clearTimeout(searchTimer)
  if (!hasSearchCriteria.value) {
    results.value = []
    total.value = 0
    loading.value = false
    return
  }
  searchTimer = setTimeout(() => {
    runSearch()
  }, 240)
})

watch(
  () => props.open,
  async (opened) => {
    if (!opened) return
    recentSearches.value = loadRecentSearches()
    if (!loadedMeta) {
      loadedMeta = true
      Promise.all([
        getCategories().catch(() => [] as Category[]),
        getTags().catch(() => [] as Tag[]),
      ]).then(([cats, tagList]) => {
        categories.value = cats
        tags.value = tagList
      })
    }
    await nextTick()
    searchBarRef.value?.focus()
  },
  { immediate: true }
)

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>
