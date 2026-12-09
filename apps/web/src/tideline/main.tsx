import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TidelineApp } from './TidelineApp';
import './tokens.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TidelineApp />
  </StrictMode>,
);
