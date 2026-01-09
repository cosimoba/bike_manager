import { useState, useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'

function AddressInput() {
  const { startAddress, setStartAddress, setStartCoordinates } = useStore()
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const inputRef = useRef(null)
  const debounceRef = useRef(null)

  useEffect(() => {
    // Debounce address search
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    if (startAddress.length < 3) {
      setSuggestions([])
      return
    }

    debounceRef.current = setTimeout(async () => {
      setIsLoading(true)
      try {
        const response = await fetch(`/api/geocode?address=${encodeURIComponent(startAddress)}`)
        if (response.ok) {
          const data = await response.json()
          setSuggestions(data.results || [])
          setShowSuggestions(true)
        }
      } catch (error) {
        console.error('Error fetching address suggestions:', error)
      } finally {
        setIsLoading(false)
      }
    }, 300)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [startAddress])

  const handleSelectSuggestion = (suggestion) => {
    setStartAddress(suggestion.display_name)
    setStartCoordinates({ lat: parseFloat(suggestion.lat), lng: parseFloat(suggestion.lon) })
    setShowSuggestions(false)
  }

  // Auto-select first suggestion if we have geocode results
  useEffect(() => {
    if (suggestions.length > 0 && startAddress.length >= 3) {
      // Automatically use the first suggestion's coordinates
      const firstSuggestion = suggestions[0]
      setStartCoordinates({ lat: parseFloat(firstSuggestion.lat), lng: parseFloat(firstSuggestion.lon) })
    }
  }, [suggestions, startAddress, setStartCoordinates])

  const handleBlur = () => {
    // Delay to allow click on suggestion
    setTimeout(() => setShowSuggestions(false), 200)
  }

  return (
    <div className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={startAddress}
          onChange={(e) => setStartAddress(e.target.value)}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          onBlur={handleBlur}
          placeholder="es. Francavilla Fontana, BR"
          className="input pr-10"
          aria-label="Indirizzo di partenza"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="spinner w-4 h-4" />
          </div>
        )}
      </div>

      {/* Suggestions dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <ul className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {suggestions.map((suggestion, index) => (
            <li
              key={index}
              onClick={() => handleSelectSuggestion(suggestion)}
              className="px-4 py-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 text-text-light dark:text-text-dark text-sm"
            >
              {suggestion.display_name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default AddressInput
