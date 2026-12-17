import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { qrCheckoutApi } from './common/apis/qrCheckoutApi';
import './index.css';
import App from './App.tsx';

qrCheckoutApi.clearLegacyQrStorage();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
