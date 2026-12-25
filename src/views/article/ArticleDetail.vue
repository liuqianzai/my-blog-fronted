<template>
  <div class="max-w-7xl mx-auto py-6 sm:py-8 px-2 sm:px-6 lg:px-8" v-if="article">
    <div class="flex flex-col lg:flex-row gap-8 lg:gap-9 items-start justify-center">
      <!-- 主内容区域：收束至黄金阅读行宽 (max-w-[820px]) 并套用微透宣纸纸面容器，隔离背景水景保证长文可读性 -->
      <main class="flex-1 min-w-0 max-w-[820px] w-full">
        <div class="reading-surface p-5 sm:p-8 lg:p-10">
          <!-- 文章头部元数据 -->
          <div class="mb-8 pb-6 border-b border-gray-200/70 dark:border-slate-700/60">
            <img
              v-if="article.cover"
              :src="article.cover"
              class="w-full rounded-2xl mb-6 object-cover h-56 sm:h-72 md:h-80 shadow-sm"
              :alt="article.title"
            />
            <h1 class="font-display-serif text-2xl sm:text-4xl font-extrabold text-text-main leading-snug tracking-tight">
              {{ article.title }}
            </h1>
            <div class="flex flex-wrap items-center justify-between gap-3 mt-4 text-xs sm:text-sm text-text-sub num-tabular">
              <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span>发布于 {{ article.createTime?.slice(0, 10) }}</span>
                <span v-if="showUpdateDate">更新于 {{ article.updateTime?.slice(0, 10) }}</span>
                <span>约 {{ readingStats.wordCount }} 字</span>
                <span>预计阅读 {{ readingStats.minutes }} 分钟</span>
                <span>{{ article.viewCount }} 阅读</span>
                <router-link
                  v-if="article.category"
                  :to="`/categories/${article.category.id}`"
                  class="font-semibold text-primary hover:underline no-underline"
                >
                  {{ article.category.name }}
                </router-link>
                <span
                  v-if="article.status === false"
                  class="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                >
                  草稿预览
                </span>
              </div>

              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  @click="copyArticleLink"
                  class="px-3 py-1 rounded-full text-xs font-medium border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:text-primary hover:border-primary/50 transition"
                >
                  复制链接
                </button>
                <router-link
                  v-if="auth.isAuthenticated"
                  :to="`/admin/articles/${article.id}/edit`"
                  class="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950/50 text-primary border border-blue-200/70 dark:border-blue-800/60 hover:bg-blue-100 dark:hover:bg-blue-950/80 transition no-underline"
                >
                  编辑文章
                </router-link>
              </div>
            </div>
            <div class="flex flex-wrap gap-2 mt-4" v-if="article.tags?.length">
              <router-link
                v-for="tag in article.tags"
                :key="tag.id"
                :to="{ path: '/', query: { tagId: String(tag.id) } }"
                class="tag-pill px-3 py-1 rounded-full text-xs font-semibold no-underline hover:opacity-85 transition"
                :style="{ '--tag-color': tag.color || '#2B5BB8' }"
              >
                {{ tag.name }}
              </router-link>
            </div>
          </div>

          <!-- 正文区域：支持点击正文图片灯箱放大 -->
          <div class="article-preview-container" @click="handleArticleContentClick">
            <MdPreview
              :key="previewKey"
              :editorId="editorId"
              :modelValue="article.content || ''"
              :theme="theme"
              :codeFoldable="true"
              :autoFoldThreshold="500"
              :showCodeRowNumber="true"
              :mdHeadingId="customMdHeadingId"
              @onGetCatalog="handleGetCatalog"
            />
          </div>

          <!-- 文章附件专属下载面板（当正文检测到附件资源时显示） -->
          <div v-if="articleAttachments.length > 0" class="mt-8 p-5 rounded-2xl bg-gray-50/80 dark:bg-slate-800/60 border border-gray-200/80 dark:border-slate-700/80 space-y-3">
            <div class="flex items-center justify-between border-b border-gray-200/60 dark:border-slate-700/60 pb-2.5">
              <div class="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-100">
                <svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
                <span>文章附件下载（{{ articleAttachments.length }}）</span>
              </div>
              <span class="text-xs text-text-sub">点击即可直接下载或打开相关资源</span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div
                v-for="(att, idx) in articleAttachments"
                :key="idx"
                class="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 hover:border-primary/40 transition group shadow-xs"
              >
                <div class="flex items-center gap-2.5 min-w-0 mr-2">
                  <span class="w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 uppercase tracking-wider" :class="getExtBadgeClass(att.ext)">
                    {{ att.ext || 'FILE' }}
                  </span>
                  <span class="text-xs font-medium text-gray-800 dark:text-gray-200 truncate" :title="att.name">
                    {{ att.name }}
                  </span>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    @click="downloadAttachment(att)"
                    class="px-2.5 py-1 text-xs rounded-lg bg-primary text-white font-medium hover:bg-primary/90 transition shadow-xs"
                  >
                    下载
                  </button>
                  <button
                    type="button"
                    @click="copyAttachmentUrl(att.url)"
                    class="px-2 py-1 text-xs rounded-lg border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                    title="复制链接"
                  >
                    复制链接
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 文末相关推荐文章区 -->
        <section
          v-if="relatedArticles.length"
          class="mt-12 border-t border-gray-100 dark:border-gray-800/80 pt-8"
        >
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold text-text-main">相关推荐</h3>
            <router-link
              v-if="article.category"
              :to="`/categories/${article.category.id}`"
              class="text-xs text-primary hover:underline no-underline font-medium"
            >
              更多同分类文章
            </router-link>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <router-link
              v-for="item in relatedArticles"
              :key="item.id"
              :to="`/article/${item.id}`"
              class="p-4 glass-card rounded-2xl hover:border-primary/40 hover:-translate-y-0.5 transition-all no-underline flex gap-3 items-start group"
            >
              <img
                v-if="item.cover"
                :src="item.cover"
                :alt="item.title"
                loading="lazy"
                class="w-16 h-16 rounded-xl object-cover shrink-0"
              />
              <div class="flex-1 min-w-0">
                <h4 class="text-sm font-bold text-text-main group-hover:text-primary line-clamp-1 transition-colors">
                  {{ item.title }}
                </h4>
                <p class="text-xs text-text-sub line-clamp-2 mt-1 leading-relaxed">
                  {{ item.summary || item.matchReason || '点击阅读文章详情' }}
                </p>
                <div class="flex items-center gap-2 mt-2 text-[11px] text-text-sub">
                  <span v-if="item.categoryName" class="text-primary font-medium">{{ item.categoryName }}</span>
                  <span>{{ item.viewCount }} 次阅读</span>
                </div>
              </div>
            </router-link>
          </div>
        </section>

        <!-- 发表评论区域 -->
        <div class="mt-14 border-t border-gray-100 dark:border-gray-800/80 pt-8">
          <h3 class="text-lg font-bold mb-4 text-text-main">发表评论</h3>
          <form @submit.prevent="submitCommentForm" class="space-y-4">
            <div class="flex flex-col sm:flex-row gap-4">
              <input
                v-model="commentForm.nickname"
                placeholder="称呼 *"
                maxlength="32"
                required
                class="flex-1 px-4 py-2.5 border rounded-xl text-sm bg-white/70 dark:bg-gray-800/70 dark:border-gray-700/80 text-text-main backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
              />
              <input
                v-model="commentForm.email"
                type="email"
                placeholder="邮箱（选填，用于联系与提醒）"
                maxlength="80"
                class="flex-1 px-4 py-2.5 border rounded-xl text-sm bg-white/70 dark:bg-gray-800/70 dark:border-gray-700/80 text-text-main backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
              />
            </div>
            <div class="relative">
              <textarea
                v-model="commentForm.content"
                placeholder="评论内容 *"
                maxlength="500"
                required
                rows="4"
                class="w-full px-4 py-2.5 border rounded-xl text-sm resize-none bg-white/70 dark:bg-gray-800/70 dark:border-gray-700/80 text-text-main backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
              ></textarea>
              <span class="absolute right-3 bottom-2.5 text-[11px] text-text-sub font-mono">
                {{ commentForm.content.length }} / 500
              </span>
            </div>
            <button
              type="submit"
              :disabled="submittingComment"
              class="bg-primary text-white px-6 py-2.5 rounded-full text-sm font-medium hover:shadow-lg hover:shadow-primary/25 transition active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {{ submittingComment ? '提交中...' : '提交评论' }}
            </button>
          </form>
        </div>

        <!-- 评论列表 -->
        <div class="mt-10 space-y-4">
          <h3 class="text-lg font-bold text-text-main">评论（{{ commentTotal }}）</h3>
          <div
            v-for="c in comments"
            :key="c.id"
            class="p-5 glass-card rounded-2xl"
          >
            <div class="flex items-center gap-2 text-sm">
              <strong class="text-text-main">{{ c.nickname }}</strong>
              <span class="text-text-sub text-xs">{{ c.createTime?.slice(0, 10) }}</span>
            </div>
            <p class="mt-2 text-sm leading-relaxed text-text-main whitespace-pre-wrap">{{ c.content }}</p>
          </div>
          <div v-if="!comments.length" class="text-text-sub text-sm py-8 text-center">暂无评论</div>
          <div v-if="commentTotal > commentSize" class="flex justify-center pt-4">
            <el-pagination
              background
              layout="prev, pager, next"
              :total="commentTotal"
              :page-size="commentSize"
              :current-page="commentPage"
              @current-change="handleCommentPageChange"
            />
          </div>
        </div>
      </main>

      <!-- 桌面端侧边大纲目录导航 -->
      <aside v-if="catalogList.length" class="hidden lg:block w-64 xl:w-72 shrink-0 sticky top-24 self-start">
        <div class="glass-card rounded-2xl p-5 max-h-[calc(100vh-8rem)] flex flex-col shadow-sm">
          <!-- 侧边栏标题与进度 -->
          <div class="flex items-center justify-between pb-3 mb-3 border-b border-gray-100 dark:border-slate-800 shrink-0">
            <div class="flex items-center gap-2 font-bold text-sm text-text-main">
              <svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h10M4 18h14" />
              </svg>
              <span>文章目录</span>
            </div>
            <span class="text-xs text-text-sub font-mono num-tabular font-medium">{{ readProgress }}%</span>
          </div>

          <!-- 目录列表 -->
          <div class="flex-1 overflow-y-auto pr-1 custom-scrollbar">
            <MdCatalog
              :key="previewKey"
              :editorId="editorId"
              :scrollElement="scrollElement"
              :theme="theme"
              :offsetTop="80"
              :scrollElementOffsetTop="80"
              :mdHeadingId="customMdHeadingId"
            />
          </div>
        </div>
      </aside>
    </div>

    <!-- 移动端悬浮目录按钮与抽屉 -->
    <div v-if="catalogList.length" class="lg:hidden">
      <button
        type="button"
        @click="showMobileToc = true"
        class="fixed right-5 bottom-20 z-40 w-11 h-11 rounded-full bg-primary text-white shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
        title="文章目录"
      >
        <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h10M4 18h14" />
        </svg>
      </button>

      <Teleport to="body">
        <transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition duration-150 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div v-if="showMobileToc" class="fixed inset-0 bg-black/50 z-[60] flex justify-end" @click.self="showMobileToc = false">
            <div class="w-72 max-w-[80vw] h-full bg-white dark:bg-gray-900 shadow-2xl p-5 flex flex-col">
              <div class="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800 mb-3">
                <span class="font-bold text-sm text-text-main flex items-center gap-2">
                  <svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h10M4 18h14" />
                  </svg>
                  文章目录
                </span>
                <button
                  type="button"
                  @click="showMobileToc = false"
                  class="px-2 py-0.5 text-xs font-medium text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 rounded transition"
                >
                  关闭
                </button>
              </div>
              <div class="flex-1 overflow-y-auto custom-scrollbar">
                <MdCatalog
                  :key="previewKey"
                  :editorId="editorId"
                  :scrollElement="scrollElement"
                  :theme="theme"
                  :offsetTop="80"
                  :scrollElementOffsetTop="80"
                  :mdHeadingId="customMdHeadingId"
                  :onClick="() => { showMobileToc = false }"
                />
              </div>
            </div>
          </div>
        </transition>
      </Teleport>
    </div>

    <!-- 正文图片全屏灯箱预览 -->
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
          v-if="lightboxImage"
          class="fixed inset-0 z-[90] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          @click.self="closeLightbox"
        >
          <div class="absolute top-4 right-4 flex items-center gap-2 z-10">
            <button
              type="button"
              @click="lightboxZoomed = !lightboxZoomed"
              class="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/15 hover:bg-white/25 text-white transition"
            >
              {{ lightboxZoomed ? '还原' : '放大' }}
            </button>
            <a
              :href="lightboxImage.src"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/15 hover:bg-white/25 text-white no-underline transition"
            >
              原图
            </a>
            <button
              type="button"
              @click="closeLightbox"
              class="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/20 hover:bg-white/30 text-white transition"
            >
              关闭
            </button>
          </div>
          <div class="max-w-[92vw] max-h-[84vh] overflow-auto flex items-center justify-center">
            <img
              :src="lightboxImage.src"
              :alt="lightboxImage.alt"
              class="rounded-xl shadow-2xl transition-transform duration-200 select-none cursor-zoom-in"
              :class="lightboxZoomed ? 'max-w-none max-h-none cursor-zoom-out' : 'max-w-[90vw] max-h-[80vh] object-contain'"
              @click="lightboxZoomed = !lightboxZoomed"
            />
          </div>
          <p v-if="lightboxImage.alt" class="mt-3 text-xs text-gray-300 max-w-xl text-center truncate">
            {{ lightboxImage.alt }}
          </p>
        </div>
      </transition>
    </Teleport>
  </div>

  <div v-else-if="loading" class="text-center py-24 text-text-sub flex flex-col items-center justify-center gap-3">
    <div class="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin"></div>
    <span class="text-sm">正在加载文章...</span>
  </div>

  <div v-else class="max-w-md mx-auto py-24 text-center px-4">
    <div class="p-6 rounded-2xl bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
      <div class="text-amber-500 text-3xl font-bold">!</div>
      <h3 class="text-base font-bold text-gray-800 dark:text-gray-100">文章加载失败</h3>
      <p class="text-xs text-text-sub leading-relaxed">
        {{ loadError || '未找到该文章或文章暂未公开发布' }}
      </p>
      <div class="flex items-center justify-center gap-3 pt-2">
        <button
          type="button"
          @click="fetchArticle(false)"
          class="px-4 py-1.5 rounded-lg text-xs bg-primary text-white font-medium hover:bg-primary/90 transition shadow-sm"
        >
          重新加载
        </button>
        <router-link
          to="/"
          class="px-4 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition"
        >
          返回首页
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, defineAsyncComponent, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@vueuse/head'
import type { HeadList } from 'md-editor-v3'
import 'md-editor-v3/lib/preview.css'
import { getArticleDetail, getAdminArticleDetail, type ArticleItem } from '../../api/article'
import { getComments, submitComment, type Comment } from '../../api/comment'
import { getRelatedArticles, type ArticleSimpleVO } from '../../api/agent'
import { isDark } from '../../utils/theme'
import { isTokenExpired } from '../../utils/token'
import { getConfigValue } from '../../utils/config'
import { extractAttachmentsFromContent } from '../../utils/markdownExport'
import { extractCleanFilename } from '../../utils/markdownParser'
import { ensureMdConfig } from '../../utils/mdConfig'
import { ElMessage } from 'element-plus/es/components/message/index'
import { useAgentStore } from '../../store/agent'
import { useAuthStore } from '../../store/auth'

