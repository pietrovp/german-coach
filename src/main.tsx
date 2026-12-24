import '@fontsource/barlow-semi-condensed/latin-600.css'
import '@fontsource/barlow-semi-condensed/latin-700.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import './ui/style.css'
import { createRoot } from 'react-dom/client'
import { GameProvider } from './app/game'
import { App } from './ui/App'

createRoot(document.getElementById('root')!).render(<GameProvider><App /></GameProvider>)
