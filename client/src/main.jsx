import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { RealtimeProvider } from '@neon/realtime-react';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { realtimeClient } from './realtime.js';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        {realtimeClient
          ? <RealtimeProvider client={realtimeClient}><App /></RealtimeProvider>
          : <App />}
        <Toaster position="top-right" toastOptions={{ duration: 3200 }} />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
