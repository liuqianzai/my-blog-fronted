<template>
  <div ref="rootRef" class="expr-search-root relative w-full">
    <!-- 统一现代毛玻璃表达式搜索框 -->
    <div
      class="expr-search-shell flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-2xl transition-all duration-200"
      :class="[
        isFocused ? 'is-focused' : '',
        compact ? 'py-1.5 px-3 rounded-xl' : ''
      ]"
      @click="focusInput"
    >
      <!-- 左侧搜索图标 -->
      <svg
        class="w-4 h-4 text-text-sub shrink-0 transition-colors"
        :class="isFocused ? 'text-primary' : ''"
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

      <!-- 已选分类令牌芯片 -->
      <span
        v-if="selectedCategory"
        class="expr-chip expr-chip-category inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0"
      >
        <span class="opacity-70 text-[11px] font-mono">分类</span>
        <span>{{ selectedCategory.name }}</span>
        <button
          type="button"
          class="expr-chip-remove ml-0.5 text-[11px] opacity-70 hover:opacity-100 transition"
          @click.stop="removeCategory"
        >
          移除
        </button>
      </span>

      <!-- 已选标签令牌芯片 -->
      <span
        v-for="tag in selectedTags"
        :key="tag.id"
        class="tag-pill expr-chip inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0"
        :style="{ '--tag-color': tag.color || '#2B5BB8' }"
      >
        <span class="w-1.5 h-1.5 rounded-full shrink-0" :style="{ backgroundColor: tag.color || '#2B5BB8' }"></span>
        <span>{{ tag.name }}</span>
        <button
          type="button"
          class="expr-chip-remove ml-0.5 text-[11px] opacity-75 hover:opacity-100 transition"
          @click.stop="removeTag(tag.id)"
        >
          移除
        </button>
      </span>

      <!-- 表达式与关键词输入框 -->
      <input
        ref="inputRef"
        :value="modelValue"
        type="text"
        :placeholder="computedPlaceholder"
        class="expr-search-input flex-1 min-w-[160px] bg-transparent text-sm text-text-main placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none py-1"
        @input="onInput"
        @focus="onFocus"
        @click="updateCursorPos"
        @keyup="updateCursorPos"
        @keydown="onKeydown"
      />

      <!-- 右侧快捷触发语法入口与操作按钮 -->
      <div class="flex items-center gap-1.5 shrink-0 ml-auto">
        <div v-if="showSyntaxTriggers" class="hidden sm:flex items-center gap-1">
          <button
            type="button"
            class="expr-trigger-pill px-2 py-1 rounded-lg text-[11px] font-medium transition"
            title="插入分类筛选表达式 /type:"
            @click.stop="triggerExpression('/type:')"
          >
            按分类
          </button>
          <button
            type="button"
            class="expr-trigger-pill px-2 py-1 rounded-lg text-[11px] font-medium transition"
            title="插入标签筛选表达式 /tag:"
            @click.stop="triggerExpression('/tag:')"
          >
            按标签
          </button>
        </div>

        <button
          v-if="hasAnyValue"
          type="button"
          class="px-2.5 py-1 rounded-lg text-xs font-medium text-text-sub hover:text-text-main hover:bg-gray-100/80 dark:hover:bg-slate-800/80 transition"
          @click.stop="handleClearAll"
        >
          清空
        </button>

        <button
          v-if="showSubmitButton"
          type="button"
          class="expr-submit-btn px-4 py-1.5 rounded-xl text-xs sm:text-sm font-medium text-white transition active:scale-95"
          @click.stop="emitSubmit"
        >
          搜索
        </button>
      </div>
    </div>

    <!-- 交互式表达式候选下拉菜单（输入 / 或 /type: 或 /tag: 实时弹出） -->
    <transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 -translate-y-1 scale-[0.99]"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-120 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 -translate-y-1 scale-[0.99]"
    >
      <div
        v-if="dropdownOpen"
        class="expr-dropdown absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl overflow-hidden shadow-2xl"
        @mousedown.prevent
      >
        <!-- 面板顶部模式说明栏 -->
        <div class="px-3.5 py-2 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-text-sub">
          <span class="font-semibold text-text-main">{{ dropdownHeaderTitle }}</span>
          <span class="hidden sm:inline font-mono">上下选择 · 回车或 Tab 确认 · ESC 收起</span>
        </div>

        <!-- 候选项列表 -->
        <div class="max-h-64 overflow-y-auto custom-scrollbar p-1.5">
          <!-- 模式 1：`/` 命令菜单 -->
          <template v-if="exprCtx.mode === 'command'">
            <button
              v-for="(cmd, idx) in filteredCommands"
              :key="cmd.key"
              type="button"
              class="expr-option w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition"
              :class="activeIndex === idx ? 'is-active' : ''"
              @mouseenter="activeIndex = idx"
              @click="selectCommand(cmd)"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="expr-syntax-badge px-2 py-0.5 rounded-md font-mono text-xs font-bold shrink-0">
                  {{ cmd.syntax }}
                </span>
                <span class="text-sm font-semibold text-text-main truncate">{{ cmd.label }}</span>
              </div>
              <span class="text-xs text-text-sub truncate hidden sm:inline">{{ cmd.description }}</span>
            </button>
            <div v-if="!filteredCommands.length" class="py-6 text-center text-xs text-text-sub">
              未匹配到筛选表达式，支持 /type: 与 /tag:
            </div>
          </template>

          <!-- 模式 2：`/type:` 分类候选列表 -->
          <template v-else-if="exprCtx.mode === 'type'">
            <button
              v-for="(cat, idx) in filteredCategories"
              :key="cat.id"
              type="button"
              class="expr-option w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-3 transition"
              :class="activeIndex === idx ? 'is-active' : ''"
              @mouseenter="activeIndex = idx"
              @click="selectCategory(cat)"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-2 h-2 rounded-full bg-primary shrink-0"></span>
                <span class="text-sm font-medium text-text-main truncate">{{ cat.name }}</span>
                <span v-if="cat.description" class="text-xs text-text-sub truncate hidden sm:inline">
                  {{ cat.description }}
                </span>
              </div>
              <span
                v-if="categoryId === cat.id"
                class="text-[11px] font-semibold text-primary shrink-0"
              >
                当前已选
              </span>
            </button>
            <div v-if="!filteredCategories.length" class="py-6 text-center text-xs text-text-sub">
              未找到匹配「{{ exprCtx.query }}」的分类
            </div>
          </template>

          <!-- 模式 3：`/tag:` 标签候选列表 -->
          <template v-else-if="exprCtx.mode === 'tag'">
            <div v-if="filteredTags.length" class="grid grid-cols-1 sm:grid-cols-2 gap-1">
              <button
                v-for="(tag, idx) in filteredTags"
                :key="tag.id"
                type="button"
                class="expr-option text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition"
                :class="activeIndex === idx ? 'is-active' : ''"
                @mouseenter="activeIndex = idx"
                @click="selectTag(tag)"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <span
                    class="w-2.5 h-2.5 rounded-full shrink-0"
                    :style="{ backgroundColor: tag.color || '#2B5BB8' }"
                  ></span>
                  <span class="text-sm font-medium text-text-main truncate">{{ tag.name }}</span>
                </div>
                <span
                  v-if="tagIds.includes(tag.id)"
                  class="text-[11px] font-semibold text-primary shrink-0"
                >
                  已选
                </span>
              </button>
            </div>
            <div v-else class="py-6 text-center text-xs text-text-sub">
              未找到匹配「{{ exprCtx.query }}」的标签
            </div>
          </template>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import type { Category } from '../api/category'
