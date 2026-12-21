import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './app/update';
import App from './App';
import { zeigeMeldung } from './app/meldung';
import { Fehlerschutz } from './components/Fehlerschutz';
import './index.css';

// Fehlgeschlagenes Speichern o. Ä. nicht verschweigen
window.addEventListener('unhandledrejection', () => zeigeMeldung('Das hat nicht geklappt. Bitte noch einmal versuchen.'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Fehlerschutz>
      <App />
    </Fehlerschutz>
  </StrictMode>,
);
