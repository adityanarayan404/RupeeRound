import { Maximize, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { storage } from '@/lib/storage'

/** Set once the user closes the hint, so it never comes back on this browser. */
const DISMISSED_KEY = 'rr.fullscreenHintDismissed'

/**
 * Wide enough for the hint to sit beside the phone frame. PhoneFrame always
 * fills the window height, so full screen always makes the phone bigger.
 */
const WIDE_DESKTOP = '(min-width: 1024px)'

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const list = window.matchMedia(query)
    const update = () => setMatches(list.matches)
    update()
    list.addEventListener('change', update)
    return () => list.removeEventListener('change', update)
  }, [query])
  return matches
}

function useIsFullscreen(): boolean {
  const [isFullscreen, setIsFullscreen] = useState(() => document.fullscreenElement !== null)
  useEffect(() => {
    const update = () => setIsFullscreen(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  return isFullscreen
}

/**
 * Desktop-only pill beside the phone frame that offers full screen, which hides
 * the browser's tabs and address bar so the phone can grow taller.
 */
export default function FullscreenHint() {
  const wide = useMediaQuery(WIDE_DESKTOP)
  const isFullscreen = useIsFullscreen()
  const [dismissed, setDismissed] = useState(() => storage.get(DISMISSED_KEY) === '1')

  if (!document.fullscreenEnabled || !wide || isFullscreen || dismissed) return null

  const enterFullscreen = () => {
    document.documentElement.requestFullscreen().catch(() => {
      // The browser refused (e.g. a permissions policy); leave the hint visible.
    })
  }

  const dismiss = () => {
    storage.set(DISMISSED_KEY, '1')
    setDismissed(true)
  }

  return (
    <div className="absolute top-6 right-6 z-10 flex animate-fade-in items-center gap-1 rounded-full border border-line bg-card py-1.5 pr-1.5 pl-1 text-ink shadow-lg">
      <button
        type="button"
        onClick={enterFullscreen}
        className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-3 text-left transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary"
      >
        <Maximize className="size-4 shrink-0" strokeWidth={2} aria-hidden />
        <span className="leading-tight">
          <span className="block text-sm font-semibold">View full screen</span>
          <span className="block text-xs text-muted">Larger phone · Esc to exit</span>
        </span>
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Don't show the full screen hint again"
        className="grid size-7 place-items-center rounded-full text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
      >
        <X className="size-4" strokeWidth={2} aria-hidden />
      </button>
    </div>
  )
}
