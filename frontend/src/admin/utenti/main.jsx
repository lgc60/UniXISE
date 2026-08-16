import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import ModalProvider from "../../global_components/modal/ModalProvider"
import TriggerNotificationProvider from "../../global_components/triggerNotification/TriggerNotificationProvider"
import App from './AdminUsers.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
      <TriggerNotificationProvider>
        <ModalProvider>
          
          <App />
          
        </ModalProvider>
      </TriggerNotificationProvider>
  </StrictMode>,
)