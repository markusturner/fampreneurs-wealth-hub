export type SaveState = 'idle' | 'saving' | 'saved' | 'error'

/**
 * Waits for typing to pause, then saves the newest value. Saves never overlap, and a
 * failed value stays waiting so it can be tried again.
 */
export function createAutosaver<T>(save: (value: T) => Promise<void>, onState: (state: SaveState) => void = () => {}, delay = 800) {
  let waiting: { value: T } | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let running: Promise<boolean> | null = null

  const drain = async () => {
    while (waiting) {
      const job = waiting
      waiting = null
      onState('saving')
      try {
        await save(job.value)
      } catch (error) {
        console.error('Could not save', error)
        waiting ??= job
        onState('error')
        return false
      }
    }
    onState('saved')
    return true
  }

  /** Saves right away. Resolves to false when the value could not be saved. */
  const flush = async (): Promise<boolean> => {
    clearTimeout(timer)
    if (running) {
      const ok = await running
      return ok && waiting ? flush() : ok
    }
    if (!waiting) return true
    running = drain().finally(() => { running = null })
    return running
  }

  return {
    schedule(value: T) {
      waiting = { value }
      onState('saving')
      clearTimeout(timer)
      timer = setTimeout(() => { void flush() }, delay)
    },
    flush,
    /** Forgets a value that has not been saved yet, for when something newer replaced it. */
    discard() {
      clearTimeout(timer)
      waiting = null
      onState('idle')
    },
    hasUnsaved: () => waiting !== null || running !== null,
  }
}
