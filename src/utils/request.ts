import axios from 'axios'
import { ElMessage } from 'element-plus/es/components/message/index'
import { isTokenExpired, clearAuthStorage } from './token'

declare module 'axios' {
  export interface AxiosRequestConfig {
    silent?: boolean
  }
}

const request = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

request.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    if (isTokenExpired(token)) {
      clearAuthStorage()
    } else {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

request.interceptors.response.use(
  (res) => {
    const { code, message, data } = res.data
    if (code !== 200) {
      if (code === 401) {
        const hadToken = !!localStorage.getItem('token')
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        if (hadToken) {
          ElMessage.error(message || '登录已过期，请重新登录')
        }
        if (window.location.pathname.startsWith('/admin')) {
          const target = encodeURIComponent(window.location.pathname + window.location.search)
          window.location.href = `/login?redirect=${target}`
        }
        return Promise.reject(new Error(message || '登录已过期'))
      }
      if (!res.config?.silent) {
        ElMessage.error(message || '请求失败')
      }
      return Promise.reject(new Error(message))
    }
    return data
  },
  (err) => {
    const isSilent = !!err?.config?.silent
    if (err.response) {
      const { status } = err.response
      switch (status) {
        case 401: {
          const hadToken = !!localStorage.getItem('token')
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          if (hadToken && !isSilent) {
            ElMessage.error('登录已过期，请重新登录')
          }
          if (window.location.pathname.startsWith('/admin')) {
            const target = encodeURIComponent(window.location.pathname + window.location.search)
            window.location.href = `/login?redirect=${target}`
          }
          break
        }
        case 403:
          if (!isSilent) ElMessage.error('没有权限访问')
          break
        case 404:
          if (!isSilent) ElMessage.error('请求的资源不存在')
          break
        case 500:
          if (!isSilent) ElMessage.error('服务器内部错误')
          break
        default:
          if (!isSilent) ElMessage.error(`请求失败：${status}`)
      }
    } else if (!isSilent) {
      ElMessage.error('网络连接失败，请检查网络')
    }
    return Promise.reject(err)
  },
)

export default request