const COMMENT_VISITOR_STORAGE_KEY = 'blog_comment_visitor'

const MdPreview = defineAsyncComponent(async () => {
  const [mod] = await Promise.all([import('md-editor-v3'), ensureMdConfig()])
  return mod.MdPreview
})

const MdCatalog = defineAsyncComponent(async () => {
  const mod = await import('md-editor-v3')
  return mod.MdCatalog
})

const route = useRoute()
const agentStore = useAgentStore()
const auth = useAuthStore()
const article = ref<ArticleItem | null>(null)
const relatedArticles = ref<ArticleSimpleVO[]>([])
const loading = ref(true)
const loadError = ref('')
const comments = ref<Comment[]>([])
const commentTotal = ref(0)
const commentPage = ref(1)
const commentSize = 10
const commentForm = ref(loadSavedVisitorForm())
const submittingComment = ref(false)
const lightboxImage = ref<{ src: string; alt: string } | null>(null)
const lightboxZoomed = ref(false)

function loadSavedVisitorForm() {
  try {
    const raw = localStorage.getItem(COMMENT_VISITOR_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        nickname: typeof parsed?.nickname === 'string' ? parsed.nickname : '',
        email: typeof parsed?.email === 'string' ? parsed.email : '',
        content: '',
      }
    }
  } catch {
    // ignore
  }
  return { nickname: '', email: '', content: '' }
}

