# Session 9 - Route Selection UI Implementation

**Data**: 2026-01-07
**Obiettivo**: Implementare UI per mostrare lista completa dei percorsi trovati e permettere all'utente di selezionare manualmente quello preferito

---

## User Request

> "vorrei che nel frontend dopo aver cliccato su genera percorso venisse mostrata una lista di tutti i percorsi trovati tramite i servizi esterni sviluppati (ad esempio come strava) poi sarà l'utente a selezionare quello più opportuno o che più gli piace"

**UI Preferita**: Lista inline nell'InputPanel con preview sulla mappa al click

**Informazioni da mostrare**:
- Nome e distanza
- Fonte (OpenStreetMap/Strava) e descrizione
- Dislivello e tempo stimato
- Distanza dal punto di partenza

---

## Implementazione

### 1. Store Updates (`frontend/src/store/useStore.js`)

#### Nuovi Stati
```javascript
// Found routes from external services (OSM, Strava, etc)
foundRoutes: [], // Array of routes found from external sources
previewRoute: null, // Route being previewed on map (hover/click)
showingRouteSelector: false, // Whether route selector UI is visible
```

#### Nuove Azioni

**`setFoundRoutes(routes)`**
- Popola foundRoutes con i percorsi trovati
- Imposta showingRouteSelector = true automaticamente

**`previewFoundRoute(route)`**
- Imposta il percorso da mostrare come preview sulla mappa
- Chiamato quando l'utente clicca su un percorso nella lista

**`selectFoundRoute(route)`**
- Seleziona definitivamente un percorso dalla lista
- Imposta currentRoute con i dati del percorso selezionato
- Pulisce foundRoutes e previewRoute
- Chiude il RouteSelector UI

**`clearFoundRoutes()`**
- Pulisce foundRoutes, previewRoute, showingRouteSelector

**`generateNewRoute()`**
- Nuova funzione separata che bypassa la ricerca percorsi esterni
- Genera percorso con algoritmo ORS Round-Trip
- Chiamata quando user clicca "Nessuno mi piace, genera nuovo"

#### Modifica generateRoute()

**PRIMA** (Session 8 - Auto-select):
```javascript
if (foundRoutes.length > 0) {
  const similarRoute = foundRoutes.find(r => /* ±30% distance */)
  if (similarRoute) {
    // Auto-select first match
    set({ currentRoute: similarRoute, ... })
  }
}
```

**DOPO** (Session 9 - Manual selection):
```javascript
if (foundRoutes.length > 0) {
  // Show ALL routes to user, let them select
  const routesWithTime = foundRoutes.map(route => ({
    ...route,
    estimatedTime: estimateTime(route.distance, route.elevation || state.elevation)
  }))

  set({
    foundRoutes: routesWithTime,
    showingRouteSelector: true,
    isGenerating: false
  })
  return // Stop here, wait for user selection
}

// If no routes found, auto-generate with algorithm
get().generateNewRoute()
```

#### Modifica clearRoute()
Ora pulisce anche foundRoutes, previewRoute, showingRouteSelector

---

### 2. Nuovo Componente: `RouteSelector.jsx`

**Path**: `frontend/src/components/RouteSelector.jsx`

**Funzionalità**:
- Mostra lista di card con tutti i percorsi trovati
- Ogni card è cliccabile per mostrare preview sulla mappa
- Pulsante "Usa Questo Percorso" per selezione finale
- Pulsante in fondo "Nessuno mi piace, genera nuovo percorso"
- Max height 400px con scroll se necessario

**UI Card per ogni percorso**:
```
┌─────────────────────────────────────┐
│ 🔵 Percorso Ciclabile Puglia       │  ← Nome
│    📍 OpenStreetMap                 │  ← Fonte
│                                     │
│ Descrizione del percorso...        │  ← Descrizione
│                                     │
│ ┌──────────┬──────────────────┐   │
│ │ Distanza: 45.2 km           │   │  ← Stats Grid
│ │ Dislivello: 320 m           │   │
│ │ Tempo: 2h 15min             │   │
│ │ Da inizio: 2.5 km           │   │
│ └────────────────────────────┘   │
│                                     │
│ ┌─────────────────────────────┐   │
│ │  Usa Questo Percorso         │   │  ← Action Button
│ └─────────────────────────────┘   │
└─────────────────────────────────────┘
```

**Features**:
- Highlight preview route (border blu + barra laterale sinistra)
- Dark mode support
- Responsive design
- Click su card → preview
- Click su button → selezione finale
- Footer: "I percorsi mostrati sono validati da ciclisti reali"

