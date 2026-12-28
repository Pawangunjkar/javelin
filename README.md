# Javelin — Visual Java Interview Atlas

> *"See how Java works. Then say it in 60 seconds."*

Javelin is a full-stack **Next.js + TypeScript + Postgres** application for Java & Spring backend interview preparation. It pairs two answer depths—a **60-second spoken Short Answer** and a thorough **Deep Dive**—with interactive, step-by-step animated **JDiagram v1** architecture, flow, sequence, state, memory, class, and comparison diagrams.

---

## ✨ Key Features

- **Dual-Depth Interview Answers**
  - **60-Second Short Answer:** Concise, spoken-ready explanation, bulleted key points, and likely follow-up questions.
  - **Deep Dive:** Mental model, step-by-step execution walkthrough synchronized with diagram steps, Shiki-highlighted Java code examples, common pitfalls, comparison tables, Java/Spring version notes, and references.
- **Interactive JDiagram v1 Engine**
  - Supports 7 diagram types: `architecture`, `flow`, `sequence`, `state`, `memory`, `class`, and `compare`.
  - Built with React Flow (`@xyflow/react`), ELK automatic graph layout (`elkjs`), and Framer Motion (`framer-motion`).
  - Step-by-step playback controls (play/pause, step forward/back, `0.5x` / `1x` / `1.5x` / `2x` speed, fullscreen, reduced-motion support) plus **PNG**, **SVG**, and **Draw.io XML** export.
- **16 Topics & 198 Curated Questions**
  - Covers Core Java through Spring Boot, Concurrency, JVM internals, JPA/Hibernate, Security, Microservices, Design Patterns, Databases, and Testing.
  - Highlights questions frequently asked in real interviews with a `🔥` badge and tracks difficulty (`Junior`, `Mid`, `Senior`) and frequency (`High`, `Medium`, `Low`).
- **Study, Practice & Review Modes**
  - **Learn (`/learn`):** 140 lessons in simple English with step-by-step animations: DSA, System Design, SQL, APIs, Microservices, Networks and Linux.
  - **60-Second Recall Deck (`/revise`):** Browser-persisted Leitner-box spaced-repetition flashcards.
  - **Search (`/search`):** Filter and search across questions, topics, levels, and tags.
  - **Ask Javelin (`/ask`) & Mock Interview (`/mock`):** Optional runtime AI Q&A and rubric-based mock interview feedback (feature-flagged via `FEATURE_ASK` and `FEATURE_MOCK` with a daily spend cap `RUNTIME_MAX_USD_PER_DAY`).
  - **Admin Review & Layout Studio (`/admin`):** Password-protected console (`ADMIN_PASSWORD`) to inspect generated specs, drag diagram nodes to fine-tune layouts, regenerate items, and publish answers.
- **Zero-DB Local Mode & Full Postgres Mode**
  - Runs out of the box without a database using local snapshots and golden files (`content/question-bank.md`, `content/golden/*.json`, `content/snapshot/*.json`).
  - Scales to Neon Postgres with Drizzle ORM (`drizzle/`) and optional `pgvector` embeddings.
- **Offline LangGraph.js Content Factory (`pipeline/`)**
  - Multi-stage LangGraph pipeline with parallel fan-out (`writeShort`, `writeDeep`, `writeCode`, `designDiagrams`), structural diagram linting, `javac` code validation, an automated LLM reviewer/revision loop (up to 3 attempts), Postgres checkpointing (`PostgresSaver`), and CLI export/import.

---

## 📚 Topic Coverage (16 Topics · 198 Questions)

