<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between flex-wrap gap-3">
      <h1 class="text-xl font-bold text-slate-800 dark:text-slate-100">友链管理</h1>
      <button @click="openCreate" class="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-xl text-sm font-medium transition shadow-sm">新建友链</button>
    </div>

    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200/80 dark:border-slate-800 overflow-x-auto shadow-xs">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-gray-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/60 text-left text-slate-600 dark:text-slate-400">
            <th class="px-4 py-3 font-medium">名称</th>
            <th class="px-4 py-3 font-medium">链接</th>
            <th class="px-4 py-3 font-medium w-20 whitespace-nowrap">排序</th>
            <th class="px-4 py-3 font-medium w-24 whitespace-nowrap">状态</th>
            <th class="px-4 py-3 font-medium w-28 whitespace-nowrap">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in list" :key="item.id" class="border-b border-gray-100 dark:border-slate-800/80 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
            <td class="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
              <div class="flex items-center gap-2.5">
                <img
                  v-if="item.avatar"
                  :src="item.avatar"
                  :alt="item.name"
                  class="w-7 h-7 rounded-lg object-cover shrink-0 bg-slate-100 dark:bg-slate-800"
                />
                <span>{{ item.name }}</span>
              </div>
            </td>
            <td class="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs max-w-xs truncate">{{ item.url }}</td>
            <td class="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap num-tabular">{{ item.sort }}</td>
            <td class="px-4 py-3 whitespace-nowrap">
              <span
                class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"
                :class="item.status
                  ? 'bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800/50'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700/50'"
              >
                {{ item.status ? '启用' : '禁用' }}
              </span>
            </td>
            <td class="px-4 py-3 whitespace-nowrap">
              <div class="flex items-center gap-2 whitespace-nowrap">
                <button @click="openEdit(item)" class="text-primary hover:underline text-xs">编辑</button>
                <button @click="handleDelete(item.id)" class="text-red-500 dark:text-red-400 hover:underline text-xs">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="list.length === 0">
            <td colspan="5" class="px-4 py-8 text-center text-slate-400 dark:text-slate-500">暂无友链</td>
          </tr>
        </tbody>
      </table>
    </div>

    <el-dialog
      v-model="showModal"
      :title="isEditing ? '编辑友链' : '新建友链'"
      width="min(540px, 92vw)"
      :close-on-click-modal="false"
      destroy-on-close
      append-to-body
    >
      <div class="space-y-3.5">
        <div>
          <label class="text-sm font-medium text-gray-700 dark:text-gray-300">名称 *</label>
          <input
            v-model="modalForm.name"
            placeholder="站点或博主名称"
            class="admin-control w-full px-3 py-2 text-sm mt-1"
          />
        </div>
        <div>
          <label class="text-sm font-medium text-gray-700 dark:text-gray-300">链接 *</label>
          <input
            v-model="modalForm.url"
            placeholder="https://..."
            class="admin-control w-full px-3 py-2 text-sm mt-1"
          />
        </div>
        <div>
          <label class="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1.5">头像（支持上传、拖拽、粘贴或填写链接）</label>
          <CoverUpload v-model="modalForm.avatar" />
          <input
            v-model="modalForm.avatar"
            placeholder="或直接输入头像链接 https://..."
            class="admin-control w-full px-3 py-2 text-xs mt-2 font-mono"
          />
        </div>
        <div>
          <label class="text-sm font-medium text-gray-700 dark:text-gray-300">描述</label>
          <input
            v-model="modalForm.description"
            placeholder="一句话简介"
            class="admin-control w-full px-3 py-2 text-sm mt-1"
          />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-sm font-medium text-gray-700 dark:text-gray-300">排序</label>
            <input
              v-model.number="modalForm.sort"
              type="number"
              class="admin-control w-full px-3 py-2 text-sm mt-1 num-tabular"
            />
          </div>
          <div>
            <label class="text-sm font-medium text-gray-700 dark:text-gray-300">状态</label>
            <div class="mt-2.5">
              <label class="inline-flex items-center gap-2 text-sm cursor-pointer text-gray-700 dark:text-gray-300">
                <input type="checkbox" v-model="modalForm.status" />
                <span>启用</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="flex justify-end gap-2">
          <el-button @click="closeModal" :disabled="saving">取消</el-button>
          <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getAdminFriendLinks, getAdminFriendLinkDetail, createFriendLink, updateFriendLink, deleteFriendLink, FriendLink } from '../../api/friendLink'
import { ElMessage } from 'element-plus/es/components/message/index'
import { ElMessageBox } from 'element-plus/es/components/message-box/index'
import CoverUpload from '../../components/CoverUpload.vue'

const list = ref<FriendLink[]>([])
const showModal = ref(false)
const isEditing = ref(false)
const editingId = ref<number | null>(null)
const saving = ref(false)
const modalForm = ref({ name: '', url: '', avatar: '', description: '', sort: 0, status: true })

onMounted(() => fetchList())

async function fetchList() {
  list.value = await getAdminFriendLinks()
}

function openCreate() {
  isEditing.value = false
  editingId.value = null
  modalForm.value = { name: '', url: '', avatar: '', description: '', sort: 0, status: true }
  showModal.value = true
}

async function openEdit(item: FriendLink) {
  isEditing.value = true
  editingId.value = item.id
  const detail = await getAdminFriendLinkDetail(item.id)
  modalForm.value = {
    name: detail.name,
    url: detail.url,
    avatar: detail.avatar || '',
    description: detail.description || '',
    sort: detail.sort ?? 0,
    status: detail.status,
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

async function handleSave() {
  const name = modalForm.value.name.trim()
  const url = modalForm.value.url.trim()
  if (!name) {
    ElMessage.warning('请输入友链名称')
    return
  }
  if (!url) {
    ElMessage.warning('请输入友链地址')
    return
  }

  saving.value = true
  try {
    const payload = {
      ...modalForm.value,
      name,
      url,
      avatar: modalForm.value.avatar.trim(),
      description: modalForm.value.description.trim(),
    }
    if (isEditing.value && editingId.value) {
      await updateFriendLink(editingId.value, payload)
      ElMessage.success('更新成功')
    } else {
      await createFriendLink(payload)
      ElMessage.success('创建成功')
    }
    closeModal()
    fetchList()
  } catch {
    ElMessage.error('操作失败')
  } finally {
    saving.value = false
  }
}

async function handleDelete(id: number) {
  try {
    await ElMessageBox.confirm('确定要删除这个友链吗？', '确认删除', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' })
    await deleteFriendLink(id)
    ElMessage.success('删除成功')
    fetchList()
  } catch { /* cancelled */ }
}
</script>
