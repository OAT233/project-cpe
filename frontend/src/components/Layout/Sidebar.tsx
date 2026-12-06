/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 09:19:05
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 12:55:00
 * @FilePath: /udx710-backend/frontend/src/components/Layout/Sidebar.tsx
 * @Description: PRTS tactical navigation rail (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  Typography,
  Link,
} from '@mui/material'
import {
  Dashboard as DashboardIcon,
  Devices as DevicesIcon,
  SignalCellularAlt as SignalIcon,
  Settings as SettingsIcon,
  Terminal as TerminalIcon,
  Phone as PhoneIcon,
  Sms as SmsIcon,
  GitHub as GitHubIcon,
  WebAsset as WebTerminalIcon,
  SystemUpdateAlt as OtaIcon,
  RocketLaunch as InitScriptIcon,
} from '@mui/icons-material'
import { AK_COLORS, AK_FONTS, ROUTE_META } from '../../styles/prtsTokens'

interface SidebarProps {
  drawerWidth: number
  mobileOpen: boolean
  desktopOpen: boolean
  onClose: () => void
  isMobile: boolean
}

const ICON_MAP: Record<string, typeof DashboardIcon> = {
  '/': DashboardIcon,
  '/device': DevicesIcon,
  '/network': SignalIcon,
  '/phone': PhoneIcon,
  '/sms': SmsIcon,
  '/config': SettingsIcon,
  '/init-script': InitScriptIcon,
  '/ota': OtaIcon,
  '/at-console': TerminalIcon,
  '/terminal': WebTerminalIcon,
}

export default function Sidebar({ drawerWidth, mobileOpen, desktopOpen, onClose, isMobile }: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const handleNavigation = (path: string): void => {
    void navigate(path)
    if (isMobile) {
      onClose()
    }
  }

  const drawer = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Tactical Brand Masthead */}
      <Box
        sx={{
          height: { xs: 56, sm: 60 },
          px: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--border-hairline)',
          bgcolor: 'var(--bg-canvas)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box
            aria-hidden="true"
            sx={{
              width: 10,
              height: 28,
              bgcolor: AK_COLORS.primary,
              borderBottom: `4px solid ${AK_COLORS.brandYellow}`,
              flexShrink: 0,
            }}
          />
          <Box>
            <Typography
              component="div"
              sx={{
                fontFamily: AK_FONTS.display,
                fontWeight: 700,
                fontSize: '1.05rem',
                letterSpacing: '0.08em',
                lineHeight: 1.1,
                color: 'var(--fg-ink)',
              }}
            >
              PRTS // UDX710
            </Typography>
            <Typography
              component="div"
              sx={{
                fontFamily: AK_FONTS.tech,
                fontSize: '0.65rem',
                letterSpacing: '0.12em',
                color: 'text.disabled',
                mt: 0.25,
              }}
            >
              5G CPE LINK CONSOLE
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Primary Route List */}
      <List
        sx={{
          flexGrow: 1,
          py: 1,
          px: 0,
          overflowY: 'auto',
        }}
      >
        {ROUTE_META.map((item) => {
          const IconComponent = ICON_MAP[item.path] ?? DashboardIcon
          const isSelected = location.pathname === item.path

          return (
            <ListItem key={item.path} disablePadding sx={{ mb: '2px' }}>
              <ListItemButton
                selected={isSelected}
                aria-current={isSelected ? 'page' : undefined}
                disableRipple
                onClick={() => handleNavigation(item.path)}
                sx={{
                  minHeight: 44,
                  px: 2,
                  py: 0.75,
                  borderRadius: 0,
                  position: 'relative',
                  borderLeft: isSelected
                    ? `4px solid ${AK_COLORS.primary}`
                    : '4px solid transparent',
                  bgcolor: isSelected ? 'var(--bg-panel)' : 'transparent',
                  color: isSelected ? 'var(--fg-ink)' : 'text.disabled',
                  '&.Mui-selected': {
                    bgcolor: 'var(--bg-panel)',
                    color: 'var(--fg-ink)',
                  },
                  '&.Mui-selected:hover': {
                    bgcolor: 'var(--bg-panel)',
                  },
                  '&:hover': {
                    bgcolor: isSelected ? 'var(--bg-panel)' : 'action.hover',
                    color: 'var(--fg-ink)',
                  },
                }}
              >
                <Typography
                  component="span"
                  aria-hidden="true"
                  sx={{
                    fontFamily: AK_FONTS.tech,
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    color: isSelected ? AK_COLORS.primary : 'text.disabled',
                    width: 24,
                    flexShrink: 0,
                  }}
                >
                  {item.indexNum}
                </Typography>
                <ListItemIcon
                  sx={{
                    minWidth: 32,
                    color: isSelected ? AK_COLORS.primary : 'inherit',
                  }}
                >
                  <IconComponent fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.9rem',
                    fontWeight: isSelected ? 700 : 500,
                    letterSpacing: '0.02em',
                  }}
                />
                {isSelected && (
                  <Box
                    aria-hidden="true"
                    sx={{
                      width: 6,
                      height: 6,
                      bgcolor: AK_COLORS.brandYellow,
                      flexShrink: 0,
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>
          )
        })}
      </List>

      {/* GPLv3 Copyright & Telemetry Footer */}
      <Box
        component="footer"
        sx={{
          p: 2,
          borderTop: '1px solid var(--border-hairline)',
          bgcolor: 'var(--bg-canvas)',
        }}
      >
        <Link
          href="https://github.com/1orz/project-cpe"
          target="_blank"
          rel="noopener noreferrer"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            color: 'text.secondary',
            textDecoration: 'none',
            fontFamily: AK_FONTS.tech,
            fontSize: '0.75rem',
            '&:hover': {
              color: AK_COLORS.primary,
            },
          }}
        >
          <GitHubIcon sx={{ fontSize: 15 }} />
          <span>1orz/project-cpe</span>
        </Link>
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            mt: 0.5,
            fontFamily: AK_FONTS.tech,
            fontSize: '0.68rem',
            color: 'text.disabled',
          }}
        >
          BUILD v{__APP_VERSION__} // {__GIT_BRANCH__}:{__GIT_COMMIT__}
        </Typography>
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            mt: 0.25,
            fontFamily: AK_FONTS.tech,
            fontSize: '0.66rem',
            color: 'text.disabled',
          }}
        >
          Copyright 2025 1orz · GPLv3
        </Typography>
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            mt: 0.25,
            fontFamily: AK_FONTS.tech,
            fontSize: '0.64rem',
            color: AK_COLORS.primary,
          }}
        >
          MOD 2026-12-06 // PRTS EDITION
        </Typography>
      </Box>
    </Box>
  )

  return (
    <Box
      component="nav"
      aria-label="主导航"
      sx={{
        width: { xs: 0, sm: desktopOpen ? drawerWidth : 0 },
        flexShrink: { sm: 0 },
        transition: 'width 0.2s ease',
      }}
    >
      {isMobile ? (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={onClose}
          sx={{
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
            },
          }}
        >
          {drawer}
        </Drawer>
      ) : (
        <Drawer
          variant="persistent"
          open={desktopOpen}
          sx={{
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              transition: 'transform 0.2s ease',
            },
          }}
        >
          {drawer}
        </Drawer>
      )}
    </Box>
  )
}
