// Creates (or resets) the demo account with a month of realistic activity.
// The API also resets it on every demo login (see services/demo.ts).
//   pnpm seed   →   log in with 98765 43210 and PIN 1234
import { DEMO_PHONE, DEMO_PIN } from '@rupeeround/shared'
import { connectDb, disconnectDb } from '../db.ts'
import { resetDemoAccount } from '../services/demo.ts'
import { ensureFunds, refreshStaleFunds } from '../services/funds.ts'

async function main(): Promise<void> {
  await connectDb()
  await ensureFunds()
  await refreshStaleFunds()

  const summary = await resetDemoAccount()
  console.log(`Seeded ${summary.payments} payments for the demo account.`)
  console.log(
    `Wallet ₹${summary.balancePaise / 100} · invested ₹${summary.investedPaise / 100} · round-ups ₹${summary.roundUpsPaise / 100}`,
  )
  console.log(`Log in with phone ${DEMO_PHONE} and PIN ${DEMO_PIN}.`)
  await disconnectDb()
}

main().catch(async (error: unknown) => {
  console.error(error)
  await disconnectDb()
  process.exit(1)
})
