# Reguły Dyspozytora i Routingu Modeli (Gemini 4 Hydrogen vs Gemini 4 Neon)

> [!IMPORTANT]
> W projekcie **SafeWeb nie korzystamy z modeli lokalnych (np. Ollama)**. Wszystkie zadania realizowane są wyłącznie w oparciu o dwa chmurowe poziomy modeli: **Gemini 4 Hydrogen** (standardowe zadania wykonawcze, wcześniej Flash) oraz **Gemini 4 Neon** (planowanie pracy, architektura i zadania złożone, wcześniej Argon).

Przed rozpoczęciem zadania lub powołaniem subagenta, Główny Orkiestrator ocenia złożoność podzadania i przypisuje je do odpowiedniego modelu.

---

## 1. Poziom Wykonawczy: Gemini 4 Hydrogen
**Oznaczenie routingu**: `[ROUTE: HYDROGEN]`  
**Rola w subagentach**: `model: hydrogen` (w technicznych wywołaniach narzędzi obsługujących starszy enum: `Model: "flash"` mapowany na warstwę standardową Hydrogen)

Kieruj tutaj standardowe, prostsze i powtarzalne zadania implementacyjne oparte o gotową specyfikację:
- **Implementacja komponentów UI**: Kodowanie widoków i komponentów React 19 oraz stylów SCSS Modules, gdy istnieje już zatwierdzony plan `*_plan.md` oraz kontrakt TypeScript.
- **Implementacja backendu**: Kodowanie endpointów Express, serwisów Mongoose i walidacji Joi według gotowego kontraktu API.
- **Testy jednostkowe (TDD) i QA**: Pisanie i uruchamianie testów Vitest (`npx vitest run ...`) oraz weryfikacja wizualna.
- **Zarządzanie tłumaczeniami**: Ekstrakcja tekstów z komponentów `.tsx` do plików w `docs/translations/` (subagent `translations-specialist`).
- **Utrzymanie kodu**: Rozwiązywanie prostych błędów typowania TypeScript, lintera ESLint, formatowanie plików i parsowanie danych testowych JSON.

---

## 2. Poziom Planowania i Architektury: Gemini 4 Neon
**Oznaczenie routingu**: `[ROUTE: NEON]`  
**Rola w subagentach**: `model: neon` (`Model: "inherit"` gdy Orkiestrator pracuje na Gemini 4 Neon)

Kieruj tutaj wyłącznie zadania wymagające głębokiego wnioskowania, planowania pracy, projektowania systemowego i podejmowania kluczowych decyzji:
- **Faza 1 (Research)**: Analiza makiet Figmy (`docs/figma-cache.yaml`), dokumentacji biznesowej w `safe-web-materials/` oraz stanu kodu źródłowego.
- **Faza 2 (SDD - Planowanie pracy i Spec-Driven Development)**: Projektowanie architektury modułów, tworzenie planów `*_plan.md` oraz definiowanie fizycznych kontraktów TypeScript (`*.contract.ts`).
- **Bezpieczeństwo i Autoryzacja**: Projektowanie i weryfikacja przepływu JWT, ochrona zasobów `PlayerCourse` przed IDOR oraz izolacja modułów zewnętrznych.
- **Złożony Debugging**: Diagnozowanie problemów przenikających wiele warstw monorepo (Frontend <-> Backend <-> Redux-Saga <-> Baza danych) lub sytuacji, w których model wykonawczy nie poradził sobie z naprawą błędu w testach.

---

## Zasada Egzekucji dla Orkiestratora
1. Nigdy nie używaj modelu **Gemini 4 Neon** do generowania powtarzalnego boilerplate'u, mechanicznych plików tłumaczeń czy prostych stylów — oddeleguj to do subagenta pracującego na modelu **Gemini 4 Hydrogen**.
2. Zadania wieloetapowe dziel w sposób modułowy: planowanie pracy, architektura i kontrakt powstają na modelu **Gemini 4 Neon**, a właściwa implementacja poszczególnych komponentów i testów jednostkowych zlecana jest do **Gemini 4 Hydrogen**.
