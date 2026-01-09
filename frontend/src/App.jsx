import { useEffect } from 'react'
import { useStore } from './store/useStore'
import InputPanel from './components/InputPanel'
import MapPanel from './components/MapPanel'

function App() {
  const { theme, loadPreferences, isInputPanelCollapsed, toggleInputPanel } = useStore()

  useEffect(() => {
    loadPreferences()
  }, [loadPreferences])

  useEffect(() => {
    // Apply theme to document
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
      document.body.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
      document.body.classList.remove('dark')
    }
  }, [theme])

  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-background-light dark:bg-background-dark">
      {/* Mobile collapse toggle button - only visible on mobile */}
      <button
        onClick={toggleInputPanel}
        className="md:hidden w-full py-2 px-4 bg-primary-light dark:bg-primary-dark text-white flex items-center justify-between"
        aria-label={isInputPanelCollapsed ? 'Espandi pannello' : 'Comprimi pannello'}
      >
        <span className="font-medium">🚴 Bike Manager</span>
        <span className="text-xl">{isInputPanelCollapsed ? '▼' : '▲'}</span>
      </button>

      {/* Input Panel - Left side on desktop, top on mobile (collapsible) */}
      <div
        className={`w-full md:w-[35%] lg:w-[30%] md:h-full overflow-y-auto transition-all duration-300 ${
          isInputPanelCollapsed ? 'h-0 overflow-hidden md:h-full md:overflow-y-auto' : 'h-auto max-h-[60vh] md:max-h-full'
        }`}
      >
        <InputPanel />
      </div>

      {/* Map Panel - Right side on desktop, bottom on mobile */}
      <div className={`flex-1 ${isInputPanelCollapsed ? 'h-[calc(100vh-40px)]' : 'h-[40vh]'} md:h-full transition-all duration-300`}>
        <MapPanel />
      </div>
    </div>
  )
}

export default App
