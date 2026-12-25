import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '../layout/MainLayout.vue'
import { useAuthStore } from '../store/auth'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, top: 80, behavior: 'smooth' }
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      component: MainLayout,
      children: [
        { path: '', component: () => import('../views/home/Home.vue') },
        { path: 'article/:id', component: () => import('../views/article/ArticleDetail.vue') },
        { path: 'categories', component: () => import('../views/Categories.vue') },
        { path: 'categories/:id', component: () => import('../views/CategoryArticles.vue') },
        { path: 'archives', component: () => import('../views/Archives.vue') },
        { path: 'about', component: () => import('../views/About.vue') },
        { path: 'friends', component: () => import('../views/Friends.vue') },
        { path: 'page/:slug', component: () => import('../views/PageView.vue') },
      ],
    },
    {
      path: '/login',
      component: () => import('../views/login/Login.vue'),
    },
    {
      path: '/admin',
      component: () => import('../views/admin/AdminLayout.vue'),
      redirect: '/admin/dashboard',
      children: [
        { path: 'dashboard', component: () => import('../views/admin/AdminDashboard.vue') },
        { path: 'articles', component: () => import('../views/admin/AdminArticles.vue') },
        { path: 'articles/create', component: () => import('../views/admin/AdminArticleForm.vue') },
        { path: 'articles/:id/edit', component: () => import('../views/admin/AdminArticleForm.vue') },
        { path: 'categories', component: () => import('../views/admin/AdminCategories.vue') },
        { path: 'tags', component: () => import('../views/admin/AdminTags.vue') },
        { path: 'comments', component: () => import('../views/admin/AdminComments.vue') },
        { path: 'pages', component: () => import('../views/admin/AdminPages.vue') },
        { path: 'friend-links', component: () => import('../views/admin/AdminFriendLinks.vue') },
        { path: 'configs', component: () => import('../views/admin/AdminConfigs.vue') },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      component: () => import('../views/NotFound.vue'),
    },
  ],
})

router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()

  // 每次路由切换时实时校验 Token 有效期（过期自动静默清除并退出）
  auth.checkTokenValidity()

  if (!to.path.startsWith('/admin') && to.path !== '/login') {
    return next()
  }

  if (to.path === '/login' && auth.isAuthenticated) {
    const redirect = Array.isArray(to.query.redirect) ? to.query.redirect[0] : to.query.redirect
    if (redirect && typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
      return next(redirect)
    }
    return next('/admin')
  }

  if (to.path.startsWith('/admin') && !auth.isAuthenticated) {
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }

  next()
})

export default router
