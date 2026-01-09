import { useState } from 'react'
import { useStore } from '../store/useStore'

function SavedRoutesList({ onSaveRoute, onCancelSave }) {
  const {
    savedRoutes,
    currentRoute,
    saveRoute,
    deleteRoute,
    loadRoute,
    updateRoute
  } = useStore()

  const [routeName, setRouteName] = useState('')
  const [routeNotes, setRouteNotes] = useState('')
  const [isExpanded, setIsExpanded] = useState(true)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [editingNotes, setEditingNotes] = useState(null)

  const handleSave = () => {
    if (!routeName.trim()) return

    saveRoute({
      name: routeName,
      notes: routeNotes,
      ...currentRoute
    })

    setRouteName('')
    setRouteNotes('')
    onCancelSave()
  }

  const handleDelete = (id) => {
    deleteRoute(id)
    setDeleteConfirm(null)
  }

  const handleLoadRoute = (id) => {
    loadRoute(id)
  }

  const handleSaveNotes = (id, notes) => {
    updateRoute(id, { notes })
    setEditingNotes(null)
  }

  if (onSaveRoute && currentRoute) {
    return (
      <div className="card">
        <h3 className="font-semibold text-text-light dark:text-text-dark mb-4">
          Salva percorso
        </h3>
        <div className="space-y-4">
          <input
            type="text"
            value={routeName}
            onChange={(e) => setRouteName(e.target.value)}
            placeholder="Nome del percorso"
            className="input"
            autoFocus
          />
          <textarea
            value={routeNotes}
            onChange={(e) => setRouteNotes(e.target.value)}
            placeholder="Note (opzionale)"
            className="input min-h-[80px] resize-none"
          />
          <div className="flex gap-2">
            <button onClick={handleSave} className="flex-1 btn btn-primary">
              Salva
            </button>
            <button onClick={onCancelSave} className="flex-1 btn btn-secondary">
              Annulla
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between"
        aria-label={`Mostra percorsi memorizzati (${savedRoutes.length})`}
      >
        <h3 className="font-semibold text-text-light dark:text-text-dark">
          I tuoi percorsi ({savedRoutes.length})
        </h3>
        <span className="text-gray-500 dark:text-gray-400">
          {isExpanded ? '▼' : '▶'}
        </span>
      </button>

      {isExpanded && (
        <div className="mt-4 space-y-3">
          {savedRoutes.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
              Nessun percorso salvato.
              <br />
              Genera un percorso e salvalo per trovarlo qui.
            </p>
          ) : (
            savedRoutes.map((route) => (
              <div
                key={route.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-3"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-medium text-text-light dark:text-text-dark">
                      {route.name}
                    </h4>
                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      {route.distance?.toFixed(1)} km • {route.elevation?.toFixed(0)} m
                    </div>
                    <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      {new Date(route.createdAt).toLocaleDateString('it-IT')}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleLoadRoute(route.id)}
                      className="text-primary-light dark:text-primary-dark hover:opacity-80 text-sm"
                      aria-label={`Carica ${route.name}`}
                    >
                      Carica
                    </button>
                    {deleteConfirm === route.id ? (
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleDelete(route.id)}
                          className="text-red-600 hover:opacity-80 text-sm"
                        >
                          Conferma
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="text-gray-500 hover:opacity-80 text-sm"
                        >
                          Annulla
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(route.id)}
                        className="text-red-500 hover:opacity-80 text-sm"
                        aria-label={`Elimina ${route.name}`}
                      >
                        Elimina
                      </button>
                    )}
                  </div>
                </div>

                {/* Notes */}
                {editingNotes === route.id ? (
                  <div className="mt-2">
                    <textarea
                      defaultValue={route.notes || ''}
                      className="input text-sm min-h-[60px] resize-none"
                      placeholder="Aggiungi note..."
                      onBlur={(e) => handleSaveNotes(route.id, e.target.value)}
                      autoFocus
                    />
                  </div>
                ) : route.notes ? (
                  <p
                    onClick={() => setEditingNotes(route.id)}
                    className="mt-2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer hover:text-primary-light dark:hover:text-primary-dark"
                  >
                    {route.notes}
                  </p>
                ) : (
                  <button
                    onClick={() => setEditingNotes(route.id)}
                    className="mt-2 text-sm text-gray-400 hover:text-primary-light dark:hover:text-primary-dark"
                  >
                    + Aggiungi note
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default SavedRoutesList
