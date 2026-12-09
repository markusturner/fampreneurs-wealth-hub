import { useNavigate } from 'react-router-dom'
import { ArrowRight, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useNotifications } from '@/hooks/useNotifications'

export function SoftwareUpdateBanner() {
  const { notifications, markAsRead } = useNotifications()
  const navigate = useNavigate()
  const update = notifications.find(item => item.notification_type === 'software_update' && !item.is_read)
  if (!update) return null

  const open = async () => {
    await markAsRead(update.id)
    navigate(update.link || '/dashboard')
  }

  return (
    <aside aria-label="TruHeirs software update" className="fixed inset-x-3 top-20 z-[70] mx-auto max-w-xl rounded-2xl border border-secondary/40 bg-card/95 p-4 text-card-foreground shadow-xl backdrop-blur-xl md:left-auto md:right-5 md:top-5 md:mx-0 md:max-w-md">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 rounded-full bg-secondary/15 p-2 text-secondary"><Sparkles className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">{update.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{update.message}</p>
          <Button variant="link" onClick={open} className="mt-2 h-auto p-0 text-foreground">See what changed <ArrowRight className="h-4 w-4" /></Button>
        </div>
        <Button variant="ghost" size="icon" aria-label="Dismiss update" onClick={() => void markAsRead(update.id)} className="h-8 w-8 shrink-0"><X className="h-4 w-4" /></Button>
      </div>
    </aside>
  )
}
