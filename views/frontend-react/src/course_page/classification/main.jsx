import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'

import ModalProvider from "../../global_components/modal/ModalProvider.jsx";
import TriggerNotificationProvider from "../../global_components/triggerNotification/TriggerNotificationProvider.jsx";
import App from './CourseClassification.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
      <HelmetProvider>
        <TriggerNotificationProvider>
          <ModalProvider>
            
            <App />
            
          </ModalProvider>
        </TriggerNotificationProvider>
      </HelmetProvider>
    </StrictMode>,
)
