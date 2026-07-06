import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './App'
// @ts-ignore: side-effect import of CSS module without type declarations
import './styles/theme.css'
(window as any).global = window;
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
