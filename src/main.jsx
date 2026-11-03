/** Application entry point — mounts <App /> inside the language provider. */
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { LanguageProvider } from './i18n/LanguageContext.jsx';
import { captureTryLink } from './services/productService.js';
import './styles/theme.css';
import './styles/app.css';

// A shop's "Try on" button opens the app with ?try=1&… — keep that product for the Bag screen.
captureTryLink();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </React.StrictMode>
);