function saveVisitorInfo(nickname: string, email: string) {
  try {
    localStorage.setItem(COMMENT_VISITOR_STORAGE_KEY, JSON.stringify({ nickname, email }))
  } catch {
    // ignore
  }
}

const showUpdateDate = computed(() => {
  const created = article.value?.createTime?.slice(0, 10)
  const updated = article.value?.updateTime?.slice(0, 10)
  return Boolean(updated && created && updated !== created)
})

const readingStats = computed(() => {
  const raw = article.value?.content || ''
  if (!raw) return { wordCount: 0, minutes: 1 }
  const plain = raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~\-|]/g, ' ')
  const chineseChars = (plain.match(/[\u4e00-\u9fa5]/g) || []).length
  const latinWords = (plain.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length
  const wordCount = chineseChars + latinWords
  const minutes = Math.max(1, Math.ceil(wordCount / 350))
  return { wordCount, minutes }
})

const editorId = computed(() => `article-preview-${article.value?.id || 0}`)
const previewKey = computed(() => `${article.value?.id || 0}-${article.value?.updateTime || ''}-${article.value?.content?.length || 0}`)
const theme = computed<'light' | 'dark'>(() => (isDark.value ? 'dark' : 'light'))
const catalogList = ref<HeadList[]>([])
const scrollElement = ref<HTMLElement>()
const readProgress = ref<number>(0)
const showMobileToc = ref<boolean>(false)

