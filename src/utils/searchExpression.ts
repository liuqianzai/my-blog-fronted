/**
 * 表达式快速搜索解析器
 * 支持以下交互表达式：
 * - `/` ：唤起全部可用表达式命令菜单（按分类 / 按标签）
 * - `/type:`、`/type;`、`/cat:`、`type:` ：唤起分类候选列表并按后缀实时过滤
 * - `/tag:`、`/tag;`、`tag:` ：唤起标签候选列表并按后缀实时过滤
 */

export type SearchExprMode = 'none' | 'command' | 'type' | 'tag'

export interface ActiveExpressionContext {
  mode: SearchExprMode
  /** 当前正在输入的过滤词（例如 `/tag:vue` 中的 `vue`） */
  query: string
  /** 表达式令牌在原输入串中的起始下标，选中候选项后替换此区间 */
  tokenStart: number
  /** 表达式令牌在原输入串中的结束下标 */
  tokenEnd: number
}

export interface SearchCommandDefinition {
  key: 'type' | 'tag'
  syntax: string
  label: string
  description: string
}

export const SEARCH_COMMANDS: SearchCommandDefinition[] = [
  {
    key: 'type',
    syntax: '/type:',
    label: '按分类筛选',
    description: '输入 /type: 或 /type; 从已有文章分类中选择',
  },
  {
    key: 'tag',
    syntax: '/tag:',
    label: '按标签筛选',
    description: '输入 /tag: 或 /tag; 选择一个或多个标签交集筛选',
  },
]

/**
 * 根据当前输入文本与光标位置解析是否正处于表达式输入态
 */
export function parseActiveExpression(input: string, cursorPos?: number): ActiveExpressionContext {
  const pos = cursorPos !== undefined && cursorPos >= 0 ? Math.min(cursorPos, input.length) : input.length
  const beforeCursor = input.slice(0, pos)

  // 找到光标前最后一个空白字符后的片段（即当前正在编辑的令牌）
  const lastSpaceIdx = Math.max(beforeCursor.lastIndexOf(' '), beforeCursor.lastIndexOf('\t'))
  const tokenStart = lastSpaceIdx + 1
  const token = beforeCursor.slice(tokenStart)

  if (!token) {
    return { mode: 'none', query: '', tokenStart: pos, tokenEnd: pos }
  }

  // 1. 匹配 `/type:` `/type;` `/cat:` `/cat;` `/category:` `/category;` `type:` `type;`
  const typeMatch = token.match(/^\/?(?:type|cat|category)[:;](.*)$/i)
  if (typeMatch) {
    return {
      mode: 'type',
      query: typeMatch[1].trim(),
      tokenStart,
      tokenEnd: pos,
    }
  }

  // 2. 匹配 `/tag:` `/tag;` `/tags:` `/tags;` `tag:` `tag;`
  const tagMatch = token.match(/^\/?tags?[:;](.*)$/i)
  if (tagMatch) {
    return {
      mode: 'tag',
      query: tagMatch[1].trim(),
      tokenStart,
      tokenEnd: pos,
    }
  }

  // 3. 匹配正在输入 `/` 命令前缀（例如 `/`、`/t`、`/ty`、`/ta`）
  if (token.startsWith('/')) {
    return {
      mode: 'command',
      query: token.slice(1).toLowerCase(),
      tokenStart,
      tokenEnd: pos,
    }
  }

  return { mode: 'none', query: '', tokenStart: pos, tokenEnd: pos }
}

/**
 * 移除输入字符串中当前活动表达式令牌（选中分类或标签转为结构化芯片后调用）
 */
export function removeExpressionToken(input: string, ctx: ActiveExpressionContext): string {
  const left = input.slice(0, ctx.tokenStart).replace(/\s+$/, '')
  const right = input.slice(ctx.tokenEnd).replace(/^\s+/, '')
  if (left && right) return `${left} ${right}`
  return left || right
}

/**
 * 清理纯关键词（剔除未闭合的 `/type:`、`/tag:` 残片，避免误作为正文关键字传给后端）
 */
export function extractCleanKeyword(input: string): string {
  return input
    .replace(/(^|\s)\/?(?:type|cat|category|tags?)[:;][^\s]*/gi, ' ')
    .replace(/(^|\s)\/[a-zA-Z]*$/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
