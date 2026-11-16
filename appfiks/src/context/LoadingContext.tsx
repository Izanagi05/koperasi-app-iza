import React, { createContext, useContext, useState, useRef, useCallback } from 'react'
import {
  GlobalLoadingScreen,
  type ActionLoadingState,
  type ToastState,
} from '@/components/ui/GlobalLoadingScreen'

export interface WithActionLoadingOptions {
  title?: string
  description?: string
  icon?: ActionLoadingState['icon']
  successMessage?: string
  minDuration?: number
}

export interface LoadingContextType {
  isLoading: boolean
  loadingState: ActionLoadingState | null
  showActionLoading: (title?: string, description?: string, icon?: ActionLoadingState['icon']) => void
  hideActionLoading: () => void
  withActionLoading: <T>(
    fn: () => Promise<T> | T,
    options?: WithActionLoadingOptions
  ) => Promise<T>
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void
  toasts: ToastState[]
  removeToast: (id: string) => void
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined)

export const LoadingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false)
  const [loadingState, setLoadingState] = useState<ActionLoadingState | null>(null)
  const [toasts, setToasts] = useState<ToastState[]>([])

  const loadingCountRef = useRef(0)

  const showActionLoading = useCallback(
    (
      title = 'Memproses Data...',
      description = 'Mohon tunggu sebentar, sistem sedang memproses dan menyinkronkan data koperasi...',
      icon: ActionLoadingState['icon'] = 'save'
    ) => {
      loadingCountRef.current += 1
      setLoadingState({ title, description, icon })
      setIsLoading(true)
    },
    []
  )

  const hideActionLoading = useCallback(() => {
    loadingCountRef.current = Math.max(0, loadingCountRef.current - 1)
    if (loadingCountRef.current === 0) {
      setIsLoading(false)
      setLoadingState(null)
    }
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev.slice(-3), { id, message, type }])
      setTimeout(() => {
        removeToast(id)
      }, 4000)
    },
    [removeToast]
  )

  const withActionLoading = useCallback(
    async <T,>(
      fn: () => Promise<T> | T,
      options?: WithActionLoadingOptions
    ): Promise<T> => {
      const minDuration = options?.minDuration ?? 450
      const startTime = Date.now()
      showActionLoading(options?.title, options?.description, options?.icon)
      try {
        const result = await fn()
        const elapsed = Date.now() - startTime
        if (elapsed < minDuration) {
          await new Promise((resolve) => setTimeout(resolve, minDuration - elapsed))
        }
        if (options?.successMessage) {
          showToast(options.successMessage, 'success')
        }
        return result
      } catch (err: any) {
        const elapsed = Date.now() - startTime
        if (elapsed < minDuration) {
          await new Promise((resolve) => setTimeout(resolve, minDuration - elapsed))
        }
        const errMsg = err?.message || (typeof err === 'string' ? err : 'Terjadi kendala saat memproses tindakan')
        showToast(errMsg, 'error')
        throw err
      } finally {
        hideActionLoading()
      }
    },
    [showActionLoading, hideActionLoading, showToast]
  )

  const forceDismiss = useCallback(() => {
    loadingCountRef.current = 0
    setIsLoading(false)
    setLoadingState(null)
  }, [])

  return (
    <LoadingContext.Provider
      value={{
        isLoading,
        loadingState,
        showActionLoading,
        hideActionLoading,
        withActionLoading,
        showToast,
        toasts,
        removeToast,
      }}
    >
      {children}
      <GlobalLoadingScreen
        isLoading={isLoading}
        loadingState={loadingState}
        onDismiss={forceDismiss}
        toasts={toasts}
        onRemoveToast={removeToast}
      />
    </LoadingContext.Provider>
  )
}

export const useLoading = (): LoadingContextType => {
  const context = useContext(LoadingContext)
  if (!context) {
    throw new Error('useLoading must be used within a LoadingProvider')
  }
  return context
}
