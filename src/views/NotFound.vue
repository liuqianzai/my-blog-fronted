<template>
  <div class="min-h-screen bg-background relative flex items-center justify-center p-4 overflow-hidden">
    <div class="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl pointer-events-none"></div>
    <div class="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-accent/10 blur-3xl pointer-events-none"></div>

    <div class="reading-surface relative z-10 w-full max-w-md p-8 sm:p-10 text-center">
      <p class="text-xs font-mono tracking-[0.24em] uppercase text-primary font-semibold">
        PAGE NOT FOUND
      </p>
      <h1 class="font-display-serif text-7xl sm:text-8xl font-extrabold text-primary/25 mt-2 num-tabular">
        404
      </h1>
      <h2 class="font-display-serif text-2xl font-bold text-text-main mt-3">
        这页风景尚未落笔
      </h2>
      <p class="text-sm text-text-sub mt-2.5 leading-relaxed">
        你访问的页面可能已迁移或暂未公开，可以从下方入口继续浏览。
      </p>
      <div class="flex flex-wrap items-center justify-center gap-2.5 mt-7">
        <router-link
          to="/"
          class="bg-primary text-white px-5 py-2 rounded-full text-sm font-medium hover:opacity-90 transition no-underline"
        >
          返回首页
        </router-link>
        <router-link
          to="/categories"
          class="px-4 py-2 rounded-full text-sm font-medium border border-gray-200 dark:border-slate-700 text-text-main hover:border-primary hover:text-primary transition no-underline"
        >
          浏览分类
        </router-link>
        <router-link
          to="/archives"
          class="px-4 py-2 rounded-full text-sm font-medium border border-gray-200 dark:border-slate-700 text-text-main hover:border-primary hover:text-primary transition no-underline"
        >
          查看归档
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useHead } from '@vueuse/head'
import { getConfigValue } from '../utils/config'

useHead({
  title: () => `页面未找到 · ${getConfigValue('site_title', "Liu Yang's Blog")}`,
})
</script>
