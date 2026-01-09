# Bike Manager

Applicazione per generare percorsi ciclistici intelligenti per bici da corsa.

## Panoramica

Bike Manager permette di creare percorsi ad anello ottimizzati per ciclisti su strada, con le seguenti caratteristiche:

- **Generazione intelligente dei percorsi**: Specifica chilometri e dislivello desiderati
- **Ottimizzazione per il vento**: I percorsi sono ottimizzati per avere il vento a favore durante il ritorno
- **Solo strade asfaltate**: Utilizza esclusivamente strade adatte alle bici da corsa
- **Previsioni meteo reali**: Basato sulle condizioni meteo previste per la data/ora di partenza
- **Esportazione GPX**: Esporta i percorsi per dispositivi Garmin e altri GPS

**Zona principale di utilizzo**: Francavilla Fontana (BR), Puglia

## Tecnologie

### Frontend
- React (Vite)
- Tailwind CSS
- Leaflet (mappe interattive)
- Zustand (state management)

### Backend
- Node.js (18+)
- Express.js
- SQLite

### API Esterne
- OpenRouteService (routing stradale)
- OpenWeatherMap / Open-Meteo (previsioni meteo)
- Nominatim/OpenStreetMap (geocoding)
- Overpass API (percorsi ciclistici OpenStreetMap)

## Installazione

### Prerequisiti
- Node.js 18+
- npm o yarn

### Setup

1. Clona il repository:
```bash
git clone <repository-url>
cd bike_manager
```

2. Esegui lo script di setup:
```bash
./init.sh
```

3. (Opzionale) Aggiungi le API keys nel file `.env`:
```env
OPENROUTESERVICE_API_KEY=your_key_here
OPENWEATHERMAP_API_KEY=your_key_here
```

4. Avvia i server di sviluppo:
```bash
./start.sh
```

## Utilizzo

L'applicazione sarà disponibile su:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001

### Generazione di un Percorso

1. Inserisci l'indirizzo di partenza
2. Seleziona data e ora di partenza
3. Imposta la distanza desiderata (20-150 km)
4. Imposta il dislivello desiderato (0-1000 m)
5. Seleziona le opzioni aggiuntive se necessario
6. Clicca "Genera Percorso"

**Approccio Ibrido di Generazione**:
- **Step 1**: L'app cerca percorsi ciclistici esistenti su OpenStreetMap nell'area specificata
- **Step 2**: Se trova un percorso con distanza simile (±30%), lo utilizza automaticamente
- **Step 3**: Se non trova percorsi compatibili, genera un nuovo percorso con l'algoritmo ORS Round-Trip
- **Vantaggi**: I percorsi esistenti sono validati da ciclisti reali e seguono tracciati di qualità

### Gestione Percorsi

- **Salva**: Salva i tuoi percorsi preferiti con un nome personalizzato
- **Carica**: Ricarica un percorso salvato per visualizzarlo o modificarlo
- **Modifica**: Trascina i waypoint sulla mappa per modificare il percorso
- **Esporta**: Scarica il percorso in formato GPX per il tuo Garmin

## Struttura del Progetto

```
bike_manager/
├── frontend/           # Applicazione React
│   ├── src/
│   │   ├── components/ # Componenti React
│   │   ├── hooks/      # Custom hooks
│   │   ├── store/      # Zustand store
│   │   ├── utils/      # Utility functions
│   │   └── styles/     # CSS/Tailwind
│   └── ...
├── backend/            # Server Express
│   ├── src/
│   │   ├── routes/     # API routes
│   │   ├── services/   # Business logic
│   │   ├── models/     # Database models
│   │   └── utils/      # Utility functions
│   ├── data/           # SQLite database
│   └── ...
├── init.sh             # Script di setup
├── start.sh            # Script di avvio
└── README.md           # Questa documentazione
```

## API Endpoints

### Percorsi
- `POST /api/routes/search` - Cerca percorsi ciclistici esistenti da OpenStreetMap
- `POST /api/routes/generate` - Genera nuovo percorso con algoritmo
- `POST /api/routes/recalculate` - Ricalcola percorso con waypoint utente
- `GET /api/routes/saved` - Lista percorsi salvati
- `POST /api/routes/save` - Salva percorso
- `GET /api/routes/:id` - Dettaglio percorso
- `PUT /api/routes/:id` - Aggiorna percorso
- `DELETE /api/routes/:id` - Elimina percorso
- `GET /api/routes/:id/gpx` - Esporta GPX

### Meteo
- `GET /api/weather/forecast` - Previsioni meteo

### Geocoding
- `GET /api/geocode` - Geocoding indirizzo

### Preferenze
- `GET /api/preferences` - Recupera preferenze
- `PUT /api/preferences` - Salva preferenze

## Design System

### Tema Chiaro
- Primary: #2563eb (blu)
- Secondary: #10b981 (verde)
- Background: #ffffff
- Text: #1f2937
- Accent: #f59e0b (arancione - percorso)

### Tema Scuro
- Primary: #3b82f6 (blu chiaro)
- Secondary: #34d399 (verde chiaro)
- Background: #1f2937
- Text: #f9fafb
- Accent: #fbbf24 (arancione - percorso)

## Licenza

Questo progetto è sviluppato per uso personale.

## Supporto

Per problemi o suggerimenti, apri una issue nel repository.
