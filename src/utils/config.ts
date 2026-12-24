import { ref } from 'vue'
import { getConfigs } from '../api/config'

const configCache = ref<Record<string, string>>({})
let loaded = false
let inFlightPromise: Promise<void> | null = null

export async function loadConfigs(force = false) {
  if (loaded && !force) return
  if (inFlightPromise && !force) return inFlightPromise

  inFlightPromise = (async () => {
    try {
      const list = await getConfigs()
      const nextCache: Record<string, string> = {}
      list.forEach((item) => {
        // 去掉 key 的首尾空格和制表符
        const key = item.configKey.trim()
        nextCache[key] = item.configValue
      })
      configCache.value = nextCache
      loaded = true
    } catch (e) {
      console.error('加载配置失败:', e)
    } finally {
      inFlightPromise = null
    }
  })()

  return inFlightPromise
}

export function getConfigValue(key: string, defaultValue = ''): string {
  return configCache.value[key] || defaultValue
}

export interface SocialLink {
  name: string
  icon: string
  url: string
}

export function getSocialLinks(): SocialLink[] {
  let list: SocialLink[] = []
  try {
    const json = configCache.value['social_links']
    if (json) {
      list = JSON.parse(json)
    }
  } catch {
    list = []
  }

  const hasLeetcode = list.some((link) => link.url.includes('leetcode.cn'))
  if (!hasLeetcode) {
    list.push({
      name: 'LeetCode',
      icon: 'leetcode',
      url: 'https://leetcode.cn/u/xie-yue-wang-shu/',
    })
  }

  return list
}