import type { Tag } from '../api/tag'
import {
  SEARCH_COMMANDS,
  parseActiveExpression,
  removeExpressionToken,
  type SearchCommandDefinition,
} from '../utils/searchExpression'

const props = withDefaults(
  defineProps<{
    modelValue: string
    categoryId?: number
    tagIds?: number[]
    categories: Category[]
    tags: Tag[]
    placeholder?: string
    showSubmitButton?: boolean
    showSyntaxTriggers?: boolean
    compact?: boolean
    autoFocus?: boolean
  }>(),
  {
    tagIds: () => [],
    placeholder: '搜索文章，或输入 /type: 选分类、/tag: 选标签',
    showSubmitButton: true,
    showSyntaxTriggers: true,
    compact: false,
    autoFocus: false,
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'update:categoryId', value: number | undefined): void
  (e: 'update:tagIds', value: number[]): void
  (e: 'submit'): void
  (e: 'clear'): void
  (e: 'filterChange'): void
}>()

const rootRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const isFocused = ref(false)
const cursorPos = ref(0)
const activeIndex = ref(0)
const dismissedUntilChange = ref(false)

const selectedCategory = computed(() =>
  props.categoryId ? props.categories.find((c) => c.id === props.categoryId) || null : null
)

const selectedTags = computed(() =>
  props.tagIds
    .map((id) => props.tags.find((t) => t.id === id))
    .filter((item): item is Tag => Boolean(item))
)

