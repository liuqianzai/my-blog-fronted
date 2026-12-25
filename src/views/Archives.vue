<template>
  <div class="max-w-4xl mx-auto py-8 px-1 sm:px-2">
    <div class="flex items-end justify-between flex-wrap gap-3 mb-8">
      <div>
        <h1 class="font-display-serif text-3xl sm:text-4xl font-extrabold text-text-main">归档</h1>
        <p class="text-sm text-text-sub mt-1.5">按时间脉络浏览全部已发布文章，点击月份展开条目</p>
      </div>
      <div v-if="archives.length" class="flex items-center gap-2 text-xs text-text-sub num-tabular">
        <span>共 {{ totalArchiveArticles }} 篇</span>
        <button
          type="button"
          @click="toggleExpandAll"
          class="px-3 py-1 rounded-full glass-card text-xs font-medium text-text-main hover:text-primary transition"
        >
          {{ isAllExpanded ? '收起全部' : '展开全部' }}
        </button>
      </div>
    </div>

    <!-- 加载骨架屏 -->
    <div v-if="archivesLoading" class="space-y-4">
      <div
        v-for="n in 5"
        :key="n"
        class="glass-card rounded-2xl p-5 animate-pulse flex items-center gap-4"
      >
        <div class="h-4 w-20 rounded bg-gray-200/80 dark:bg-slate-700/80"></div>
        <div class="h-2.5 flex-1 rounded-full bg-gray-200/70 dark:bg-slate-700/70"></div>
        <div class="h-4 w-12 rounded bg-gray-200/80 dark:bg-slate-700/80"></div>
      </div>
    </div>

    <!-- 纵向年份/月份手风琴时间轴 -->
    <div v-else-if="groupedByYear.length" class="space-y-10">
      <section v-for="group in groupedByYear" :key="group.year" class="space-y-4">
        <div class="flex items-center gap-3">
          <span class="font-display-serif text-2xl font-extrabold text-text-main num-tabular">
            {{ group.year }}
          </span>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-primary font-semibold num-tabular">
            {{ group.totalCount }} 篇
          </span>
          <div class="flex-1 h-px bg-gray-200/70 dark:bg-slate-800"></div>
        </div>

        <div class="relative pl-6 border-l-2 border-gray-200/80 dark:border-slate-800 space-y-4">
          <div
            v-for="arc in group.months"
            :key="arc.month"
            :id="`archive-month-${arc.month}`"
            class="relative"
          >
            <!-- 时间轴圆点 -->
            <span
              class="absolute -left-[31px] top-5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 transition-colors"
              :class="isMonthExpanded(arc.month) ? 'bg-primary scale-110' : 'bg-gray-300 dark:bg-slate-600'"
            ></span>

            <div class="glass-card rounded-2xl overflow-hidden transition-all duration-200">
              <!-- 月份触发行 -->
              <button
                type="button"
                @click="toggleMonth(arc.month)"
                class="w-full text-left flex items-center gap-4 px-5 py-4 hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition"
              >
                <span class="text-sm font-mono font-bold text-primary w-24 shrink-0 num-tabular">
                  {{ arc.month }}
                </span>
                <div class="flex-1 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-500"
                    :style="{
                      width: (arc.count / maxCount) * 100 + '%',
                      background: 'linear-gradient(90deg, var(--brand, #2B5BB8), var(--brand-accent, #0F9F8F))',
                    }"
                  ></div>
                </div>
                <span class="text-xs sm:text-sm text-text-sub w-14 text-right font-semibold num-tabular shrink-0">
                  {{ arc.count }} 篇
                </span>
                <span class="text-xs font-medium text-primary w-10 text-right shrink-0">
                  {{ isMonthExpanded(arc.month) ? '收起' : '展开' }}
                </span>
              </button>

              <!-- 展开后的文章列表 -->
              <div
                v-if="isMonthExpanded(arc.month)"
                class="border-t border-gray-100 dark:border-slate-800/80 px-5 py-3 bg-white/45 dark:bg-slate-900/45"
              >
                <div v-if="loadingArticles" class="py-6 text-center text-xs text-text-sub">
                  正在加载该月份文章...
                </div>
                <ul v-else-if="getMonthArticles(arc.month).length" class="divide-y divide-gray-100/80 dark:divide-slate-800/80">
                  <li
                    v-for="art in getMonthArticles(arc.month)"
                    :key="art.id"
                    class="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4"
                  >
                    <span class="text-xs font-mono text-text-sub shrink-0 num-tabular">
                      {{ formatDay(art.createTime) }}
                    </span>
                    <router-link
                      :to="`/article/${art.id}`"
                      class="text-sm font-semibold text-text-main hover:text-primary no-underline leading-snug truncate flex-1 transition-colors"
                    >
                      {{ art.title }}
                    </router-link>
                    <div v-if="art.tags?.length" class="flex flex-wrap items-center gap-1.5 shrink-0">
                      <span
                        v-for="tag in art.tags.slice(0, 3)"
                        :key="tag.id"
                        class="tag-pill text-[11px] px-2 py-0.5 rounded-full font-semibold"
                        :style="{ '--tag-color': tag.color || '#2B5BB8' }"
                      >
                        {{ tag.name }}
                      </span>
                    </div>
                  </li>
                </ul>
                <div v-else class="py-6 text-center text-xs text-text-sub">
                  该月份暂无博文
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>

    <div v-else class="glass-card rounded-2xl text-center py-20 text-text-sub">暂无归档数据</div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@vueuse/head'
