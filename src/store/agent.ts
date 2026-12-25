import { defineStore } from 'pinia'
import {
  reportAgentBubble,
  getExploreArticles,
  getRelatedArticles,
  getArticlesByMetaTags,
  type AgentEventDTO,
  type AgentPetBubbleVO,
  type ArticleSimpleVO,
} from '../api/agent'
import {
  getVisitorSessionId,
  isMutedToday,
  muteToday,
  unmute,
  recordRouteChangeAndCheckDebounced,
  isPassiveCooldownActive,
  markPassiveBubbleShown,
} from '../utils/agentSession'

const STORAGE_KEY_PET_HIDDEN = 'agent_pet_hidden'

function readHiddenPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY_PET_HIDDEN) === '1'
  } catch {
    return false
  }
}

function writeHiddenPreference(hidden: boolean) {
  try {
    if (hidden) {
      localStorage.setItem(STORAGE_KEY_PET_HIDDEN, '1')
    } else {
      localStorage.removeItem(STORAGE_KEY_PET_HIDDEN)
    }
  } catch {
    // 忽略本地存储受限异常
  }
}

export interface ChatMessageItem {
  id: string
  role: 'assistant' | 'user'
  content: string
  time: string
  relatedArticle?: ArticleSimpleVO | null
}

export interface ContextSnapshot {
  contextToken?: string
  divinationName?: string
  omen?: string
  articleTitle?: string
  articleId?: number
  summary?: string
}

