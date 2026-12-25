<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-bold text-gray-800 dark:text-gray-100">系统配置</h1>
      <button @click="openCreate" class="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition shadow-sm">添加配置</button>
    </div>

    <div class="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 text-left text-gray-600 dark:text-gray-400">
            <th class="px-4 py-3 font-medium whitespace-nowrap">配置项</th>
            <th class="px-4 py-3 font-medium">值</th>
            <th class="px-4 py-3 font-medium">备注</th>
            <th class="px-4 py-3 font-medium w-24 whitespace-nowrap">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in list" :key="item.configKey + index" class="border-b border-gray-100 dark:border-gray-800/80 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition">
            <td class="px-4 py-3 font-mono text-sm text-gray-800 dark:text-gray-200 whitespace-nowrap">{{ item.configKey }}</td>
            <td class="px-4 py-3 text-gray-600 dark:text-gray-300 max-w-xs truncate">{{ item.configValue }}</td>
            <td class="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs">{{ item.remark }}</td>
            <td class="px-4 py-3 whitespace-nowrap">
              <div class="flex gap-2">
                <button @click="openEdit(item)" class="text-blue-600 dark:text-blue-400 hover:underline text-xs">编辑</button>
                <button @click="handleDelete(item.configKey)" class="text-red-500 dark:text-red-400 hover:underline text-xs">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="list.length === 0">
            <td colspan="4" class="px-4 py-8 text-center text-gray-400 dark:text-gray-500">暂无配置</td>
          </tr>
        </tbody>
      </table>
    </div>

    <el-dialog
      v-model="showModal"
      :title="isEditing ? '编辑配置' : '新建配置'"
      width="min(600px, 92vw)"
      :close-on-click-modal="false"
      destroy-on-close
      append-to-body
    >
      <div class="space-y-3.5">
        <div>
          <label class="text-sm font-medium text-gray-700 dark:text-gray-300">配置项 *</label>
          <input
            v-model="modalForm.configKey"
            :disabled="isEditing"
            placeholder="例如：site_title、social_links、about_content"
            class="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 disabled:bg-gray-100 dark:disabled:bg-gray-800/50 text-gray-800 dark:text-gray-100 disabled:text-gray-500 dark:disabled:text-gray-400 rounded-lg px-3 py-2 text-sm mt-1 font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <div>
          <div class="flex items-center justify-between">
            <label class="text-sm font-medium text-gray-700 dark:text-gray-300">值</label>
            <button
              v-if="isJsonCandidate"
              type="button"
              @click="formatJsonValue"
              class="text-xs text-primary hover:underline font-medium"
            >
              格式化 JSON
            </button>
          </div>
          <textarea
            v-model="modalForm.configValue"
            rows="6"
            placeholder="支持单行配置、多行 Markdown 或 JSON 内容"
            class="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm mt-1 font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
          ></textarea>
          <p v-if="jsonError" class="text-xs text-red-500 mt-1">{{ jsonError }}</p>
        </div>
        <div>
          <label class="text-sm font-medium text-gray-700 dark:text-gray-300">备注</label>
          <input
            v-model="modalForm.remark"
            placeholder="用途说明（选填）"
            class="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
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
import { ref, computed, onMounted } from 'vue'
import { getConfigs, saveConfig, deleteConfig, Config } from '../../api/config'
import { loadConfigs } from '../../utils/config'
import { ElMessage } from 'element-plus/es/components/message/index'
import { ElMessageBox } from 'element-plus/es/components/message-box/index'

const list = ref<Config[]>([])
const showModal = ref(false)
const isEditing = ref(false)
const saving = ref(false)
const jsonError = ref('')
const modalForm = ref<Config>({ configKey: '', configValue: '', remark: '' })

const isJsonCandidate = computed(() => {
  const key = modalForm.value.configKey.trim()
  const val = modalForm.value.configValue.trim()
  return key === 'social_links' || val.startsWith('[') || val.startsWith('{')
})

onMounted(() => fetchList())

async function fetchList() {
  list.value = await getConfigs()
}

function openCreate() {
  isEditing.value = false
  jsonError.value = ''
  modalForm.value = { configKey: '', configValue: '', remark: '' }
  showModal.value = true
}

function openEdit(item: Config) {
  isEditing.value = true
  jsonError.value = ''
  modalForm.value = { configKey: item.configKey, configValue: item.configValue, remark: item.remark }
  showModal.value = true
}

function formatJsonValue() {
  jsonError.value = ''
  const raw = modalForm.value.configValue.trim()
  if (!raw) return
  try {
    modalForm.value.configValue = JSON.stringify(JSON.parse(raw), null, 2)
    ElMessage.success('JSON 格式化成功')
  } catch (err: any) {
    jsonError.value = `JSON 格式有误：${err?.message || '请检查括号与引号'}`
  }
}

function closeModal() {
  showModal.value = false
}

async function handleSave() {
  const configKey = modalForm.value.configKey.trim()
  if (!configKey) {
    ElMessage.warning('请输入配置项键名')
    return
  }

  jsonError.value = ''
  if (isJsonCandidate.value && modalForm.value.configValue.trim()) {
    try {
      JSON.parse(modalForm.value.configValue)
    } catch (err: any) {
      jsonError.value = `JSON 格式有误，无法保存：${err?.message || '请检查语法'}`
      return
    }
  }

  saving.value = true
  try {
    await saveConfig({ ...modalForm.value, configKey })
    ElMessage.success(isEditing.value ? '更新成功' : '创建成功')
    closeModal()
    fetchList()
    loadConfigs(true)
  } catch {
    ElMessage.error('操作失败')
  } finally {
    saving.value = false
  }
}

async function handleDelete(key: string) {
  try {
    await ElMessageBox.confirm('确定要删除这个配置吗？', '确认删除', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' })
    await deleteConfig(key)
    ElMessage.success('删除成功')
    fetchList()
    loadConfigs(true)
  } catch { /* cancelled */ }
}
</script>
