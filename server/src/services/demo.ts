// The shared demo account (98765 43210, PIN 1234). It is reset to the same fresh
// state on every demo login (and by `pnpm seed`), so each visitor starts with
// payments made today and a wallet that is ready to invest.
import { calculateRoundUp, DEMO_PHONE, DEMO_PIN, seededRandom, unitsFor, type MerchantCategory } from '@rupeeround/shared'
import { Types } from 'mongoose'
import type { FundDocument } from '../models/Fund.ts'
import { Goal } from '../models/Goal.ts'
import { Investment } from '../models/Investment.ts'
import { Otp } from '../models/Otp.ts'
import { TopUp } from '../models/TopUp.ts'
import { Transaction } from '../models/Transaction.ts'
import { User } from '../models/User.ts'
import { Wallet } from '../models/Wallet.ts'
import { toIsoDate } from '../utils/http.ts'
import { hashSecret } from './auth.ts'
import { listFunds } from './funds.ts'

const DEMO_NAME = 'Aditya'
const DEMO_MULTIPLE = 10
/**
 * Wallet balance to end on (rounded down to a ₹10 top-up): above the ₹100 Small Cap
 * minimum, so a visitor can invest straight away, and below the ₹500 Mid Cap minimum,
 * so carry-forward and top-up are visible too.
 */
const TARGET_BALANCE_PAISE = 180_00

/** Today's payments, made in the last hour so they count as "today" for the visitor. */
const TODAY_PAYMENTS: { merchant: string; category: MerchantCategory; rupees: number; minutesAgo: number }[] = [
  { merchant: 'Chai Stall', category: 'food', rupees: 34, minutesAgo: 6 },
  { merchant: 'College Canteen', category: 'food', rupees: 72, minutesAgo: 24 },
  { merchant: 'Metro Recharge', category: 'transport', rupees: 146, minutesAgo: 51 },
]

const MERCHANTS: { name: string; category: MerchantCategory; min: number; max: number }[] = [
  { name: 'College Canteen', category: 'food', min: 25, max: 120 },
  { name: 'Chai Stall', category: 'food', min: 12, max: 45 },
  { name: 'Campus Café', category: 'food', min: 80, max: 260 },
  { name: 'Corner Grocery', category: 'grocery', min: 60, max: 540 },
  { name: 'Supermarket', category: 'grocery', min: 180, max: 1100 },
  { name: 'Metro Recharge', category: 'transport', min: 100, max: 300 },
  { name: 'Auto Ride', category: 'transport', min: 30, max: 140 },
  { name: 'City Pharmacy', category: 'health', min: 40, max: 380 },
  { name: 'Fashion Store', category: 'shopping', min: 299, max: 1499 },
  { name: 'Bookstore', category: 'shopping', min: 90, max: 650 },
]

function daysAgo(days: number, hour: number, minute = 0): Date {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(hour, minute, 0, 0)
  return date
}

function navOn(fund: FundDocument, date: Date): number {
  const iso = toIsoDate(date)
  let nav = fund.latestNav
  for (const point of fund.navHistory) {
    if (point.date > iso) break
    nav = point.nav
  }
  return nav
}

export type DemoSummary = { payments: number; balancePaise: number; investedPaise: number; roundUpsPaise: number }