export const useAgentStore = defineStore('agent', {
  state: () => ({
    // 全局功能总开关
    enabled: true,
    // 访客主动点击“暂时隐藏”持久化状态
    isHidden: readHiddenPreference(),
    // 访客手动切换的桌宠形态（null 表示自动跟随昼夜模式：白天黑猫 / 夜晚白狐）
    manualSpecies: null as 'black_cat' | 'white_fox' | null,
    // 小宠物神态: IDLE, HAPPY, THINKING, ENERGETIC, GUIDE
    petMood: 'IDLE' as 'IDLE' | 'HAPPY' | 'THINKING' | 'ENERGETIC' | 'GUIDE',
    // 最近一次主动情绪信号序号（用于触发桌宠即时动作反馈）
    moodSignalSeq: 0,
    // 当前展示的气泡响应体
    currentBubble: null as AgentPetBubbleVO | null,
    // 气泡卡片显隐
    bubbleVisible: false,
    // 对话抽屉显隐
    chatDrawerVisible: false,
    // 是否今日静音
    isMuted: isMutedToday(),
    // 对话继承上下文快照
    contextSnapshot: null as ContextSnapshot | null,
    // 对话消息列表
    chatMessages: [] as ChatMessageItem[],
    // 请求中状态
    loading: false,
    // 深度阅读已触发文章集合 (避免单页重复触发)
    readArticlesTriggered: new Set<number>(),
  }),

  actions: {
    /**
     * 检查并刷新静音状态
     */
    refreshMuteState() {
      this.isMuted = isMutedToday()
    },

    /**
     * 设置手动指定的桌宠形态（供桌宠挂件与对话抽屉同步）
     */
    setManualSpecies(species: 'black_cat' | 'white_fox' | null) {
      this.manualSpecies = species
    },

    /**
     * 暂时隐藏桌宠（持久化至 localStorage）
     */
    hidePet() {
      this.dismissBubble()
      this.chatDrawerVisible = false
      this.isHidden = true
      writeHiddenPreference(true)
    },

    /**
     * 重新唤出桌宠
     */
    showPet() {
      this.isHidden = false
      writeHiddenPreference(false)
      this.petMood = 'HAPPY'
      this.moodSignalSeq++
      setTimeout(() => {
        if (!this.bubbleVisible) {
          this.petMood = 'IDLE'
        }
      }, 2400)
    },

    /**
     * 主动触发运势/卦象行为感知（最高优先级，无视被动冷却）
     */
    async triggerFortuneAction(divination: {
      name: string
      luckTitle: string
      classicQuote?: string
      nature?: string
      interpretation?: string
    }) {
      if (!this.enabled || this.isHidden) return
      this.refreshMuteState()
      this.petMood = 'THINKING'
      this.moodSignalSeq++

      const metaTags: string[] = []
      if (divination.luckTitle) metaTags.push(divination.luckTitle)
      if (divination.nature) metaTags.push(divination.nature)
      if (divination.classicQuote) metaTags.push(divination.classicQuote)

      const eventDTO: AgentEventDTO = {
        eventType: 'ACTION_CUSTOM',
        scene: 'FORTUNE_PAGE',
        metaTags,
        summary: `算得${divination.name}，${divination.luckTitle}`,
        visitorSessionId: getVisitorSessionId(),
        payload: {
          divinationName: divination.name,
          omen: divination.luckTitle,
        },
      }

      this.contextSnapshot = {
        divinationName: divination.name,
        omen: divination.luckTitle,
        summary: divination.interpretation || divination.luckTitle,
      }

      try {
        this.loading = true
        const res = await reportAgentBubble(eventDTO)
        if (res) {
          this.currentBubble = res
          this.petMood = (res.petMood as any) || 'HAPPY'
          this.moodSignalSeq++
          this.bubbleVisible = true
          if (res.contextToken) {
            this.contextSnapshot.contextToken = res.contextToken
          }
          if (res.relatedArticle) {
            this.contextSnapshot.articleId = res.relatedArticle.id
            this.contextSnapshot.articleTitle = res.relatedArticle.title
          }
        }
      } catch (err) {
        console.warn('Agent fortune reaction failed:', err)
        this.petMood = 'IDLE'
      } finally {
        this.loading = false
      }
    },

    /**
     * 主动点击“探索好文”：直接调用后端探索推荐接口弹出精选气泡
     */
    async triggerExploreRecommend() {
      if (!this.enabled || this.isHidden) return
      this.petMood = 'GUIDE'
      this.moodSignalSeq++
      try {
        this.loading = true
        const list = await getExploreArticles(5)
        const picked =
          list && list.length > 0 ? list[Math.floor(Math.random() * list.length)] : null

        if (picked) {
          this.currentBubble = {
            bubbleText: `为你挑了一篇近期精选好文《${picked.title}》，要一起看看吗？`,
            petMood: 'GUIDE',
            autoDismissSec: 10,
            suggestActions: [
              {
                actionCode: 'NAVIGATE_ARTICLE',
                label: '阅读文章',
                payload: { articleId: picked.id, title: picked.title },
              },
              {
                actionCode: 'OPEN_CHAT',
                label: '与助手聊聊',
                payload: {},
              },
              {
                actionCode: 'DISMISS_BUBBLE',
                label: '收起气泡',
                payload: {},
              },
            ],
            relatedArticle: picked,
            cooldownSec: 0,
          }
          this.contextSnapshot = {
            articleId: picked.id,
            articleTitle: picked.title,
            summary: `探索精选文章《${picked.title}》`,
          }
          this.bubbleVisible = true
        } else {
          this.currentBubble = {
            bubbleText: '暂时还没有可探索的精选文章，点击我随时开启对话。',
            petMood: 'IDLE',
            autoDismissSec: 6,
            suggestActions: [
              { actionCode: 'OPEN_CHAT', label: '与助手聊聊', payload: {} },
              { actionCode: 'DISMISS_BUBBLE', label: '收起气泡', payload: {} },
            ],
            relatedArticle: null,
            cooldownSec: 0,
          }
          this.bubbleVisible = true
        }
      } catch (err) {
        console.warn('Agent explore recommend failed:', err)
        this.petMood = 'IDLE'
      } finally {
        this.loading = false
      }
    },

    /**
     * 文章深度阅读感知上报 (滞留 > 30s 或滚动超过 60%)
     */
    async triggerArticleRead(article: { id: number; title: string }) {
      if (!this.enabled || this.isHidden) return
      this.refreshMuteState()
      if (this.isMuted) return
      if (this.readArticlesTriggered.has(article.id)) return

      this.readArticlesTriggered.add(article.id)

      const eventDTO: AgentEventDTO = {
        eventType: 'ARTICLE_READ',
        scene: 'ARTICLE_DETAIL',
        targetId: article.id,
        summary: `正在深入研读《${article.title}》`,
        visitorSessionId: getVisitorSessionId(),
      }

      try {
        const res = await reportAgentBubble(eventDTO)
        if (res) {
          this.currentBubble = res
          this.petMood = (res.petMood as any) || 'GUIDE'
          this.moodSignalSeq++
          this.bubbleVisible = true
          markPassiveBubbleShown()
          this.contextSnapshot = {
            contextToken: res.contextToken,
            articleId: article.id,
            articleTitle: article.title,
            summary: `研读文章《${article.title}》`,
          }
        }
      } catch (err) {
        console.warn('Agent article read reaction failed:', err)
      }
    },

    /**
     * 页面切换进入冷启动感知 (受 10s 切页防抖与 3 分钟被动冷却限制)
     */
    async triggerPageEnter(scene: string) {
      if (!this.enabled || this.isHidden) return
      this.refreshMuteState()
      if (this.isMuted) return

      const isDebounced = recordRouteChangeAndCheckDebounced()
      if (isDebounced) return

      if (isPassiveCooldownActive()) return

      const eventDTO: AgentEventDTO = {
        eventType: 'PAGE_ENTER',
        scene,
        visitorSessionId: getVisitorSessionId(),
      }

      try {
        const res = await reportAgentBubble(eventDTO)
        if (res) {
          this.currentBubble = res
          this.petMood = (res.petMood as any) || 'IDLE'
          this.moodSignalSeq++
          this.bubbleVisible = true
          markPassiveBubbleShown()
          this.contextSnapshot = {
            contextToken: res.contextToken,
            summary: '浏览博客主页探索推荐',
          }
        }
      } catch (err) {
        console.warn('Agent page enter reaction failed:', err)
      }
    },

    /**
     * 收起气泡
     */
    dismissBubble() {
      this.bubbleVisible = false
      if (this.petMood !== 'IDLE') {
        setTimeout(() => {
          if (!this.bubbleVisible) {
            this.petMood = 'IDLE'
          }
        }, 300)
      }
    },

    /**
     * 设置今日静音
     */
    setMuteToday() {
      muteToday()
      this.isMuted = true
      this.dismissBubble()
    },

    /**
     * 解除今日静音
     */
    unmutePet() {
      unmute()
      this.isMuted = false
      this.petMood = 'HAPPY'
      this.moodSignalSeq++
      setTimeout(() => {
        if (!this.bubbleVisible) {
          this.petMood = 'IDLE'
        }
      }, 1800)
    },

    /**
     * 展开对话抽屉 (可携带上下文 Token)
     */
    openChat(contextToken?: string) {
      if (!this.enabled || this.isHidden) return
      this.dismissBubble()
      this.chatDrawerVisible = true

      if (contextToken && this.contextSnapshot) {
        this.contextSnapshot.contextToken = contextToken
      }

      if (this.chatMessages.length === 0) {
        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        let welcomeText =
          '你好，我是栖居在博客风流水景中的昼猫夜狐像素助手（白天黑猫值守，夜晚白狐相伴）。我可以陪你漫步读文、为你检索站内技术文章，或聊聊刚摇出的卦象。'

        if (this.contextSnapshot?.divinationName) {
          welcomeText = `你好，刚才我们聊到你摇得的【${this.contextSnapshot.divinationName}】，气象正显【${this.contextSnapshot.omen || '玄妙'}】。想进一步探讨顺应之道，还是看看与之契合的博客文章？`
        } else if (this.contextSnapshot?.articleTitle) {
          welcomeText = `你好，看到你正在细读《${this.contextSnapshot.articleTitle}》，想找同主题的延伸阅读，还是换个方向探索专栏内容？`
        }

        this.chatMessages.push({
          id: `msg_${Date.now()}`,
          role: 'assistant',
          content: welcomeText,
          time: nowTime,
          relatedArticle: this.currentBubble?.relatedArticle || null,
        })
      }
    },

    /**
     * 关闭对话抽屉
     */
    closeChat() {
      this.chatDrawerVisible = false
    },

    /**
     * 清空对话历史
     */
    clearChat() {
      this.chatMessages = []
      this.openChat()
    },

    /**
     * 发送访客对话消息：联动后端真实推荐引擎检索契合文章（阶段三可无缝升级 SSE 流式问答）
     */
    async sendUserMessage(text: string) {
      const trimmed = text.trim()
      if (!trimmed) return

      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      this.chatMessages.push({
        id: `msg_user_${Date.now()}`,
        role: 'user',
        content: trimmed,
        time: nowTime,
      })

      this.petMood = 'THINKING'
      this.loading = true

      try {
        let matchedArticle: ArticleSimpleVO | null = null
        let reply = ''

        // 1. 若用户明确想看相关延伸文章且上下文存在文章 ID
        if (
          this.contextSnapshot?.articleId &&
          (trimmed.includes('相关') || trimmed.includes('延伸') || trimmed.includes('类似'))
        ) {
          const list = await getRelatedArticles(this.contextSnapshot.articleId, 3)
          if (list && list.length > 0) {
            matchedArticle = list[0]
            reply = `结合你正在看的《${this.contextSnapshot.articleTitle}》，从站内文章中为你匹配到这篇关联度最高的延伸阅读：`
          }
        }

        // 2. 若提及卦象或输入了技术/生活关键词，尝试按语义标签检索
        if (!matchedArticle) {
          const keywords = extractQueryKeywords(trimmed, this.contextSnapshot)
          if (keywords.length > 0) {
            const list = await getArticlesByMetaTags(keywords, 3)
            if (list && list.length > 0) {
              matchedArticle = list[0]
              if (this.contextSnapshot?.divinationName && trimmed.includes('卦')) {
                reply = `顺应你摇得的【${this.contextSnapshot.divinationName}】心境，从站内为你挑选了这篇最契合的博文供静心品读：`
              } else {
                reply = `根据你提到的关键词，在博客中为你找到这篇最贴合的文章：`
              }
            }
          }
        }

        // 3. 兜底调用精选探索推荐，保证每次对话都能提供真实可用的内容推荐
        if (!matchedArticle) {
          const list = await getExploreArticles(5)
          if (list && list.length > 0) {
            matchedArticle = list[Math.floor(Math.random() * list.length)]
            reply = `收到你的想法“${trimmed}”。目前我正在逐步接入流式大模型对话能力，先为你从博客精选库里推荐这篇值得一读的好文：`
          } else {
            reply = `收到你的留言“${trimmed}”。后续阶段三接入大模型流式接口后，我就能和你展开更深入的技术与随笔对谈。`
          }
        }

        this.chatMessages.push({
          id: `msg_assistant_${Date.now()}`,
          role: 'assistant',
          content: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          relatedArticle: matchedArticle,
        })
        this.petMood = 'HAPPY'
        this.moodSignalSeq++
      } catch (err) {
        console.warn('Agent chat query failed:', err)
        this.chatMessages.push({
          id: `msg_assistant_${Date.now()}`,
          role: 'assistant',
          content: '方才信号被一阵清风吹散了，请稍后再试一次。',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        })
        this.petMood = 'IDLE'
      } finally {
        this.loading = false
      }
    },
  },
})

/**
 * 从用户输入与当前上下文中提取语义检索标签
 */
function extractQueryKeywords(input: string, ctx: ContextSnapshot | null): string[] {
  const tags: string[] = []
  const cleaned = input
    .replace(/[，。！？、,.!?《》【】“”"'\s]+/g, ' ')
    .trim()

  const parts = cleaned.split(' ').filter((p) => p.length >= 2)
  for (const part of parts) {
    if (
      !['请帮我', '推荐一篇', '有没有', '什么', '关于', '博主的', '精选好文'].includes(part)
    ) {
      tags.push(part)
    }
    if (tags.length >= 3) break
  }

  if (ctx?.divinationName && input.includes('卦')) {
    tags.unshift(ctx.divinationName)
  }
  return tags
}
