# Creative Up

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Affiliation: DCCIA - University of Alicante](https://img.shields.io/badge/Affiliation-DCCIA%20%C2%B7%20University%20of%20Alicante-1e3a8a.svg)](https://www.dccia.ua.es/)
[![Status: Research Prototype](https://img.shields.io/badge/Status-Early--Stage%20Research%20Prototype-amber.svg)](#roadmap)
[![Stack: Next.js 16 · TypeScript · Firebase](https://img.shields.io/badge/Stack-Next.js%2016%20%C2%B7%20TypeScript%20%C2%B7%20Firebase-0f172a.svg)](#tech-stack)

**Open-source computational creativity evaluation platform and weighted consensus engine implementing the CPSS (Creative Product Semantic Scale) social calibration model.**

> **Project Status:** *Early-Stage Research Prototype / Active Consolidation.* The core mathematical calibration engine, role-based web workspaces, and Firebase-backed evaluation workflows are implemented and functional; automated test suites, benchmark datasets, and external tool integrations (MCP) are actively being consolidated under this open-source release.

---

## Overview & Research Lineage (2014–Present)

**Creative Up** originates from the doctoral research of **Carlos Guillem Aldave** at the **Department of Computer Science and Artificial Intelligence (DCCIA)**, **University of Alicante** (*"Tecnologías de la información para medir socialmente la creatividad"*, PhD in Computer Science, 2014–2018), bridging a prior background in **Fine Arts** with **Artificial Intelligence** and **Computational Creativity**.

Evaluating creative artifacts socially faces a persistent methodological bottleneck: human evaluators introduce systematic leniency or severity biases, uneven domain expertise, and inconsistent scoring variance. Building on Besemer & Treffinger's **Creative Product Semantic Scale (CPSS)** — *Novelty*, *Resolution*, and *Style (Elaboration & Synthesis)* — this research line formalizes a dynamic calibration pipeline that estimates each evaluator's inter-rater agreement, cognitive bias, and judgment volatility to compute a **Consolidated Confidence Level ($NC_j$)** and weight product evaluations accordingly.

Since 2018, this line of work has continued through applied projects in computational creativity, digital ecosystems, and AI-assisted creative tooling alongside academic work at the University of Alicante. The goal of this repository is to consolidate over a decade of theoretical modeling and applied experimentation (2014–present) into **tangible, reproducible, MIT-licensed open-source research software**.

---

## Mathematical Foundation (CPSS Weighted Consensus)

The mathematical core is implemented in [`src/lib/math/creativeCore.ts`](./src/lib/math/creativeCore.ts) and orchestrated server-side in [`src/actions/recalibration.ts`](./src/actions/recalibration.ts):

1. **Canonical Facet Score ($v_{ic}$, Eq. 5):** Mean baseline rating across all evaluators for a given `(product, facet)` pair (`calcularNotasCanonicas`).
2. **Inter-Rater Agreement ($A_i$, Eq. 6):** Mean absolute discrepancy between evaluator $j$ and peers who rated the same `(product, facet)` pairs (`calcularGradoAcuerdo` / `calcularGradoAcuerdoPure`). Lower values indicate stronger consensus ($A_i = 0$ = exact agreement).
3. **Cognitive Bias ($\text{Sesgo}_i$, Eq. 7):** Signed mean deviation from canonical scores (`calcularSesgo` / `calcularSesgoPure`), distinguishing lenient ($> 0$) from strict ($< 0$) evaluators.
4. **Bias Standard Deviation ($s_{DC_j}$, Eq. 8):** Sample standard deviation of signed deviations (`calcularDesviacionEstandarSesgo` / `calcularDesviacionEstandarSesgoPure`), quantifying evaluator volatility (safely returning `0` when $n \le 1$).
5. **Calibration Factor & Consolidated Confidence ($FC_j$ & $NC_j$, Eqs. 10–11):** Computed in `recalibrateCPSS()`:
   $$FC_j = \exp\bigl(-(A_i + 0.15\,|\text{Sesgo}_i| + 0.05\,s_{DC_j})\bigr), \qquad NC_j = \operatorname{clip}\bigl(\text{BaseLevel}_j \cdot FC_j,\; 0.1,\; 5.0\bigr)$$
6. **Weighted Product Consensus (Eq. 1):** Aggregates facet ratings into the three CPSS dimensions (*Novedad*, *Resolución*, *Estilo*) weighted by each evaluator's $NC_j$.

For a detailed mathematical walkthrough in Spanish, see [`docs/MANUAL_CPSS_CREATIVEUP.md`](./docs/MANUAL_CPSS_CREATIVEUP.md).

---

## Current Architecture & Features

Everything listed below reflects modules currently implemented in the repository:

### Core Modules
- **CPSS Mathematical Core (`src/lib/math/creativeCore.ts`):** Pure TypeScript functions for Equations 5–8 and Firestore-integrated aggregation helpers.
- **Calibration & Consensus Pipeline (`src/actions/recalibration.ts`):** Next.js Server Actions (`recalibrateCPSS`, `updateEvaluatorLevel`, `updateUserRole`) that run full batch recalibration over `Evaluations`, `Facets`, `Users`, and `Products` in Firestore.
- **Fragmented Cross-Evaluation Engine (`src/lib/services/evaluationsService.ts`, `src/actions/evaluations.ts`):** Generates randomized, non-repeating `(Product, Facet)` evaluation batches using Fisher-Yates shuffling (`getFragmentedQuestionnaire`) to mitigate evaluator fatigue and halo effects.
- **Product & Seed Actions (`src/actions/products.ts`, `src/actions/seed.ts`):** Server-side product creation, soft-deletion (`oculto: true`), and initial CPSS facet/product seeding (`seedDatabase`).
- **AI-Assisted Audiovisual Critique Prototype (`src/actions/videoAnalysis.ts`):** Multi-expert video critique module (*Director of Photography*, *Editor & Pacing*, *Screenwriter & Narrative*, *Audience Strategist*) powered by **Gemini 2.5 Flash** structured JSON output (`GEMINI_API_KEY`) with an automatic local heuristic fallback when no API key is configured.

### Web Interface & Role-Based Workspaces
- **Evaluator Deck (`src/app/evaluador/page.tsx`, `src/components/EvaluationDeck.tsx`):** Interactive Likert (1–5) card deck for fragmented cross-evaluation.
- **Creator Workspace (`src/app/creativo/producto/page.tsx`, `src/app/creativo/cineteam/page.tsx`):** Prototype submission, multimedia upload, live CPSS radar feedback, and AI video analysis history.
- **CPSS Escarapela Visualization (`src/components/EscarapelaChart.tsx`):** Responsive Recharts radar chart displaying *Novedad*, *Resolución*, and *Estilo* scores.
- **Admin Calibration Dashboard (`src/app/admin/page.tsx`, `src/app/admin/facetas/page.tsx`):** Facet management, evaluator expertise tier assignment (5-tier `EvaluatorLevel` enum), role management, database seeding, and one-click CPSS recalibration.
- **Auth & Access Control (`src/context/AuthContext.tsx`, `src/components/RoleGuard.tsx`, `src/app/login/page.tsx`, `src/app/ayuda/page.tsx`):** Firebase Auth integration, real-time Firestore profile sync, role guards (`ADMIN`, `CREATIVO`, `EVALUADOR`), and interactive platform documentation.

### Tech Stack
- **Framework:** Next.js `16.2.2` (App Router & Server Actions), React `19.2.4`, TypeScript `5`
- **Styling & Visualization:** Tailwind CSS `v4`, Recharts `3.8.1`, Lucide React
- **Backend & Persistence:** Firebase Client SDK `12.11.0` & Firebase Admin SDK `13.7.0` (Firestore, Auth, Storage)

### Repository Layout

```text
creative-up/
├── docs/
│   └── MANUAL_CPSS_CREATIVEUP.md   # Technical manual & mathematical specification (ES)
├── public/                         # Static assets & PWA manifest
├── src/
│   ├── actions/                    # Next.js Server Actions (recalibration, products, evaluations, seed, videoAnalysis)
│   ├── app/                        # App Router pages (/admin, /creativo, /evaluador, /login, /ayuda)
│   ├── components/                 # EscarapelaChart, EvaluationDeck, RoleGuard
│   ├── context/                    # AuthContext (Firebase Auth + Firestore profile listener)
│   ├── lib/
│   │   ├── math/creativeCore.ts    # Pure CPSS psychometric equations
│   │   ├── services/               # Fragmented questionnaire service
│   │   ├── firebase.ts             # Firebase Client SDK initialization (ENV-driven)
│   │   ├── firebaseAdmin.ts        # Firebase Admin SDK initialization (file or ENV fallback)
│   │   └── utils.ts                # Class merging & super-admin email helper
│   └── types/database.ts           # Domain types (UserProfile, Facet, Product, Study, Evaluation, VideoAnalysis)
├── .env.example                    # Environment variables template
├── CONTRIBUTING.md                 # Contribution guidelines
└── LICENSE                         # MIT License
```

---

## Quickstart / Installation

### Prerequisites
- **Node.js** `20+` and `npm`
- A **Firebase** project with **Authentication** (Email/Password), **Cloud Firestore**, and **Storage** enabled
- *(Optional)* A **Google Gemini API key** for LLM-powered audiovisual critiques in `src/actions/videoAnalysis.ts`

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/karguil/creativeup.git
cd creativeup

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
```

Edit `.env.local` with your Firebase client configuration (`NEXT_PUBLIC_FIREBASE_*`) and either:
- `FIREBASE_ADMIN_SDK_CONFIG_PATH` pointing to your local Firebase service-account JSON file, **or**
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (recommended for Vercel/serverless deployments).

Optionally set `GEMINI_API_KEY` (otherwise the audiovisual critique module runs its deterministic local fallback) and `NEXT_PUBLIC_SUPER_ADMIN_EMAIL` if you wish to bootstrap an initial `ADMIN` account on first sign-in.

### Available Scripts

```bash
npm run dev     # Start local Next.js development server (http://localhost:3000)
npm run build   # Create production build
npm run start   # Run production build locally
npm run lint    # Run ESLint checks
```

---

## Roadmap

### `v0.1` — Core Prototype Consolidation *(Current Phase)*
- [x] Implement CPSS mathematical core (Eqs. 1, 5–8, 10–11) and batch Firestore recalibration
- [x] Build role-based workspaces (`ADMIN`, `CREATIVO`, `EVALUADOR`) and Escarapela radar visualization
- [x] Harden open-source configuration (env-driven Firebase setup, MIT license, security audit)
- [ ] Add automated unit & property-based tests for `src/lib/math/creativeCore.ts`
- [ ] Decouple the CPSS mathematical package so it can be imported independently of Firebase/Next.js

### `v0.2` — Automated Creativity & Divergent Thinking Benchmarks
- [ ] Publish anonymized synthetic evaluation datasets for reproducible bias/agreement simulations
- [ ] Introduce hybrid **Human + LLM evaluator panels** to benchmark LLM-as-a-Judge bias ($A_i$, $\text{Sesgo}_i$, $s_{DC_j}$) against calibrated human experts
- [ ] Add CSV/JSON experiment export and longitudinal calibration diagnostics

### `v0.3` — Open MCP Servers & Workflow Tooling
- [ ] Expose the CPSS calibration engine and divergent-thinking scoring rubrics as open **Model Context Protocol (MCP)** servers
- [ ] Provide CLI and programmatic SDK hooks for integrating social creativity evaluation into agentic co-creation workflows

---

## Contributing & Documentation

- Contributions from researchers and engineers are warmly welcome — please read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before opening a Pull Request.
- Additional mathematical documentation (in Spanish) is available in [`docs/MANUAL_CPSS_CREATIVEUP.md`](./docs/MANUAL_CPSS_CREATIVEUP.md).
- Released under the [MIT License](./LICENSE).

---

## Citation & Academic Context

If you use **Creative Up** or its CPSS calibration formulation in academic research, benchmarks, or derivative software, please cite this repository and its foundational doctoral thesis:

```bibtex
@software{guillem_aldave_2026_creative_up,
  author       = {Guillem Aldave, Carlos},
  title        = {{Creative Up: Open-Source CPSS Weighted Consensus Platform for Computational Creativity Evaluation}},
  year         = {2026},
  publisher    = {GitHub},
  institution  = {Department of Computer Science and Artificial Intelligence (DCCIA), University of Alicante},
  url          = {https://github.com/karguil/creativeup},
  license      = {MIT}
}

@phdthesis{guillem_aldave_2018_creatividad,
  author       = {Guillem Aldave, Carlos},
  title        = {{Tecnolog{\'i}as de la informaci{\'o}n para medir socialmente la creatividad}},
  school       = {Departamento de Ciencia de la Computaci{\'o}n e Inteligencia Artificial (DCCIA), Universidad de Alicante},
  year         = {2018},
  address      = {Alicante, Spain}
}
```