import { getArchives, type Archive } from '../api/archive'
import { getArticles, type ArticleItem } from '../api/article'
import { getConfigValue } from '../utils/config'

const route = useRoute()
const router = useRouter()

const archives = ref<Archive[]>([])
const archivesLoading = ref(true)
const loadingArticles = ref(false)
const allArticles = ref<ArticleItem[] | null>(null)
const expandedMonths = ref<string[]>([])

useHead({
  title: () => `归档 · ${getConfigValue('site_title', "Liu Yang's Blog")}`,
})

const maxCount = computed(() => Math.max(...archives.value.map((a) => a.count), 1))
const totalArchiveArticles = computed(() => archives.value.reduce((sum, item) => sum + item.count, 0))
const isAllExpanded = computed(
  () => archives.value.length > 0 && expandedMonths.value.length === archives.value.length
)

function normalizeMonthKey(monthStr: string): string {
  if (monthStr.includes('年')) {
    const match = monthStr.match(/(\d+)年(\d+)月/)
    if (match) {
      const year = match[1]
      const monthVal = parseInt(match[2], 10)
      return `${year}-${monthVal < 10 ? '0' + monthVal : monthVal}`
    }
  }
  return monthStr
}

function extractYear(monthStr: string): string {
  const norm = normalizeMonthKey(monthStr)
  return norm.slice(0, 4) || '其他'
}

const groupedByYear = computed(() => {
  const groups = new Map<string, { year: string; totalCount: number; months: Archive[] }>()
  for (const arc of archives.value) {
    const year = extractYear(arc.month)
    let group = groups.get(year)
    if (!group) {
      group = { year, totalCount: 0, months: [] }
      groups.set(year, group)
    }
    group.totalCount += arc.count
    group.months.push(arc)
  }
  return Array.from(groups.values())
})

function isMonthExpanded(month: string): boolean {
  return expandedMonths.value.includes(month)
}

function isArticleInMonth(createTime: string, monthStr: string): boolean {
  const date = new Date(createTime)
  const y = date.getFullYear()
  const m = date.getMonth() + 1
  const targetYearMonth = `${y}-${m < 10 ? '0' + m : m}`
  return targetYearMonth === normalizeMonthKey(monthStr)
}

function getMonthArticles(month: string): ArticleItem[] {
  if (!allArticles.value) return []
  return allArticles.value.filter((art) => isArticleInMonth(art.createTime, month))
}

async function ensureAllPublishedArticles() {
  if (allArticles.value !== null) return
  loadingArticles.value = true
  try {
    const pageSize = 200
    const firstRes = await getArticles({ page: 1, size: pageSize })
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
    allArticles.value = all
  } catch (e) {
    console.error('加载归档文章失败:', e)
    allArticles.value = []
  } finally {
    loadingArticles.value = false
  }
}

async function expandMonth(month: string, scrollIntoView = false) {
  if (!expandedMonths.value.includes(month)) {
    expandedMonths.value.push(month)
  }
  await ensureAllPublishedArticles()
  if (scrollIntoView) {
    await nextTick()
    const el = document.getElementById(`archive-month-${month}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

async function toggleMonth(month: string) {
  const idx = expandedMonths.value.indexOf(month)
  if (idx >= 0) {
    expandedMonths.value.splice(idx, 1)
    if (route.query.month === month) {
      const nextQuery = { ...route.query }
      delete nextQuery.month
      router.replace({ query: nextQuery })
    }
  } else {
    await expandMonth(month, false)
  }
}

async function toggleExpandAll() {
  if (isAllExpanded.value) {
    expandedMonths.value = []
  } else {
    expandedMonths.value = archives.value.map((a) => a.month)
    await ensureAllPublishedArticles()
  }
}

function formatDay(timeStr: string): string {
  const d = new Date(timeStr)
  const month = d.getMonth() + 1
  const day = d.getDate()
  const mStr = month < 10 ? '0' + month : month
  const dStr = day < 10 ? '0' + day : day
  return `${mStr}-${dStr}`
}

onMounted(async () => {
  archivesLoading.value = true
  try {
    archives.value = await getArchives()
  } catch {
    archives.value = []
  } finally {
    archivesLoading.value = false
  }

  const initialMonth = Array.isArray(route.query.month) ? route.query.month[0] : route.query.month
  if (initialMonth && typeof initialMonth === 'string') {
    await expandMonth(initialMonth, true)
  } else if (archives.value.length > 0) {
    // 默认展开最近一个月，开页即见内容
    await expandMonth(archives.value[0].month, false)
  }
})

watch(
  () => route.query.month,
  (monthParam) => {
    const targetMonth = Array.isArray(monthParam) ? monthParam[0] : monthParam
    if (targetMonth && typeof targetMonth === 'string') {
      expandMonth(targetMonth, true)
    }
  }
)
</script>
