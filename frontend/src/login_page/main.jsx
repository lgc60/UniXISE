import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'


import TriggerNotificationProvider from "../global_components/triggerNotification/TriggerNotificationProvider";
import App from './Login.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>

        <TriggerNotificationProvider>
        
        
                <App />
        
        
        </TriggerNotificationProvider>

  </StrictMode>,
)
