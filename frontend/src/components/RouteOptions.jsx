import { useStore } from '../store/useStore'

function RouteOptions() {
  const {
    avoidTraffic,
    preferScenic,
    avoidNarrow,
    includePOI,
    setAvoidTraffic,
    setPreferScenic,
    setAvoidNarrow,
    setIncludePOI
  } = useStore()

  const options = [
    { id: 'avoidTraffic', label: 'Evita strade trafficate', value: avoidTraffic, setter: setAvoidTraffic },
    { id: 'preferScenic', label: 'Preferisci strade panoramiche', value: preferScenic, setter: setPreferScenic },
    { id: 'avoidNarrow', label: 'Evita strade strette', value: avoidNarrow, setter: setAvoidNarrow },
    { id: 'includePOI', label: 'Includi punti di interesse', value: includePOI, setter: setIncludePOI }
  ]

  return (
    <div className="space-y-1">
      {options.map((option) => (
        <label
          key={option.id}
          className="flex items-center gap-3 cursor-pointer group min-h-[44px] py-2"
        >
          <input
            type="checkbox"
            checked={option.value}
            onChange={(e) => option.setter(e.target.checked)}
            className="w-5 h-5 rounded border-gray-300 dark:border-gray-600 text-primary-light dark:text-primary-dark focus:ring-primary-light dark:focus:ring-primary-dark"
          />
          <span className="text-sm text-text-light dark:text-text-dark group-hover:text-primary-light dark:group-hover:text-primary-dark transition-colors">
            {option.label}
          </span>
        </label>
      ))}
    </div>
  )
}

export default RouteOptions
