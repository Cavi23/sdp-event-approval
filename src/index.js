import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './App.css';
import MainRouter from './mainRouter';

import { NotificationProvider } from './context/NotificationContext';
import { ThemeProvider } from './context/ThemeContext';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ThemeProvider>
      <NotificationProvider>
        <MainRouter />
      </NotificationProvider>
    </ThemeProvider>
  </React.StrictMode>
);
