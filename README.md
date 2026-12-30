# @tommyskogstad/frontend-core

Felles frontend-bibliotek for Kotlin/Ktor-appene i portefoljen. Tilsvarer `grunnmur` (Kotlin-bibliotek) for backend, men for React/TypeScript frontend.

## Slik fungerer det

```mermaid
%% Avledet fra: src/index.ts, package.json (exports), src/api/apiClient.ts, src/auth/authApi.ts, src/issues/useIssueReport.ts, importene i appenes frontend/src (2026-12-23)
flowchart TB
  apper["Konsumentapper<br/>biologportal, 6810, styreportal, filmhuset"]

  subgraph lib["frontend-core"]
    auth["createAuthProvider<br/>createAuthApi"]
    iss["useIssueReport"]
    api["createApiClient"]
    lokal["Bare i nettleseren:<br/>ErrorBoundary, Modal, EmptyState, Skeleton<br/>Toast og Confirm (provider + hook)<br/>createQueryClient, formatters, saveBlob<br/>eslint-config, tsconfig"]
    auth -- "/auth/*" --> api
    iss -- "/issues" --> api
  end

  be[("Ktor-backend")]

  apper -- "file:-avhengighet" --> lib
  api <-- "/api + sti, cookies med<br/>X-CSRF-Token ved skriving<br/>401 gir onUnauthorized" --> be
```

Appene henter alt fra én pakke. `createApiClient` er det eneste stedet som snakker med
backend: den legger `/api` foran stien, sender cookies med (`credentials: 'include'`) og
legger CSRF-tokenet fra `csrf_token`-cookien (eller fra minnet) i `X-CSRF-Token` på alle
kall som ikke er GET, HEAD eller OPTIONS. Ved 401 kalles `onUnauthorized` bare én gang til
`resetUnauthorizedFlag()` er kjørt. Auth og issue-rapportering bygger på samme klient.

Bruk i appene i dag (fra importene i `frontend/src`):

| App | Henter |
|-----|--------|
| biologportal | `createApiClient`, `ApiError`, `createAuthProvider`, `createQueryClient`, `ErrorBoundary`, `ToastProvider`/`useToast`, `useIssueReport`, `saveBlob`, formatters |
| 6810 | `createApiClient`, `createAuthProvider`, `createQueryClient`, `ErrorBoundary`, `ToastProvider`/`useToast`, `useIssueReport`, `saveBlob`, formatters |
| styreportal | Som over, pluss `createAuthApi`, `ConfirmProvider`/`useConfirm`, `EmptyState`, `Skeleton` og `DownloadResult` |
| filmhuset | `createApiClient`, `ApiError`, `createAuthProvider`, `createQueryClient`, `ErrorBoundary`, `ToastProvider`, `Modal` |

## Installasjon

Pakken publiseres **ikke** til GitHub Packages eller npm. Den konsumeres som et
internt monorepo-lignende oppsett: konsumentappen ligger som et søsken-repo på
disk, og peker til denne mappa via en relativ `file:`-avhengighet.

```json
// I konsumentappens package.json
{
  "dependencies": {
    "@tommyskogstad/frontend-core": "file:../../grunnmur-frontend"
  }
}
```

Etter `npm install` setter npm opp en symlink til denne mappa i konsumentens
`node_modules`. Docker-builds i konsumentappene kopierer hele denne mappa inn
i build-konteksten via `additional_contexts` (se `.dockerignore` under, som
hindrer at konsumentens React-instans kolliderer med en runtime-React fra
denne pakken).

