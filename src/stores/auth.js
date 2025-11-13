// stores/auth.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))

  // 清除认证信息的方法
  const clear = () => {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    console.log('认证信息已清除') // 添加日志
  }

  // 设置认证信息的方法
  const setAuth = (newToken, userData) => {
    token.value = newToken
    user.value = userData
    localStorage.setItem('token', newToken)
    localStorage.setItem('user', JSON.stringify(userData))
  }

  const setToken = (newToken) => {
  token.value = newToken
  localStorage.setItem('token', newToken)
}

  const isAuthenticated = computed(() => !!token.value)

  return {
    token,
    user,
    clear,
    setAuth,
    setToken,
    isAuthenticated
  }
})