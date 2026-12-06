/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-11-22 10:30:41
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 12:50:00
 * @FilePath: /udx710-backend/frontend/src/main.tsx
 * @Description: Application entry point (Modified 2026-12-06: load global PRTS design tokens)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Failed to find the root element')

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
