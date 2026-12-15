import {
  ArrowUpRight,
  Bot,
  ChevronRight,
  History,
  LineChart,
  Receipt,
  ScanLine,
  Sparkles,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { useLocation, useNavigate } from 'react-router'
import Button from '@/components/Button'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/cn'
import { useDemoLogin } from '@/lib/useDemoLogin'

const REPO_URL = 'https://github.com/adityanarayan404/RupeeRound'

const FEATURES: { path: string; icon: LucideIcon; title: string; body: string }[] = [
  { path: '/pay', icon: ScanLine, title: 'Scan & pay', body: 'Scan a UPI QR and see the round-up' },
  { path: '/funds', icon: Wallet, title: 'Invest or carry forward', body: 'Live NAVs, fund minimums and top-ups' },
  { path: '/portfolio', icon: LineChart, title: 'Portfolio', body: "Units and returns at today's NAV" },
  { path: '/advisor', icon: Bot, title: 'AI advisor', body: 'Mutual-fund-only chat with live fund data' },
  { path: '/backtest', icon: History, title: 'What if?', body: 'Replay a year of spending at real past prices' },
  { path: '/transactions', icon: Receipt, title: 'Transactions', body: 'Every payment and its round-up' },
]

const STACK = ['React', 'TypeScript', 'Node.js', 'Express', 'MongoDB', 'Groq LLM', 'PWA']

/** Layout width of the panel before it is scaled. */
const PANEL_WIDTH = 360

/**
 * Desktop-only card beside the phone frame that tells a visitor (often a
 * recruiter) what the project is and lets them jump to each feature.
 * Like the phone, it is laid out at a fixed size and scaled as a whole: as big
 * as the phone's scale, but never larger than the free space it sits in.
 */
export default function ProjectPanel({ maxScale, width, height }: { maxScale: number; width: number; height: number }) {
  const ref = useRef<HTMLElement>(null)
  const [naturalHeight, setNaturalHeight] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    // offsetHeight ignores the transform, so this is the unscaled height.
    const observer = new ResizeObserver(() => setNaturalHeight(element.offsetHeight))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const scale = Math.min(maxScale, width / PANEL_WIDTH, naturalHeight > 0 ? height / naturalHeight : 1)

  return (
    <div style={{ width: PANEL_WIDTH * scale, height: naturalHeight * scale }} className="relative">
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ width: PANEL_WIDTH, transform: `scale(${scale})`, visibility: naturalHeight > 0 ? 'visible' : 'hidden' }}
      >
        <PanelCard panelRef={ref} />
      </div>
    </div>
  )
}

function PanelCard({ panelRef }: { panelRef: RefObject<HTMLElement | null> }) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const demo = useDemoLogin()
  const authed = status === 'authed'

  const open = (path: string) => {
    if (authed) navigate(path)
    else void demo.start(path)
  }

  return (
    <aside
      ref={panelRef}
      className="w-full animate-fade-in rounded-[28px] border border-line bg-card p-6 text-ink shadow-2xl shadow-black/40"
    >
      <p className="eyebrow text-muted">Portfolio project</p>
      <h2 className="font-display mt-1 text-[34px] leading-none">RupeeRound</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Rounds up everyday UPI payments and invests the spare change in index funds. Payments and investments are
        simulated; fund prices are real.
      </p>

      {!authed && (
        <>
          <Button
            fullWidth
            className="mt-4"
            loading={demo.busy}
            onClick={() => void demo.start()}
            icon={<Sparkles className="size-4" />}
          >
            Try the demo account
          </Button>
          {demo.error && <p className="mt-2 text-xs text-loss">{demo.error}</p>}
        </>
      )}

      <p className="eyebrow mt-6 text-muted">Explore the features</p>
      <ul className="mt-2 -mx-2">
        {FEATURES.map(({ path, icon: Icon, title, body }) => {
          const active = authed && pathname === path
          return (
            <li key={path}>
              <button
                type="button"
                onClick={() => open(path)}
                disabled={demo.busy}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60',
                  active && 'bg-subtle',
                )}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-bg">
                  <Icon className="size-4" strokeWidth={2} aria-hidden />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block truncate text-xs text-muted">{body}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>

      <p className="eyebrow mt-5 text-muted">Built with</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {STACK.map((item) => (
          <li key={item} className="rounded-full border border-line px-2.5 py-1 text-xs font-medium">
            {item}
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
        <span>Built by Aditya Narayan</span>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-ink underline-offset-2 hover:underline"
        >
          Code on GitHub <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      </div>
    </aside>
  )
}
