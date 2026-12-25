<template>
  <div class="friends-page max-w-4xl mx-auto py-8 px-1 sm:px-2">
    <h1 class="font-display-serif text-3xl sm:text-4xl font-extrabold text-text-main">友情链接</h1>
    <p class="mt-2 text-sm text-text-sub">感谢以下朋友的博客和站点</p>

    <div v-if="loading" class="friends-grid">
      <div
        v-for="n in 6"
        :key="n"
        class="glass-card rounded-2xl p-4 flex items-center gap-3.5 animate-pulse"
      >
        <div class="w-12 h-12 rounded-xl bg-gray-200/80 dark:bg-slate-700/80 shrink-0"></div>
        <div class="flex-1 space-y-2">
          <div class="h-4 w-24 rounded bg-gray-200/80 dark:bg-slate-700/80"></div>
          <div class="h-3 w-full rounded bg-gray-200/70 dark:bg-slate-700/60"></div>
        </div>
      </div>
    </div>

    <div v-else-if="links.length" class="friends-grid">
      <a
        v-for="link in links"
        :key="link.id"
        :href="formatUrl(link.url)"
        target="_blank"
        rel="noopener noreferrer"
        class="friend-card glass-card group"
      >
        <img v-if="link.avatar" :src="link.avatar" class="friend-avatar" :alt="link.name" loading="lazy" />
        <div v-else class="friend-avatar-placeholder">{{ link.name[0] }}</div>
        <div class="friend-info min-w-0">
          <h3 class="group-hover:text-primary transition-colors truncate">{{ link.name }}</h3>
          <p v-if="link.description">{{ link.description }}</p>
        </div>
      </a>
    </div>

    <div v-else class="glass-card rounded-2xl empty-state mt-8">暂无友链</div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useHead } from '@vueuse/head'
import { getFriendLinks, type FriendLink } from '../api/friendLink'
import { getConfigValue } from '../utils/config'

useHead({
  title: () => `友情链接 · ${getConfigValue('site_title', "Liu Yang's Blog")}`,
})

const links = ref<FriendLink[]>([])
const loading = ref(false)

function formatUrl(url: string): string {
  if (!url) return '#'
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return 'https://' + url
}

onMounted(async () => {
  loading.value = true
  try {
    links.value = await getFriendLinks()
  } catch {
    links.value = []
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.friends-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 16px;
  margin-top: 28px;
}

.friend-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border-radius: var(--radius-card);
  text-decoration: none;
  color: inherit;
  transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
}

.friend-card:hover {
  transform: translateY(-3px);
  border-color: var(--brand);
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
}

.friend-avatar {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  object-fit: cover;
  background: var(--avatar-bg, #eef4ff);
  flex-shrink: 0;
}

.friend-avatar-placeholder {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, var(--brand, #2b5bb8), var(--brand-accent, #0f9f8f));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 1.1rem;
  flex-shrink: 0;
}

.friend-info h3 {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--ink);
}

.friend-info p {
  margin-top: 4px;
  font-size: 0.8rem;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.empty-state {
  text-align: center;
  padding: 60px 0;
  color: var(--muted);
}
</style>
