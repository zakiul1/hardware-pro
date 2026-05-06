import React from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import App from './App.jsx';
import '../css/app.css';

createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
        <Toaster richColors position="top-right" />
    </React.StrictMode>,
);
