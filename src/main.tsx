
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { ServiceWorkerManager } from "./components/ServiceWorkerManager";
import { ThemeProvider } from "next-themes";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider defaultTheme="light" attribute="class">
      <ServiceWorkerManager />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
