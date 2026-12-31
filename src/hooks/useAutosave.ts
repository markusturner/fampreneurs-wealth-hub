import { useEffect, useRef, useState } from 'react'
import { createAutosaver, type SaveState } from '@/lib/autosave'

/** Autosaves typing, and saves right away when the page is hidden or closed. */
export function useAutosave<T>(save: (value: T) => Promise<void>) {
  const [state, setState] = useState<SaveState>('idle')
  const latestSave = useRef(save)
  latestSave.current = save
  const [saver] = useState(() => createAutosaver<T>(value => latestSave.current(value), setState))

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') void saver.flush() }
    const onLeave = (event: BeforeUnloadEvent) => {
      if (!saver.hasUnsaved()) return
      void saver.flush()
      event.preventDefault()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('beforeunload', onLeave)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('beforeunload', onLeave)
      void saver.flush()
    }
  }, [saver])

  return { saver, state }
}
