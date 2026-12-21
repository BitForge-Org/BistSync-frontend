import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { SocketProvider } from './contexts/SocketContext';
import PageLoader from './components/ui/PageLoader';
import './index.css';

const TenantMenuPage = lazy(() => import('./routes/home/TenantMenuPage'));
const CustomerQrPage = lazy(() => import('./routes/t/[qrToken]/CustomerQrPage'));

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <SocketProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<TenantMenuPage />} />
              <Route path="/t/:qrToken" element={<CustomerQrPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </SocketProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
