# Changelog

Alle vesentlige endringer i dette prosjektet dokumenteres her.
Formatet er basert pa [Keep a Changelog](https://keepachangelog.com/nb-NO/1.1.0/),
og prosjektet folger [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Lagt til
- axe-tester (`axe-core` som devDependency) for `Modal` og `ConfirmDialog`: ingen tilgjengelighetsbrudd i åpen tilstand, `danger`-variant, `busy` og ventetilstand. Ingen endring i publisert kode. Del av #316.

### Fikset
- `loginPath` i `createAuthProvider` brukes nå av `ProtectedRoute` når ruten ikke har egen `loginPath`-prop. Før ble den ignorert, og redirecten gikk alltid til `/logg-inn`, som fortsatt er standard. `createProtectedRoute` har fått et valgfritt andre argument for det samme. Fixes #380.

### Sikkerhet
- Bumped `undici` 7.29.0 → 7.30.0 for å patche GHSA-2gqq-gqf2-x968, GHSA-2jfj-6hjv-fm6j, GHSA-3wwx-pv8p-q78v, GHSA-3xpg-4rpp-hhhm, GHSA-8436-99hf-9mmv, GHSA-pmjh-fq2x-6v4x, GHSA-r53p-7pc4-xj5r, GHSA-rfgv-xxqx-mfg5, GHSA-rx4f-c7p8-82vq og GHSA-w293-vg96-wgc3.
- Bumped `brace-expansion` 5.0.9 → 5.0.12 for å patche GHSA-6j4f-fj2g-mc7p, GHSA-q2hr-2g5m-vwhr og GHSA-qhr7-859c-m2p7; `overrides`-gulvet er løftet til `^5.0.12`.
- Bumped `source-map-js` 1.2.1 → 1.2.2 for å patche GHSA-68fv-2mgg-jv7q.
- Alle tre er transitive devDependencies. Ingen endring i publisert kode. Fixes #326.
- Bumped `cross-spawn` 7.0.6 → 7.1.2 for å patche GHSA-w3gc-668g-rf8f, GHSA-ghv9-86vm-4v8m og GHSA-m6qr-m48x-3xhh, og `minimatch` 11.0.5 → 11.0.10 for å patche GHSA-cf2h-pxjq-68xw, GHSA-hqmv-qgp3-jx75 og GHSA-c859-jr93-m5j4; `overrides`-gulvet for `minimatch` er løftet til `^11.0.10`. Begge er transitive devDependencies via eslint og typescript-eslint, så ingen endring i publisert kode og ingen pilot-migrering i appene. Del av #361.
- Bumped `vite` 8.3.4 → 8.4.4 og `rolldown` 1.2.14 → 1.5.1 for å patche GHSA-p4f5-76q4-ffq7 (CVE-2026-140097, står på CISA KEV). Begge er transitive devDependencies via vitest, og hullet krever en dev-server som er eksponert på nettet, noe repoet ikke kjører. Ingen endring i publisert kode og ingen pilot-migrering i appene. Fixes #372.
- Bumped `semver` 6.3.1 → 6.3.2 for å patche GHSA-rfgr-cjwv-66j6. Transitiv devDependency, så ingen endring i publisert kode. Del av #374.

## [3.2.0] - 2026-10-04

### Lagt til
- `EmptyState` — tom tilstand med valgfritt ikon, tittel, forklaring og inntil to handlinger (ekte `<button>` eller `<a>` ved `href`).
- `Skeleton` — grå plassholdere for `line`, `table-row` og `card`, med `aria-busy` på beholderen og ingen animasjon ved `prefers-reduced-motion`. Ikke-brytende. Del av styreportal#1184, #317.

## [3.1.0] - 2026-10-04

### Lagt til
- `Modal` — tilgjengelig dialog med `role="dialog"`, `aria-modal`, `aria-labelledby`, fokusfelle, Escape og klikk utenfor (kan slås av) og fokus tilbake til opphavet.
- `ConfirmDialog` — bekreftelsesdialog bygd på `Modal` med innhold som barn, egne knappetekster, `danger`-variant og ventetilstand med dobbeltklikk-vern.
- `ConfirmProvider` og `useConfirm()` — Promise-basert erstatning for `window.confirm()`.
- `showToast(message, type, durationMs?, action?)` — valgfri handling med tekst og tilbakekall («Prøv igjen»). Ikke-brytende. Del av styreportal#1184, #316.

### Sikkerhet
- Bumped `browserslist` for å patche GHSA-73wf-gq98-2v4g og GHSA-c83g-rgw3-j3cx (HIGH).
- Bumped `@humanfs/node` for å patche GHSA-p498-v437-472g (MODERATE).
- Bumped `baseline-browser-mapping` for å patche GHSA-w5vr-8v7q-w6rv (MODERATE).
- Bumped `@babel/core` for å patche GHSA-4x5r-pxfx-6jf8 (LOW).

## [3.0.0] - 2026-09-12

### Fjernet
- **BREAKING:** hele `analytics/`-modulen er fjernet: `AnalyticsProvider`, `useAnalytics`, `TrackClick`, `usePageView`, `anonymizePathname`, `useAnalyticsIdentity` og `AnalyticsIdentitySync` (samt typene `AnalyticsProviderProps`, `TrackClickProps`, `UsePageViewOptions`, `AnalyticsIdentityUser`, `AnalyticsIdentitySyncProps`). Umami-analytics ble avviklet i porteføljen 2026-09-12 (eierbeslutning, tommytv-infra#545), og alle konsumentapper (biologportal#1832, 6810#963, styreportal#1157, maskemester#219, vinforalle#273, smart-casual#1185) har allerede sluttet å importere modulen. Fixes #297.

## [2.2.0] - 2026-08-19

### Endret
- `peerDependencies`/`devDependencies` bytter fra `react-router-dom` til `react-router` (`^7.0.0 || ^8.0.0`) — `react-router-dom` er en re-export-shim som fjernes i react-router v8, mens `react-router` er den stabile pakken som allerede er installert transitivt i alle konsumentapper via `react-router-dom@7.x`. Ikke-brytende for eksisterende apper. Intern bruk (`usePageView.ts`, `ProtectedRoute.tsx`) oppdatert tilsvarende. Merk: `react-router@8.3.0` selv krever `react >=19.2.7`, strengere enn grunnmurs egen `react`-peer-range (`^18.0.0 || ^19.0.0`) — apper fortsatt på React 18 (biologportal, 6810, styreportal) kan dermed kun bruke `^7.0.0`-delen av rangen inntil de også oppgraderer React. Fixes #257.

### Sikkerhet
- Bumped `postcss` 8.5.18 → 8.5.26 for å patche GHSA-fxqj-rqcc-2cmp.
- Bumped `nanoid` 3.3.16 → 3.3.18 for å patche GHSA-2v37-7h3g-55p8.
- Bumped `brace-expansion` 5.0.8 → 5.0.9 for å patche GHSA-rgw5-rvv9-x895.
- Bumped `undici` 7.28.0 → 7.29.0.
- Bumped ESLint group (eslint, @eslint/js, typescript-eslint) med 4 oppdateringer.

## [2.1.0] - 2026-07-03

### Lagt til
- `downloadRequest(path, options?)` — som `blobRequest`, men returnerer `{ blob, filename?, headers }` med filnavn parset fra `Content-Disposition` (RFC 5987 `filename*=UTF-8''...` foretrukket, fallback til vanlig `filename="..."`). Fixes #226.
- `saveBlob(blob, filename)` — helper som laster ned en Blob i nettleseren via objectURL + `<a download>`-klikk, med automatisk opprydding. Fixes #226.
- `parseContentDispositionFilename(header)` — eksportert standalone for de som vil parse headeren selv. Fixes #226.
- `useIssueReport(apiClient, options?)` — headless hook for «rapporter feil»-skjemaer mot grunnmur-backends `POST /issues`. Eier felt-state, FormData-bygging, feltnavn-kontrakt (konsoliderer `consoleLog`/`consoleLogs`-drift til `consoleLogs`, som matcher wire-kontrakten) og klient-side maks-bilder-validering. Eksporterer `CreateIssueResponse`-typen som matcher `GitHubIssueRoutes.kt` 1:1. Fixes #227.
- `usePageView({ transformUrl? })` — ny valgfri opsjon for å transformere pathname før sending (f.eks. anonymisere ID-er/tokens), fanget via ref slik at en ustabil inline-funksjon ikke trigger track() på hver render. Fixes #228.
- `anonymizePathname(pathname)` — eksportert helper for `transformUrl`; superset av tall/UUID → `:id` og lange hex-strenger (32/64 tegn, kontrakt-/delingslenke-tokens) → `:token`. Fixes #228.
- `useAnalyticsIdentity(user, traits?)` og `AnalyticsIdentitySync` (tynn komponent-wrapper) — holder Umami-sesjon synkronisert med innlogget bruker (`identify(user.id, traits)` ved innlogging, `reset()` ved utlogging), med `console.warn` i stedet for kast ved feil. Fixes #228.
- `formatDateLong(date)` — formaterer dato med lang manedsform: `"5. januar 2026"`. Dekker hullet som fikk 6810 til å redefinere hele formatDate-familien lokalt. Fixes #229.

### Dokumentert
- Presisert pageview-semantikk: `usePageView()` kaller Umamis native `track({ url })` (ekte sidevisning), mens `useAnalytics().trackEvent('pageview', {...})` kaller `track(eventName, data)` og registreres som en *custom event* — ikke en sidevisning. README advarer nå eksplisitt mot å bruke `trackEvent` til sidevisninger. Fixes #228.

### Fikset
- `handleErrorResponse()` leser nå `body.error` som fallback hvis `body.message` mangler — matcher grunnmur-backends `StatusPagesConfig`-kontrakt (`{ error }`). `message` foretrekkes fortsatt hvis begge finnes, for bakoverkompatibilitet. Fixes #225.
- `blobRequest()` serialiserte tidligere `options.body` til intet — muterende blob-requests med body ble sendt uten innhold. Deler nå body/CSRF-bygging med `request()` via ny intern `buildJsonRequestInit()`. Fixes #226.

## [2.0.0] - 2026-06-11

### Breaking Changes
- `TrackClick` children-type endret fra `ReactNode` til render prop `(onClick: (e: MouseEvent) => void) => ReactNode`

## [1.1.0] - 2026-06-10

### Lagt til
- `AnalyticsProvider`: ny valgfri prop `isDev?: boolean` (default `false`) erstatter intern `import.meta.env.DEV`-sjekk og den globale `ImportMeta`-augmenteringen. Konsumentapper bør sende `isDev={import.meta.env.DEV}` for å beholde gjeldende opptreden. Fixes #129.

### Forbedret
- `AnalyticsProvider`: `isOptedOut()` cachet via lazy `useState` — unngår gjentatte `localStorage`-kall per render. Fixes #111.

### Fikset
- `formDataRequest()` retrijer nå kun POST — PUT/PATCH/DELETE retrijes ikke (ikke idempotente). Fixes #110.
- brace-expansion bumped til 5.0.6 for å patche GHSA-jxxr-4gwj-5jf2. Fixes #116.

### Fjernet
- `_numberFmtCacheSize` er fjernet fra public API (`lib/formatters`). Symbolet var aldri ment som del av det stabile grensesnittet (underscore-prefiks = intern implementasjonsdetalje), men var ved en feiltakelse eksportert. Closes #156.

## [1.0.2] - 2026-05-20

### Lagt til
- `useAnalytics()` returnerer nå `{ trackEvent, identify, reset }` — de to nye funksjonene ble implementert i commit `538e235` (2026-05-18) men manglet i dokumentasjonen.
  - `identify(userId, attrs?)` — kobler Umami-sesjon til pseudonymisert bruker-ID (hashes lokalt via SHA-256 med per-app salt)
  - `reset()` — tøm session-identifisering ved logout (viktig på delte maskiner)

## [1.0.1] - 2026-05-13

### Lagt til
- `authApi.getSession<TUser>()` — sesjonssjekk mot `/auth/session` (konfigurerbar via `sessionEndpoint`) som returnerer `{ authenticated, user? }`. Lar backend svare 2xx for anonyme brukere slik at nettleseren ikke logger 401 i konsollen (Lighthouse `errors-in-console`).
- `AuthProviderConfig.useSessionEndpoint` — flagg som faar `AuthProvider` til aa bruke `getSession` i stedet for `getMe` ved initial sesjonssjekk. `getMe` beholdes uendret for bakoverkompatibilitet.

### Oppdatert

Dev-dependencies bumpet som del av koordinert frontend-dep-migrasjon (paraply #44, nå fullført):
- `typescript` 5.7.x → 6.0.3 (#52)
- `vitest` 3.x → 4.1.x (#51)
- `jsdom` 26.x → 29.x (#51)
- `eslint` 9.x → 10.2.x (#50)
- `@eslint/js` 9.x → 10.x (#50)

Alle 246 tester passerer, ingen kode-endring trengs. Konsumentapper (biologportal, lo-finans _(arkivert 2026-05-19)_, 6810, styreportal) bør bumpes tilsvarende når de neste gang `npm install`-er grunnmur — ellers kan IDE vise type-warnings på strengere TS 6-inferens.

## [1.0.0] - 2026-04-08

Forste stabile release av `@tommyskogstad/frontend-core`.

### Lagt til

#### API-klient (`createApiClient`)
- Konfigurerbar fetch-wrapper med automatisk CSRF-tokenhandtering
- Stotte for bade cookie-basert og in-memory CSRF
- JSON-serialisering og -deserialisering
- 401-deduplisering med `onUnauthorized` callback
- FormData-stotte for filopplasting
- Strukturert `ApiError`-klasse med statuskode og parsed body

#### Autentisering (`createAuthProvider`, `createAuthApi`)
- Generisk `AuthProvider<TUser>` med typet `useAuth()`-hook
- Factory-pattern for app-spesifikk konfigurasjon
- Auth-API med `requestCode`, `verifyCode`, `getMe`, `logout`
- Automatisk sessjonssjekk ved mount
- Innebygd `ProtectedRoute` fra `createAuthProvider()`
- Konfigurerbare endepunkter for alle auth-operasjoner

#### Komponenter
- **ErrorBoundary** — styling-agnostisk error boundary med render-funksjon og reset-callback
- **ProtectedRoute** — konfigurerbar rutebeskyttelse med rollesjekk, custom loading og redirect

#### React Query (`createQueryClient`)
- Factory for `QueryClient` med fornuftige defaults (staleTime: 5 min, retry: 1, gcTime: 5 min)
- Valgfri peer dependency pa `@tanstack/react-query` ^5.0

#### Formatters
- `formatCurrency` — NOK-formatering med norsk tusenskilletegn
- `formatDate` — datoformatering (dd.mm.yyyy)
- `formatDateTime` — dato med klokkeslett
- `formatNumber` — tallformatering med valgfrie desimaler
- `formatFileSize` — filstorrelse (B, KB, MB, GB, TB)
- `relativeTime` — relativ tid pa norsk ("2 timer siden", "om 3 dager")

#### Delt konfigurasjon
- Eksporterbar ESLint-config (`@tommyskogstad/frontend-core/eslint-config`)
- Base tsconfig (`@tommyskogstad/frontend-core/tsconfig`)

### Teknisk

- TypeScript 5.7+ med strict mode _(bumped til 6.0.3 i [1.0.1])_
- React 18/19 stotte
- react-router-dom ^7.0 (v6-støtte fjernet i #135)
- Vitest + Testing Library for tester
- Publisert til GitHub Packages (privat, `@tommyskogstad` scope)
