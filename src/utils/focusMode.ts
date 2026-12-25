import { ref } from 'vue'

const STORAGE_KEY_FOCUS_MODE = 'blog_focus_reading_mode'

function readInitialFocusMode(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_FOCUS_MODE)
    if (saved === '1') return true
    if (saved === '0') return false
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }
  } catch {
    // ignore
  }
  return false
}

/**
 * 专注阅读 / 省电降噪模式：开启后自动暂停背景水景画布动画并弱化干扰元素
 */
export const isFocusMode = ref<boolean>(readInitialFocusMode())

export function setFocusMode(enabled: boolean) {
  isFocusMode.value = enabled
  try {
    localStorage.setItem(STORAGE_KEY_FOCUS_MODE, enabled ? '1' : '0')
  } catch {
    // ignore
  }
}

export function toggleFocusMode() {
  setFocusMode(!isFocusMode.value)
}