const hasAnyValue = computed(
  () => Boolean(props.modelValue.trim() || props.categoryId || props.tagIds.length > 0)
)

const computedPlaceholder = computed(() => {
  if (props.categoryId || props.tagIds.length > 0) {
    return '继续输入关键词，或键入 /type: /tag: 叠加筛选'
  }
  return props.placeholder
})

const exprCtx = computed(() => parseActiveExpression(props.modelValue, cursorPos.value))

const filteredCommands = computed(() => {
  const q = exprCtx.value.query.toLowerCase()
  if (!q) return SEARCH_COMMANDS
  return SEARCH_COMMANDS.filter(
    (cmd) =>
      cmd.key.includes(q) ||
      cmd.syntax.toLowerCase().includes(q) ||
      cmd.label.includes(q)
  )
})

const filteredCategories = computed(() => {
  const q = exprCtx.value.query.toLowerCase()
  if (!q) return props.categories
  return props.categories.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.slug && c.slug.toLowerCase().includes(q)) ||
      (c.description && c.description.toLowerCase().includes(q))
  )
})

const filteredTags = computed(() => {
  const q = exprCtx.value.query.toLowerCase()
  if (!q) return props.tags
  return props.tags.filter((t) => t.name.toLowerCase().includes(q))
})

const activeOptionCount = computed(() => {
  if (exprCtx.value.mode === 'command') return filteredCommands.value.length
  if (exprCtx.value.mode === 'type') return filteredCategories.value.length
  if (exprCtx.value.mode === 'tag') return filteredTags.value.length
  return 0
})

const dropdownOpen = computed(
  () => isFocused.value && !dismissedUntilChange.value && exprCtx.value.mode !== 'none'
)

const dropdownHeaderTitle = computed(() => {
  if (exprCtx.value.mode === 'type') return '选择文章分类（/type:）'
  if (exprCtx.value.mode === 'tag') return '选择文章标签（/tag:，可多选）'
  return '快速筛选表达式'
})

watch(
  () => [exprCtx.value.mode, exprCtx.value.query],
  () => {
    activeIndex.value = 0
    dismissedUntilChange.value = false
  }
)

function focusInput() {
  inputRef.value?.focus()
}

function updateCursorPos() {
  cursorPos.value = inputRef.value?.selectionStart ?? props.modelValue.length
}

function onFocus() {
  isFocused.value = true
  updateCursorPos()
}

function onInput(e: Event) {
  const target = e.target as HTMLInputElement
  dismissedUntilChange.value = false
  cursorPos.value = target.selectionStart ?? target.value.length
  emit('update:modelValue', target.value)
}

function triggerExpression(prefix: '/type:' | '/tag:') {
  const raw = props.modelValue
  const needsSpace = raw.length > 0 && !/\s$/.test(raw)
  const nextVal = `${raw}${needsSpace ? ' ' : ''}${prefix}`
  dismissedUntilChange.value = false
  emit('update:modelValue', nextVal)
  nextTick(() => {
    if (inputRef.value) {
      inputRef.value.focus()
      const end = nextVal.length
      inputRef.value.setSelectionRange(end, end)
      cursorPos.value = end
    }
    isFocused.value = true
  })
}

