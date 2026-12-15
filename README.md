<div align="center">

# RupeeRound

**Pay. Round up. Build your investment habit.**

A mobile-first micro-investing app that turns the spare change from everyday UPI payments into mutual fund investments.

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)
![Groq](https://img.shields.io/badge/AI-Groq-F55036)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8)

### [▶ Try the live app](https://rupee-round.vercel.app)

**Phone** `98765 43210` · **PIN** `1234`

<img src="docs/screenshots/home.png" alt="RupeeRound home screen: today's spare change, live NAV of the chosen fund and round-up wallet progress" width="340" />

</div>

> **Hackathon prototype.** Payments and investments are **simulated**. No real money moves. Fund NAVs are **real** (live from [mfapi.in](https://www.mfapi.in)); fund minimums are demo values and are labelled as such in the app.

---

## Live demo

| | URL |
|---|---|
| **App** (Vercel) | https://rupee-round.vercel.app |
| **API** (Render) | https://rupeeround.onrender.com |
| **API health check** | https://rupeeround.onrender.com/api/health → `{"ok":true}` |

Tap **Try the demo account** for a one-tap login, or log in with **98765 43210** and PIN **1234**. The demo account resets for every visitor. You can also create a new account with any 10-digit number starting with 6–9 and OTP **123456**. On a desktop, the panel beside the phone links to every feature.

> **First load can take up to 50 seconds.** The API runs on Render's free plan, which sleeps after about 15 minutes without traffic. Open the health check link once to wake it up, then the app responds normally.

---

## Contents

- [Live demo](#live-demo)
- [The idea](#the-idea)
- [Features](#features)
- [How it works](#how-it-works)
- [UI walkthrough](#ui-walkthrough)
- [Architecture](#architecture)
- [Workflow diagrams](#workflow-diagrams)
- [AI advisor: rules decide, AI explains](#ai-advisor-rules-decide-ai-explains)
- [Data model](#data-model)
- [Engineering highlights](#engineering-highlights)
- [Tech stack](#tech-stack)
- [API reference](#api-reference)
- [Project structure](#project-structure)
- [Run it locally](#run-it-locally)
- [Demo script](#demo-script-2-minutes)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)

---

## The idea

Most students and young earners in India want to start investing but never feel they have "enough" to begin. Meanwhile they make dozens of small UPI payments every week.

**RupeeRound connects the two.** Every payment is rounded up to a step you choose, and the difference is saved automatically:

| You pay at a shop | Round-up step | Charged | Saved to wallet |
|---|---|---|---|
| ₹32 | ₹5 | ₹35 | **₹3** |
| ₹147 | ₹10 | ₹150 | **₹3** |
| ₹88.50 | ₹20 | ₹100 | **₹11.50** |
| ₹40 | ₹10 | ₹40 | ₹0 (already a multiple) |

Once the round-up wallet covers a fund's minimum, you invest it in a **Large, Mid or Small Cap index fund**. Below the minimum, the balance **carries forward** to next time, with an optional top-up to get there sooner.

---

## Features

| | Feature | What it does |
|---|---|---|
| 📷 | **Scan & pay** | Scan any real UPI QR code (live camera, or a photo fallback). The shop name and amount fill in, and the round-up breakdown appears before you pay. |
| 🪙 | **Round-up wallet** | Choose a ₹5 / ₹10 / ₹20 / ₹50 / ₹100 step. Spare change collects in a wallet, with progress shown towards the chosen fund's minimum. |
| ↪️ | **Carry-forward rule** | You can only invest once the wallet covers the fund minimum. Until then the balance carries forward, and you can top up the difference. |
| 📈 | **Real fund data** | Three real index funds with live NAVs from mfapi.in, plus 1M / 3M / 1Y / 3Y returns, annualised volatility and drawdown computed from NAV history. |
| ⏪ | **"What if?" backtest** | Pick a spending style (college student, first job, daily commuter, household), a fund, a period (6M / 1Y / 3Y) and a round-up step. A year of typical payments is replayed with RupeeRound's own rules and invested at the fund's **real past NAVs**: what it would be worth today, how it grew, and how every step compares. Simulated spending, real prices; it never predicts. |
| 💼 | **Portfolio** | Units held, invested amount, current value and gain/loss at today's NAV. |
| 🧭 | **Fund suggestion** | A three-question risk quiz scores you 0–6 and maps you to Large, Mid or Small Cap. The decision comes from fixed, unit-tested rules, and AI only words the explanation. |
| 🤖 | **Ask RupeeRound AI** | A chat assistant that only answers mutual-fund questions. It can look up **any** Indian mutual fund on mfapi.in through tool calls, and refuses off-topic questions. |
| 🔐 | **Phone + OTP + PIN auth** | Sign-up by phone number and OTP, then a 4-digit PIN to log in and to confirm every payment. Five wrong PINs lock the account for 15 minutes. |
| 🌗 | **Dark and light themes** | Premium monochrome design, dark by default, with a light toggle. |
| 📱 | **Installable PWA** | Full-screen on phones, shown in a phone frame on desktop, with offline-capable assets through a service worker. |

---

## How it works

```mermaid
flowchart LR
    A["🛒 Pay ₹32 at a shop"] --> B["Round up to ₹35<br/>(₹5 step)"]
    B --> C["₹3 → round-up wallet"]
    C --> D{"Wallet ≥ fund<br/>minimum?"}
    D -- "No" --> E["Carry forward<br/>(optional top-up)"]
    E --> A
    D -- "Yes" --> F["Invest in Large / Mid /<br/>Small Cap index fund"]
    F --> G["Units allotted at live NAV<br/>→ Portfolio"]
```

The two core rules are small, pure functions shared by the client and the server, so the preview a user sees always matches what the API books:

- [`shared/src/roundup.ts`](shared/src/roundup.ts): `calculateRoundUp(amountPaise, multipleRupees)`
- [`shared/src/invest.ts`](shared/src/invest.ts): `planInvestment(balancePaise, minimumPaise)` returns either `eligible` or `carry-forward` with the shortfall

---

## UI walkthrough

The app is designed for phones 375–414 px wide (on desktop, shown in a scaled phone frame) in a premium monochrome palette: near-black and very dark brown surfaces with warm white text, Inter for UI and numbers, and Instrument Serif for headings.

| Home |
|:---:|
| <img src="docs/screenshots/home.png" alt="Home screen" width="300" /> |
| Today's spare change, the fund you're saving towards with its live NAV, and wallet progress towards the minimum. |

### Screen map

```mermaid
flowchart TD
    W["Welcome / Onboarding"] --> L["Phone number"]
    L --> O["OTP"]
    O -->|"new user"| CA["Create account + set PIN"]
    O -->|"returning user"| P["Enter PIN"]
    CA --> S["Setup: round-up step + fund"]
    S --> H
    P --> H

    subgraph Tabs["Bottom tab bar"]
        H["🏠 Home"]
        T["🧾 Transactions"]
        SC(("📷 Scan"))
        PF["📈 Portfolio"]
        AI["🤖 AI Advisor"]
    end

    SC --> PAY["Pay: QR scan → amount →<br/>round-up breakdown → PIN → receipt"]
    H --> FU["Compare funds"]
    FU --> FD["Fund detail: NAV chart, returns,<br/>invest or carry forward, top-up"]
    H --> SET["Settings: profile, round-up step,<br/>theme, change PIN, log out"]
```

| Screen | Route | Highlights |
|---|---|---|
| Home | `/` | Today's spare change, selected fund with live NAV, wallet progress, scan shortcut |
| Transactions | `/transactions` | Every payment with its round-up, grouped by day |
| Scan & pay | `/pay?scan=1` | UPI QR scanner (`jsqr`), demo shop QR, round-up breakdown, PIN confirm, receipt |
| Portfolio | `/portfolio` | Holdings, invested vs current value, gain/loss |
| Compare funds | `/funds` | Large / Mid / Small Cap side by side, rule-based suggestion card |
| What if? | `/backtest` | Spending-profile backtest at real past NAVs, growth chart, step comparison |
| Fund detail | `/funds/:id` | NAV history chart (Recharts), returns, invest / carry-forward / top-up |
| AI Advisor | `/advisor` | "Ask RupeeRound AI" chat |
| Settings | `/settings` | Profile, round-up step, theme, PIN |

---

## Architecture

A **pnpm monorepo** with three TypeScript packages. The `shared` package holds the money logic and the API types, so the client and server can't drift apart.

```mermaid
flowchart LR
    subgraph Client["client/ · React 19 + Vite PWA"]
        UI["Pages & components<br/>Tailwind v4"]
        QR["QR scanner<br/>(jsqr)"]
        API["api() fetch wrapper<br/>+ useApi() cache"]
    end

    subgraph Shared["shared/ · @rupeeround/shared"]
        R["roundup.ts"]
        I["invest.ts"]
        M["metrics.ts"]
        TY["API types (DTOs)"]
    end

    subgraph Server["server/ · Express 5 API"]
        MW["helmet · cors · rate limit<br/>JWT auth · zod validation"]
        RT["Routes: auth, me, transactions,<br/>wallet, funds, investments,<br/>portfolio, goals, advisor, assistant"]
        SV["Services: wallet, funds,<br/>advisor rules, assistant"]
    end

    DB[("MongoDB Atlas<br/>Mongoose")]
    MF["mfapi.in<br/>(real NAVs)"]
    GQ["Groq LLM<br/>(gpt-oss-20b)"]

    UI --> API -->|"/api · Bearer JWT"| MW --> RT --> SV
    Client -.uses.-> Shared
    Server -.uses.-> Shared
    SV --> DB
    SV -->|"NAV history, cached"| MF
    SV -->|"wording only"| GQ
```

---

## Workflow diagrams

### 1. Sign-up and login

```mermaid
sequenceDiagram
    actor U as User
    participant C as Client
    participant A as API /api/auth
    participant DB as MongoDB

    U->>C: Enter phone number
    C->>A: POST /check-phone
    A-->>C: exists / new
    C->>A: POST /otp/request
    A->>DB: Store OTP (demo code, no SMS)
    U->>C: Enter OTP
    C->>A: POST /otp/verify
    alt New user
        A-->>C: 15-min sign-up token
        U->>C: Name + 4-digit PIN
        C->>A: POST /register
        A->>DB: Create user (bcrypt-hashed PIN) + wallet
    else Returning user
        U->>C: 4-digit PIN
        C->>A: POST /login
        A->>DB: Verify PIN (5 wrong tries → 15-min lock)
    end
    A-->>C: 7-day session JWT
```

### 2. Scan, pay and round up

```mermaid
sequenceDiagram
    actor U as User
    participant C as Client
    participant A as API
    participant DB as MongoDB

    U->>C: Scan UPI QR (camera or photo)
    C->>C: Parse upi:// link → shop name + amount
    C->>C: calculateRoundUp() preview (shared logic)
    U->>C: Confirm with PIN
    C->>A: POST /api/transactions { merchant, amountPaise, multiple, pin }
    A->>A: zod validation + PIN check
    A->>A: calculateRoundUp() (same shared logic)
    rect rgba(120,120,120,0.15)
        note over A,DB: One MongoDB transaction
        A->>DB: Insert Transaction
        A->>DB: Wallet.balancePaise += roundUpPaise
    end
    A-->>C: Transaction + updated wallet
    C->>C: invalidateMoney() → screens refresh
    C-->>U: Receipt with round-up saved
```

### 3. Invest or carry forward

```mermaid
flowchart TD
    S["User taps Invest on a fund"] --> P["planInvestment(balance, fund minimum)"]
    P --> Q{"balance ≥ minimum?"}
    Q -- "No" --> CF["422 below_minimum<br/>'You need ₹X more. Your balance carries forward.'"]
    CF --> TU["Optional: top up the shortfall<br/>POST /api/wallet/topup"]
    TU --> S
    Q -- "Yes" --> TX["MongoDB transaction"]
    TX --> D{"Debit wallet only if<br/>balance still ≥ amount"}
    D -- "Balance changed<br/>(double tap)" --> E["409 balance_changed"]
    D -- "OK" --> INV["Create Investment<br/>units = amount ÷ live NAV (3 dp)"]
    INV --> PF["Portfolio updated"]
```

### 4. Live fund data

```mermaid
flowchart LR
    REQ["GET /api/funds"] --> C{"NAV cache older<br/>than 6 hours?"}
    C -- "No" --> RET["Return cached NAV + metrics"]
    C -- "Yes" --> F["Fetch mfapi.in<br/>(6 s timeout)"]
    F -- "OK" --> SAVE["Save NAV history<br/>on the fund document"] --> RET
    F -- "Fails" --> BK["Keep the last good NAV,<br/>back off before retrying"] --> RET
```

---

## AI advisor: rules decide, AI explains

Financial suggestions shouldn't depend on a model's mood, so the AI never decides anything.

```mermaid
flowchart TD
    Q["3-question risk quiz<br/>horizon · reaction to a 20% drop · income"] --> SC["advisorRules.ts (pure, unit-tested)<br/>score 0–6"]
    SC --> CAT{"Score"}
    CAT -- "0–2" --> LC["Large Cap"]
    CAT -- "3–4" --> MC["Mid Cap"]
    CAT -- "5–6" --> SMC["Small Cap"]
    H["Horizon < 1 year"] -. "override" .-> LC
    LC & MC & SMC --> FACTS["Computed facts only:<br/>fund metrics, shortfall, reasons<br/>(never name, phone or balance)"]
    FACTS --> G["Groq LLM words the explanation"]
    G --> V{"Reply check:<br/>no invented numbers,<br/>no 'best / guaranteed / sure',<br/>≤ 3 sentences"}
    V -- "Pass" --> OUT["Explanation + disclaimer"]
    V -- "Fail / timeout" --> TPL["Template explanation + disclaimer"]
```

**Ask RupeeRound AI** (`POST /api/assistant/chat`) follows the same principles:

- Mutual-fund topics only. Anything else, including prompt-injection attempts, gets one fixed refusal line.
- It can call two tools: `search_funds` and `get_fund_data`. These look up **any** Indian mutual fund on mfapi.in, with returns and volatility computed in code, not by the model.
- It never predicts returns and never tells the user to buy or sell.
- If Groq is down, the API still returns HTTP 200 with `source: 'unavailable'`, so the UI degrades gracefully.
- The Groq API key lives only on the server. Every explanation ends with *"Educational only, not financial advice. Past performance does not decide future returns."*

---

## Data model

```mermaid
erDiagram
    USER ||--|| WALLET : owns
    USER ||--o{ TRANSACTION : makes
    USER ||--o{ TOPUP : adds
    USER ||--o{ INVESTMENT : holds
    USER ||--o{ GOAL : sets
    FUND ||--o{ INVESTMENT : "is bought in"
    USER }o--o| FUND : "saves towards"

    USER {
        string phone
        string name
        string pinHash
        int defaultMultiple
        object riskProfile
        int failedPinAttempts
        date lockedUntil
    }
    WALLET {
        int balancePaise
        int totalRoundUpsPaise
        int totalTopUpsPaise
        int totalInvestedPaise
    }
    TRANSACTION {
        string merchant
        string category
        int amountPaise
        int roundedPaise
        int roundUpPaise
        int multiple
    }
    INVESTMENT {
        int amountPaise
        float nav
        float units
    }
    FUND {
        int schemeCode
        string category
        int minInvestmentPaise
        float latestNav
        array navHistory
    }
    TOPUP {
        int amountPaise
    }
    GOAL {
        string title
        int targetPaise
        date deadline
    }
```

**Funds used** (real schemes, live NAVs):

| Category | Fund | mfapi.in code | Demo minimum |
|---|---|---|---|
| Large Cap | UTI Nifty 50 Index Fund – Direct Growth | 120716 | ₹100 |
| Mid Cap | Motilal Oswal Nifty Midcap 150 Index Fund – Direct Growth | 147622 | ₹500 |
| Small Cap | Motilal Oswal Nifty Smallcap 250 Index Fund – Direct Growth | 147623 | ₹100 |

---

## Engineering highlights

- **Integer paise everywhere.** All money is stored and computed as integer paise (`amountPaise`, `balancePaise`), with no floating-point rupees. It is converted to ₹ only for display.
- **Atomic wallet updates.** Every money movement (payment, top-up, investment) runs inside a **MongoDB transaction** together with the record it creates, so the wallet and the history can never disagree.
- **Double-tap safe investing.** The wallet debit is conditional (`balancePaise >= amount`), so two quick taps can't overspend the wallet.
- **One source of truth.** The round-up, carry-forward and fund-metric logic lives in `shared/` and runs on both client and server.
- **Security basics done properly.** PINs are hashed with bcrypt, sessions use JWTs, a PIN is needed for every payment and five wrong PINs trigger a lockout. On top of that: helmet, a CORS allow-list, a 20 KB body limit, rate limits on auth and AI routes, and zod validation of every request body.
- **Guard-railed AI.** Deterministic rules make the decision and the LLM only writes the wording. Replies are checked against forbidden words and invented numbers, and a template answer is used when a check fails. Explanations are cached for 3 hours and no personal data is sent to the model.
- **Resilient external data.** mfapi.in NAVs are cached for 6 hours, requests time out after 6 seconds, and the last good NAV is used if the service is down.
- **Real UPI QR parsing.** Works with real shop QR codes (`upi://pay?pa=…&pn=…&am=…`) through the live camera, or by photo upload where camera access isn't available.
- **Mobile-native feel on the web.** A PWA with safe-area handling, skeleton loading states, subtle reveal animations that respect reduced motion, and a phone frame on desktop.
- **Type-safe end to end.** Strict TypeScript in every package, with shared DTO types for every API response.

---

## Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, React Router v7, Vite 8, Tailwind CSS v4, Recharts v3, lucide-react, jsqr, PWA (manifest + service worker) |
| **Backend** | Node.js 22, Express 5, Mongoose 9, zod 4, bcryptjs, jsonwebtoken, helmet, cors, express-rate-limit |
| **Database** | MongoDB Atlas (multi-document transactions) |
| **AI** | Groq (`openai/gpt-oss-20b`) with tool calling |
| **Data** | mfapi.in (real Indian mutual fund NAV history) |
| **Tooling** | pnpm workspaces, TypeScript strict, tsx, Node's built-in test runner, mise |
| **Hosting** | Vercel (React client), Render (Express API, Singapore region), MongoDB Atlas (database, AWS Mumbai) |

---

## API reference

All routes are under `/api`. Everything except `/auth` and `/health` needs `Authorization: Bearer <JWT>`. Errors share one format: `{ "error": { "code", "message", "details" } }`.

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/health` | Liveness check |
| `POST` | `/auth/demo` | One-tap login to the demo account (resets it first) |
| `POST` | `/auth/check-phone` | Is this number already registered? |
| `POST` | `/auth/otp/request` | Send an OTP (demo code in the prototype) |
| `POST` | `/auth/otp/verify` | Verify the OTP → sign-up token or login step |
| `POST` | `/auth/register` | Create an account with name and PIN |
| `POST` | `/auth/login` | Phone + PIN → session JWT |
| `GET` / `PATCH` | `/me` | Profile, round-up step, selected fund |
| `PATCH` | `/me/risk-profile` | Save risk quiz answers |
| `POST` | `/me/pin` | Change PIN |
| `GET` / `POST` | `/transactions` | List payments / make a simulated payment with round-up |
| `GET` | `/wallet` | Balance, totals and progress towards the fund minimum |
| `POST` | `/wallet/topup` | Simulated top-up |
| `GET` | `/funds` | Funds with live NAV and computed metrics |
| `GET` | `/funds/:id/nav-history` | NAV history for charts |
| `GET` / `POST` | `/investments` | List investments / invest from the wallet |
| `GET` | `/portfolio` | Holdings valued at the latest NAV |
| `GET` / `POST` / `PATCH` / `DELETE` | `/goals` | Savings goals |
| `GET` | `/advisor` | Rule-based fund suggestion with an AI-worded explanation |
| `POST` | `/assistant/chat` | "Ask RupeeRound AI" mutual-fund chat |

---

## Project structure

```
RupeeRound/
├── client/                     React + Vite PWA
│   ├── public/                 manifest, service worker, icons
│   └── src/
│       ├── pages/              one file per screen (+ auth/ flow)
│       ├── components/         PhoneFrame, TabBar, QrScanner, sheets, skeletons…
│       ├── layouts/            AppLayout with the bottom tab bar
│       ├── context/            auth session, theme, toasts
│       └── lib/                api(), useApi(), UPI QR parsing
├── server/                     Express 5 REST API
│   └── src/
│       ├── routes/             one router per resource, zod-validated
│       ├── services/           wallet, funds (mfapi.in), advisorRules, advisor, assistant, groq
│       ├── models/             User, Wallet, Transaction, TopUp, Investment, Fund, Goal, Otp
│       ├── middleware/         JWT auth, error handler
│       └── scripts/seed.ts     demo account reset
├── shared/                     @rupeeround/shared
│   └── src/                    roundup.ts, invest.ts, metrics.ts, money.ts, types.ts (+ tests)
└── docs/screenshots/           README images
```

---

## Run it locally

**Requirements:** Node.js 22+, pnpm 10 (`npm i -g pnpm@10`), and a MongoDB connection string (Atlas free tier works; transactions need a replica set, which Atlas provides).

```bash
git clone https://github.com/adityanarayan404/RupeeRound.git
cd RupeeRound
pnpm install
cp server/.env.example server/.env   # fill in MONGODB_URI and JWT_SECRET (GROQ_API_KEY optional)
pnpm seed                            # creates the demo account
pnpm dev                             # API on :4000, app on http://localhost:8443
```

Open **http://localhost:8443**. On a laptop the app appears in a phone frame. To try it on your phone, open `http://<your-laptop-ip>:8443` on the same Wi-Fi. The live camera scanner needs HTTPS or localhost; the photo fallback works everywhere.

### Demo credentials

| | |
|---|---|
| Phone | **98765 43210** |
| PIN | **1234** |
| OTP (any new account) | **123456** |

New accounts work with any 10-digit number starting with 6–9.

### Environment variables (`server/.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Long random string for signing JWTs |
| `PORT` | | API port (default `4000`). Leave unset on Render, which assigns its own |
| `CLIENT_ORIGIN` | | Comma-separated frontend URLs allowed by CORS (`http://localhost:8443` locally) |
| `DEMO_OTP` | | OTP accepted for every number (default `123456`) |
| `NAV_CACHE_HOURS` | | How long fetched NAVs are reused (default `6`) |
| `GROQ_API_KEY` | | Enables AI explanations and the chat; without it the template answers are used |
| `GROQ_MODEL` | | Defaults to `openai/gpt-oss-20b` |

### Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Runs the API and Vite together (Vite proxies `/api`) |
| `pnpm seed` | Resets the demo account (the API also does this on every demo login) |
| `pnpm test` | Unit tests for shared money/metrics logic and the advisor rules |
| `pnpm typecheck` | TypeScript across all packages |
| `pnpm build` | Production build of the client |
| `pnpm start` | Starts the API in production |

---

## Demo script (2 minutes)

Use the [live app](https://rupee-round.vercel.app) or a local run. Wake the API first by opening the [health check](https://rupeeround.onrender.com/api/health) a minute before presenting.

1. **Tap Try the demo account** (or log in with 98765 43210 and PIN 1234). Home shows ₹18 of spare change from 3 payments today and about ₹172 in the round-up wallet, enough for the ₹100 minimum of the Motilal Oswal Smallcap 250 index fund.
2. **Tap Scan** → *Use a demo shop QR* (or scan any real UPI QR). The shop and amount fill in and the round-up breakdown appears. Pay with PIN 1234 and see the receipt.
3. **Home → Compare funds.** Live NAVs and 1M/3M/1Y/3Y returns. Open the Small Cap fund and **Invest**. Open the Mid Cap fund (₹500 minimum) to see the balance carry forward, with **Add money** to top up the difference.
4. **Portfolio.** See the new units at today's NAV.
5. **AI Advisor.** Ask *"How long until I can invest?"*, *"Is small cap risky?"* or *"Tell me about Parag Parikh Flexi Cap"*. Then try an off-topic question to see the guardrail.

The demo account resets to this state on every demo login, so each visitor starts fresh. Its PIN can't be changed. `pnpm seed` does the same reset by hand; local and production share the same Atlas database, so either one also resets the demo account on the live app.

---

## Testing

```bash
pnpm test        # Node's built-in test runner via tsx
pnpm typecheck   # strict TypeScript, all packages
```

Unit tests cover the parts where mistakes would cost money or trust:

- **`shared/`**: paise formatting and parsing, round-up edge cases, fund metrics (returns, volatility, drawdown), and the backtest (repeatable spending profiles, carry-forward, investing at the next NAV day)
- **`server/`**: risk scoring table and the short-horizon override in `advisorRules`, and the assistant's reply filtering and refusal logic in `assistantText`

---

## Deployment

RupeeRound runs on three free-tier services, each doing one job:

```
Browser ──► Vercel (React UI) ──► Render (Express API) ──► MongoDB Atlas (data)
                                        │
                                        ├──► mfapi.in (live NAVs)
                                        └──► Groq (AI wording)
```

| Part | Platform | Live URL | Role |
|---|---|---|---|
| Client | Vercel | https://rupee-round.vercel.app | Serves the built React app. Static only, no server code runs here. |
| API | Render (Web Service) | https://rupeeround.onrender.com | Runs the Express server: auth, round-ups, wallet, investments, AI. |
| Database | MongoDB Atlas (M0, AWS Mumbai) | | Stores users, wallets, transactions, funds and goals. |

Pushing to `main` redeploys **both** Vercel and Render automatically.

### 1. MongoDB Atlas

- **Network Access → IP Access List:** add `0.0.0.0/0`. Render's free plan has no fixed outbound IP.
- **Database Users:** use a password with letters and numbers only, so the connection string needs no URL encoding.
- Connection string format (database name goes before the `?`, and is case-sensitive):
  ```
  mongodb+srv://<user>:<password>@<cluster>.mongodb.net/RupeeRound?appName=Cluster0
  ```

### 2. Render (API)

| Setting | Value |
|---|---|
| Language | Node |
| Branch | `main` |
| Region | Singapore (closest to the Atlas cluster in Mumbai) |
| Root Directory | **empty** (the server imports `shared/` through the pnpm workspace) |
| Build Command | `pnpm install --frozen-lockfile` (no build step; the server runs TypeScript directly with `tsx`) |
| Start Command | `pnpm start` |
| Instance | Free |

Environment variables:

| Key | Value |
|---|---|
| `MONGODB_URI` | Atlas connection string |
| `JWT_SECRET` | Long random string |
| `CLIENT_ORIGIN` | `https://rupee-round.vercel.app` (no trailing slash) |
| `DEMO_OTP` | `123456` |
| `NODE_VERSION` | `22` |
| `GROQ_API_KEY` | From [console.groq.com](https://console.groq.com); without it the AI features fall back to template answers |

Do **not** set `PORT` on Render. It assigns one itself and the server reads it from the environment.

A healthy deploy log ends with `MongoDB connected`, `RupeeRound API listening` and **Your service is live**.

### 3. Vercel (client)

| Setting | Value |
|---|---|
| Root Directory | `client` |
| Build Command | `pnpm build` |
| Output Directory | `dist` |
| Env: `VITE_API_URL` | `https://rupeeround.onrender.com` (type **Config**, not Secret; no trailing slash, no `/api`) |

`VITE_` variables are baked into the JavaScript at **build time**, so after adding or changing one you must **Redeploy** from the Deployments tab. The value is public by design: it's just the API's address. All real secrets stay on Render.

`client/vercel.json` rewrites every non-`/api` path to `index.html`, so React Router deep links work on refresh.

### 4. Seed the demo account

Run once from a laptop whose `server/.env` points at the production Atlas database:

```bash
pnpm seed
```

This only resets the demo user (98765 43210) and leaves other accounts alone. After the first seed, the API resets the demo account itself on every demo login.

### Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Login shows "Something went wrong" | Frontend has no API address, so it calls Vercel, which has no `/api` | Set `VITE_API_URL` on Vercel and redeploy |
| Render log: `bad auth : authentication failed` | Wrong Atlas username or password in `MONGODB_URI` | Reset the DB user's password in Atlas, update the env var, redeploy |
| Browser console shows a CORS error | `CLIENT_ORIGIN` doesn't exactly match the Vercel URL | Remove any trailing slash, check `https://` |
| First request hangs for about 50 seconds | Render free instance waking from sleep | Open `/api/health` first |
| AI chat says "unavailable" | `GROQ_API_KEY` missing or invalid on Render | Add the key and redeploy |
| NAV date looks old | No NAV is published on weekends or market holidays | Expected; it updates after the next trading day closes |

---

## Contributing

1. Fork the repository, or ask the owner for collaborator access.
2. Clone, install and create `server/.env` as in [Run it locally](#run-it-locally), using your own MongoDB connection string and keys. Never commit secrets to Git.
3. Work on a branch and open a pull request, because merging to `main` deploys to production:
   ```bash
   git checkout main && git pull
   git checkout -b feature/short-name
   # make changes
   git add .
   git commit -m "Describe the change"
   git push -u origin feature/short-name
   ```
4. Run `pnpm typecheck` and `pnpm test` before opening the PR.

---

## Disclaimer

RupeeRound is a **hackathon prototype** built for learning and demonstration. No real payments or investments happen. Fund minimums are demo values. Nothing in the app is financial advice, and past performance does not decide future returns.

---

<div align="center">

Built by **Aditya Narayan** (B.Tech CSE, Institute of Engineering and Management). First prototyped at an 8-hour college hackathon.

</div>
