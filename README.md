# Javelin — Visual Java Interview Atlas

> *"See how Java works. Then say it in 60 seconds."*

Javelin is a Next.js + TypeScript + Postgres web application for Java backend interview preparation, pairing two answer depths (**60-second spoken Short Answer** and **Deep Dive**) with interactive, step-by-step animated **JDiagram v1** diagrams (`architecture`, `flow`, `sequence`, `state`, `memory`, `class`, `compare`).

## Quick Start

```bash
pnpm install
pnpm dev
```

Without `DATABASE_URL`, Javelin runs in local snapshot/golden mode reading `content/question-bank.md` (16 topics, 198 questions), `content/golden/*.json`, and `content/snapshot/*.json`.

## Postgres + Content Factory Setup

1. Copy `.env.example` to `.env.local` and configure `DATABASE_URL` (Neon Postgres), LLM API keys, and `ADMIN_PASSWORD`.
2. Migrate and import the bank + golden examples:

```bash
pnpm db:migrate
pnpm bank:import
pnpm seed:golden
```

3. Run the offline LangGraph.js Content Factory (`pipeline/`) to generate remaining answers and diagrams:

```bash
pnpm factory:run --topic COL --limit 10 --concurrency 3
pnpm factory:status
pnpm content:export
```

## Scripts

- `pnpm typecheck` — Next.js route typegen + `tsc --noEmit`
- `pnpm lint` — ESLint
- `pnpm test` — Vitest unit & diagram/javac validation tests
- `pnpm build` — Production Next.js build
- `pnpm exec playwright test` — Chromium E2E smoke test
