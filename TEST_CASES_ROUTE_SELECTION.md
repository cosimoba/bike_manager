# Test Cases - Route Selection Feature

## Overview
Test suite per la funzionalità di selezione manuale dei percorsi trovati da servizi esterni (OpenStreetMap, Strava).

---

## Test Case 1: Display Route Selector When Routes Found
**ID**: TC-RS-001
**Priorità**: Alta
**Descrizione**: Verifica che RouteSelector appaia quando vengono trovati percorsi esterni

**Precondizioni**:
- Frontend running su localhost:5173
- Backend running su localhost:3001
- Database con percorsi OSM cached per Francavilla Fontana

**Steps**:
1. Apri http://localhost:5173
2. Inserisci "Francavilla Fontana, BR" nel campo indirizzo
3. Imposta distanza: 50 km
4. Clicca "Genera Percorso"
5. Attendi caricamento

**Expected Result**:
- Spinner appare durante ricerca
- RouteSelector appare sotto il pulsante "Genera Percorso"
- Lista contiene almeno 1 percorso
- Ogni card mostra: nome, fonte, distanza, pulsante "Usa Questo Percorso"

---

## Test Case 2: Preview Route on Card Click
**ID**: TC-RS-002
**Priorità**: Alta
**Descrizione**: Verifica che il click su una card mostri preview sulla mappa

**Precondizioni**:
- TC-RS-001 completato con successo
- RouteSelector visibile con almeno 2 percorsi

**Steps**:
1. Identifica la prima card nella lista
2. Clicca sulla card (NON sul pulsante)
3. Verifica che appaia polyline blu sulla mappa
4. Clicca sulla seconda card
5. Verifica che la polyline cambi

**Expected Result**:
- Prima card: border blu + polyline blu tratteggiata sulla mappa
- Seconda card: border blu + polyline aggiornata
- Prima card perde highlight quando si clicca sulla seconda
- Polyline ha opacità ridotta (60%) e dashArray

---

## Test Case 3: Select Route from List
**ID**: TC-RS-003
**Priorità**: Alta
**Descrizione**: Verifica che la selezione di un percorso lo imposti come currentRoute

**Precondizioni**:
- TC-RS-001 completato con successo
- RouteSelector visibile

**Steps**:
1. Clicca su una card per preview
2. Clicca "Usa Questo Percorso" sulla stessa card
3. Verifica che RouteSelector scompaia
4. Verifica che percorso appaia sulla mappa

**Expected Result**:
- RouteSelector nascosto
- Percorso mostrato con polyline arancione piena (opacità 80%)
- Box info percorso appare in alto a sinistra sulla mappa
- Pulsanti "Salva" e "Esporta GPX" visibili

---

## Test Case 4: Generate New Route When None Match
**ID**: TC-RS-004
**Priorità**: Media
**Descrizione**: Verifica che il pulsante "Nessuno mi piace" generi nuovo percorso algoritmico

**Precondizioni**:
- TC-RS-001 completato con successo
- RouteSelector visibile

**Steps**:
1. Scroll in fondo alla lista percorsi
2. Clicca "Nessuno mi piace, genera nuovo percorso"
3. Attendi generazione

**Expected Result**:
- RouteSelector nascosto
- Spinner "Generazione in corso..." appare
- Percorso algoritmico generato e mostrato sulla mappa
- Percorso è circolare (ritorna al punto di partenza)
- Box info percorso mostra distanza ~50km

---

## Test Case 5: No Routes Found - Auto Generate
**ID**: TC-RS-005
**Priorità**: Media
**Descrizione**: Verifica che se non vengono trovati percorsi, generi automaticamente

**Precondizioni**:
- Frontend running
- Backend running

**Steps**:
1. Apri http://localhost:5173
2. Inserisci coordinate remote: "Alberobello, BA" (zona con pochi percorsi OSM)
3. Imposta distanza: 30 km
4. Clicca "Genera Percorso"
5. Attendi caricamento

**Expected Result**:
- RouteSelector NON appare
- Percorso algoritmico generato automaticamente
- Messaggio console: "ℹ No existing routes found, generating new route with algorithm..."

---

## Test Case 6: Route Card Information Display
**ID**: TC-RS-006
**Priorità**: Media
**Descrizione**: Verifica che ogni card mostri tutte le informazioni necessarie

**Precondizioni**:
- TC-RS-001 completato con successo
- RouteSelector visibile con almeno 1 percorso

**Steps**:
1. Ispeziona la prima card nella lista
2. Verifica presenza di tutti i campi

**Expected Result**:
Ogni card deve mostrare:
- ✅ Nome percorso (es. "Percorso Ciclabile Puglia")
- ✅ Fonte con icona (es. "📍 OpenStreetMap")
- ✅ Descrizione (se disponibile)
- ✅ Distanza in km (es. "45.2 km")
- ✅ Dislivello in m (es. "320 m" o "N/A")
- ✅ Tempo stimato (es. "2h 15min")
- ✅ Distanza da punto partenza (es. "2.5 km")
- ✅ Pulsante "Usa Questo Percorso"