// 自定义目录锚点 ID 映射，按索引精准绑定，避免特殊字符、标点或重复标题冲突
function customMdHeadingId({ index }: { text: string; level: number; index: number }) {
  return `heading-${index}`
}

useHead({
  title: () => {
    const siteTitle = getConfigValue('site_title', "Liu Yang's Blog")
    return article.value?.title ? `${article.value.title} · ${siteTitle}` : `文章详情 · ${siteTitle}`
  },
  meta: [
    { name: 'description', content: () => article.value?.summary || '' },
    { name: 'keywords', content: () => article.value?.tags?.map((t) => t.name).join(',') || '' },
    { property: 'og:type', content: 'article' },
    { property: 'og:title', content: () => article.value?.title || getConfigValue('site_title', "Liu Yang's Blog") },
    { property: 'og:description', content: () => article.value?.summary || '' },
    { property: 'og:image', content: () => article.value?.cover || '/avatar.jpg' },
  ],
})

function copyArticleLink() {
  const url = window.location.href
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url)
    ElMessage.success('已复制文章链接')
  } else {
    const input = document.createElement('input')
    input.value = url
    document.body.appendChild(input)
    input.select()
    try {
      document.execCommand('copy')
      ElMessage.success('已复制文章链接')
    } catch {
      ElMessage.error('复制失败，请手动复制')
    }
    document.body.removeChild(input)
  }
}

function handleArticleContentClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null
  if (!target || target.tagName !== 'IMG') return
  const img = target as HTMLImageElement
  if (!img.src) return
  lightboxImage.value = { src: img.src, alt: img.alt || '' }
  lightboxZoomed.value = false
}

function closeLightbox() {
  lightboxImage.value = null
  lightboxZoomed.value = false
}

function handleLightboxKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && lightboxImage.value) {
    closeLightbox()
  }
}

function handleGetCatalog(list: HeadList[]) {
  catalogList.value = list
}

interface ArticleAttachmentItem {
  url: string
  name: string
  ext: string
}

// 自动扫描并提取正文中包含的所有附件资源
const articleAttachments = computed<ArticleAttachmentItem[]>(() => {
  if (!article.value?.content) return []
  const list = extractAttachmentsFromContent(article.value.content)
  return list.map((item) => {
    const rawName = item.linkText || extractCleanFilename(item.url) || '未命名附件'
    const extMatch = rawName.match(/\.([a-zA-Z0-9]+)$/) || item.url.match(/\.([a-zA-Z0-9]+)(\?.*)?$/)
    const ext = extMatch ? extMatch[1].toLowerCase() : 'file'
    return {
      url: item.url,
      name: rawName,
      ext,
    }
  })
})

