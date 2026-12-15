# SafeWeb Simulation Module — Technical Administrator Guide / Przewodnik Administratora Technicznego

[PL — Wersja polska](#wersja-polska) | [EN — English version](#english-version)

---

## Wersja polska

### 1. Lokalizacja plików i architektura proxy

Moduł symulacji (WP4) jest serwowany niezależnie od głównego bundla React SPA, co umożliwia jego podmianę bez przebudowy i ponownego wdrażania aplikacji SafeWeb.

- **Katalog plików symulacji na serwerze:** `/var/app/safe-web/cdn/simulation/`
  - Domyślny plik modułu: `/var/app/safe-web/cdn/simulation/Elena_ILE.html`
  - Opcjonalny plik konfiguracji runtime: `/var/app/safe-web/cdn/simulation/simulation-config.json`
- **Konfiguracja systemowego Nginx (`/etc/nginx/sites-available/default`):**
  - Reguła `location ~ ^/simulation/(.+)$` mapuje żądania `/simulation/<plik>` bezpośrednio do `/var/app/safe-web/cdn/simulation/$1` z nagłówkami:
    - `Cache-Control: no-cache, must-revalidate`
    - `X-Content-Type-Options: nosniff`
    - `X-Frame-Options: SAMEORIGIN`
  - Dokładna ścieżka `/simulation` (oraz `/simulation/`) trafia do `location /` (`try_files $uri /index.html;`) i jest obsługiwana przez React SPA (strona kontenera `Simulation`).

---

### 2. Standardowy proces aktualizacji modułu (4 kroki)

1. **Odbiór pliku:** Pobierz nową wersję samowystarczalnego pliku HTML (np. `Elena_ILE.html`) od partnera merytorycznego.
2. **Weryfikacja bezpieczeństwa i kompatybilności:**
   - Upewnij się, że moduł jest pojedynczym plikiem HTML niewymagającym dostępu do `window.localStorage`, `sessionStorage`, `document.cookie` ani `window.parent` / `window.top`.
   - Zweryfikuj działanie w trybie izolacji `sandbox="allow-scripts"` (bez `allow-same-origin` oraz bez dodatkowych uprawnień typu `allow-forms` lub `allow-popups`, jeśli nie są wymagane przez architekturę).
3. **Podmiana pliku na serwerze:**
   - Wykonaj kopię zapasową dotychczasowego pliku (np. `Elena_ILE.html.bak`) poza katalogiem produkcyjnym lub pod inną nazwą.
   - Skopiuj nowy plik do `/var/app/safe-web/cdn/simulation/Elena_ILE.html` (z uprawnieniami odczytu dla użytkownika `www-data` / Nginx). Restart usługi Nginx nie jest wymagany.
4. **Weryfikacja odświeżenia cache przeglądarki:**
   - Przy żądaniu strony `/simulation` frontend wykonuje zapytanie `GET /simulation/Elena_ILE.html` (`cache: "no-store"`) i automatycznie dokleja parametr `?v=<tag>` na podstawie nagłówka `ETag` lub `Last-Modified` zwróconego przez Nginx.
   - Opcjonalnie możesz jawnie wymusić wersję poprzez pole `"version"` w pliku `/var/app/safe-web/cdn/simulation/simulation-config.json`:
     ```json
     {
       "url": "/simulation/Elena_ILE.html",
       "version": "2026.12.1"
     }
     ```

---

### 3. Przełączenie źródła symulacji na zewnętrzny URL partnera

Przełączenie na zewnętrzny adres hostowany przez partnera **nie wymaga przebudowywania kodu SafeWeb**:

- **Opcja A — konfiguracja runtime (`simulation-config.json`, zalecana):**
  Utwórz lub zaktualizuj `/var/app/safe-web/cdn/simulation/simulation-config.json`:
  ```json
  {
    "url": "https://partner-domain.example/simulation/Elena_ILE.html",
    "version": "1.0.0"
  }
  ```
  Zmiana działa natychmiast po zapisaniu pliku.

- **Opcja B — zmienna środowiskowa podczas budowania (`VITE_APP_SIMULATION_URL`):**
  Ustaw `VITE_APP_SIMULATION_URL` (oraz opcjonalnie `VITE_APP_SIMULATION_VERSION`) przed uruchomieniem `vite build`. Gdy `VITE_APP_SIMULATION_URL` jest ustawione, ma pierwszeństwo przed `simulation-config.json`.

> **Uwaga:** Zewnętrzny serwer musi zezwalać na osadzanie w `<iframe>` (brak blokującego `X-Frame-Options: DENY` lub `Content-Security-Policy: frame-ancestors 'none'`).

---

### 4. Izolacja bezpieczeństwa

- `<iframe>` na stronie `/simulation` uruchamiany jest z atrybutami:
  - `sandbox="allow-scripts"` (**celowo bez `allow-same-origin`**),
  - `referrerPolicy="no-referrer"`,
  - `allow=""`.
- Brak `allow-same-origin` sprawia, że przeglądarka traktuje zawartość `<iframe>` jako unikalne, odizolowane pochodzenie (`opaque origin`).
- Skrypty wewnątrz symulacji **nie mają dostępu** do `localStorage`, `sessionStorage`, ciasteczek ani tokenów JWT zalogowanego użytkownika SafeWeb, jak również nie mogą modyfikować DOM aplikacji nadrzędnej.

---

## English version

### 1. Server File Locations and Proxy Architecture

The simulation module (WP4) is served independently from the main React SPA bundle so it can be replaced without rebuilding or redeploying the SafeWeb frontend.

- **Simulation directory on the server:** `/var/app/safe-web/cdn/simulation/`
  - Default module file: `/var/app/safe-web/cdn/simulation/Elena_ILE.html`
  - Optional runtime configuration file: `/var/app/safe-web/cdn/simulation/simulation-config.json`
- **System Nginx configuration (`/etc/nginx/sites-available/default`):**
  - `location ~ ^/simulation/(.+)$` maps `/simulation/<file>` requests directly to `/var/app/safe-web/cdn/simulation/$1` with headers:
    - `Cache-Control: no-cache, must-revalidate`
    - `X-Content-Type-Options: nosniff`
    - `X-Frame-Options: SAMEORIGIN`
  - The exact route `/simulation` (and `/simulation/`) falls through to `location /` (`try_files $uri /index.html;`) and is handled by the React SPA (`Simulation` container page).

---

### 2. Standard 4-Step Module Update Process

1. **Receive the file:** Obtain the updated self-contained HTML simulation file (e.g., `Elena_ILE.html`) from the content partner.
2. **Verify security and compatibility:**
   - Confirm the module is self-contained and does not rely on `window.localStorage`, `sessionStorage`, `document.cookie`, or direct access to `window.parent` / `window.top`.
   - Verify it operates properly under `sandbox="allow-scripts"` (without `allow-same-origin`).
3. **Replace the file on the server:**
   - Back up the previous file outside the active path if needed.
   - Replace `/var/app/safe-web/cdn/simulation/Elena_ILE.html` with readable permissions for the Nginx service (`www-data`). Restarting Nginx is not required.
4. **Verify browser cache refresh:**
   - When opening `/simulation`, the frontend executes `GET /simulation/Elena_ILE.html` (`cache: "no-store"`) and appends a `?v=<tag>` query token derived automatically from the `ETag` or `Last-Modified` response header.
   - Optionally, set an explicit `"version"` in `/var/app/safe-web/cdn/simulation/simulation-config.json`:
     ```json
     {
       "url": "/simulation/Elena_ILE.html",
       "version": "2026.12.1"
     }
     ```

---

### 3. Switching to an External Partner-Hosted URL

Switching the simulation source to an external URL **does not require rebuilding SafeWeb**:

- **Option A — Runtime config (`simulation-config.json`, recommended):**
  Create or update `/var/app/safe-web/cdn/simulation/simulation-config.json`:
  ```json
  {
    "url": "https://partner-domain.example/simulation/Elena_ILE.html",
    "version": "1.0.0"
  }
  ```
  Changes take effect immediately on the next page load.

- **Option B — Build-time environment variable (`VITE_APP_SIMULATION_URL`):**
  Configure `VITE_APP_SIMULATION_URL` (and optionally `VITE_APP_SIMULATION_VERSION`) before running `vite build`. When set, `VITE_APP_SIMULATION_URL` takes precedence over `simulation-config.json`.

> **Note:** The external host must allow framing inside an `<iframe>` (no restrictive `X-Frame-Options: DENY` or `CSP frame-ancestors 'none'`).

---

### 4. Security Isolation

- The `<iframe>` inside `/simulation` is configured with:
  - `sandbox="allow-scripts"` (**intentionally omitting `allow-same-origin`**),
  - `referrerPolicy="no-referrer"`,
  - `allow=""`.
- Omitting `allow-same-origin` forces the browser to assign an opaque origin to the simulation document.
- Scripts running inside the simulation **cannot access** SafeWeb's `localStorage`, `sessionStorage`, cookies, JWT authentication tokens, or parent DOM.