---

## Test Case 7: Multiple Preview Updates
**ID**: TC-RS-007
**Priorità**: Bassa
**Descrizione**: Verifica che si possano vedere preview di più percorsi sequenzialmente

**Precondizioni**:
- TC-RS-001 completato con successo
- RouteSelector visibile con almeno 5 percorsi

**Steps**:
1. Clicca card #1 → verifica preview blu
2. Clicca card #2 → verifica preview aggiornata
3. Clicca card #3 → verifica preview aggiornata
4. Clicca card #4 → verifica preview aggiornata
5. Clicca card #5 → verifica preview aggiornata

**Expected Result**:
- Ogni click aggiorna immediatamente la preview sulla mappa
- Solo una card alla volta ha highlight blu
- Nessun lag o freeze durante cambio preview
- Polyline sempre blu tratteggiata con frecce direzionali

---

## Test Case 8: Dark Mode Compatibility
**ID**: TC-RS-008
**Priorità**: Bassa
**Descrizione**: Verifica che RouteSelector funzioni correttamente in dark mode

**Preconditions**:
- Frontend running

**Steps**:
1. Toggle dark mode (icona sole/luna)
2. Inserisci "Francavilla Fontana, BR"
3. Clicca "Genera Percorso"
4. Attendi RouteSelector
5. Clicca su una card per preview

**Expected Result**:
- Cards con background scuro (bg-gray-800)
- Testo chiaro leggibile
- Border card normal: gray-700
- Border card selected: blue-500
- Preview route: #60a5fa (blu chiaro)
- Current route: #fbbf24 (oro chiaro)

---

## Test Case 9: Route Selector Scrollability
**ID**: TC-RS-009
**Priorità**: Bassa
**Descrizione**: Verifica che la lista sia scrollabile se ci sono molti percorsi

**Preconditions**:
- TC-RS-001 completato
- RouteSelector visibile con 10+ percorsi

**Steps**:
1. Verifica altezza RouteSelector (max 400px)
2. Scroll verso il basso nella lista
3. Verifica che tutte le card siano accessibili

**Expected Result**:
- Lista ha max-height: 400px
- Scrollbar visibile se percorsi > ~3-4
- Tutte le 10 card accessibili tramite scroll
- Scroll smooth senza lag
- Header "X Percorsi trovati" rimane fisso in alto

---

## Test Case 10: Error Handling - Backend Down
**ID**: TC-RS-010
**Priorità**: Media
**Descrizione**: Verifica comportamento quando backend non risponde

**Preconditions**:
- Frontend running
- Backend STOPPED

**Steps**:
1. Stop backend: killall node (per backend)
2. Apri http://localhost:5173
3. Inserisci "Francavilla Fontana, BR"
4. Clicca "Genera Percorso"
5. Attendi timeout

**Expected Result**:
- Spinner appare e poi scompare
- Messaggio di errore rosso appare: "Errore nella generazione del percorso"
- RouteSelector NON appare
- Nessun crash frontend
- Possibilità di riprovare dopo aver riavviato backend

---

## Test Execution Order

**Smoke Tests** (must pass):
1. TC-RS-001 - Display Route Selector
2. TC-RS-003 - Select Route from List

**Core Functionality**:
3. TC-RS-002 - Preview Route on Card Click
4. TC-RS-004 - Generate New Route
5. TC-RS-006 - Route Card Information

**Edge Cases**:
6. TC-RS-005 - No Routes Found
7. TC-RS-010 - Error Handling

**Nice to Have**:
8. TC-RS-007 - Multiple Preview Updates
9. TC-RS-008 - Dark Mode
10. TC-RS-009 - Scrollability

---

## Test Data

**Valid Addresses**:
- "Francavilla Fontana, BR" → Expected: 25+ OSM routes
- "Lecce, LE" → Expected: 10+ OSM routes
- "Bari, BA" → Expected: 5+ OSM routes

**Edge Case Addresses**:
- "Alberobello, BA" → Expected: 0-2 routes (fallback to algorithm)
- "Mare Adriatico" → Expected: Error or 0 routes
- "" (empty) → Expected: Validation error

**Test Distances**:
- 30 km → Common short route
- 50 km → Common medium route
- 80 km → Long route (near ORS limit)

---

## Success Criteria

**Pass Criteria**:
- ✅ 10/10 test cases pass
- ✅ No console errors during execution
- ✅ No visual glitches or UI freezes
- ✅ All routes displayable on map
- ✅ Preview updates < 500ms

**Fail Criteria**:
- ❌ TC-RS-001 or TC-RS-003 fail (critical)
- ❌ Console errors present
- ❌ UI crashes or freezes
- ❌ Routes not visible on map
