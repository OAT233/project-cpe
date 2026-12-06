/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:18:32
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:01:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/components/ConnectionStatus.tsx
 * @Description: PRTS QoS & dual-stack latency probe panel (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { Box, Card, CardContent, Typography, Stack } from '@mui/material'
import { Hub } from '@mui/icons-material'
import { StatusBadge } from '@/components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '@/styles/prtsTokens'
import type { QosInfo } from '@/api/types'
import type { ConnectivityResult } from '../hooks/useDashboardData'

interface ConnectionStatusProps {
  loading?: boolean
  qosInfo: QosInfo | null
  connectivity: ConnectivityResult | null
}

export function ConnectionStatus({ loading = false, qosInfo, connectivity }: ConnectionStatusProps) {
  const renderProbeTile = (
    label: 'IPv4' | 'IPv6',
    status: { success: boolean; latency_ms?: number } | undefined
  ) => {
    const isPending = status === undefined
    const ok = Boolean(status?.success)
    const borderCol = isPending
      ? 'var(--border-subtle)'
      : ok
        ? AK_COLORS.accentGreen
        : AK_COLORS.dangerRed
    const valueText = isPending
      ? 'PROBING'
      : ok
        ? `${status?.latency_ms?.toFixed(0) ?? '0'} ms`
        : 'UNREACHABLE'

    return (
      <Box
        sx={{
          flex: 1,
          p: 1.25,
          bgcolor: 'var(--bg-panel-deep)',
          border: '1px solid var(--border-subtle)',
          borderLeft: `3px solid ${borderCol}`,
          borderRadius: '3px',
        }}
      >
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            fontFamily: AK_FONTS.tech,
            color: 'text.secondary',
            fontSize: '0.7rem',
            letterSpacing: '0.06em',
          }}
        >
          {label} PROBE
        </Typography>
        <Typography
          className="tabular-nums"
          sx={{
            mt: 0.25,
            fontFamily: AK_FONTS.tech,
            fontWeight: 700,
            fontSize: '1rem',
            color: isPending ? 'text.disabled' : ok ? 'var(--fg-ink)' : AK_COLORS.dangerRed,
          }}
        >
          {valueText}
        </Typography>
      </Box>
    )
  }

  const rowSx = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 30,
    px: 1.25,
    bgcolor: 'var(--bg-surface-2)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '3px',
  }

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Box display="flex" alignItems="center" gap={1}>
            <Hub sx={{ fontSize: 18, color: AK_COLORS.primary }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
              承载签约与连通探针
            </Typography>
          </Box>
          <StatusBadge
            label={qosInfo ? `QCI ${qosInfo.qci}` : loading ? 'SYNC' : 'QCI —'}
            tone={qosInfo ? 'selected' : 'normal'}
            showDot={false}
          />
        </Box>

        <Stack spacing={1}>
          <Box sx={rowSx}>
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
              签约下行峰值 (AMBR DL)
            </Typography>
            <Typography
              className="tabular-nums"
              sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '0.95rem', whiteSpace: 'nowrap' }}
            >
              {qosInfo?.dl_speed ? `${(qosInfo.dl_speed / 1000).toFixed(0)} Mbps` : loading ? '同步中...' : '—'}
            </Typography>
          </Box>

          <Box sx={rowSx}>
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
              签约上行峰值 (AMBR UL)
            </Typography>
            <Typography
              className="tabular-nums"
              sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '0.95rem', whiteSpace: 'nowrap' }}
            >
              {qosInfo?.ul_speed ? `${(qosInfo.ul_speed / 1000).toFixed(0)} Mbps` : loading ? '同步中...' : '—'}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 1, pt: 0.5 }}>
            {renderProbeTile('IPv4', connectivity?.ipv4)}
            {renderProbeTile('IPv6', connectivity?.ipv6)}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  )
}
