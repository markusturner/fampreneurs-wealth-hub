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
    <li className={cn('surface-card flex items-center gap-3 rounded-lg border bg-card px-4 py-3', checked ? 'border-success/30' : 'border-border')}>
      <Button variant="ghost" size="icon" disabled={disabled} onClick={onToggle}
        aria-label={checked ? `Mark "${title}" not done` : `Mark "${title}" done`}
        aria-pressed={checked} className="h-7 w-7 shrink-0 rounded-full">
        {checked ? <CheckCircle2 className="h-6 w-6 text-success" /> : <Circle className="h-6 w-6 text-muted-foreground" />}
      </Button>
      <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4"><div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">{label}</div>
        <h3 className={cn('text-sm font-semibold leading-snug', checked && 'text-muted-foreground line-through')}>{title}</h3>
        <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{detail}</p>
        </div><div className="mt-2 shrink-0 sm:mt-0">{action}</div>
      </div>
    </li>
  )
}