import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import { monetization } from './services/monetization';

monetization.initialize().catch(() => {});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
