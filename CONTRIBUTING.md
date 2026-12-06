# Contributing to Creative Up

Thank you for your interest in contributing to **Creative Up**, an open-source research platform for computational creativity evaluation and human–AI co-creation initiated at the **Department of Computer Science and Artificial Intelligence (DCCIA)**, University of Alicante.

We welcome contributions from researchers, computational creativity practitioners, psychometricians, and software engineers.

## Ways to Contribute

- **Bug Reports & Feature Requests:** Open an issue describing the expected vs. actual behavior, steps to reproduce, and your environment (Node.js version, browser, OS).
- **Psychometric & Mathematical Extensions:** Propose new evaluator calibration models, agreement/bias metrics, alternative weighting functions, or extensions to the CPSS mathematical core in `src/lib/math/creativeCore.ts`. Please include mathematical notation, references to peer-reviewed literature, and deterministic unit tests.
- **Benchmarks & Datasets:** Contribute anonymized synthetic evaluation fixtures or reproducible benchmark scripts for comparing human and LLM evaluators.
- **Code & UI Improvements:** Improve accessibility, TypeScript strictness, server action robustness, or visualization components (`EscarapelaChart`, `EvaluationDeck`).

## Development Workflow

1. **Fork & Clone** the repository and create a dedicated feature branch from `main`:
   ```bash
   git checkout -b feat/short-descriptive-name
   ```
2. **Install dependencies** and configure local environment variables:
   ```bash
   npm install
   cp .env.example .env.local
   ```
   Fill in your own Firebase project credentials in `.env.local`. Never commit `.env.local` or Firebase service account JSON files.
3. **Verify before opening a Pull Request:**
   ```bash
   npm run lint
   npm run build
   ```
4. **Open a Pull Request:**
   - Keep PRs focused and atomic.
   - Explain the motivation and link any related issue.
   - For changes to `src/lib/math/`, document the exact equation(s) and edge-case behavior (e.g., $n \le 1$, zero-variance ratings, missing facets).

## Commit Style

We follow concise [Conventional Commits](https://www.conventionalcommits.org/) prefixes where practical (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).

## Code of Conduct & Scientific Integrity

- Treat all contributors with respect and constructive rigor.
- Clearly distinguish implemented behavior from theoretical proposals or work-in-progress experiments.
- All accepted contributions are licensed under the project's [MIT License](./LICENSE).
