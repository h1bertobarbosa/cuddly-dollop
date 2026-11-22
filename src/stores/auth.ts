import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  configureHttp,
  getCurrentUser,
  login as loginRequest,
  type CurrentUser,
  type LoginInput,
} from '@/services/api'

const TOKEN_KEY = 'ev.auth.token'
const EXPIRY_KEY = 'ev.auth.expiresAt'
let redirectToLogin: (() => void | Promise<void>) | undefined

export function setAuthRedirect(redirect: () => void | Promise<void>) {
  redirectToLogin = redirect
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<CurrentUser | null>(null)
  const loading = ref(false)
  let restoration: Promise<boolean> | undefined

  const storedToken = () => localStorage.getItem(TOKEN_KEY)
  const storedExpiry = () => Number(localStorage.getItem(EXPIRY_KEY) ?? 0)
  const isAuthenticated = computed(() =>
    Boolean(user.value && storedToken() && storedExpiry() > Date.now()),
  )

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EXPIRY_KEY)
    user.value = null
  }

  configureHttp({
    getToken: storedToken,
    onUnauthorized: async () => {
      logout()
      await redirectToLogin?.()
    },
  })

  async function login(credentials: LoginInput) {
    if (loading.value) return
    loading.value = true
    try {
      const result = await loginRequest(credentials)
      localStorage.setItem(TOKEN_KEY, result.accessToken)
      localStorage.setItem(EXPIRY_KEY, String(Date.now() + result.expiresIn * 1000))
      user.value = await getCurrentUser()
    } catch (error) {
      logout()
      throw error
    } finally {
      loading.value = false
    }
  }

  async function performRestore() {
    if (!storedToken() || storedExpiry() <= Date.now()) {
      logout()
      return false
    }
    loading.value = true
    try {
      user.value = await getCurrentUser()
      return true
    } catch {
      logout()
      return false
    } finally {
      loading.value = false
    }
  }

  function restore() {
    if (restoration) return restoration
    restoration =
      user.value && storedToken() && storedExpiry() > Date.now()
        ? Promise.resolve(true)
        : performRestore()
    return restoration
  }

  const ensureRestored = restore

  return { user, loading, isAuthenticated, login, restore, ensureRestored, logout }
})
