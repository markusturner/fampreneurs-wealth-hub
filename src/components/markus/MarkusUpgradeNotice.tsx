import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function MarkusUpgradeNotice() {
  return <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15"><Lock className="h-5 w-5 text-secondary" /></div>
    <h1 className="font-montserrat text-2xl font-bold text-foreground">This is part of Pro</h1>
    <p className="text-sm text-muted-foreground">Your Plus plan includes Markus AI by text, your net worth dashboard, the exposure check, your document vault and the members community. Pro adds voice calls, Books, Family Estate, advisors, and your family tree and calendar.</p>
    <Button asChild className="rounded-full"><a href="mailto:info@fampreneurs.com?subject=Upgrade%20to%20Markus%20AI%20Pro">Ask to upgrade to Pro</a></Button>
  </div>
}