| Code | Topic | Focus Areas |
|------|-------|-------------|
| `CJ` | Core Java — OOP & Language | OOP pillars, String pool, immutability, reflection, serialization |
| `EXC` | Exceptions | `Throwable` hierarchy, checked vs unchecked, try-with-resources |
| `COL` | Collections & Generics | `List`/`Set`/`Map` internals, `HashMap` treeification, `ConcurrentHashMap`, PECS |
| `CON` | Concurrency & Multithreading | Thread lifecycle, JMM happens-before, `ThreadPoolExecutor`, locks, virtual threads |
| `J8` | Modern Java (8–21+) | Lambdas (`invokedynamic`), Streams, `Optional`, records, sealed classes, pattern matching |
| `JVM` | JVM Internals & GC | Class loading, runtime data areas, stack vs heap, G1/ZGC, JIT compilation |
| `SPR` | Spring Core & IoC | IoC container, bean lifecycle, scopes, AOP proxies, `@Transactional` internals |
| `WEB` | Spring Web / MVC | `DispatcherServlet` flow, filters vs interceptors, `ProblemDetail`, Bean Validation |
| `API` | APIs & HTTP | REST vs SOAP vs gRPC, HTTP idempotency, status codes, `RestClient`, `WebClient` |
| `BOOT` | Spring Boot | Auto-configuration, externalized config precedence, fat jars, Actuator |
| `ORM` | JPA & Hibernate | Entity lifecycle, Hibernate 6/7 APIs, caching, N+1 fixes, locking |
| `SEC` | Spring Security | `SecurityFilterChain`, stateless JWT, OAuth2/OIDC with PKCE, CSRF, CORS |
| `MS` | Microservices & Cloud | Service discovery, API Gateway, Resilience4j, Saga & outbox, Kafka, Kubernetes |
| `DP` | Design Patterns & SOLID | SOLID principles, GoF patterns, real JDK/Spring implementations |
| `DB` | Databases & SQL | B+ tree indexes, ACID, MVCC isolation levels, CAP/PACELC, SQL tuning |
| `TEST` | Testing | JUnit 5 lifecycle, Mockito vs `@MockitoBean`, Spring test slices, Testcontainers |

---

## 🛠️ Tech Stack

- **Framework & UI:** Next.js 16 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS 4, Lucide Icons
- **Diagrams & Code:** `@xyflow/react`, `elkjs`, `framer-motion`, `html-to-image`, `shiki`, `react-markdown`, `remark-gfm`
- **Database & Schema:** Neon Postgres (`@neondatabase/serverless`, `pg`), Drizzle ORM + Drizzle Kit, Zod
- **AI Content Factory:** `@langchain/langgraph`, `@langchain/langgraph-checkpoint-postgres`, `@langchain/anthropic`, `@langchain/google-genai`
- **Quality & Testing:** Vitest, Playwright (Chromium E2E), ESLint, `javac` validator, GitHub Actions CI

---

## 🚀 Quick Start (Local Snapshot Mode)

No database or API keys are required to run Javelin locally. Without `DATABASE_URL`, it serves the curated question bank, golden examples, and topic snapshots directly from `content/`.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🗄️ Postgres & Content Factory Setup

1. **Configure environment variables:**

   Copy `.env.example` to `.env.local` and fill in your credentials:

   ```bash
   cp .env.example .env.local
   ```

   Key variables in `.env.example`:
   - `DATABASE_URL` — Neon / Postgres connection string
   - `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY` — LLM keys for the offline Content Factory (`pipeline/`) and optional runtime modes
   - `WRITER_PROVIDER` / `WRITER_MODEL`, `REVIEWER_PROVIDER` / `REVIEWER_MODEL`, `RUNTIME_PROVIDER` / `RUNTIME_MODEL`
   - `FACTORY_MAX_USD` — Spend cap for Content Factory batch runs (default `25`)
   - `ADMIN_PASSWORD` — Password for `/admin`
   - `FEATURE_ASK`, `FEATURE_MOCK`, `RUNTIME_MAX_USD_PER_DAY` — Optional runtime AI endpoints

2. **Run migrations and seed initial data:**

   ```bash
   pnpm db:migrate
   pnpm bank:import
   pnpm seed:golden
   ```

