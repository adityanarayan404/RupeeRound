import { BatteryFull, Signal, Wifi } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { OverlayContext } from '@/context/OverlayContext'
import FullscreenHint from '@/components/FullscreenHint'
import ProjectPanel from '@/components/ProjectPanel'

/** iOS-style status bar around the Dynamic Island, shown only inside the desktop frame. */
function StatusBar() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const time = now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: false })

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 z-[80] hidden h-[54px] items-center justify-between px-9 pt-1 text-[14px] font-semibold text-ink md:flex"
    >
      <span className="w-16 tabular-nums">{time}</span>
      <div className="flex w-16 items-center justify-end gap-1.5">
        <Signal className="size-4" strokeWidth={2.5} />
        <Wifi className="size-4" strokeWidth={2.5} />
        <BatteryFull className="size-5" strokeWidth={2} />
      </div>
    </div>
  )
}

/**
 * Layout size of the desktop frame. 300×649 keeps the 414:896 phone shape and
 * gives the large, zoomed-in look; the frame is then scaled to fill the window.
 */
const FRAME_WIDTH = 300
const FRAME_HEIGHT = 649
/** Space kept around the frame (the md:p-6 padding on both sides). */
const FRAME_MARGIN = 48
/** Same as Tailwind's md breakpoint, where the desktop frame appears. */
const DESKTOP_QUERY = '(min-width: 48rem)'

/** Narrowest free space beside the phone that still fits the project panel. */
const PANEL_MIN_SPACE = 400

type FrameLayout = {
  /** How much the frame is scaled, or null on a phone (no frame). */
  scale: number | null
  /** Free width on each side of the scaled phone, in px. */
  sideSpace: number
  viewportHeight: number
}

/**
 * How much to scale the desktop frame so it fills the window height.
 * The app is always laid out at 300×649 and then scaled as a whole, so the window
 * size changes how big the phone looks, never how its content wraps.
 */
function useFrameLayout(): FrameLayout {
  const read = (): FrameLayout => {
    const viewportHeight = window.innerHeight
    if (!window.matchMedia(DESKTOP_QUERY).matches) return { scale: null, sideSpace: 0, viewportHeight }
    const fitHeight = (viewportHeight - FRAME_MARGIN) / FRAME_HEIGHT
    const fitWidth = (window.innerWidth - FRAME_MARGIN) / FRAME_WIDTH
    const scale = Math.max(0.1, Math.min(fitHeight, fitWidth))
    return { scale, sideSpace: (window.innerWidth - FRAME_WIDTH * scale) / 2, viewportHeight }
  }
  const [layout, setLayout] = useState(read)
  useEffect(() => {
    const update = () => setLayout(read())
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return layout
}

/**
 * Full screen on a phone. On a laptop or projector the app sits inside a
 * phone frame laid out at 300×649 and scaled as one piece to fit the window,
 * so the layout never changes.
 */
export default function PhoneFrame({ children }: { children: ReactNode }) {
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null)
  const { scale, sideSpace, viewportHeight } = useFrameLayout()

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center bg-backdrop md:bg-[radial-gradient(ellipse_at_top,#1a1411_0%,#000_60%)] md:p-6">
      <FullscreenHint />
      {scale !== null && sideSpace >= PANEL_MIN_SPACE && (
        // Centred in the free space to the left of the phone.
        <div className="absolute inset-y-0 left-0 flex items-center justify-center" style={{ width: sideSpace }}>
          <ProjectPanel maxScale={scale} width={sideSpace - FRAME_MARGIN} height={viewportHeight - FRAME_MARGIN} />
        </div>
      )}
      {/* Takes the scaled size in the page, so the scaled phone stays centred. */}
      <div
        className="relative h-dvh w-full md:h-auto md:w-auto md:shrink-0"
        style={scale === null ? undefined : { width: FRAME_WIDTH * scale, height: FRAME_HEIGHT * scale }}
      >
        <div
          className="phone relative h-dvh w-full overflow-hidden bg-bg md:absolute md:top-0 md:left-0 md:h-[649px] md:w-[300px] md:origin-top-left md:rounded-[60px] md:border-[11px] md:border-frame md:shadow-[0_0_0_1.5px_#4a4846,0_50px_100px_-20px_rgba(0,0,0,0.8)]"
          style={scale === null || scale === 1 ? undefined : { transform: `scale(${scale})` }}
        >
          {/* Dynamic Island */}
          <div
            aria-hidden
            className="absolute top-[11px] left-1/2 z-[90] hidden h-[34px] w-[122px] -translate-x-1/2 rounded-full bg-black md:block"
          />
          <StatusBar />
          <OverlayContext.Provider value={overlay}>
            <div className="relative h-full">{children}</div>
          </OverlayContext.Provider>
          <div ref={setOverlay} className="pointer-events-none absolute inset-0 z-50" />
          {/* Home indicator */}
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-2 left-1/2 z-[90] hidden h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-ink/80 md:block"
          />
        </div>
      </div>
    </div>
  )
}
