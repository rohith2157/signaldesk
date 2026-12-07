# Section 01 — Models & Tools (`MODELS_AND_TOOLS.md`)

| Layer / Need | Exact Library / Tool | License | WHY Chosen | WHERE in Codebase | HOW Implemented |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Framework & Routing** | `vercel/next.js` (`next@15`, React 19) | **MIT** | Matches `mpped.com`'s Next.js App Router architecture; Server Actions + Route Handlers with zero extra backend server | `src/app/**` | App Router layouts for public `(marketing)` and authenticated `/app/*` |
| **Styling & Design System** | `tailwindlabs/tailwindcss` + CSS Custom Properties | **MIT** | Utility layout speed paired with exact `mpped.com` `--ns-*` semantic design tokens for light/dark parity | `src/app/globals.css`, `tailwind.config.ts` | CSS vars (`#0032ff`, `#f3f5f8`, `#0b1330`) mapped to Tailwind theme tokens |
| **Typography** | `EB Garamond` (Google/self-hosted `.woff2`), `Switzer` (Fontshare `.woff2`), `Aptos` fallback stack | **OFL-1.1** / Free | Exact typographic parity with `mpped.com` (`91185af9*.css` & Nov 2026 Aptos 12pt update) | `public/fonts/`, `src/app/layout.tsx` | `next/font/local` for zero-layout-shift self-hosted serving (works 100% offline) |
| **Icons** | `lucide-icons/lucide` (`lucide-react`) | **ISC** | Crisp `1.75px` stroke icons matching `mpped.com`'s minimal line iconography | `src/components/**` | Tree-shaken named imports (`ArrowRight`, `Sparkles`, `ShieldCheck`) |
| **Auth & Hashing** | `next-auth@5` (Auth.js v5) + `@auth/prisma-adapter` + Node `node:crypto` (`scryptSync`, `timingSafeEqual`) | **ISC** / **Node Core (MIT)** | Matches `mpped.com` `/api/auth/session` + OAuth + 12-char Credentials flow with zero external auth SaaS (no Clerk/Auth0 keys) | `src/lib/auth/auth.ts`, `src/middleware.ts`, `src/app/api/auth/demo-session/route.ts` | Salted `scrypt` Credentials + optional Google/Microsoft OAuth + 1-click Demo Evaluator bypass + `!onboardingCompleted` -> `/app/profiler` redirect |
| **Schema Validation** | `zod` | **MIT** | Shared runtime + TypeScript validation across forms, auth, and API boundaries | `src/lib/validators/auth.ts` | Validates 12+ char passwords, email syntax, and CSRF headers |
| **Hero Sky & India Map** | Pure HTML5 `<canvas>` + inline SVG | **Zero deps** | Reproduces `CloudSky` & `ReachGlobe` visual richness without heavy Three.js bundles on `/` | `src/components/landing/CloudSky.tsx` | `requestAnimationFrame` clamped to 30fps + `prefers-reduced-motion` static fallback |

### Offline / Zero-Key Guarantee
- Self-hosting `EB Garamond` and `Switzer` `.woff2` files in `public/fonts/` ensures the app renders identically even with zero internet connection during local review.
- Demo evaluator sign-in works immediately against pre-seeded local PostgreSQL 18 (`localhost:5432`) without Google/Microsoft OAuth secrets.