function getExtBadgeClass(ext: string) {
  const e = (ext || '').toLowerCase()
  if (['pdf'].includes(e)) return 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(e)) return 'bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400'
  if (['doc', 'docx'].includes(e)) return 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400'
  if (['xls', 'xlsx', 'csv'].includes(e)) return 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
  if (['ppt', 'pptx'].includes(e)) return 'bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400'
  if (['txt', 'md', 'markdown', 'json', 'sql'].includes(e)) return 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
  return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
}

async function downloadAttachment(att: ArticleAttachmentItem) {
  try {
    const res = await fetch(att.url)
    if (!res.ok) throw new Error('网络请求异常')
    const blob = await res.blob()
    const blobUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = att.name || 'attachment'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(blobUrl)
  } catch {
    const link = document.createElement('a')
    link.href = att.url
    link.download = att.name || 'attachment'
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}

function copyAttachmentUrl(url: string) {
  const fullUrl = url.startsWith('http://') || url.startsWith('https://') ? url : window.location.origin + url
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(fullUrl)
    ElMessage.success('已复制下载链接')
  } else {
    const input = document.createElement('input')
    input.value = fullUrl
    document.body.appendChild(input)
    input.select()
    try {
      document.execCommand('copy')
      ElMessage.success('已复制下载链接')
    } catch {
      ElMessage.error('复制失败，请手动复制')
    }
    document.body.removeChild(input)
  }
}

let fetchSeq = 0
let lastFetchedAt = 0

function isValidArticleData(data: unknown): data is ArticleItem {
  return Boolean(data && typeof data === 'object' && 'id' in (data as Record<string, unknown>) && (data as any).id)
}

function hasValidAdminToken(): boolean {
  const token = localStorage.getItem('token')
  return Boolean(token && !isTokenExpired(token))
}

async function fetchArticle(isSilentRefresh = false) {
  const rawId = Array.isArray(route.params.id) ? route.params.id[0] : route.params.id
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) {
    loading.value = false
    loadError.value = '文章链接或参数无效'
    return
  }

  const seq = ++fetchSeq

  // 仅在无已加载正文时显示全屏加载态，避免后台静默刷新触发页面闪烁或状态踩踏
  if (!isSilentRefresh || !article.value) {
    loading.value = true
    loadError.value = ''
  }

  const isAdmin = hasValidAdminToken()
  const preferAdminPreview = (route.query.preview === '1' || isSilentRefresh) && isAdmin

  try {
    let result: ArticleItem | null = null
    let primaryErr: any = null

    if (preferAdminPreview) {
      // 从后台编辑页进入预览时，优先走管理员详情接口（可无障碍预览草稿与最新修改）
      try {
        const adminData = await getAdminArticleDetail(id, true)
        if (isValidArticleData(adminData)) {
          result = adminData
        }
      } catch (err) {
        primaryErr = err
      }

      if (!result) {
        try {
          const publicData = await getArticleDetail(id, true)
          if (isValidArticleData(publicData)) {
            result = publicData
          }
        } catch (err) {
          primaryErr = primaryErr || err
        }
      }
    } else {
      // 常规前台访问：优先公开接口；若公开接口返回空或失败且本地已登录管理员，无缝降级到管理员通道
      try {
        const publicData = await getArticleDetail(id, isAdmin || isSilentRefresh)
        if (isValidArticleData(publicData)) {
          result = publicData
        }
      } catch (err) {
        primaryErr = err
      }

      if (!result && isAdmin) {
        try {
          const adminData = await getAdminArticleDetail(id, true)
          if (isValidArticleData(adminData)) {
            result = adminData
          }
        } catch (adminErr) {
          primaryErr = primaryErr || adminErr
        }
      }
    }

    if (seq !== fetchSeq) return

    if (result) {
      article.value = result
      loadError.value = ''
      lastFetchedAt = Date.now()
    } else if (!article.value) {
      loadError.value = primaryErr?.message || '未找到该文章或文章暂未公开发布'
    }
  } finally {
    if (seq === fetchSeq) {
      loading.value = false
    }
  }
}

