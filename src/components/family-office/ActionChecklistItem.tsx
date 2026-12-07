import type { ReactNode } from 'react'
import { CheckCircle2, Circle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ActionChecklistItemProps = {
  title: string
  detail: string
  checked: boolean
  onToggle: () => void
  disabled?: boolean
  label: ReactNode
  action: ReactNode
}

export function ActionChecklistItem({ title, detail, checked, onToggle, disabled, label, action }: ActionChecklistItemProps) {
  return (
    <li className={cn('surface-card flex items-start gap-3 sm:gap-4 rounded-lg border bg-card p-4 sm:p-5', checked ? 'border-success/30' : 'border-border')}>
      <Button variant="ghost" size="icon" disabled={disabled} onClick={onToggle}
        aria-label={checked ? `Mark "${title}" not done` : `Mark "${title}" done`}
        aria-pressed={checked} className="mt-0.5 h-7 w-7 shrink-0 rounded-full">
        {checked ? <CheckCircle2 className="h-6 w-6 text-success" /> : <Circle className="h-6 w-6 text-muted-foreground" />}
      </Button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">{label}</div>
        <h3 className={cn('mt-1 text-base font-semibold leading-snug', checked && 'text-muted-foreground line-through')}>{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{detail}</p>
        <div className="mt-3">{action}</div>
      </div>
    </li>
  )
}