async function rebuildDemoAccount(): Promise<DemoSummary> {
  // Database writes run in parallel batches: this happens during a visitor's login.
  const [funds, existing] = await Promise.all([listFunds(), User.findOne({ phone: DEMO_PHONE })])
  const large = funds.find((fund) => fund.category === 'large')
  const mid = funds.find((fund) => fund.category === 'mid')
  const small = funds.find((fund) => fund.category === 'small')
  if (!large || !mid || !small) throw new Error('Demo reset needs the Large, Mid and Small Cap funds')

  const createdAt = daysAgo(46, 10)
  // Keep the same user id, so a visitor who is already logged in keeps a valid session.
  const userId = existing?._id ?? new Types.ObjectId()
  const user = userId

  const profile = {
    name: DEMO_NAME,
    defaultMultiple: DEMO_MULTIPLE,
    selectedFund: small._id,
    riskProfile: null,
    failedPinAttempts: 0,
    lockedUntil: null,
  }
  await Promise.all([
    Transaction.deleteMany({ user }),
    Investment.deleteMany({ user }),
    TopUp.deleteMany({ user }),
    Goal.deleteMany({ user }),
    Wallet.deleteMany({ user }),
    Otp.deleteMany({ phone: DEMO_PHONE }),
    existing
      ? User.collection.updateOne({ _id: userId }, { $set: profile })
      : hashSecret(DEMO_PIN).then((pinHash) =>
          User.collection.insertOne({ _id: userId, phone: DEMO_PHONE, pinHash, ...profile, createdAt, updatedAt: createdAt }),
        ),
  ])

  // ~45 days of everyday payments before today, then today's fixed payments.
  const random = seededRandom(42)
  const transactions: Record<string, unknown>[] = []
  let roundUpsPaise = 0
  const addPayment = (merchant: string, category: MerchantCategory, amountPaise: number, at: Date) => {
    const roundUp = calculateRoundUp(amountPaise, DEMO_MULTIPLE)
    roundUpsPaise += roundUp.roundUpPaise
    transactions.push({
      _id: new Types.ObjectId(),
      user: userId,
      merchant,
      category,
      multiple: DEMO_MULTIPLE,
      ...roundUp,
      createdAt: at,
      updatedAt: at,
    })
  }
  for (let day = 45; day >= 1; day--) {
    const count = 1 + Math.floor(random() * 4)
    for (let i = 0; i < count; i++) {
      const merchant = MERCHANTS[Math.floor(random() * MERCHANTS.length)]!
      const rupees = merchant.min + Math.floor(random() * (merchant.max - merchant.min))
      const amountPaise = rupees * 100 + (random() < 0.2 ? 50 : 0)
      addPayment(merchant.name, merchant.category, amountPaise, daysAgo(day, 8 + Math.floor(random() * 13), Math.floor(random() * 60)))
    }
  }
  for (const payment of TODAY_PAYMENTS) {
    addPayment(payment.merchant, payment.category, payment.rupees * 100, new Date(Date.now() - payment.minutesAgo * 60_000))
  }
  // Two past investments that cleared their minimums.
  const pastInvestments = [
    { fund: large, amountPaise: 100_00, at: daysAgo(20, 19) },
    { fund: mid, amountPaise: 500_00, at: daysAgo(9, 20) },
  ]
  const investedPaise = pastInvestments.reduce((sum, item) => sum + item.amountPaise, 0)

  // One top-up, sized so the wallet ends near TARGET_BALANCE_PAISE.
  const topUpPaise = Math.max(0, Math.floor((TARGET_BALANCE_PAISE + investedPaise - roundUpsPaise) / 1000) * 1000)
  const topUpAt = daysAgo(24, 18)
  const balancePaise = roundUpsPaise + topUpPaise - investedPaise
  const inDays = (days: number) => new Date(`${toIsoDate(new Date(Date.now() + days * 86_400_000))}T00:00:00Z`)

  await Promise.all([
    Transaction.collection.insertMany(transactions),
    Investment.collection.insertMany(
      pastInvestments.map(({ fund, amountPaise, at }) => {
        const nav = navOn(fund, at)
        return {
          _id: new Types.ObjectId(),
          user: userId,
          fund: fund._id,
          amountPaise,
          nav,
          units: unitsFor(amountPaise, nav),
          createdAt: at,
          updatedAt: at,
        }
      }),
    ),
    topUpPaise > 0
      ? TopUp.collection.insertOne({ user: userId, amountPaise: topUpPaise, createdAt: topUpAt, updatedAt: topUpAt })
      : null,
    Wallet.collection.insertOne({
      user: userId,
      balancePaise,
      totalRoundUpsPaise: roundUpsPaise,
      totalInvestedPaise: investedPaise,
      totalTopUpsPaise: topUpPaise,
      createdAt,
      updatedAt: new Date(),
    }),
    Goal.collection.insertMany([
      { user: userId, title: 'First ₹1,000 saved', emoji: '🌱', targetPaise: 1_000_00, deadline: null, createdAt, updatedAt: createdAt },
      { user: userId, title: 'New headphones', emoji: '🎧', targetPaise: 2_500_00, deadline: inDays(60), createdAt, updatedAt: createdAt },
      { user: userId, title: 'Goa trip', emoji: '🏖️', targetPaise: 10_000_00, deadline: inDays(180), createdAt, updatedAt: createdAt },
    ]),
  ])

  return { payments: transactions.length, balancePaise, investedPaise, roundUpsPaise }
}

let resetInFlight: Promise<DemoSummary> | null = null

/** Resets the demo account. Logins that arrive during a reset share it instead of starting another. */
export function resetDemoAccount(): Promise<DemoSummary> {
  resetInFlight ??= rebuildDemoAccount().finally(() => {
    resetInFlight = null
  })
  return resetInFlight
}