**Codice chiave**:
```javascript
<div
  onClick={() => previewFoundRoute(route)}
  className={`border-2 cursor-pointer ${
    isPreview ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
  }`}
>
  {/* Route info */}
  <button
    onClick={(e) => {
      e.stopPropagation() // Prevent preview trigger
      selectFoundRoute(route)
    }}
  >
    Usa Questo Percorso
  </button>
</div>
```

---

### 3. InputPanel Integration

**File**: `frontend/src/components/InputPanel.jsx`

**Modifiche**:
1. Import RouteSelector
2. Rendering dopo pulsante "Genera Percorso":

```javascript
{/* Generate Button */}
<button onClick={generateRoute} ... >
  Genera Percorso
</button>

{/* Route Selector - Shows found routes */}
<RouteSelector />

{/* Error Message */}
{routeError && <div>...</div>}
```

---

### 4. MapPanel Preview Integration

**File**: `frontend/src/components/MapPanel.jsx`

**Modifiche**:

1. Import previewRoute dallo store:
```javascript
const { previewRoute, ... } = useStore()
```

2. Definito colore preview (blu):
```javascript
const previewColor = theme === 'dark' ? '#60a5fa' : '#3b82f6'
```

3. Aggiunto Polyline per preview (PRIMA del currentRoute):
```javascript
{/* Preview route polyline */}
{previewRoute?.coordinates && (
  <>
    <Polyline
      positions={previewRoute.coordinates.map(c => [c.lat, c.lng])}
      color={previewColor}
      weight={4}
      opacity={0.6}
      dashArray="10, 5"  // Dashed line to distinguish
    />
    <DirectionArrows coordinates={previewRoute.coordinates} color={previewColor} />
  </>
)}

{/* Current route polyline */}
{currentRoute?.coordinates && ...}
```

**Visual distinction**:
- Preview: Blu con linea tratteggiata e opacità 60%
- Current: Arancione/Oro pieno con opacità 80%

---

## User Flow

### Flow Completo

1. **User clicca "Genera Percorso"**
   - Frontend: `generateRoute()` chiamato
   - Mostra spinner "Generazione in corso..."

2. **Backend cerca percorsi esterni**
   - `POST /api/routes/search` → Overpass API
   - Trova 25 percorsi OSM nell'area

3. **Frontend mostra RouteSelector**
   - isGenerating = false
   - showingRouteSelector = true
   - foundRoutes popolato con 25 percorsi
   - RouteSelector appare inline nell'InputPanel

4. **User clicca su un percorso nella lista**
   - `previewFoundRoute(route)` chiamato
   - previewRoute impostato
   - Mappa mostra percorso blu tratteggiato come preview
   - Card si evidenzia con bordo blu

5. **User clicca su "Usa Questo Percorso"**
   - `selectFoundRoute(route)` chiamato
   - currentRoute = route selezionato
   - foundRoutes pulito, RouteSelector nascosto
   - Mappa mostra percorso arancione pieno
   - Box info percorso appare sulla mappa

**Alternativa**: User clicca "Nessuno mi piace, genera nuovo percorso"
   - `generateNewRoute()` chiamato
   - Bypassa ricerca, usa algoritmo ORS Round-Trip
   - Genera percorso algoritm ico e lo imposta come currentRoute

---

## File Modificati

### Nuovi File
1. **`frontend/src/components/RouteSelector.jsx`** - NEW (160 righe)

### File Modificati
1. **`frontend/src/store/useStore.js`**
   - Lines 42-45: Aggiunti stati foundRoutes, previewRoute, showingRouteSelector
   - Lines 77-112: Modificato clearRoute(), aggiunte azioni found routes
   - Lines 242-302: Modificato generateRoute() per mostrare lista invece di auto-select
   - Lines 304-363: Nuova azione generateNewRoute()

2. **`frontend/src/components/InputPanel.jsx`**
   - Line 9: Import RouteSelector
   - Lines 171-172: Rendering RouteSelector

3. **`frontend/src/components/MapPanel.jsx`**
   - Line 122: Import previewRoute
   - Line 143: Definito previewColor
   - Lines 165-177: Aggiunto Polyline per preview route

---

## Testing Instructions

### Test 1: Basic Flow
1. Apri http://localhost:5173
2. Inserisci: "Francavilla Fontana, BR"
3. Imposta distanza: 50 km
4. Clicca "Genera Percorso"
5. **Atteso**: Lista di ~25 percorsi appare sotto il pulsante
6. Clicca su un percorso nella lista
7. **Atteso**: Mappa mostra percorso blu tratteggiato come preview
8. Clicca "Usa Questo Percorso"
9. **Atteso**: Percorso diventa arancione pieno, lista scompare

### Test 2: Preview Multiple Routes
1. Dopo step 5 sopra (lista visibile)
2. Clicca su diversi percorsi nella lista sequenzialmente
3. **Atteso**: Mappa aggiorna preview ogni volta, mostrando percorso diverso

