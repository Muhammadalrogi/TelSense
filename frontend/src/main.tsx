import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './design/tokens.css';
import './styles/app.css';
import App from './App';
import { I18nProvider } from './i18n';
import { DemoProvider } from './store/demo';
import { ToastProvider } from './components/ui';
import { TourProvider } from './tour/TourContext';
import { TooltipProvider } from './components/ui/shadcn/tooltip';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <DemoProvider>
        <ToastProvider>
          <TooltipProvider delayDuration={200}>
            <TourProvider>
              <App />
            </TourProvider>
          </TooltipProvider>
        </ToastProvider>
      </DemoProvider>
    </I18nProvider>
  </React.StrictMode>,
);