async function fetchRelatedArticles() {
  const rawId = Array.isArray(route.params.id) ? route.params.id[0] : route.params.id
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) {
    relatedArticles.value = []
    return
  }
  try {
    const list = await getRelatedArticles(id, 4, true)
    relatedArticles.value = (list || []).filter((item) => item.id !== id).slice(0, 4)
  } catch {
    relatedArticles.value = []
  }
}

async function fetchComments() {
  const rawId = Array.isArray(route.params.id) ? route.params.id[0] : route.params.id
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) return
  try {
    const res = await getComments({ articleId: id, page: commentPage.value, size: commentSize })
    comments.value = res?.records || []
    commentTotal.value = res?.total ?? comments.value.length
  } catch {
    comments.value = []
    commentTotal.value = 0
  }
}

function handleCommentPageChange(nextPage: number) {
  commentPage.value = nextPage
  fetchComments()
}

async function submitCommentForm() {
  if (submittingComment.value) return
  const articleId = Number(route.params.id)
  if (!Number.isInteger(articleId) || articleId <= 0) return

  const nickname = commentForm.value.nickname.trim()
  const email = commentForm.value.email.trim()
  const content = commentForm.value.content.trim()
  if (!nickname || !content) return

  submittingComment.value = true
  try {
    await submitComment({
      articleId,
      nickname,
      email: email || undefined,
      content,
    })
    saveVisitorInfo(nickname, email)
    commentForm.value = { nickname, email, content: '' }
    commentPage.value = 1
    ElMessage.success('评论提交成功，审核通过后将展示')
    fetchComments()
  } catch {
    // 错误已由全局请求拦截器统一提示
  } finally {
    submittingComment.value = false
  }
}

let readingTimer: ReturnType<typeof setTimeout> | null = null

function checkDeepReading() {
  if (!article.value) return
  agentStore.triggerArticleRead({
    id: article.value.id,
    title: article.value.title,
  })
}

// 动态计算阅读进度
function updateReadProgress() {
  const winScroll = document.documentElement.scrollTop || document.body.scrollTop
  const height = document.documentElement.scrollHeight - document.documentElement.clientHeight
  readProgress.value = height > 0 ? Math.min(100, Math.max(0, Math.round((winScroll / height) * 100))) : 0

  // 深度阅读滚动阈值 (阅读进度超 60% 触发行为感知)
  if (readProgress.value >= 60) {
    checkDeepReading()
  }
}

// 当管理员从后台编辑页切回前台标签页时，节流静默走管理员通道拉取最新正文，避免普通访客切页误刷阅读量
function handleVisibilityChange() {
  if (
    document.visibilityState === 'visible' &&
    hasValidAdminToken() &&
    Date.now() - lastFetchedAt > 3000
  ) {
    fetchArticle(true)
  }
}

