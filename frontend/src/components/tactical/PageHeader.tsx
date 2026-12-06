/*
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 * Modified 2026-12-06: Added unified PRTS tactical page header component (GPLv3).
 */
import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'
import { AK_COLORS, AK_FONTS } from '../../styles/prtsTokens'

interface PageHeaderProps {
  sectorCode: string
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ sectorCode, title, subtitle, actions }: PageHeaderProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'flex-start', md: 'center' },
        justifyContent: 'space-between',
        gap: 2,
        mb: 2.5,
        pb: 1.5,
        borderBottom: '1px solid var(--border-hairline)',
      }}
    >
      <Box sx={{ minWidth: 0, flex: '1 1 auto' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
          <Box
            aria-hidden="true"
            sx={{
              width: 8,
              height: 8,
              bgcolor: AK_COLORS.primary,
              flexShrink: 0,
            }}
          />
          <Typography
            variant="caption"
            sx={{
              fontFamily: AK_FONTS.display,
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: AK_COLORS.primary,
              textTransform: 'uppercase',
            }}
          >
            {sectorCode}
          </Typography>
        </Box>
        <Typography
          variant="h4"
          component="h1"
          sx={{
            fontSize: { xs: '1.35rem', sm: '1.5rem' },
            fontWeight: 700,
            lineHeight: 1.2,
          }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>

      {actions && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
            flexShrink: 0,
          }}
        >
          {actions}
        </Box>
      )}
    </Box>
  )
}
