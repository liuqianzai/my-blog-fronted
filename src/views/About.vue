<template>
  <div class="about-page">
    <h1>关于我</h1>
    <div class="about-content md-preview-transparent">
      <MdPreview
        :editorId="'about-page-preview'"
        :modelValue="aboutMarkdown"
        :theme="theme"
        :codeFoldable="true"
        :autoFoldThreshold="500"
        :showCodeRowNumber="true"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted } from 'vue'
import { useHead } from '@vueuse/head'
import 'md-editor-v3/lib/preview.css'
import { loadConfigs, getConfigValue } from '../utils/config'
import { isDark } from '../utils/theme'
import { ensureMdConfig } from '../utils/mdConfig'

const MdPreview = defineAsyncComponent(async () => {
  const [mod] = await Promise.all([import('md-editor-v3'), ensureMdConfig()])
  return mod.MdPreview
})

const DEFAULT_ABOUT_MD =
  '## 你好\n\n这是关于我页面，可以在管理后台的系统配置中修改内容。\n\n配置项：`about_content`'

const theme = computed<'light' | 'dark'>(() => (isDark.value ? 'dark' : 'light'))
const aboutMarkdown = computed(() => getConfigValue('about_content') || DEFAULT_ABOUT_MD)

useHead({
  title: () => `关于我 · ${getConfigValue('site_title', "Liu Yang's Blog")}`,
})

onMounted(() => {
  loadConfigs()
})
</script>

<style scoped>
.about-page {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 0;
}

.about-page h1 {
  font-size: 2rem;
  font-weight: 850;
  color: var(--ink, #172033);
  margin-bottom: 28px;
}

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
</style>
