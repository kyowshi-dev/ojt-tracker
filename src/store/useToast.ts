import { create } from 'zustand'

export type ToastTone = 'success' | 'error'

interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

interface ToastState {
  toast: ToastItem | null
  show: (message: string, tone?: ToastTone) => void
  dismiss: () => void
}

let timeout: ReturnType<typeof setTimeout> | undefined

export const useToast = create<ToastState>()((set) => ({
  toast: null,
  show: (message, tone = 'success') => {
    if (timeout) clearTimeout(timeout)
    const id = Date.now()
    set({ toast: { id, message, tone } })
    timeout = setTimeout(() => {
      set((state) => (state.toast?.id === id ? { toast: null } : state))
    }, 4000)
  },
  dismiss: () => {
    if (timeout) clearTimeout(timeout)
    set({ toast: null })
  },
}))
