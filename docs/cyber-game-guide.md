# SafeWeb Cyber Game (`Cyber-Champion`) — Technical & Deployment Guide / Dokumentacja Techniczna i Wdrożeniowa

[PL — Wersja polska](#wersja-polska) | [EN — English version](#english-version)

---

## Wersja polska

### 1. Architektura i przegląd rozwiązania

Gra edukacyjna **Cyber-Champion** (WP2) działa jako dedykowany, leniwie ładowany moduł aplikacji React pod trasą `/cyber-game` (bez ingerencji w istniejącą trasę kursów `/game`) oraz zestaw chronionych endpointów REST API `/api/cyber-game/*` po stronie backendu Express/Mongoose.

- **Wirtualny pulpit (`TrendStore OS`)**:
  - Desktop (`>= 1024px`): pełny pulpit PC z tapetą, ikonami skrótów, przeciąganymi i skalowalnymi oknami (`— / □ / ×`), szybkim układem **Tile Side-by-Side** oraz dolnym paskiem zadań ze Start Menu, wirtualnym zegarem (`09:00–17:00`) i wskaźnikiem etapu.
  - Mobile (`< 1024px`): pełnoekranowy widok aktywnej aplikacji z kompaktowym dolnym dockiem oraz klawiaturą numeryczną (`inputMode="numeric"` / `"decimal"`) dla kodów MFA, roku zdjęcia i adresu IP.
- **Trwałość stanu**: cała sesja gracza (`CyberGameSession`, unikalny indeks na `playerId`) zapisywana jest w MongoDB — odświeżenie przeglądarki (`F5`) przywraca aktualny etap, kod QR MFA w trakcie Etapu 1 oraz dokładny pozostały czas 5-minutowego odliczania w Etapie 6.

---

### 2. Konfiguracja środowiska i tymczasowego dostępu (Feature Flag)

Tymczasowy mechanizm dostępu (przycisk **CYBER GAME** + modal kodu dostępu) jest całkowicie oddzielony od logiki samej gry i sterowany zmiennymi środowiskowymi backendu (`package/backend/src/core/constants/env.ts`):

| Zmienna środowiskowa | Wartość domyślna | Opis |
| :--- | :--- | :--- |
| `CYBER_GAME_ACCESS_GATE_ENABLED` | `true` | Główny **Feature Flag** bramki kodu dostępu. Ustawienie `false` całkowicie wyłącza wymóg wpisywania kodu i wpuszcza zalogowanych użytkowników bezpośrednio na `/cyber-game`. |
| `CYBER_GAME_ACCESS_CODE` | `ABC123abc` | Kod dostępu dla testerów (uwzględnia wielkość liter, porównywany przez `crypto.timingSafeEqual` wyłącznie po stronie backendu; **nigdy** nie występuje w kodzie frontendu). |
| `CYBER_GAME_SHOW_MENU_BUTTON` | `true` | Flaga widoczności tymczasowego punktu wejścia w konfiguracji `/api/cyber-game/access`. |

#### Jak wyłączyć tymczasowy dostęp lub przejść na docelowy Launch Event
1. **Wyłączenie samej bramki kodu (np. po fazie testów, przed lub po evencie):**
   - Ustaw `CYBER_GAME_ACCESS_GATE_ENABLED=false` w środowisku backendu i zrestartuj usługę backendu.
   - Endpoint `GET /api/cyber-game/access` zwróci `{ gateEnabled: false, granted: true }`, a middleware `requireCyberGameAccess` przepuści zalogowanych użytkowników bez wyświetlania modala kodu.
2. **Podmiana na docelową logikę wydarzenia (*Launch Event*):**
   - Logika bramek dostępu jest odizolowana w `package/backend/src/middlewares/cyberGameAccess.ts` oraz `package/safe-web/src/components/cyber-game-access-modal/`.
   - Model `CyberGameSession` już zapisuje `completedStages` (punkty kontrolne), `startedAt` oraz `completedAt`, co pozwala w przyszłości dopiąć okno 24h, limit 120 minut, zespoły 2-osobowe i ranking bez przerabiania mechanik 6 scenariuszy.

---

### 3. Zasoby statyczne (CDN) i tłumaczenia (Tolgee)

- **Zdjęcie OSINT do Etapu 3 (Reverse Image Search)**:
  - Wymagana lokalizacja na CDN: `/cdn/assets/cyber_game/river-incident.jpg` (historyczne zdjęcie Public Domain wycieku z kopalni Gold King Mine / rzeka Animas z roku **`2015`**, US EPA / Wikimedia Commons).
  - Ścieżka zdefiniowana w `package/safe-web/src/helpers/constants/urls.ts` (`CyberGame.cdnAssets`).
- **Tłumaczenia interfejsu UI (`docs/translations/`, format `key,en` do importu w Tolgee)**:
  - `docs/translations/cyber-game-access.csv` — przycisk menu i modal kodu dostępu (`14` kluczy)
  - `docs/translations/cyber-game-os.csv` — pulpit TrendStore OS i 4 aplikacje (`105` kluczy)
  - `docs/translations/cyber-game-stages-1-3.csv` — panele i komunikaty Etapów 1–3 (`68` kluczy)
  - `docs/translations/cyber-game-stages-4-6.csv` — panele Etapów 4–6, Kwarantanna, BSOD i ekran podsumowania (`135` kluczy)
  - Surowe artefakty śledcze firmy *TrendStore* (szyfr 5x5, faktury, log czatu, log firewalla) pozostają w języku angielskim w osobnych plikach danych, zgodnie ze specyfikacją zagadek.

---

### 4. Mapa plików treści scenariuszy i rozwiązań (edycja / rozbudowa)

| Obszar | Plik | Zawartość |
| :--- | :--- | :--- |
| **Rozwiązania wzorcowe (tylko backend)** | `package/backend/src/core/constants/cyberGameSolutions.ts` | Hasło Etapu 1, fałszywa domena `eco-packag1ng.com`, rok `2015` + CRAP, `Exclusion` + `@Art_Dirrector`, tagi + IP `198.51.100.73`, sekwencja 4 kroków Etapu 6 |
| **TOTP MFA (RFC 6238)** | `package/backend/src/helpers/totp.ts` | Generator Base32, weryfikacja HMAC-SHA1 (±30s), generowanie offline kodu QR (`qrcode`) |
| **Maile (MailBox)** | `package/safe-web/src/pages/cyber-game/data/emails.data.ts` | Wiadomości progresywne dla Etapów 1, 2, 4 i 5 |
| **Dokumenty (CloudDrive)** | `package/safe-web/src/pages/cyber-game/data/cloud-drive.data.ts` | Polityka Bezpieczeństwa (siatka 5x5), faktury `eco-packaging.com`, biała lista IP, legenda awaryjna |
| **Czat (TeamChat)** | `package/safe-web/src/pages/cyber-game/data/chat-logs.data.ts` | Kanały zespołowe, notatka CEO z lotniska, surowy eksport czatu HR (`team_chat_export_raw.txt`) |
| **Media społecznościowe (SocialDash)** | `package/safe-web/src/pages/cyber-game/data/social-dash.data.ts` | Posty marki i viralowy post kryzysowy `@GreenTruthNow_Official` |
| **Logi firewalla** | `package/safe-web/src/pages/cyber-game/data/firewall-logs.data.ts` | Deterministyczny generator 200 wpisów + eksport `.csv` / `.txt` |

---

### 5. Bezpieczeństwo i prywatność

- **Autoryzacja i ochrona IDOR**: wszystkie endpointy `/api/cyber-game/*` wymagają ważnego JWT użytkownika (`security.validateAuthenticatedRequest`), a `playerId` pochodzi wyłącznie z tokenu (nigdy z parametrów żądania).
- **Wiązanie tokenu dostępu z użytkownikiem**: po wpisaniu poprawnego kodu backend wystawia podpisany JWT (`scope: 'cyber-game-access'`, ważny 12h, powiązany z `userId`) zapisywany w `sessionStorage` przeglądarki (wygasa po zamknięciu sesji i jest czyszczony przy wylogowaniu) i weryfikowany w nagłówku `X-Cyber-Game-Token`.
- **Izolacja MFA**: sekret TOTP Etapu 1 należy wyłącznie do kolekcji `cyber-game-session` — nigdy nie modyfikuje realnego konta `Account` i nie jest zwracany po zakończeniu Etapu 1.
- **Dane fikcyjne**: wszystkie postacie, e-maile, logi i adresy IP (`192.0.2.x`, `198.51.100.73` — pule dokumentacyjne RFC 5737) są w 100% fikcyjne.

---

## English version

### 1. Architecture Overview

The **Cyber-Champion** educational game (WP2) runs as a lazy-loaded React module at `/cyber-game` (leaving the existing `/game` course route untouched) backed by authenticated Express/Mongoose endpoints under `/api/cyber-game/*`.

- **Virtual Desktop (`TrendStore OS`)**:
  - Desktop (`>= 1024px`): PC-style desktop with wallpaper, shortcut icons, draggable/resizable windows (`— / □ / ×`), one-click **Tile Side-by-Side**, and a bottom taskbar with Start Menu, virtual clock (`09:00–17:00`), and stage progress indicator.
  - Mobile (`< 1024px`): full-screen active app view with a compact bottom dock and numeric keypads (`inputMode="numeric"` / `"decimal"`) for MFA codes, photo year, and IP input.
- **Persistence**: player progress (`CyberGameSession`, unique index on `playerId`) is stored in MongoDB — refreshing (`F5`) restores the exact stage, Stage 1 MFA QR setup if in progress, and remaining Stage 6 5-minute countdown.

---

### 2. Environment Configuration & Temporary Access Gate (Feature Flag)

The temporary tester gate (**CYBER GAME** menu button + access code modal) is decoupled from the game logic and controlled via backend environment variables (`package/backend/src/core/constants/env.ts`):

| Environment Variable | Default | Description |
| :--- | :--- | :--- |
| `CYBER_GAME_ACCESS_GATE_ENABLED` | `true` | Master **Feature Flag**. Setting `false` disables the access code modal and allows authenticated users straight into `/cyber-game`. |
| `CYBER_GAME_ACCESS_CODE` | `ABC123abc` | Case-sensitive tester access code verified server-side via `crypto.timingSafeEqual` (never stored in frontend source code). |
| `CYBER_GAME_SHOW_MENU_BUTTON` | `true` | Exposes temporary menu visibility flag via `/api/cyber-game/access`. |

To disable the temporary access code gate after testing, set `CYBER_GAME_ACCESS_GATE_ENABLED=false` and restart the backend service — no game refactoring is needed.

---

### 3. Static Assets (CDN) & Translations (Tolgee)

- **Stage 3 OSINT Photo**: hosted on CDN at `/cdn/assets/cyber_game/river-incident.jpg` (Public Domain 2015 Gold King Mine / Animas River photo, US EPA / Wikimedia Commons; expected year: **`2015`**).
- **Tolgee CSV Dictionaries (`docs/translations/`, `key,en` format)**:
  - `cyber-game-access.csv` (`14` keys)
  - `cyber-game-os.csv` (`105` keys)
  - `cyber-game-stages-1-3.csv` (`68` keys)
  - `cyber-game-stages-4-6.csv` (`135` keys)
- Raw TrendStore investigative artifacts (5x5 cipher grid, invoices, raw chat export, firewall logs) are intentionally kept in English inside dedicated `src/pages/cyber-game/data/` files so puzzle clues remain consistent.

---

### 4. Security & Privacy

- All `/api/cyber-game/*` endpoints enforce user JWT authentication and derive `playerId` strictly from the verified token (IDOR-safe).
- Successful access code verification issues a user-bound signed JWT (`scope: 'cyber-game-access'`, 12h TTL) stored in browser `sessionStorage`, sent via `X-Cyber-Game-Token`, and cleared on logout.
- Stage 1 TOTP MFA secrets are completely isolated inside `cyber-game-session` and never touch real `Account` credentials.
- All personas, emails, logs, and RFC 5737 IP addresses (`192.0.2.x`, `198.51.100.73`) are strictly fictional.