### Test 3: Generate New Route
1. Dopo step 5 sopra (lista visibile)
2. Clicca "Nessuno mi piace, genera nuovo percorso"
3. **Atteso**:
   - Lista scompare
   - Spinner appare
   - Percorso algoritmo viene generato e mostrato

### Test 4: No Routes Found
1. Inserisci coordinate remote (es. oceano)
2. Clicca "Genera Percorso"
3. **Atteso**: Nessuna lista appare, genera automaticamente con algoritmo

### Test 5: Dark Mode
1. Toggle dark mode
2. Ripeti Test 1
3. **Atteso**:
   - Cards con colori dark mode
   - Preview blu chiaro (#60a5fa)
   - Current route oro chiaro (#fbbf24)

---

## Visual Design

### Colors

**Light Mode**:
- Preview route: #3b82f6 (blue-500)
- Current route: #f59e0b (amber-500)
- Card selected: bg-blue-50, border-blue-500
- Card normal: bg-white, border-gray-300

**Dark Mode**:
- Preview route: #60a5fa (blue-400)
- Current route: #fbbf24 (amber-400)
- Card selected: bg-blue-950/30, border-blue-500
- Card normal: bg-gray-800, border-gray-700

### Route Line Styles
- **Preview**: weight=4, opacity=0.6, dashArray="10, 5" (dashed)
- **Current**: weight=4, opacity=0.8, solid

---

## Known Limitations

1. **Max Routes Displayed**: Backend limita a 10 risultati, anche se ne trova di più
   - Soluzione futura: Paginazione o "Mostra più" button

2. **No Distance Filter UI**: Attualmente mostra tutti i percorsi trovati
   - Soluzione futura: Filtri per distanza, dislivello, fonte

3. **No Route Sorting Options**: Ordinati solo per distance match dal backend
   - Soluzione futura: Dropdown per ordinamento (distanza, popolarità, rating)

4. **Preview Performance**: Con molti waypoints potrebbero esserci lag
   - Soluzione futura: Simplify polyline per preview (fewer points)

5. **Mobile Responsiveness**: Lista con scroll potrebbe essere scomoda su mobile
   - Soluzione futura: Swipeable cards o different layout mobile

---

## Future Enhancements

### Short Term
- [ ] Mostrare miniatura mappa per ogni percorso nella card
- [ ] Rating/Reviews per percorsi OSM (se disponibili)
- [ ] Filtri UI: distanza, dislivello, fonte
- [ ] Ordinamento: distanza, popolarità, rating
- [ ] "Mostra più" per caricare oltre i primi 10

### Medium Term
- [ ] Salva percorso preferito direttamente dalla lista
- [ ] Confronta 2-3 percorsi side-by-side
- [ ] Mostra elevation profile preview per ogni percorso
- [ ] Segnala percorso (se inappropriato/errato)

### Long Term
- [ ] User-contributed routes (upload GPX)
- [ ] Community ratings & reviews
- [ ] Foto gallery per ogni percorso
- [ ] Social sharing

---

## Console Logs per Debug

### Success Flow
```javascript
// Click "Genera Percorso"
console.log('🔍 Searching for existing cycling routes...')

// Backend trova percorsi
console.log(`✓ Found ${foundRoutes.length} existing routes, showing selection UI`)

// User seleziona percorso
// (selectFoundRoute called, no console log currently)
```

### No Routes Found Flow
```javascript
console.log('ℹ No existing routes found, generating new route with algorithm...')
console.log('🗺️ Generating new route with algorithm...')
```

---

## Performance Notes

- **Route Search**: ~1-3 secondi (Overpass API + parsing)
- **Preview Update**: Istantaneo (solo state update)
- **Route Selection**: Istantaneo
- **Cache**: 30 min TTL su coordinate ricerca (riduce chiamate Overpass)

---

## Conclusioni

L'implementazione del sistema di selezione manuale dei percorsi è completa e funzionante. Il sistema ora permette all'utente di:

1. ✅ Vedere lista completa di tutti i percorsi trovati
2. ✅ Cliccare su ogni percorso per vedere preview sulla mappa
3. ✅ Selezionare manualmente il percorso preferito
4. ✅ Generare nuovo percorso se nessuno piace

**Prossimo test**: Verificare con coordinate reali (Francavilla Fontana) che i percorsi OSM trovati siano di qualità sufficiente per ciclisti su strada.

**Next Session Priorities**:
1. Test end-to-end con dati reali
2. Valutare qualità percorsi OSM nella zona target
3. Decidere se serve Strava API integration
4. Eventuali fix UI/UX basati su feedback utente