function selectCommand(cmd: SearchCommandDefinition) {
  const ctx = exprCtx.value
  const left = props.modelValue.slice(0, ctx.tokenStart)
  const right = props.modelValue.slice(ctx.tokenEnd)
  const nextVal = `${left}${cmd.syntax}${right}`
  const nextPos = left.length + cmd.syntax.length
  emit('update:modelValue', nextVal)
  nextTick(() => {
    if (inputRef.value) {
      inputRef.value.focus()
      inputRef.value.setSelectionRange(nextPos, nextPos)
      cursorPos.value = nextPos
    }
  })
}

function selectCategory(cat: Category) {
  const cleaned = removeExpressionToken(props.modelValue, exprCtx.value)
  emit('update:modelValue', cleaned)
  emit('update:categoryId', props.categoryId === cat.id ? undefined : cat.id)
  emit('filterChange')
  nextTick(() => {
    if (inputRef.value) {
      inputRef.value.focus()
      const end = cleaned.length
      inputRef.value.setSelectionRange(end, end)
      cursorPos.value = end
    }
  })
}

function selectTag(tag: Tag) {
  const cleaned = removeExpressionToken(props.modelValue, exprCtx.value)
  const exists = props.tagIds.includes(tag.id)
  const nextTagIds = exists
    ? props.tagIds.filter((id) => id !== tag.id)
    : [...props.tagIds, tag.id]
  emit('update:modelValue', cleaned)
  emit('update:tagIds', nextTagIds)
  emit('filterChange')
  nextTick(() => {
    if (inputRef.value) {
      inputRef.value.focus()
      const end = cleaned.length
      inputRef.value.setSelectionRange(end, end)
      cursorPos.value = end
    }
  })
}

function removeCategory() {
  emit('update:categoryId', undefined)
  emit('filterChange')
  focusInput()
}

function removeTag(tagId: number) {
  emit('update:tagIds', props.tagIds.filter((id) => id !== tagId))
  emit('filterChange')
  focusInput()
}

function handleClearAll() {
  emit('update:modelValue', '')
  emit('update:categoryId', undefined)
  emit('update:tagIds', [])
  emit('clear')
  focusInput()
}

function emitSubmit() {
  dismissedUntilChange.value = true
  emit('submit')
}

function confirmActiveDropdownOption() {
  if (exprCtx.value.mode === 'command') {
    const cmd = filteredCommands.value[activeIndex.value]
    if (cmd) selectCommand(cmd)
  } else if (exprCtx.value.mode === 'type') {
    const cat = filteredCategories.value[activeIndex.value]
    if (cat) selectCategory(cat)
  } else if (exprCtx.value.mode === 'tag') {
    const tag = filteredTags.value[activeIndex.value]
    if (tag) selectTag(tag)
  }
}

function onKeydown(e: KeyboardEvent) {
  if (dropdownOpen.value) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (activeOptionCount.value > 0) {
        activeIndex.value = (activeIndex.value + 1) % activeOptionCount.value
      }
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (activeOptionCount.value > 0) {
        activeIndex.value = (activeIndex.value - 1 + activeOptionCount.value) % activeOptionCount.value
      }
      return
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      if (activeOptionCount.value > 0) {
        e.preventDefault()
        confirmActiveDropdownOption()
        return
      }
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      dismissedUntilChange.value = true
      return
    }
  }

  if (e.key === 'Enter') {
    e.preventDefault()
    emitSubmit()
    return
  }

  // 光标在最前端按 Backspace 时依次移除最后一个结构化筛选芯片
  if (
    e.key === 'Backspace' &&
    (inputRef.value?.selectionStart ?? 0) === 0 &&
    (inputRef.value?.selectionEnd ?? 0) === 0
  ) {
    if (props.tagIds.length > 0) {
      e.preventDefault()
      emit('update:tagIds', props.tagIds.slice(0, -1))
      emit('filterChange')
    } else if (props.categoryId) {
      e.preventDefault()
      emit('update:categoryId', undefined)
      emit('filterChange')
    }
  }
}

