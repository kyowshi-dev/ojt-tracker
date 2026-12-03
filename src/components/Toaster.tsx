import { CircleAlert, CheckCircle2, X } from 'lucide-react'
import { useToast } from '../store/useToast'
import { cn } from '../lib/cn'

export function Toaster() {
  const toast = useToast((state) => state.toast)
  const dismiss = useToast((state) => state.dismiss)

  if (!toast) return null

  const isError = toast.tone === 'error'

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        key={toast.id}
        className={cn(
          'toast-enter pointer-events-auto flex w-full max-w-md items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium shadow-card-lg sm:rounded-full',
          isError ? 'bg-danger text-on-danger' : 'bg-fg text-canvas',
        )}
      >
        {isError ? (
          <CircleAlert aria-hidden="true" className="size-4.5 shrink-0" />
        ) : (
          <CheckCircle2 aria-hidden="true" className="size-4.5 shrink-0" />
        )}
        <p className="min-w-0 flex-1">{toast.message}</p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss notification"
          className="-mr-1 grid size-11 cursor-pointer place-items-center rounded-full opacity-80 transition-opacity hover:opacity-100"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  )
}
