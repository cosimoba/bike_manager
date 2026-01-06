import { useEffect } from 'react'
import { useStore } from './store/useStore'
import InputPanel from './components/InputPanel'
import MapPanel from './components/MapPanel'

function App() {
  const { theme, loadPreferences } = useStore()

  useEffect(() => {
    loadPreferences()
  }, [loadPreferences])

  useEffect(() => {
    // Apply theme to document
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-background-light dark:bg-background-dark">
      {/* Input Panel - Left side on desktop, top on mobile */}
      <div className="w-full md:w-[35%] lg:w-[30%] h-auto md:h-full overflow-y-auto">
        <InputPanel />
      </div>

      {/* Map Panel - Right side on desktop, bottom on mobile */}
      <div className="flex-1 h-[50vh] md:h-full">
        <MapPanel />
      </div>
    </div>
  )
}

export default App