GitHub Packages-publisering var en opprinnelig plan (se issue #1, #6, #18),
men ble aldri fullført — det finnes ingen publish-workflow, og pakken er ikke
søkbar på registeret.

### Peer dependencies

Pakken krever disse som peer dependencies:

| Pakke | Versjon | Obligatorisk |
|-------|---------|-------------|
| `react` | ^18.0 \|\| ^19.0 | Ja |
| `react-dom` | ^18.0 \|\| ^19.0 | Ja |
| `react-router` | ^7.0 \|\| ^8.0 | Ja |
| `@tanstack/react-query` | ^5.0 | Valgfritt |

## Quick start

```tsx
import {
  createApiClient,
  createAuthProvider,
  ErrorBoundary,
  formatCurrency,
} from '@tommyskogstad/frontend-core'

// 1. Opprett API-klient
const api = createApiClient({
  onUnauthorized: () => window.location.href = '/logg-inn',
})

// 2. Opprett auth-provider
interface User { id: number; email: string; role: string }

const { AuthProvider, useAuth, ProtectedRoute } = createAuthProvider<User>({
  apiClient: api,
  loginPath: '/logg-inn',
})

// 3. Bruk i app
function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Routes>
          <Route path="/logg-inn" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>
        </Routes>
      </AuthProvider>
    </ErrorBoundary>
  )
}
```

## API-referanse

### `createApiClient(config?)`

Konfigurerbar fetch-wrapper med CSRF-tokenhandtering, JSON-serialisering, 401-deduplisering og FormData-stotte.

```ts
import { createApiClient } from '@tommyskogstad/frontend-core'
import type { ApiClientConfig, ApiClient, RequestOptions } from '@tommyskogstad/frontend-core'

const api = createApiClient({
  basePath: '/api',              // URL-prefiks (default: '/api')
  csrfSource: 'cookie',         // 'cookie' | 'memory' (default: 'cookie')
  csrfCookieName: 'csrf_token', // Navn pa CSRF-cookie (default: 'csrf_token')
  csrfHeaderName: 'X-CSRF-Token', // Navn pa CSRF-header (default: 'X-CSRF-Token')
  onUnauthorized: (error) => {  // Kalles ved 401 (med deduplisering)
    window.location.href = '/logg-inn'
  },
  retryCount: 2,                // Antall retries ved nettverksfeil, 5xx og 429 — request() retriyer safe methods; formDataRequest() kun POST (default: 0)
  retryDelay: 500,              // Grunnforsinkelse i ms — dobles eksponentielt; Retry-After i sekunder går foran (default: 500)
})
```

**Returnerer `ApiClient`:**

| Metode | Beskrivelse |
|--------|-------------|
| `request<T>(path, options?)` | JSON-request med automatisk CSRF og retry-logikk |
| `formDataRequest<T>(path, formData, method?)` | FormData-request for filopplasting med retry-logikk |
| `blobRequest(path, options?)` | Filnedlasting — returnerer `Blob` med full CSRF/401/retry-håndtering |
| `downloadRequest(path, options?)` | Som `blobRequest`, men returnerer `{ blob, filename?, headers }` — `filename` parses fra `Content-Disposition` |
| `getCsrfToken()` | Hent gjeldende CSRF-token |
| `setCsrfToken(token)` | Sett CSRF-token manuelt (memory-mode) |
| `resetUnauthorizedFlag()` | Resett 401-deduplisering etter re-autentisering |

**Brukseksempler:**

```ts
// GET-request
const users = await api.request<User[]>('/users')

// POST med body
await api.request('/users', {
  method: 'POST',
  body: { name: 'Ola', email: 'ola@example.com' },
})

// Filopplasting
const formData = new FormData()
formData.append('file', file)
await api.formDataRequest('/upload', formData)

// Filnedlasting med filnavn fra Content-Disposition
import { saveBlob } from '@tommyskogstad/frontend-core'

const { blob, filename } = await api.downloadRequest('/rapport/1.pdf')
saveBlob(blob, filename ?? 'rapport.pdf')
```

**`parseContentDispositionFilename(header)`** — samme parser som `downloadRequest`
bruker, for apper som leser headeren selv. Foretrekker `filename*=UTF-8''...`
(RFC 5987) foran `filename="..."`, og gir `undefined` når headeren er `null`
eller mangler filnavn.

```ts
import { parseContentDispositionFilename } from '@tommyskogstad/frontend-core'

parseContentDispositionFilename('attachment; filename="rapport.pdf"') // 'rapport.pdf'
```

**`ApiError`** — strukturert feilklasse:

```ts
import { ApiError } from '@tommyskogstad/frontend-core'

try {
  await api.request('/protected')
} catch (error) {
  if (error instanceof ApiError) {
    console.log(error.status)     // 403
    console.log(error.statusText) // "Forbidden"
    console.log(error.body)       // { message: "Ingen tilgang" }
    console.log(error.is(403))    // true
  }
}
```

`error.message` leses fra `body.message`, med fallback til `body.error` —
grunnmur-backends `StatusPagesConfig` sender `{ error }`, ikke `{ message }`.

---

### `createAuthProvider<TUser>(config)`

Factory-funksjon som oppretter en typet AuthProvider, useAuth-hook og ProtectedRoute bundet til en felles auth-kontekst.

```ts
import { createAuthProvider } from '@tommyskogstad/frontend-core'
import type { AuthProviderConfig, AuthContextValue } from '@tommyskogstad/frontend-core'

interface MyUser { id: number; email: string; role: string }

const { AuthProvider, useAuth, ProtectedRoute } = createAuthProvider<MyUser>({
  apiClient: api,                         // API-klient fra createApiClient()
  loginPath: '/logg-inn',                 // Hvor ProtectedRoute sender uinnloggede (default: '/logg-inn')
  onLogout: () => queryClient.clear(),    // Callback ved utlogging
  onSessionError: (error) => {            // Callback for uventede sesjonsfeil (network/5xx)
    logErrorToServer(error)               // Kalles når sessjonssjekk feiler (ikke 401)
  },
  parseUser: (data) => data as MyUser,    // Custom parsing av /me-respons
  // Unngå 401-logging i konsollen (krever at backend returnerer 2xx på /auth/session):
  useSessionEndpoint: true,               // Bruk session-endepunkt i stedet for /me
  // Valgfrie endepunkt-overrides:
  requestCodeEndpoint: '/auth/request-code',  // default
  verifyCodeEndpoint: '/auth/verify-code',    // default
  meEndpoint: '/auth/me',                     // default
  logoutEndpoint: '/auth/logout',             // default
  sessionEndpoint: '/auth/session',           // default
})
```

**Session-endepunkt** — når `useSessionEndpoint: true`, kaller `AuthProvider`
`sessionEndpoint` i stedet for `meEndpoint` ved initial sesjonssjekk.
Backend må da returnere 2xx med `{ authenticated: boolean, user?: TUser }`
slik at nettleseren ikke logger 401-nettverksfeil i konsollen for anonyme
brukere (Lighthouse `errors-in-console`). `getMe` beholdes uendret for
bakoverkompatibilitet.

**`onSessionError`** — valgfri callback som kalles når sessjonssjekk feiler med
en *uventet* feil (nettverksfeil, 5xx osv.). Kalles IKKE på 401 (som er forventet
og betyr at brukeren ikke er innlogget). Brukes til å loggføre eller håndtere
feil som bør få oppmerksomhet:

```ts
// Autentisert respons
{ "authenticated": true, "user": { "id": 1, "email": "ola@example.com" } }

// Anonym respons (fortsatt HTTP 200)
{ "authenticated": false }
```

**`AuthProvider`** — wrapper-komponent som handterer sesjon:

```tsx
<AuthProvider>
  <App />
</AuthProvider>
```

**`useAuth()`** — hook som returnerer `AuthContextValue<TUser>`:

| Felt | Type | Beskrivelse |
|------|------|-------------|
| `user` | `TUser \| null` | Innlogget bruker |
| `isAuthenticated` | `boolean` | Om bruker er innlogget |
| `isLoading` | `boolean` | Om initial sessjonssjekk pagar |
| `login(email, code)` | `Promise<LoginResponse>` | Logg inn med e-post og engangskode |
| `logout()` | `Promise<void>` | Logg ut |
| `refreshUser()` | `Promise<void>` | Hent brukerinfo pa nytt |

```tsx
function Dashboard() {
  const { user, logout } = useAuth()
  return (
    <div>
      <p>Velkommen, {user?.email}</p>
      <button onClick={logout}>Logg ut</button>
    </div>
  )
}
```

---

### `createAuthApi(apiClient, config?)`

Lavniva auth-API for apper som trenger direkte kontroll over auth-flyten uten AuthProvider.

```ts
import { createAuthApi } from '@tommyskogstad/frontend-core'
import type { AuthApi, AuthApiConfig, LoginResponse } from '@tommyskogstad/frontend-core'

const authApi = createAuthApi(api, {
  requestCodeEndpoint: '/auth/request-code',
  verifyCodeEndpoint: '/auth/verify-code',
  meEndpoint: '/auth/me',
  logoutEndpoint: '/auth/logout',
  sessionEndpoint: '/auth/session',
})

await authApi.requestCode('ola@example.com')
const result = await authApi.verifyCode('ola@example.com', '123456')
const user = await authApi.getMe<MyUser>()
const session = await authApi.getSession<MyUser>() // { authenticated, user? }
await authApi.logout()
```

`getSession` kaller `sessionEndpoint`, som svarer 2xx både for innloggede og
anonyme brukere.

---

### `ErrorBoundary`

Styling-agnostisk error boundary som fanger ubehandlede feil i React-komponenttreet.

```tsx
import { ErrorBoundary } from '@tommyskogstad/frontend-core'
import type { ErrorBoundaryProps } from '@tommyskogstad/frontend-core'

// Standard fallback (viser "Noe gikk galt" med reset-knapp)
<ErrorBoundary>
  <App />
</ErrorBoundary>

// Custom render-funksjon med reset
<ErrorBoundary
  fallback={(error, reset) => (
    <div className="error-page">
      <p>Feil: {error.message}</p>
      <button onClick={reset}>Prov igjen</button>
    </div>
  )}
  onError={(error, info) => loggTilServer(error)}
  className="error-wrapper"
>
  <App />
</ErrorBoundary>
```

| Prop | Type | Beskrivelse |
|------|------|-------------|
| `children` | `ReactNode` | Barn som beskyttes |
| `fallback` | `ReactNode \| (error, reset) => ReactNode` | Fallback-UI |
| `onError` | `(error, errorInfo) => void` | Logging-callback |
| `className` | `string` | CSS-klasse pa wrapper ved feil |

---

### `ToastProvider` og `useToast()`

Toast-varsler for brukerfeedback (success, error, info) med auto-dismiss og styling via Tailwind.

```tsx
import { ToastProvider, useToast } from '@tommyskogstad/frontend-core'

// Wrap app-roten
<ToastProvider>
  <App />
</ToastProvider>

// Bruk i komponenter
function MyComponent() {
  const { showToast, removeToast } = useToast()

  const handleClick = () => {
    const id = showToast('Operasjonen lyktes!', 'success')
    // Du kan nå bruke id til å avvise toast programmatisk ved behov
  }

  return <button onClick={handleClick}>Gjør noe</button>
}
```

**API:**

| Funksjon | Beskrivelse |
|----------|-------------|
| `showToast(message, type, durationMs?, action?)` | Viser en toast-varsling (returnerer toast ID; auto-dismiss etter 4s eller custom duration; valgfri handling) |
| `removeToast(id)` | Fjerner en toast programmatisk ved hjelp av ID |

**Typer:**

- `type: 'success' \| 'error' \| 'info'` — styrer farge og ikon
- `durationMs?: number` — auto-dismiss varighet i millisekunder (default: 4000)
- `action?: { label: string, onClick: () => void }` — valgfri handlingsknapp, f.eks. «Prøv igjen» på en feilmelding. Toasten fjernes når knappen er trykket.

```tsx
showToast('Lagring feilet', 'error', 8000, { label: 'Prøv igjen', onClick: save })
```

**Egenskaper:**
- Fixed positioning (bottom-right)
- Auto-dismiss etter 4 sekunder (konfigurerbar)
- Lukk-knapp for manuell dismiss
- Ikoner: ✓ (success), ⚠ (error), ℹ (info)
- ARIA-live region for skjermlesere

---

### `Modal`

Tilgjengelig modal-dialog: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` mot tittelen, fokusfelle (Tab og Shift+Tab går rundt inne i dialogen), Escape lukker, klikk utenfor lukker, og fokus går tilbake til elementet som åpnet dialogen. Rendres i en portal på `document.body`. Styling via Tailwind, som `ToastProvider`.

```tsx
import { Modal } from '@tommyskogstad/frontend-core'

<Modal open={open} title="Rediger medlem" onClose={() => setOpen(false)} footer={<button onClick={save}>Lagre</button>}>
  <input aria-label="Navn" />
</Modal>
```

| Prop | Type | Beskrivelse |
|------|------|-------------|
| `open` | `boolean` | Om dialogen vises |
| `onClose` | `() => void` | Kalles ved Escape eller klikk utenfor |
| `title` | `ReactNode` | Tittel, knyttet til dialogen via `aria-labelledby` |
| `children` | `ReactNode` | Innhold |
| `footer` | `ReactNode` | Bunnlinje, typisk knapper |
| `closeOnEscape` | `boolean` | Lukk på Escape (default `true`) |
| `closeOnOverlayClick` | `boolean` | Lukk ved klikk utenfor (default `true`) |
| `initialFocusRef` | `RefObject<HTMLElement>` | Element som får fokus ved åpning (default første fokuserbare) |
| `busy` | `boolean` | Setter `aria-busy` på dialogen |
| `className` | `string` | Ekstra klasser på dialogboksen |

---

### `ConfirmDialog`

Bekreftelsesdialog bygd på `Modal`. Innholdet er barn, så appen kan liste hva som skjer. Er `onConfirm` async, vises ventetilstand (knappene deaktiveres, `aria-busy`) til promiset er ferdig, og dobbeltklikk hindres. Escape og klikk utenfor avbryter ikke mens handlingen kjører. Kaster `onConfirm`, forblir dialogen åpen og ventetilstanden nullstilles; feilen håndteres av appen.

```tsx
import { ConfirmDialog } from '@tommyskogstad/frontend-core'

<ConfirmDialog
  open={open}
  title="Slette medlem?"
  variant="danger"
  confirmLabel="Slett"
  onConfirm={async () => { await api.delete(`/medlemmer/${id}`); setOpen(false) }}
  onCancel={() => setOpen(false)}
>
  Medlemmet og alle stemmer fjernes.
</ConfirmDialog>
```

| Prop | Type | Beskrivelse |
|------|------|-------------|
| `open` | `boolean` | Om dialogen vises |
| `title` | `ReactNode` | Tittel |
| `children` | `ReactNode` | Innhold |
| `confirmLabel` / `cancelLabel` | `string` | Knappetekster (default «Bekreft» / «Avbryt») |
| `variant` | `'default' \| 'danger'` | `danger` markerer bekreft-knappen (`data-variant="danger"`) og gir fokus til avbryt |
| `busy` | `boolean` | Ytre ventetilstand, i tillegg til den fra et async `onConfirm` |
| `onConfirm` | `() => void \| Promise<void>` | Kalles ved bekreft |
| `onCancel` | `() => void` | Kalles ved avbryt, Escape eller klikk utenfor |
| `closeOnOverlayClick` | `boolean` | Default `true` |

---

### `EmptyState`

Tom tilstand for lister og sider: valgfritt ikon (skjules for skjermlesere), tittel, forklaring og inntil to handlinger. En handling med `href` blir en `<a>`, ellers en `<button>`. Den første handlingen er primær; flere enn to ignoreres.

```tsx
import { EmptyState } from '@tommyskogstad/frontend-core'

<EmptyState
  title="Ingen medlemmer ennå"
  description="Legg til det første medlemmet for å komme i gang."
  actions={[{ label: 'Legg til medlem', onClick: openForm }, { label: 'Les mer', href: '/hjelp' }]}
/>
```

| Prop | Type | Beskrivelse |
|------|------|-------------|
| `icon` | `ReactNode` | Valgfritt ikon |
| `title` | `ReactNode` | Tittel |
| `description` | `ReactNode` | Forklaring |
| `actions` | `{ label, onClick?, href? }[]` | Inntil to handlinger |
| `headingLevel` | `2 \| 3 \| 4` | Nivå på tittelen (default 2) |
| `className` | `string` | Ekstra klasser |

---

### `Skeleton`

Grå plassholdere mens innhold lastes. Beholderen har `role="status"`, `aria-busy="true"` og `aria-label`; plassholderne skjules for skjermlesere. Pulsen slås av ved `prefers-reduced-motion` via Tailwinds `motion-reduce:animate-none`.

```tsx
import { Skeleton } from '@tommyskogstad/frontend-core'

{isLoading ? <Skeleton variant="table-row" count={5} columns={4} label="Laster medlemmer" /> : <Tabell />}
```

| Prop | Type | Beskrivelse |
|------|------|-------------|
| `variant` | `'line' \| 'table-row' \| 'card'` | Form (default `line`) |
| `count` | `number` | Antall linjer, rader eller kort (default 1) |
| `columns` | `number` | Celler per rad for `table-row` (default 4) |
| `label` | `string` | Tilgjengelig navn (default «Laster») |
| `className` | `string` | Ekstra klasser |

---

### `ConfirmProvider` og `useConfirm()`

Promise-basert erstatning for `window.confirm()`. `useConfirm()` returnerer en funksjon som viser en `ConfirmDialog` og løser til `true` ved bekreft og `false` ved avbryt, Escape eller klikk utenfor. Starter du en ny bekreftelse mens en annen er åpen, løses den første til `false`.

```tsx
import { ConfirmProvider, useConfirm } from '@tommyskogstad/frontend-core'

// Wrap app-roten
<ConfirmProvider>
  <App />
</ConfirmProvider>

// Før: if (!confirm('Slette medlemmet?')) return
const confirm = useConfirm()

const handleDelete = async () => {
  if (!(await confirm({ title: 'Slette medlemmet?', message: 'Alle stemmer fjernes.', confirmLabel: 'Slett', variant: 'danger' }))) return
  await api.delete(`/medlemmer/${id}`)
}

// Kortform: en ren streng blir meldingen
if (!(await confirm('Slette medlemmet?'))) return
```

`ConfirmOptions`: `title?`, `message?`, `confirmLabel?`, `cancelLabel?`, `variant?`.

---

### `createProtectedRoute<TUser>(useAuth)`

Factory-funksjon for rutebeskyttelse. Returneres automatisk fra `createAuthProvider()`, men kan ogsa brukes separat.

```tsx
import { createProtectedRoute } from '@tommyskogstad/frontend-core'
import type { ProtectedRouteProps } from '@tommyskogstad/frontend-core'

const ProtectedRoute = createProtectedRoute(useAuth)
// Valgfritt andre argument setter standard innloggingssti:
// createProtectedRoute(useAuth, '/login')

// Som layout-route
<Route element={<ProtectedRoute />}>
  <Route path="/dashboard" element={<Dashboard />} />
</Route>

// Med rollesjekk
<Route element={<ProtectedRoute roleCheck={(u) => u.role === 'admin'} />}>
  <Route path="/admin" element={<Admin />} />
</Route>

// Med custom loading-komponent
<Route element={<ProtectedRoute loadingComponent={<Spinner />} />}>
  <Route path="/profil" element={<Profil />} />
</Route>
```

| Prop | Type | Default | Beskrivelse |
|------|------|---------|-------------|
| `loginPath` | `string` | Andre argument til `createProtectedRoute` (`createAuthProvider()` fyller inn sin `loginPath`), ellers `'/logg-inn'` | Redirect ved uautentisert |
| `roleCheck` | `(user: TUser) => boolean` | — | Valgfri rollesjekk |
| `unauthorizedPath` | `string` | `loginPath` | Redirect ved feilet rollesjekk |
| `loadingComponent` | `ReactNode` | `null` | Vises under sessjonssjekk |

---

### `createQueryClient(overrides?)`

Oppretter en `@tanstack/react-query` QueryClient med fornuftige defaults.

```ts
import { createQueryClient } from '@tommyskogstad/frontend-core'

const queryClient = createQueryClient()
// Defaults: staleTime: 5min, retry: 1, gcTime: 5min

// Med overrides
const queryClient = createQueryClient({
  queries: { staleTime: 60_000 },
  mutations: { retry: 0 },
})
```

Krever `@tanstack/react-query` ^5.0 som peer dependency (valgfritt).

---

### Formatters

Norske formatters som bruker `nb-NO` locale via Intl API-er.

```ts
import {
  formatCurrency,
  formatDate,
  formatDateLong,
  formatDateTime,
  formatNumber,
  formatFileSize,
  relativeTime,
} from '@tommyskogstad/frontend-core'
```

| Funksjon | Eksempel input | Eksempel output |
|----------|---------------|-----------------|
| `formatCurrency(amount)` | `1234.5` | `1 234,50 kr` |
| `formatDate(date)` | `'2026-04-08'` | `08.04.2026` |
| `formatDateLong(date)` | `'2026-01-05'` | `5. januar 2026` |
| `formatDateTime(date)` | `'2026-04-08T14:30:00'` | `08.04.2026, 14:30` |
| `formatNumber(num, decimals?)` | `1234567, 2` | `1 234 567,00` |
| `formatFileSize(bytes)` | `1536` | `1,5 KB` |
| `relativeTime(date)` | `new Date(Date.now() - 7200000)` | `2 timer siden` |

Alle funksjoner returnerer tankestrek (`–`) for ugyldig input.

**Viktig:** Modulen cacher Intl-instanser modul-globalt for ytelse og er designet for single-locale browser-miljøer (`nb-NO`). For SSR med per-request locale kreves refaktor til factory-funksjoner. Ved testing med stubbed `Intl` bruker du `vi.resetModules()` + dynamisk import for å isolere modulen per test.

---

### `VERSION`

Pakkeversjon synkronisert med `package.json`.

```ts
import { VERSION } from '@tommyskogstad/frontend-core'

console.log(VERSION) // e.g. "1.2.3"
```

---

### `useIssueReport(apiClient, options?)`

Headless hook for «rapporter feil»-skjemaer mot grunnmur-backends `POST /issues`
(`GitHubIssueRoutes.kt`). Eier felt-state, FormData-bygging, feltnavn-kontrakt og
klient-side maks-bilder-validering — UI/styling forblir appens ansvar.

```tsx
import { useIssueReport } from '@tommyskogstad/frontend-core'

function ReportIssuePage() {
  const issueReport = useIssueReport(apiClient, { labels: ['brukerrapportert'] })

  if (issueReport.result) {
    return <p>Takk! Se <a href={issueReport.result.issueUrl}>issue #{issueReport.result.issueNumber}</a></p>
  }

  return (
    <form onSubmit={issueReport.submit}>
      <input required value={issueReport.title} onChange={e => issueReport.setTitle(e.target.value)} />
      <textarea required value={issueReport.description} onChange={e => issueReport.setDescription(e.target.value)} />
      <input required value={issueReport.senderName} onChange={e => issueReport.setSenderName(e.target.value)} />
      <input required type="email" value={issueReport.senderEmail} onChange={e => issueReport.setSenderEmail(e.target.value)} />
      <textarea value={issueReport.consoleLogs} onChange={e => issueReport.setConsoleLogs(e.target.value)} />
      <input type="file" multiple accept="image/*" onChange={e => issueReport.handleImageChange(e.target.files)} />
      {issueReport.imageError && <p>{issueReport.imageError}</p>}
      {issueReport.error && <p>{issueReport.error}</p>}
      <button disabled={issueReport.submitting}>{issueReport.submitting ? 'Sender...' : 'Send inn'}</button>
    </form>
  )
}
```

**`options`:**

| Felt | Type | Default | Beskrivelse |
|------|------|---------|-------------|
| `path` | `string` | `'/issues'` | API-sti for issue-endepunktet |
| `maxImages` | `number` | `3` | Maks antall bilder klient-side — bør matche backendens `maxImagesPerRequest` |
| `labels` | `string[]` | — | Ekstra GitHub-labels sendt med issuen (kommaseparert i FormData) |

`apiClient` trenger kun `formDataRequest` — en full `ApiClient` fra `createApiClient()` fungerer direkte.

`submit(e?)` kan brukes rett som `onSubmit` (kaller `e.preventDefault()` selv). Den kaster ikke ved feil — feilmeldingen leses fra `error` etterpå. `CreateIssueResponse` (`{ issueNumber, issueUrl, imageUrls }`) matcher backendens DTO 1:1.

---

### Delt konfigurasjon

Pakken eksporterer ogsa ESLint-config og base tsconfig for konsistent oppsett pa tvers av apper.

#### ESLint-config

```js
// eslint.config.js i din app
import grunnmurConfig from '@tommyskogstad/frontend-core/eslint-config'

export default [
  ...grunnmurConfig,
  // App-spesifikke overrides her
]
```

#### Base tsconfig

```json
// tsconfig.json i din app
{
  "extends": "@tommyskogstad/frontend-core/tsconfig",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

## Konfigurasjon per app

### Grunnleggende oppsett

```ts
const api = createApiClient({
  onUnauthorized: () => navigate('/logg-inn'),
})

const { AuthProvider, useAuth, ProtectedRoute } = createAuthProvider<User>({
  apiClient: api,
  loginPath: '/logg-inn',
})
```

### CSRF fra cookie (alle appene i dag)

biologportal, 6810 og styreportal bruker alle `csrfSource: 'cookie'` (som også er
standard). Klienten leser `csrf_token`-cookien på hvert kall og legger verdien i
`X-CSRF-Token` på kall som ikke er GET, HEAD eller OPTIONS. Appen trenger ikke gjøre
noe etter innlogging.

```ts
const api = createApiClient({
  basePath: API_BASE,
  csrfSource: 'cookie',
  onUnauthorized: () => navigate('/logg-inn'),
})
```

### CSRF i minnet (`csrfSource: 'memory'`)

Ingen av appene bruker dette i dag. Med `csrfSource: 'memory'` leser klienten ikke
cookien, og appen må selv sette tokenet, for eksempel fra `verifyCode`-svaret.
`setCsrfToken()` virker bare i denne modusen. I cookie-modus gjør kallet ingenting
og gir en advarsel i konsollen i dev.

```ts
const api = createApiClient({
  csrfSource: 'memory',
  onUnauthorized: () => navigate('/logg-inn'),
})

// Etter login: sett CSRF-token fra respons
const result = await authApi.verifyCode(email, code)
if (result.csrfToken) {
  api.setCsrfToken(result.csrfToken)
}
```

### biologportal (React Query + TOTP)

```ts
const queryClient = createQueryClient()

const api = createApiClient({
  onUnauthorized: () => {
    queryClient.clear()
    navigate('/logg-inn')
  },
})

const { AuthProvider, useAuth, ProtectedRoute } = createAuthProvider<Observer>({
  apiClient: api,
  loginPath: '/logg-inn',
  onLogout: () => queryClient.clear(),
})
```

### styreportal (multi-tenant med rollesjekk)

```tsx
const { AuthProvider, useAuth, ProtectedRoute } = createAuthProvider<TenantUser>({
  apiClient: api,
  loginPath: '/logg-inn',
  parseUser: (data) => parseTenantUser(data),
})

// Admin-ruter
<Route element={<ProtectedRoute roleCheck={(u) => u.role === 'admin'} />}>
  <Route path="/admin/*" element={<AdminPanel />} />
</Route>
```

### Objekt-stil API (api.get/api.post)

```ts
// Hvis appen bruker api.get/api.post-stil i stedet for apiClient.request direkte,
// wrapp apiClient slik:
const apiClient = createApiClient({ ... })

const api = {
  get: <T>(path: string) => apiClient.request<T>(path),
  post: <T>(path: string, body: unknown) => apiClient.request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body: unknown) => apiClient.request<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string) => apiClient.request<T>(path, { method: 'DELETE' }),
}
```

## Migreringsguide

### Fra app-spesifikk apiClient

**For:**
```ts
// Hver app hadde sin egen apiClient.ts (~185 linjer)
const response = await fetch('/api/users', {
  headers: { 'X-CSRF-Token': getCsrfToken() },
  credentials: 'include',
})
```

**Etter:**
```ts
import { createApiClient } from '@tommyskogstad/frontend-core'

const api = createApiClient()
const users = await api.request<User[]>('/users')
```

### Fra app-spesifikk AuthContext

**For:**
```tsx
// Hver app hadde sin egen AuthContext.tsx (~83-135 linjer)
const AuthContext = createContext(...)
export function AuthProvider({ children }) { ... }
export function useAuth() { ... }
```

**Etter:**
```tsx
import { createAuthProvider } from '@tommyskogstad/frontend-core'

const { AuthProvider, useAuth, ProtectedRoute } = createAuthProvider<MyUser>({
  apiClient: api,
  loginPath: '/logg-inn',
})
```

### Fra app-spesifikk ErrorBoundary

**For:**
```tsx
// Hardkodede Tailwind-klasser
<div className="flex flex-col items-center p-8">
  <h1>Noe gikk galt</h1>
</div>
```

**Etter:**
```tsx
import { ErrorBoundary } from '@tommyskogstad/frontend-core'

<ErrorBoundary
  fallback={(error, reset) => (
    <div className="flex flex-col items-center p-8">
      <h1>Noe gikk galt</h1>
      <button onClick={reset}>Prov igjen</button>
    </div>
  )}
>
  <App />
</ErrorBoundary>
```

## Utvikling

```bash
npm install              # Installer avhengigheter
npm run build            # Bygg til dist/
npm test                 # Kjor tester
npm run test:watch       # Kjor tester i watch-modus
npm run typecheck:test   # Type-check test-filer mot tsconfig.test.json
npm run lint             # ESLint
```

### dist/ må alltid være fresh

CI kjører `npm run build` og verifiserer at `dist/` matcher — hvis dist/ er utdatert, feiler build-validering. Når du endrer kildekode:

```bash
npm run build    # Rebuild dist/
git add dist/    # Commit built artifacts
git commit -m "rebuild dist/"
```

Hvis CI feiler med "dist/ er utdatert", kjør `npm run build` og commit endringene.

## Lisens

Privat — kun for intern bruk i portefoljen.
