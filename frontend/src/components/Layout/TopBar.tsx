/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-11-22 10:30:41
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 12:55:00
 * @FilePath: /udx710-backend/frontend/src/components/Layout/TopBar.tsx
 * @Description: PRTS dynamic route top bar with direct polling & theme controls (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState } from 'react'
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Box,
  Menu,
  MenuItem,
  Button,
  Tooltip,
} from '@mui/material'
import {
  Menu as MenuIcon,
  Refresh as RefreshIcon,
  DarkModeOutlined as DarkModeIcon,
  LightModeOutlined as LightModeIcon,
  Speed as SpeedIcon,
  Check as CheckIcon,
} from '@mui/icons-material'
import { useTheme } from '../../contexts/ThemeContext'
import { useRefreshInterval } from '../../contexts/RefreshContext'
import { AK_COLORS, AK_FONTS, type RouteMetaItem } from '../../styles/prtsTokens'

interface TopBarProps {
  drawerWidth: number
  onMenuClick: () => void
  refreshInterval: number
  onRefreshIntervalChange: (interval: number) => void
  routeMeta: RouteMetaItem
}

const REFRESH_OPTIONS = [
  { value: 0, label: '手动刷新 (OFF)' },
  { value: 1000, label: '1 秒轮询 (1S)' },
  { value: 3000, label: '3 秒轮询 (3S)' },
  { value: 5000, label: '5 秒轮询 (5S)' },
  { value: 10000, label: '10 秒轮询 (10S)' },
]

export default function TopBar({
  drawerWidth,
  onMenuClick,
  refreshInterval,
  onRefreshIntervalChange,
  routeMeta,
}: TopBarProps) {
  const { mode, toggleTheme } = useTheme()
  const { triggerRefresh } = useRefreshInterval()
  const [refreshMenuAnchor, setRefreshMenuAnchor] = useState<null | HTMLElement>(null)

  const getCompactRefreshLabel = () => {
    if (refreshInterval <= 0) return 'SYNC: OFF'
    return `SYNC: ${refreshInterval / 1000}S`
  }

  return (
    <AppBar
      position="fixed"
      sx={{
        width: { sm: `calc(100% - ${drawerWidth}px)` },
        ml: { sm: `${drawerWidth}px` },
      }}
    >
      <Toolbar
        sx={{
          minHeight: { xs: 56, sm: 60 },
          px: { xs: 1.5, sm: 2.5 },
          gap: 1,
        }}
      >
        <IconButton
          color="inherit"
          aria-label="切换侧边导航栏"
          edge="start"
          onClick={onMenuClick}
          sx={{
            borderRadius: '3px',
            border: '1px solid var(--border-subtle)',
            width: 36,
            height: 36,
          }}
        >
          <MenuIcon fontSize="small" />
        </IconButton>

        {/* Active Route Telemetry Title */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 1.25,
            flexGrow: 1,
            minWidth: 0,
            ml: 0.5,
          }}
        >
          <Typography
            component="span"
            sx={{
              display: { xs: 'none', md: 'inline-block' },
              fontFamily: AK_FONTS.display,
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: AK_COLORS.primary,
              flexShrink: 0,
            }}
          >
            {routeMeta.sectorCode}
          </Typography>
          <Typography
            component="span"
            noWrap
            sx={{
              fontWeight: 700,
              fontSize: { xs: '1rem', sm: '1.05rem' },
              letterSpacing: '0.03em',
            }}
          >
            {routeMeta.label}
          </Typography>
        </Box>

        {/* Direct Polling Selector */}
        <Tooltip title="调整自动轮询周期">
          <Button
            size="small"
            variant="outlined"
            aria-label="调整自动轮询周期"
            onClick={(e) => setRefreshMenuAnchor(e.currentTarget)}
            startIcon={<SpeedIcon sx={{ fontSize: 16, color: refreshInterval > 0 ? AK_COLORS.brandYellow : 'text.disabled' }} />}
            sx={{
              fontFamily: AK_FONTS.tech,
              fontSize: '0.75rem',
              fontWeight: 600,
              letterSpacing: '0.04em',
              height: 32,
              px: 1.25,
            }}
          >
            {getCompactRefreshLabel()}
          </Button>
        </Tooltip>

        {/* Direct Manual Refresh */}
        <Tooltip title="立即同步当前页数据">
          <IconButton
            color="inherit"
            aria-label="立即刷新数据"
            onClick={triggerRefresh}
            sx={{
              borderRadius: '3px',
              border: '1px solid var(--border-subtle)',
              width: 32,
              height: 32,
            }}
          >
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Tooltip>

        {/* Direct Light/Dark Theme Switch */}
        <Tooltip title={mode === 'dark' ? '切换至白昼蓝图模式' : '切换至暗夜终端模式'}>
          <IconButton
            color="inherit"
            aria-label={mode === 'dark' ? '切换至浅色模式' : '切换至深色模式'}
            onClick={toggleTheme}
            sx={{
              borderRadius: '3px',
              border: '1px solid var(--border-subtle)',
              width: 32,
              height: 32,
              color: mode === 'dark' ? AK_COLORS.brandYellow : AK_COLORS.primary,
            }}
          >
            {mode === 'dark' ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={refreshMenuAnchor}
          open={Boolean(refreshMenuAnchor)}
          onClose={() => setRefreshMenuAnchor(null)}
          PaperProps={{
            sx: {
              minWidth: 180,
              border: '1px solid var(--border-hairline)',
              borderTop: `2px solid ${AK_COLORS.primary}`,
              borderRadius: '5px 5px 0 0',
            },
          }}
        >
          {REFRESH_OPTIONS.map((opt) => {
            const active = refreshInterval === opt.value
            return (
              <MenuItem
                key={opt.value}
                selected={active}
                onClick={() => {
                  onRefreshIntervalChange(opt.value)
                  setRefreshMenuAnchor(null)
                }}
                sx={{
                  fontFamily: AK_FONTS.cjk,
                  fontSize: '0.85rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 2,
                }}
              >
                <span>{opt.label}</span>
                {active && <CheckIcon sx={{ fontSize: 16, color: AK_COLORS.primary }} />}
              </MenuItem>
            )
          })}
        </Menu>
      </Toolbar>
    </AppBar>
  )
}
