<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold text-slate-800 dark:text-slate-100">评论管理</h1>

    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 p-4 flex items-center gap-3 shadow-xs">
      <label class="text-sm text-slate-600 dark:text-slate-400">筛选：</label>
      <select
        v-model="approvedFilter"
        class="admin-control px-3 py-2 text-sm"
        @change="onFilterChange"
      >
        <option value="">全部</option>
        <option value="true">已审核</option>
        <option value="false">待审核</option>
      </select>
    </div>

    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 overflow-x-auto shadow-xs">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-gray-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/60 text-left text-slate-600 dark:text-slate-400">
            <th class="px-4 py-3 font-medium w-16 whitespace-nowrap">文章</th>
            <th class="px-4 py-3 font-medium whitespace-nowrap">昵称</th>
            <th class="px-4 py-3 font-medium whitespace-nowrap">邮箱</th>
            <th class="px-4 py-3 font-medium">内容</th>
            <th class="px-4 py-3 font-medium w-24 whitespace-nowrap">状态</th>
            <th class="px-4 py-3 font-medium w-40 whitespace-nowrap">时间</th>
            <th class="px-4 py-3 font-medium w-36 whitespace-nowrap">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in data.records" :key="row.id" class="border-b border-gray-100 dark:border-slate-800/80 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
            <td class="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap num-tabular">{{ row.articleId }}</td>
            <td class="px-4 py-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">{{ row.nickname }}</td>
            <td class="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">{{ row.email }}</td>
            <td class="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-xs truncate">{{ row.content }}</td>
            <td class="px-4 py-3 whitespace-nowrap">
              <span
                class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"
                :class="row.approved
                  ? 'bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800/50'
                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50'"
              >
                {{ row.approved ? '已审核' : '待审核' }}
              </span>
            </td>
            <td class="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap num-tabular">{{ row.createTime }}</td>
            <td class="px-4 py-3 whitespace-nowrap">
              <div class="flex items-center gap-2 whitespace-nowrap">
                <button @click="handleReview(row.id, !row.approved)" class="text-primary hover:underline text-xs whitespace-nowrap">
                  {{ row.approved ? '取消审核' : '通过审核' }}
                </button>
                <button @click="handleDelete(row.id)" class="text-red-500 dark:text-red-400 hover:underline text-xs whitespace-nowrap">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="data.records.length === 0">
            <td colspan="7" class="px-4 py-8 text-center text-slate-400 dark:text-slate-500">暂无评论</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="flex justify-center mt-4" v-if="data.total > 0">
      <el-pagination
        background
        layout="prev, pager, next"
        :total="data.total"
        :page-size="size"
        :current-page="page"
        @current-change="onPageChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getAdminComments, reviewComment, deleteComment, Comment } from '../../api/comment'
import { ElMessage } from 'element-plus/es/components/message/index'
import { ElMessageBox } from 'element-plus/es/components/message-box/index'

const route = useRoute()
const approvedFilter = ref('')
const page = ref(1)
const size = ref(10)
const data = ref<{ total: number; page: number; size: number; records: Comment[] }>({ total: 0, page: 1, size: 10, records: [] })

onMounted(() => {
  if (route.query.approved === 'true' || route.query.approved === 'false') {
    approvedFilter.value = route.query.approved
  }
  fetchData()
})

async function fetchData() {
  const params: any = { page: page.value, size: size.value }
  if (approvedFilter.value !== '') params.approved = approvedFilter.value === 'true'
  data.value = await getAdminComments(params)
}

function onFilterChange() {
  page.value = 1
  fetchData()
}

function onPageChange(p: number) {
  page.value = p
  fetchData()
}

async function handleReview(id: number, approved: boolean) {
  await reviewComment(id, approved)
  ElMessage.success(approved ? '已审核' : '已取消审核')
  fetchData()
}

async function handleDelete(id: number) {
  try {
    await ElMessageBox.confirm('确定要删除这条评论吗？', '确认删除', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' })
    await deleteComment(id)
    ElMessage.success('删除成功')
    fetchData()
  } catch { /* cancelled */ }
}
</script>
