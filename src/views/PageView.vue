<template>
  <div class="page-view max-w-[820px] mx-auto py-8 px-1 sm:px-2" v-loading="loading">
    <div v-if="page" class="reading-surface p-6 sm:p-10">
      <h1 class="font-display-serif text-3xl sm:text-4xl font-extrabold text-text-main pb-5 mb-6 border-b border-gray-200/70 dark:border-slate-700/60">
        {{ page.title }}
      </h1>
      <div class="page-content md-preview-transparent">
        <MdPreview
          :key="`${page.id}-${page.updateTime || ''}`"
          :editorId="`page-preview-${page.id}`"
          :modelValue="page.content || ''"
          :theme="theme"
          :codeFoldable="true"
          :autoFoldThreshold="500"
          :showCodeRowNumber="true"
        />
      </div>
    </div>
    <div v-else-if="!loading" class="glass-card rounded-2xl empty-state">页面不存在</div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, defineAsyncComponent, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@vueuse/head'
import 'md-editor-v3/lib/preview.css'
import { getPageBySlug } from '../api/page'
import type { Page } from '../api/page'
import { isDark } from '../utils/theme'
import { getConfigValue } from '../utils/config'
import { ensureMdConfig } from '../utils/mdConfig'

const MdPreview = defineAsyncComponent(async () => {
  const [mod] = await Promise.all([import('md-editor-v3'), ensureMdConfig()])
  return mod.MdPreview
})

const route = useRoute()
const page = ref<Page | null>(null)
const loading = ref(false)

const theme = computed<'light' | 'dark'>(() => (isDark.value ? 'dark' : 'light'))

useHead({
  title: () =>
    page.value?.title
      ? `${page.value.title} · ${getConfigValue('site_title', "Liu Yang's Blog")}`
      : getConfigValue('site_title', "Liu Yang's Blog"),
})

async function fetchPage(slug: string) {
  loading.value = true
  try {
    page.value = await getPageBySlug(slug)
  } catch {
    page.value = null
  } finally {
    loading.value = false
  }
}

watch(
  () => route.params.slug,
  (slug) => {
    if (slug) fetchPage(slug as string)
  }
)

onMounted(() => {
  if (route.params.slug) fetchPage(route.params.slug as string)
})
</script>

<style scoped>
.md-preview-transparent :deep(.md-editor) {
  background-color: transparent !important;
  --md-bk-color: transparent !important;
  --md-theme-bg-color: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

.md-preview-transparent :deep(.md-editor-preview-wrapper) {
  padding: 0 !important;
  background-color: transparent !important;
}

.md-preview-transparent :deep(.md-editor-preview) {
  background-color: transparent !important;
  color: var(--text-main) !important;
  line-height: 1.9;
}

.empty-state {
  text-align: center;
  padding: 80px 0;
  color: var(--muted, #64748b);
}
</style>