function handleOutsideClick(e: MouseEvent) {
  if (!rootRef.value) return
  if (!rootRef.value.contains(e.target as Node)) {
    isFocused.value = false
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleOutsideClick)
  if (props.autoFocus) {
    nextTick(() => focusInput())
  }
})

onUnmounted(() => {
  document.removeEventListener('mousedown', handleOutsideClick)
})

defineExpose({
  focus: focusInput,
  isDropdownOpen: dropdownOpen,
})
</script>

<style scoped>
.expr-search-shell {
  background: var(--surface-strong, rgba(255, 255, 255, 0.88));
  border: 1px solid var(--surface-border, rgba(226, 232, 240, 0.85));
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.045);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

.expr-search-shell.is-focused {
  border-color: var(--brand, #2b5bb8);
  box-shadow:
    0 14px 36px rgba(43, 91, 184, 0.12),
    0 0 0 3px rgba(43, 91, 184, 0.14);
}

.expr-chip-category {
  background: rgba(43, 91, 184, 0.12);
  color: var(--brand, #2b5bb8);
  border: 1px solid rgba(43, 91, 184, 0.28);
}

.expr-trigger-pill {
  background: rgba(148, 163, 184, 0.12);
  color: var(--text-sub);
  border: 1px solid transparent;
}

.expr-trigger-pill:hover {
  background: rgba(43, 91, 184, 0.12);
  color: var(--brand, #2b5bb8);
  border-color: rgba(43, 91, 184, 0.25);
}

.expr-submit-btn {
  background: linear-gradient(135deg, var(--brand, #2b5bb8), var(--brand-hover, #1e4799));
  box-shadow: 0 4px 14px rgba(43, 91, 184, 0.26);
}

.expr-submit-btn:hover {
  filter: brightness(1.06);
}

.expr-dropdown {
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(203, 213, 225, 0.85);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

.expr-option {
  border: 1px solid transparent;
}

.expr-option:hover,
.expr-option.is-active {
  background: rgba(43, 91, 184, 0.09);
  border-color: rgba(43, 91, 184, 0.2);
}

.expr-syntax-badge {
  background: rgba(43, 91, 184, 0.12);
  color: var(--brand, #2b5bb8);
}
</style>

<style>
html.dark .expr-search-root .expr-search-shell {
  background: rgba(15, 23, 42, 0.86);
  border-color: rgba(51, 65, 85, 0.85);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.36);
}

html.dark .expr-search-root .expr-search-shell.is-focused {
  border-color: var(--brand, #60a5fa);
  box-shadow:
    0 16px 38px rgba(0, 0, 0, 0.44),
    0 0 0 3px rgba(96, 165, 250, 0.18);
}

html.dark .expr-search-root .expr-chip-category {
  background: rgba(96, 165, 250, 0.18);
  color: #93c5fd;
  border-color: rgba(96, 165, 250, 0.36);
}

html.dark .expr-search-root .expr-trigger-pill {
  background: rgba(30, 41, 59, 0.9);
  color: #94a3b8;
  border-color: rgba(51, 65, 85, 0.7);
}

html.dark .expr-search-root .expr-trigger-pill:hover {
  background: rgba(96, 165, 250, 0.16);
  color: #93c5fd;
  border-color: rgba(96, 165, 250, 0.35);
}

html.dark .expr-search-root .expr-dropdown {
  background: rgba(11, 18, 34, 0.97);
  border-color: rgba(51, 65, 85, 0.9);
}

html.dark .expr-search-root .expr-option:hover,
html.dark .expr-search-root .expr-option.is-active {
  background: rgba(96, 165, 250, 0.14);
  border-color: rgba(96, 165, 250, 0.28);
}

html.dark .expr-search-root .expr-syntax-badge {
  background: rgba(96, 165, 250, 0.2);
  color: #93c5fd;
}
</style>
