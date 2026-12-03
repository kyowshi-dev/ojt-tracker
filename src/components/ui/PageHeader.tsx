import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: ReactNode
  action?: ReactNode
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-7">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle ? (
          <p className="mt-1.5 text-sm text-subtle sm:text-[0.95rem]">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action}
    </header>
  )
}
