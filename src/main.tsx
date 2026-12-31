import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import App from './App.tsx'
import './smash.js'
import './guess.js'
import './coin.js'
import './move.js'
import './facts.js'

// Windows scrollbars take up room, a MacBook's float over the page. Only the first kind gets the look in index.css.
const probe = document.createElement('div')
probe.style.cssText = 'position:absolute;visibility:hidden;width:50px;height:50px;overflow:scroll'
document.body.append(probe)
if (probe.offsetWidth > probe.clientWidth) document.documentElement.classList.add('wide-scrollbars')
probe.remove()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
