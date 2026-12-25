<template>
  <div>
    <!-- 遮罩层 -->
    <transition
      enter-active-class="transition-opacity duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="agentStore.chatDrawerVisible"
        class="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm"
        @click="agentStore.closeChat()"
      ></div>
    </transition>

    <!-- 侧边对话抽屉 -->
    <transition
      enter-active-class="transition transform duration-300 ease-out"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transition transform duration-200 ease-in"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full"
    >
      <div
        v-if="agentStore.chatDrawerVisible"
        class="fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[420px] max-w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-l border-gray-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        <!-- 抽屉头部 -->
        <div class="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between bg-sky-50/40 dark:bg-slate-900/60">
          <div class="flex items-center gap-3">
            <!-- 昼夜双宠简约轮廓徽标 -->
            <div
              class="w-9 h-9 rounded-full border flex items-center justify-center transition-colors"
              :class="
                activeSpecies === 'white_fox'
                  ? 'bg-sky-400/15 border-sky-400/30 text-sky-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-600'
              "
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 10L4 3l5 4h6l5-4-1 7c1 3-1 7-7 9-6-2-8-6-7-9z" />
                <circle cx="9.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="14.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <div>
              <div class="text-sm font-bold text-gray-900 dark:text-gray-100">
                {{ activeSpecies === 'white_fox' ? '月白灵狐助手' : '金眸黑猫助手' }}
              </div>
              <div class="text-[11px] text-gray-500 dark:text-gray-400">
                昼猫夜狐 · 场景感知与站内文章检索
              </div>
            </div>
          </div>

          <button
            type="button"
            class="px-3 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors"
            @click="agentStore.closeChat()"
          >
            关闭
          </button>
        </div>

        <!-- 当前上下文继承提示条 -->
        <div
          v-if="agentStore.contextSnapshot?.divinationName || agentStore.contextSnapshot?.articleTitle"
          class="px-4 py-2 bg-sky-50/70 dark:bg-slate-800/70 border-b border-sky-100 dark:border-slate-800 flex items-center justify-between text-xs text-sky-800 dark:text-sky-300"
        >
          <div class="flex items-center gap-1.5 truncate">
            <span class="font-medium shrink-0">当前上下文:</span>
            <span v-if="agentStore.contextSnapshot.divinationName" class="truncate">
              卦象【{{ agentStore.contextSnapshot.divinationName }}】
            </span>
            <span v-else-if="agentStore.contextSnapshot.articleTitle" class="truncate">
              文章《{{ agentStore.contextSnapshot.articleTitle }}》
            </span>
          </div>
          <span class="text-[10px] text-sky-600 dark:text-sky-400 font-mono shrink-0 ml-2">已衔接</span>
        </div>

        <!-- 消息展示区域 -->
        <div ref="messageContainer" class="flex-1 overflow-y-auto p-4 space-y-4">
          <div
            v-for="msg in agentStore.chatMessages"
            :key="msg.id"
            class="flex flex-col"
            :class="msg.role === 'user' ? 'items-end' : 'items-start'"
          >
            <div class="text-[10px] text-gray-400 dark:text-gray-500 mb-1 px-1">
              {{ msg.role === 'user' ? '访客' : activeSpecies === 'white_fox' ? '月白灵狐' : '金眸黑猫' }} · {{ msg.time }}
            </div>

            <div
              class="max-w-[86%] rounded-2xl p-3 text-xs sm:text-sm leading-relaxed"
              :class="
                msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-tr-none'
                  : 'bg-gray-100/90 dark:bg-slate-800/90 text-gray-800 dark:text-gray-200 rounded-tl-none border border-gray-200/60 dark:border-slate-700/60'
              "
            >
              {{ msg.content }}

              <!-- 消息附带的真实推荐文章卡片 -->
              <div
                v-if="msg.relatedArticle"
                class="mt-2.5 p-2.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-gray-200/80 dark:border-slate-700/80 text-gray-900 dark:text-gray-100 hover:border-blue-500 cursor-pointer transition-all"
                @click="handleNavigateArticle(msg.relatedArticle.id)"
              >
                <div class="flex gap-2.5 items-start">
                  <img
                    v-if="msg.relatedArticle.cover"
                    :src="msg.relatedArticle.cover"
                    :alt="msg.relatedArticle.title"
                    class="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                  <div class="flex-1 min-w-0">
                    <div class="font-semibold text-xs text-blue-600 dark:text-blue-400 line-clamp-1">
                      {{ msg.relatedArticle.title }}
                    </div>
                    <div class="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-2 mt-0.5">
                      {{ msg.relatedArticle.summary || msg.relatedArticle.matchReason }}
                    </div>
                  </div>
                </div>
                <div class="flex items-center justify-between mt-2 pt-1.5 border-t border-gray-100 dark:border-slate-800 text-[10px] text-gray-400">
                  <span>{{ msg.relatedArticle.categoryName || '站内精选' }} · {{ msg.relatedArticle.viewCount }} 次阅读</span>
                  <span class="text-blue-600 dark:text-blue-400 font-medium">阅读文章</span>
                </div>
              </div>
            </div>
          </div>

          <div v-if="agentStore.loading" class="flex items-center gap-2 text-xs text-gray-400">
            <div class="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce"></div>
            <div class="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce" style="animation-delay: 0.18s"></div>
            <div class="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce" style="animation-delay: 0.36s"></div>
            <span>正在翻阅站内文稿...</span>
          </div>
        </div>

        <!-- 快捷提问词条（纯文本无符号） -->
        <div class="px-4 py-2 border-t border-gray-100 dark:border-slate-800/80 bg-gray-50/50 dark:bg-slate-900/50 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            v-if="agentStore.contextSnapshot?.divinationName"
            type="button"
            class="px-2.5 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:text-blue-600 whitespace-nowrap transition-colors"
            @click="sendQuickPrompt(`顺应${agentStore.contextSnapshot.divinationName}卦象推荐一篇好文`)"
          >
            解读卦象寓意
          </button>
          <button
            v-if="agentStore.contextSnapshot?.articleId"
            type="button"
            class="px-2.5 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:text-blue-600 whitespace-nowrap transition-colors"
            @click="sendQuickPrompt('推荐与当前文章相关的延伸阅读')"
          >
            相关延伸阅读
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:text-blue-600 whitespace-nowrap transition-colors"
            @click="sendQuickPrompt('推荐近期精选好文')"
          >
            探索精选好文
          </button>
          <button
            type="button"
            class="px-2.5 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:text-blue-600 whitespace-nowrap transition-colors"
            @click="sendQuickPrompt('Java 后端架构')"
          >
            后端架构文章
          </button>
        </div>

        <!-- 底部输入框与操作栏（纯文本无符号） -->
        <div class="p-3 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div class="flex items-center gap-2">
            <input
              v-model="inputText"
              type="text"
              placeholder="输入关键词检索文章或向助手提问..."
              class="flex-1 px-3 py-2 text-xs sm:text-sm rounded-xl bg-gray-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all text-gray-800 dark:text-gray-100"
              @keydown.enter.prevent="handleSend"
            />
            <button
              type="button"
              class="px-3 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors"
              @click="agentStore.clearChat()"
            >
              清空
            </button>
            <button
              type="button"
              :disabled="agentStore.loading || !inputText.trim()"
              class="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors"
              @click="handleSend"
            >
              发送
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAgentStore } from '../../store/agent'
import { isDark } from '../../utils/theme'

const router = useRouter()
const agentStore = useAgentStore()

const activeSpecies = computed(() => agentStore.manualSpecies ?? (isDark.value ? 'white_fox' : 'black_cat'))

const inputText = ref('')
const messageContainer = ref<HTMLDivElement | null>(null)

watch(
  () => agentStore.chatMessages.length,
  async () => {
    await nextTick()
    if (messageContainer.value) {
      messageContainer.value.scrollTop = messageContainer.value.scrollHeight
    }
  },
)

function handleSend() {
  const text = inputText.value.trim()
  if (!text || agentStore.loading) return
  agentStore.sendUserMessage(text)
  inputText.value = ''
}

function sendQuickPrompt(promptText: string) {
  inputText.value = promptText
  handleSend()
}

function handleNavigateArticle(articleId: number) {
  agentStore.closeChat()
  router.push(`/article/${articleId}`)
}
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
