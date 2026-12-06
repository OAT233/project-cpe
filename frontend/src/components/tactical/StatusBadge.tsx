/*
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 * Modified 2026-12-06: Non-interactive PRTS state-chip badge (safe inside buttons/accordions) (GPLv3).
 */
import type { ReactNode } from 'react'
import { Box } from '@mui/material'
import { AK_COLORS, AK_FONTS } from '../../styles/prtsTokens'

export type TacticalTone =
  | 'normal'
  | 'on'
  | 'off'
  | 'selected'
  | 'locked'
  | 'warning'
  | 'danger'
  | 'gold'

interface StatusBadgeProps {
  label: ReactNode
  tone?: TacticalTone
  showDot?: boolean
  mono?: boolean
}

const TONE_PALETTE: Record<
  TacticalTone,
  { bg: string; border: string; text: string; dot: string }
> = {
  normal: {
    bg: 'var(--bg-surface-3)',
    border: 'var(--border-hairline)',
    text: 'var(--fg-secondary)',
    dot: AK_COLORS.inkDisabled,
  },
  on: {
    bg: 'rgba(126, 164, 3, 0.18)',
    border: AK_COLORS.accentGreen,
    text: 'var(--fg-ink)',
    dot: AK_COLORS.rarity2,
  },
  off: {
    bg: 'var(--bg-panel-deep)',
    border: 'var(--border-subtle)',
    text: 'var(--fg-muted)',
    dot: AK_COLORS.inkSoft,
  },
  selected: {
    bg: 'rgba(0, 152, 220, 0.20)',
    border: AK_COLORS.primary,
    text: 'var(--fg-ink)',
    dot: AK_COLORS.currencyBlue,
  },
  locked: {
    bg: 'rgba(254, 120, 0, 0.18)',
    border: AK_COLORS.upgradeOrange,
    text: 'var(--fg-ink)',
    dot: AK_COLORS.upgradeOrange,
  },
  warning: {
    bg: 'rgba(254, 216, 0, 0.16)',
    border: AK_COLORS.confirmGold,
    text: 'var(--fg-ink)',
    dot: AK_COLORS.brandYellow,
  },
  danger: {
    bg: 'rgba(236, 49, 64, 0.20)',
    border: AK_COLORS.dangerRed,
    text: 'var(--fg-ink)',
    dot: AK_COLORS.dangerRed,
  },
  gold: {
    bg: AK_COLORS.confirmGold,
    border: AK_COLORS.upgradeOrange,
    text: AK_COLORS.canvas,
    dot: AK_COLORS.canvas,
  },
}

export function StatusBadge({
  label,
  tone = 'normal',
  showDot = true,
  mono = true,
}: StatusBadgeProps) {
  const colors = TONE_PALETTE[tone]
  return (
    <Box
      component="span"
      data-state={`_${tone}`}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        height: 24,
        px: 1,
        borderRadius: '3px',
        border: `1px solid ${colors.border}`,
        bgcolor: colors.bg,
        color: colors.text,
        fontFamily: mono ? AK_FONTS.tech : AK_FONTS.cjk,
        fontSize: '0.75rem',
        fontWeight: 600,
        lineHeight: 1,
        letterSpacing: '0.03em',
        whiteSpace: 'nowrap',
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      {showDot && (
        <Box
          component="span"
          aria-hidden="true"
          sx={{
            width: 6,
            height: 6,
            bgcolor: colors.dot,
            flexShrink: 0,
          }}
        />
      )}
      {label}
    </Box>
  )
}
