import { useState } from 'react'
import { Download, Loader2, Maximize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

type CommunityPhotoProps = {
  src: string
  alt?: string
  label?: string
  className?: string
  imageClassName?: string
}

function downloadName(blob: Blob) {
  const extension = blob.type === 'image/png' ? 'png'
    : blob.type === 'image/gif' ? 'gif'
      : blob.type === 'image/webp' ? 'webp'
        : 'jpg'
  return `community-photo.${extension}`
}

export function CommunityPhoto({
  src,
  alt = 'Shared photo',
  label = 'Enlarge shared photo',
  className,
  imageClassName,
}: CommunityPhotoProps) {
  const [open, setOpen] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const { toast } = useToast()

  const downloadPhoto = async () => {
    setDownloading(true)
    try {
      const response = await fetch(src)
      if (!response.ok) throw new Error('Photo download failed')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = downloadName(blob)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      toast({
        title: 'Could not download photo',
        description: 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'group relative block w-fit max-w-full cursor-zoom-in overflow-hidden rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          className,
        )}
        aria-label={label}
        title="Click to enlarge"
      >
        <img src={src} alt={alt} className={cn('block', imageClassName)} />
        <span
          aria-hidden="true"
          className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-background/90 text-foreground opacity-80 shadow-sm transition-opacity group-hover:opacity-100"
        >
          <Maximize2 className="h-4 w-4" />
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex h-[100dvh] w-screen max-w-none flex-col gap-3 overflow-hidden border-0 bg-background p-3 sm:h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:max-w-6xl sm:rounded-xl sm:p-5">
          <DialogHeader className="shrink-0 flex-row items-center justify-between gap-3 space-y-0 pr-10 text-left">
            <div>
              <DialogTitle className="text-base">Shared photo</DialogTitle>
              <DialogDescription className="sr-only">Enlarged community photo</DialogDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => void downloadPhoto()}
              disabled={downloading}
            >
              {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Download
            </Button>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-lg bg-muted">
            <img src={src} alt={alt} className="max-h-full max-w-full object-contain" />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
