import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/manrope';
import { App } from './app/App';
import './styles/app.css';
import './styles/polaris.css';
import './styles/expeditions.css';
import './styles/personnel.css';
import './styles/sync.css';
import './styles/resources.css';
import './styles/missions.css';
import './styles/incidents.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
