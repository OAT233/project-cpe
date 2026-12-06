/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-11-22 10:30:41
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 12:55:00
 * @FilePath: /udx710-backend/frontend/src/components/Layout/MainLayout.tsx
 * @Description: Main PRTS terminal shell (Modified 2026-12-06: fixed mobile drawer sync, dynamic route title, skip-link)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Box, type Theme, useMediaQuery, useTheme } from '@mui/material'

import { api } from '../../api'
import { RefreshContext } from '../../contexts/RefreshContext'
import { usePageVisibility } from '../../hooks/useAdaptivePolling'
import { getRouteMeta } from '../../styles/prtsTokens'
import Sidebar from './Sidebar'
import TopBar from './TopBar'

const DRAWER_WIDTH = 240
const DEFAULT_REFRESH_INTERVAL = 5000
const HEARTBEAT_MIN_INTERVAL = 5000
const HIDDEN_HEARTBEAT_MIN_INTERVAL = 30000

function getHeartbeatInterval(refreshInterval: number, isPageVisible: boolean) {
  if (refreshInterval <= 0) {
    return isPageVisible ? 20000 : 60000
  }

  if (!isPageVisible) {
    return Math.max(refreshInterval * 12, HIDDEN_HEARTBEAT_MIN_INTERVAL)
  }

  return Math.max(refreshInterval * 3, HEARTBEAT_MIN_INTERVAL)
}

export default function MainLayout() {
  const theme = useTheme<Theme>()
  const location = useLocation()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const isPageVisible = usePageVisibility()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [refreshInterval, setRefreshIntervalState] = useState(DEFAULT_REFRESH_INTERVAL)
  const [refreshKey, setRefreshKey] = useState(0)
  const refreshRequestIdRef = useRef(0)

  const routeMeta = getRouteMeta(location.pathname)

  // Sync document title per route
  useEffect(() => {
    document.title = `${routeMeta.label} · PRTS // UDX710`
  }, [routeMeta.label])

  useEffect(() => {
    let cancelled = false

    const loadRefreshConfig = async () => {
      try {
        const response = await api.getRefreshConfig()
        if (
          !cancelled &&
          refreshRequestIdRef.current === 0 &&
          response.status === 'ok' &&
          response.data
        ) {
          setRefreshIntervalState(response.data.interval_ms)
        }
      } catch (error) {
        console.warn('加载刷新设置失败:', error)
      }
    }

    void loadRefreshConfig()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const sendHeartbeat = async () => {
      try {
        await api.sendRefreshHeartbeat()
      } catch (error) {
        if (!cancelled) {
          console.warn('刷新心跳发送失败:', error)
        }
      }
    }

    void sendHeartbeat()

    const timer = window.setInterval(() => {
      void sendHeartbeat()
    }, getHeartbeatInterval(refreshInterval, isPageVisible))

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [isPageVisible, refreshInterval])

  const handleDrawerToggle = () => {
    if (isMobile) {
      setMobileOpen((current) => !current)
    } else {
      setDesktopOpen((current) => !current)
    }
  }

  const triggerRefresh = () => {
    setRefreshKey((current) => current + 1)
  }

  const setRefreshInterval = (interval: number) => {
    const previousInterval = refreshInterval
    const requestId = refreshRequestIdRef.current + 1
    refreshRequestIdRef.current = requestId
    setRefreshIntervalState(interval)
    void api
      .setRefreshConfig(interval)
      .then((response) => {
        if (requestId !== refreshRequestIdRef.current) {
          return
        }
        if (response.status === 'ok' && response.data) {
          setRefreshIntervalState(response.data.interval_ms)
          return
        }
        setRefreshIntervalState(previousInterval)
      })
      .catch((error) => {
        if (requestId !== refreshRequestIdRef.current) {
          return
        }
        console.warn('保存刷新设置失败:', error)
        setRefreshIntervalState(previousInterval)
      })
  }

  const currentDrawerWidth = isMobile ? 0 : desktopOpen ? DRAWER_WIDTH : 0

  return (
    <RefreshContext.Provider value={{ refreshInterval, setRefreshInterval, refreshKey, triggerRefresh }}>
      <a href="#main-content" className="visually-hidden skip-link">
        跳至主内容区
      </a>
      <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
        <TopBar
          drawerWidth={currentDrawerWidth}
          onMenuClick={handleDrawerToggle}
          refreshInterval={refreshInterval}
          onRefreshIntervalChange={setRefreshInterval}
          routeMeta={routeMeta}
        />

        <Sidebar
          drawerWidth={DRAWER_WIDTH}
          mobileOpen={mobileOpen}
          desktopOpen={desktopOpen}
          onClose={() => setMobileOpen(false)}
          isMobile={isMobile}
        />

        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          className="ak-tactical-grid"
          sx={{
            flexGrow: 1,
            minWidth: 0,
            p: { xs: 1.5, sm: 2.5, md: 3 },
            width: { xs: '100%', sm: `calc(100% - ${currentDrawerWidth}px)` },
            mt: { xs: '56px', sm: '60px' },
            outline: 'none',
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </RefreshContext.Provider>
  )
}