watch(() => route.params.id, () => {
  if (readingTimer) clearTimeout(readingTimer)
  article.value = null
  relatedArticles.value = []
  catalogList.value = []
  loadError.value = ''
  commentPage.value = 1
  closeLightbox()
  fetchArticle(false)
  fetchComments()
  fetchRelatedArticles()
  // 切换新文章后重新开始 30 秒停留计时
  readingTimer = setTimeout(() => {
    checkDeepReading()
  }, 30000)
})

onMounted(() => {
  scrollElement.value = document.documentElement
  fetchArticle(false)
  fetchComments()
  fetchRelatedArticles()
  window.addEventListener('scroll', updateReadProgress, { passive: true })
  window.addEventListener('keydown', handleLightboxKeydown)
  document.addEventListener('visibilitychange', handleVisibilityChange)

  // 访客在当前文章详情页停留满 30 秒触发深度阅读感知
  readingTimer = setTimeout(() => {
    checkDeepReading()
  }, 30000)
})

onUnmounted(() => {
  if (readingTimer) clearTimeout(readingTimer)
  window.removeEventListener('scroll', updateReadProgress)
  window.removeEventListener('keydown', handleLightboxKeydown)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<style scoped>
/* 彻底清除 md-editor-v3 的默认实心黑底与硬边框，实现与背景通透融入 */
.article-preview-container :deep(.md-editor) {
  background-color: transparent !important;
  --md-bk-color: transparent !important;
  --md-theme-bg-color: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

.article-preview-container :deep(.md-editor-preview-wrapper) {
  padding: 0 !important;
  background-color: transparent !important;
}

.article-preview-container :deep(.md-editor-preview) {
  background-color: transparent !important;
  color: var(--text-main) !important;
  font-size: 1.05rem;
  line-height: 1.9;
}

/* 标题样式与锚点滚动偏移避让顶部导航栏 */
.article-preview-container :deep(h1),
.article-preview-container :deep(h2),
.article-preview-container :deep(h3),
.article-preview-container :deep(h4),
.article-preview-container :deep(h5),
.article-preview-container :deep(h6) {
  scroll-margin-top: 80px;
  color: var(--ink, var(--text-main));
  font-weight: 750;
}

.article-preview-container :deep(p) {
  color: var(--text-main);
  line-height: 1.9;
  margin-top: 1em;
  margin-bottom: 1em;
}

.article-preview-container :deep(img) {
  cursor: zoom-in;
}

/* Mermaid 流程图与图表渲染优化：居中排版、背景自适应与横向滚动支持 */
.article-preview-container :deep(.md-editor-mermaid) {
  display: flex;
  justify-content: center;
  align-items: center;
  overflow-x: auto;
  margin: 1.75em 0;
  padding: 1.25rem 1rem;
  background-color: rgba(248, 250, 252, 0.7);
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 1rem;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
  transition: all 0.2s ease;
}

.article-preview-container :deep(.md-editor-mermaid:hover) {
  box-shadow: 0 4px 12px 0 rgba(0, 0, 0, 0.08);
}

.article-preview-container :deep(.md-editor-mermaid svg) {
  max-width: 100% !important;
  height: auto !important;
  display: block;
}

:global(.dark) .article-preview-container :deep(.md-editor-mermaid) {
  background-color: rgba(30, 41, 59, 0.5);
  border-color: rgba(51, 65, 85, 0.7);
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.3);
}

:global(.dark) .article-preview-container :deep(.md-editor-mermaid:hover) {
  box-shadow: 0 4px 12px 0 rgba(0, 0, 0, 0.4);
}

/* 目录菜单细节优化 */
:deep(.md-editor-catalog) {
  font-size: 0.82rem;
}

:deep(.md-editor-catalog-link) {
  padding: 5px 8px;
  border-radius: 6px;
  transition: all 0.2s ease;
  color: var(--text-sub);
}

:deep(.md-editor-catalog-link:hover) {
  background: rgba(148, 163, 184, 0.12);
  color: var(--el-color-primary, #315fbd);
}

:deep(.md-editor-catalog-active > .md-editor-catalog-link) {
  color: var(--el-color-primary, #315fbd) !important;
  font-weight: 700;
  background: rgba(37, 99, 235, 0.1);
}
</style>