3. **Run the offline LangGraph.js Content Factory (`pipeline/`):**

   ```bash
   # Generate answers & diagrams for a topic
   pnpm factory:run --topic COL --limit 10 --concurrency 3

   # Check generation status across topics
   pnpm factory:status

   # Export DB content to content/snapshot/ or import snapshots back into DB
   pnpm content:export
   pnpm content:import
   ```

---

## 📜 Scripts & Routes

### NPM / pnpm Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js development server |
| `pnpm build` | Production Next.js build |
| `pnpm start` | Start production server |
| `pnpm typecheck` | Run Next.js route typegen and `tsc --noEmit` |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run Vitest unit, diagram lint, golden, snapshot, and `javac` validator tests |
| `pnpm exec playwright test` | Run Playwright Chromium E2E smoke tests |
| `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:push` | Drizzle schema generation, migrations, and push |
| `pnpm bank:import` | Parse `content/question-bank.md` and sync questions to Postgres |
| `pnpm seed:golden` | Seed golden reference entries from `content/golden/` |
| `pnpm factory:run` / `pnpm factory:status` | Run and inspect the LangGraph Content Factory |
| `pnpm content:export` / `pnpm content:import` | Export/import snapshot JSON files |

### Key App Routes

- `/` — Atlas home with topic overview and real-interview highlights
- `/topics` & `/topics/[slug]` — Browse all 16 topics and question lists
- `/q/[id]/[slug]` — Interactive question workspace (60-second answer, Deep Dive, JDiagram player, code, pitfalls)
- `/learn`, `/learn/[topic]`, `/learn/[topic]/[lesson]` — Animated lessons (text in `content/learn`, animations in `lib/learn/anims`)
- `/revise` — 60-Second Recall Deck (Leitner-box spaced repetition)
- `/search` — Full-text and metadata search
- `/ask` — AI question lookup & drafting (when `FEATURE_ASK=true`)
- `/mock` — Rubric-scored mock interview mode (when `FEATURE_MOCK=true`)
- `/admin` — Admin Review & Layout Studio

---

## 📁 Project Structure

```text
javelin/
├── app/                   # Next.js App Router pages & API routes (/topics, /q, /revise, /ask, /mock, /admin, /api/*)
├── components/            # UI components, answer workspace, JDiagram renderers (React Flow & Sequence), admin studio
├── content/
│   ├── question-bank.md   # Master bank of 16 topics and 198 curated questions
│   ├── golden/            # Hand-verified golden reference entries
│   └── snapshot/          # Exported topic JSON snapshots for zero-DB local mode
├── drizzle/               # SQL migrations (including pgvector embeddings) & snapshots
├── e2e/                   # Playwright smoke tests
├── lib/
│   ├── admin/             # Admin session/auth helpers
│   ├── ai/                # Runtime LLM providers
│   ├── bank/              # Markdown question bank parser & tests
│   ├── data/              # Local snapshot/golden data store
│   ├── db/                # Drizzle schema, connection pool, and queries
│   ├── diagram/           # ELK layout, diagram linter, Draw.io XML export, theme tokens
│   ├── runtime/           # Feature flag & rate/budget guards
│   └── schema/            # Zod schemas for questions, answers, and JDiagram v1 specs
├── pipeline/              # Offline LangGraph.js Content Factory CLI, graph, prompts, and javac validator
├── .github/workflows/     # CI workflow (typecheck, lint, Vitest, build, Playwright)
├── .env.example           # Environment variable template
├── drizzle.config.ts      # Drizzle Kit configuration
├── next.config.ts         # Next.js configuration
├── playwright.config.ts   # Playwright configuration
├── vercel.json            # Vercel deployment configuration
└── vitest.config.mts      # Vitest configuration
```

---

## 👤 Author

**Pawan Gunjkar**
- GitHub: [@Pawangunjkar](https://github.com/Pawangunjkar)
- Email: pawangunjkar@gmail.com
