/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-11-23 01:05:03
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 12:52:00
 * @FilePath: /udx710-backend/frontend/src/contexts/ThemeContext.tsx
 * @Description: PRTS Operational Terminal ThemeProvider mapped from DESIGN.md (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useMemo } from 'react'
import type { ReactNode } from 'react'
import { ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material/styles'
import type { Shadows } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { AK_COLORS, AK_FONTS } from '../styles/prtsTokens'

type ThemeMode = 'light' | 'dark'

interface ThemeContextType {
  mode: ThemeMode
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return context
}

interface ThemeProviderProps {
  children: ReactNode
}

const ZERO_SHADOWS = Array(25).fill('none') as Shadows

export function ThemeProvider({ children }: ThemeProviderProps) {
  // Default to authentic PRTS dark mode unless user explicitly chose light
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('theme-mode')
    return saved === 'light' ? 'light' : 'dark'
  })

  useEffect(() => {
    localStorage.setItem('theme-mode', mode)
    document.documentElement.dataset.theme = mode
    document.documentElement.style.colorScheme = mode
  }, [mode])

  const toggleTheme = () => {
    setMode((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  const theme = useMemo(() => {
    const isDark = mode === 'dark'
    const canvasBg = isDark ? AK_COLORS.canvas : '#EBEBEB'
    const panelBg = isDark ? AK_COLORS.panel : '#FFFFFF'
    const deepBg = isDark ? AK_COLORS.panelDeep : '#DEDEDE'
    const surface2Bg = isDark ? AK_COLORS.surface2 : '#F4F4F4'
    const hairline = isDark ? AK_COLORS.hairline : '#B8B8B8'
    const subtleBorder = isDark ? AK_COLORS.surface4 : '#D2D2D2'
    const inkPrimary = isDark ? AK_COLORS.ink : '#1B1B1B'
    const inkSecondary = isDark ? AK_COLORS.inkLight1 : '#434343'
    const inkDisabled = isDark ? AK_COLORS.inkDisabled : '#707070'

    return createTheme({
      shadows: ZERO_SHADOWS,
      palette: {
        mode,
        primary: {
          main: AK_COLORS.primary,
          light: AK_COLORS.currencyBlue,
          dark: AK_COLORS.deepBlue,
          contrastText: AK_COLORS.onPrimary,
        },
        secondary: {
          main: isDark ? AK_COLORS.surface5 : '#535353',
          light: AK_COLORS.surface6,
          dark: AK_COLORS.panelDeep,
          contrastText: AK_COLORS.ink,
        },
        success: {
          main: isDark ? AK_COLORS.accentGreen : '#557800',
          light: AK_COLORS.rarity2,
          dark: '#526B00',
          contrastText: AK_COLORS.ink,
        },
        warning: {
          main: AK_COLORS.confirmGold,
          light: AK_COLORS.brandYellow,
          dark: AK_COLORS.upgradeOrange,
          contrastText: AK_COLORS.canvas,
        },
        error: {
          main: AK_COLORS.dangerRed,
          light: '#FF5A67',
          dark: AK_COLORS.dangerRedDeep,
          contrastText: AK_COLORS.ink,
        },
        info: {
          main: AK_COLORS.currencyBlue,
          light: '#6AD4FF',
          dark: AK_COLORS.primary,
          contrastText: AK_COLORS.canvas,
        },
        background: {
          default: canvasBg,
          paper: panelBg,
        },
        text: {
          primary: inkPrimary,
          secondary: inkSecondary,
          disabled: inkDisabled,
        },
        divider: hairline,
        action: {
          hover: isDark ? 'rgba(254, 254, 254, 0.05)' : 'rgba(0, 0, 0, 0.04)',
          selected: isDark ? 'rgba(0, 152, 220, 0.18)' : 'rgba(0, 152, 220, 0.12)',
        },
      },
      shape: {
        borderRadius: 5,
      },
      typography: {
        fontFamily: AK_FONTS.cjk,
        h4: {
          fontFamily: AK_FONTS.cjk,
          fontSize: '1.5rem', // 24px optical inside 40px box
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: '0.02em',
        },
        h5: {
          fontFamily: AK_FONTS.cjk,
          fontSize: '1.25rem',
          fontWeight: 700,
          lineHeight: 1.25,
        },
        h6: {
          fontFamily: AK_FONTS.cjk,
          fontSize: '1.05rem', // ~17px row/panel title
          fontWeight: 600,
          lineHeight: 1.3,
        },
        subtitle1: {
          fontSize: '0.95rem',
          fontWeight: 600,
          lineHeight: 1.35,
        },
        subtitle2: {
          fontSize: '0.875rem',
          fontWeight: 600,
          lineHeight: 1.35,
          letterSpacing: '0.03em',
        },
        body1: {
          fontSize: '0.95rem', // ~15-16px optical body
          fontWeight: 500,
          lineHeight: 1.45,
        },
        body2: {
          fontSize: '0.8125rem', // 13px optical body-sm
          fontWeight: 500,
          lineHeight: 1.45,
        },
        caption: {
          fontFamily: AK_FONTS.tech,
          fontSize: '0.75rem',
          fontWeight: 400,
          lineHeight: 1.35,
          letterSpacing: '0.02em',
        },
        button: {
          fontFamily: AK_FONTS.cjk,
          fontWeight: 600,
          textTransform: 'none',
          letterSpacing: '0.03em',
        },
      },
      components: {
        MuiCssBaseline: {
          styleOverrides: {
            body: {
              backgroundColor: canvasBg,
              color: inkPrimary,
            },
          },
        },
        MuiPaper: {
          defaultProps: {
            elevation: 0,
          },
          styleOverrides: {
            root: {
              backgroundImage: 'none',
              boxShadow: 'none',
              borderRadius: '10px 10px 0px 0px',
            },
            outlined: {
              backgroundColor: surface2Bg,
              borderColor: subtleBorder,
              borderRadius: '5px 5px 0px 0px',
            },
          },
        },
        MuiCard: {
          defaultProps: {
            elevation: 0,
          },
          styleOverrides: {
            root: {
              position: 'relative',
              backgroundColor: panelBg,
              backgroundImage: 'none',
              boxShadow: 'none',
              border: `1px solid ${hairline}`,
              borderTop: `2px solid ${isDark ? AK_COLORS.surface6 : '#9E9E9E'}`,
              borderRadius: '10px 10px 0px 0px',
            },
          },
        },
        MuiCardHeader: {
          styleOverrides: {
            root: {
              padding: '14px 18px 10px',
              borderBottom: `1px solid ${subtleBorder}`,
              backgroundColor: isDark ? AK_COLORS.surface3 : '#F2F2F2',
            },
            title: {
              fontSize: '0.95rem',
              fontWeight: 700,
              letterSpacing: '0.03em',
            },
          },
        },
        MuiCardContent: {
          styleOverrides: {
            root: {
              padding: '16px 18px',
              '&:last-child': {
                paddingBottom: '16px',
              },
            },
          },
        },
        MuiAppBar: {
          defaultProps: {
            elevation: 0,
          },
          styleOverrides: {
            root: {
              backgroundColor: deepBg,
              color: inkPrimary,
              backgroundImage: 'none',
              boxShadow: 'none',
              borderBottom: `1px solid ${hairline}`,
              borderRadius: 0,
            },
          },
        },
        MuiDrawer: {
          styleOverrides: {
            paper: {
              backgroundColor: deepBg,
              color: inkPrimary,
              backgroundImage: 'none',
              boxShadow: 'none',
              borderRight: `1px solid ${hairline}`,
              borderRadius: 0,
            },
          },
        },
        MuiButton: {
          defaultProps: {
            disableElevation: true,
            disableRipple: true,
          },
          styleOverrides: {
            root: {
              borderRadius: '5px 5px 0px 0px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              minHeight: 38,
              padding: '6px 16px',
              boxShadow: 'none',
              transition: 'background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease',
              '&:hover': {
                boxShadow: 'none',
              },
            },
            sizeSmall: {
              minHeight: 30,
              padding: '3px 10px',
              fontSize: '0.8125rem',
              borderRadius: '3px 3px 0px 0px',
            },
            sizeLarge: {
              minHeight: 50,
              padding: '10px 22px',
              fontSize: '1rem',
            },
            containedPrimary: {
              backgroundColor: AK_COLORS.primary,
              color: AK_COLORS.onPrimary,
              borderBottom: `3px solid ${AK_COLORS.deepBlue}`,
              '&:hover': {
                backgroundColor: AK_COLORS.primary,
              },
              '&:active': {
                backgroundColor: AK_COLORS.deepBlue,
              },
            },
            containedWarning: {
              backgroundColor: AK_COLORS.confirmGold,
              color: AK_COLORS.canvas,
              fontWeight: 700,
              borderBottom: `3px solid ${AK_COLORS.upgradeOrange}`,
              '&:hover': {
                backgroundColor: AK_COLORS.confirmGold,
              },
              '&:active': {
                backgroundColor: AK_COLORS.upgradeOrange,
              },
            },
            containedError: {
              backgroundColor: AK_COLORS.dangerRed,
              color: AK_COLORS.ink,
              borderBottom: `3px solid ${AK_COLORS.dangerRedDeep}`,
              '&:hover': {
                backgroundColor: AK_COLORS.dangerRed,
              },
              '&:active': {
                backgroundColor: AK_COLORS.dangerRedDeep,
              },
            },
            outlined: {
              backgroundColor: isDark ? AK_COLORS.surface3 : '#F4F4F4',
              borderColor: hairline,
              color: inkPrimary,
              '&:hover': {
                backgroundColor: isDark ? AK_COLORS.surface2 : '#EAEAEA',
                borderColor: AK_COLORS.primary,
              },
            },
          },
        },
        MuiChip: {
          styleOverrides: {
            root: {
              borderRadius: '3px',
              height: 24,
              fontFamily: AK_FONTS.tech,
              fontWeight: 600,
              fontSize: '0.75rem',
              letterSpacing: '0.03em',
            },
            sizeSmall: {
              height: 22,
              fontSize: '0.72rem',
            },
            filled: {
              border: `1px solid ${subtleBorder}`,
            },
            colorSuccess: {
              backgroundColor: isDark ? 'rgba(126, 164, 3, 0.2)' : 'rgba(85, 120, 0, 0.14)',
              color: isDark ? AK_COLORS.rarity2 : '#3B5400',
              borderColor: isDark ? AK_COLORS.accentGreen : '#557800',
            },
            colorPrimary: {
              backgroundColor: isDark ? 'rgba(0, 152, 220, 0.2)' : 'rgba(0, 152, 220, 0.14)',
              color: isDark ? AK_COLORS.currencyBlue : AK_COLORS.deepBlue,
              borderColor: AK_COLORS.primary,
            },
            colorWarning: {
              backgroundColor: isDark ? 'rgba(254, 120, 0, 0.2)' : 'rgba(232, 196, 0, 0.22)',
              color: isDark ? AK_COLORS.brandYellow : '#8A4800',
              borderColor: AK_COLORS.upgradeOrange,
            },
            colorError: {
              backgroundColor: isDark ? 'rgba(236, 49, 64, 0.2)' : 'rgba(236, 49, 64, 0.12)',
              color: isDark ? '#FF7580' : AK_COLORS.dangerRedDeep,
              borderColor: AK_COLORS.dangerRed,
            },
          },
        },
        MuiLinearProgress: {
          styleOverrides: {
            root: {
              height: 8,
              borderRadius: 0,
              backgroundColor: isDark ? AK_COLORS.surface4 : '#D2D2D2',
              '&.MuiLinearProgress-colorError .MuiLinearProgress-bar': {
                backgroundColor: AK_COLORS.dangerRed,
              },
              '&.MuiLinearProgress-colorWarning .MuiLinearProgress-bar': {
                backgroundColor: AK_COLORS.upgradeOrange,
              },
              '&.MuiLinearProgress-colorSuccess .MuiLinearProgress-bar': {
                backgroundColor: AK_COLORS.brandYellow,
              },
              '&.MuiLinearProgress-colorInfo .MuiLinearProgress-bar': {
                backgroundColor: AK_COLORS.primary,
              },
            },
            bar: {
              borderRadius: 0,
              backgroundColor: AK_COLORS.brandYellow,
            },
          },
        },
        MuiTabs: {
          styleOverrides: {
            root: {
              minHeight: 46,
              backgroundColor: deepBg,
              border: `1px solid ${subtleBorder}`,
              borderBottom: `2px solid ${hairline}`,
            },
            indicator: {
              height: 3,
              backgroundColor: AK_COLORS.primary,
            },
            scrollButtons: {
              color: inkPrimary,
              '&.Mui-disabled': {
                opacity: 0.25,
              },
            },
          },
        },
        MuiTab: {
          defaultProps: {
            disableRipple: true,
          },
          styleOverrides: {
            root: {
              minHeight: 46,
              borderRadius: 0,
              padding: '8px 18px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              color: inkDisabled,
              fontWeight: 600,
              fontSize: '0.875rem',
              borderRight: `1px solid ${subtleBorder}`,
              '&.Mui-selected': {
                color: inkPrimary,
                backgroundColor: isDark ? AK_COLORS.surface2 : '#FFFFFF',
              },
            },
          },
        },
        MuiAccordion: {
          defaultProps: {
            elevation: 0,
            disableGutters: true,
          },
          styleOverrides: {
            root: {
              backgroundColor: panelBg,
              border: `1px solid ${hairline}`,
              borderRadius: '0px !important',
              marginBottom: 8,
              '&::before': {
                display: 'none',
              },
            },
          },
        },
        MuiAccordionSummary: {
          styleOverrides: {
            root: {
              minHeight: 50,
              backgroundColor: isDark ? AK_COLORS.surface3 : '#F4F4F4',
              borderBottom: `1px solid ${subtleBorder}`,
            },
          },
        },
        MuiTableCell: {
          styleOverrides: {
            root: {
              borderColor: subtleBorder,
              padding: '8px 12px',
            },
            head: {
              backgroundColor: deepBg,
              color: inkSecondary,
              fontFamily: AK_FONTS.tech,
              fontWeight: 700,
              fontSize: '0.75rem',
              letterSpacing: '0.04em',
              borderBottom: `2px solid ${hairline}`,
              whiteSpace: 'nowrap',
            },
          },
        },
        MuiAlert: {
          styleOverrides: {
            root: {
              borderRadius: '5px 5px 0px 0px',
              border: `1px solid ${hairline}`,
            },
            standardWarning: {
              backgroundColor: isDark ? 'rgba(254, 120, 0, 0.14)' : 'rgba(254, 120, 0, 0.1)',
              borderColor: AK_COLORS.upgradeOrange,
              color: inkPrimary,
            },
            standardError: {
              backgroundColor: isDark ? 'rgba(164, 0, 0, 0.35)' : 'rgba(236, 49, 64, 0.1)',
              borderColor: AK_COLORS.dangerRed,
              color: inkPrimary,
            },
            standardInfo: {
              backgroundColor: isDark ? 'rgba(0, 152, 220, 0.14)' : 'rgba(0, 152, 220, 0.08)',
              borderColor: AK_COLORS.primary,
              color: inkPrimary,
            },
            standardSuccess: {
              backgroundColor: isDark ? 'rgba(126, 164, 3, 0.18)' : 'rgba(85, 120, 0, 0.1)',
              borderColor: AK_COLORS.accentGreen,
              color: inkPrimary,
            },
          },
        },
        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              borderRadius: '3px',
              backgroundColor: isDark ? AK_COLORS.panelDeep : '#FFFFFF',
              '& fieldset': {
                borderColor: hairline,
              },
              '&:hover fieldset': {
                borderColor: AK_COLORS.primary,
              },
            },
          },
        },
        MuiSwitch: {
          styleOverrides: {
            root: {
              width: 46,
              height: 26,
              padding: 0,
            },
            switchBase: {
              padding: 3,
              '&.Mui-checked': {
                transform: 'translateX(20px)',
                color: AK_COLORS.inkPure,
                '& + .MuiSwitch-track': {
                  backgroundColor: AK_COLORS.primary,
                  opacity: 1,
                  border: `1px solid ${AK_COLORS.currencyBlue}`,
                },
              },
            },
            thumb: {
              width: 18,
              height: 18,
              borderRadius: 2,
              boxShadow: 'none',
            },
            track: {
              borderRadius: 2,
              backgroundColor: isDark ? AK_COLORS.panelDeep : '#C4C4C4',
              border: `1px solid ${hairline}`,
              opacity: 1,
            },
          },
        },
        MuiDialog: {
          styleOverrides: {
            paper: {
              backgroundColor: panelBg,
              border: `1px solid ${hairline}`,
              borderTop: `3px solid ${AK_COLORS.primary}`,
              borderRadius: '12px 12px 0px 0px',
              boxShadow: 'none',
            },
          },
        },
      },
    })
  }, [mode])

  return (
    <ThemeContext.Provider value={{ mode, toggleTheme }}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  )
}
