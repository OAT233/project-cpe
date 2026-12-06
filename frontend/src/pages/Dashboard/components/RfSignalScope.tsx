/*
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 * Modified 2026-12-06: Added 60-sample 5G RSRP / SINR PRTS real-time RF oscilloscope (GPLv3).
 */
import { Box, Card, CardContent, Typography, Stack } from '@mui/material'
import { GraphicEq } from '@mui/icons-material'
import { TacticalScope } from '@/components/tactical/TacticalScope'
import { StatusBadge } from '@/components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS, getRsrpTierInfo } from '@/styles/prtsTokens'
import { RF_HISTORY_MAX_POINTS, type RfTelemetryHistory } from '../hooks/useDashboardData'

interface RfSignalScopeProps {
  rfHistory: RfTelemetryHistory
}

export function RfSignalScope({ rfHistory }: RfSignalScopeProps) {
  const tier = getRsrpTierInfo(rfHistory.currentRsrp)

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={2}>
          <Box display="flex" alignItems="center" gap={1}>
            <GraphicEq sx={{ fontSize: 18, color: AK_COLORS.currencyBlue }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              射频实时示波器
            </Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={0.75} flexWrap="wrap">
            <StatusBadge
              label={`BAND ${rfHistory.band} · PCI ${rfHistory.pci}`}
              tone="selected"
              showDot={false}
            />
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                height: 24,
                px: 1,
                borderRadius: '3px',
                border: `1px solid ${tier.cssColor}`,
                bgcolor: 'var(--bg-panel-deep)',
                color: tier.cssColor,
                fontFamily: AK_FONTS.tech,
                fontSize: '0.72rem',
                fontWeight: 700,
              }}
            >
              TIER {tier.tier} · {tier.label}
            </Box>
          </Box>
        </Box>

        <Stack spacing={2}>
          {/* Channel A: RSRP */}
          <Box
            sx={{
              p: 1.5,
              bgcolor: 'var(--bg-surface-2)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '3px',
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="baseline" mb={0.75}>
              <Box display="flex" alignItems="center" gap={1}>
                <Typography
                  variant="caption"
                  sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, color: 'var(--fg-telemetry-cyan)' }}
                >
                  CH-01 // RSRP 接收功率
                </Typography>
                <Typography variant="caption" color="text.disabled">
                  ({RF_HISTORY_MAX_POINTS} 采样点)
                </Typography>
              </Box>
              <Typography
                className="tabular-nums"
                sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '1.05rem', color: tier.cssColor }}
              >
                {rfHistory.currentRsrp !== null ? `${rfHistory.currentRsrp.toFixed(1)} dBm` : '—'}
              </Typography>
            </Box>

            <TacticalScope
              data={rfHistory.rsrp}
              color={AK_COLORS.currencyBlue}
              height={58}
              minDomain={-120}
              maxDomain={-65}
              unit=" dBm"
              ariaLabel="RSRP 60帧实时信号功率曲线"
              showStats
            />
          </Box>

          {/* Channel B: SINR */}
          <Box
            sx={{
              p: 1.5,
              bgcolor: 'var(--bg-surface-2)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '3px',
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="baseline" mb={0.75}>
              <Box display="flex" alignItems="center" gap={1}>
                <Typography
                  variant="caption"
                  sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, color: 'var(--fg-telemetry-amber)' }}
                >
                  CH-02 // SINR 信噪比
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: AK_FONTS.tech }}>
                  RSRQ {rfHistory.currentRsrq !== null ? `${rfHistory.currentRsrq.toFixed(1)} dB` : '—'}
                </Typography>
              </Box>
              <Typography
                className="tabular-nums"
                sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '1.05rem', color: 'var(--fg-telemetry-amber)' }}
              >
                {rfHistory.currentSinr !== null ? `${rfHistory.currentSinr.toFixed(1)} dB` : '—'}
              </Typography>
            </Box>

            <TacticalScope
              data={rfHistory.sinr}
              color={AK_COLORS.brandYellow}
              height={58}
              minDomain={-5}
              maxDomain={30}
              unit=" dB"
              ariaLabel="SINR 60帧实时信噪比曲线"
              showStats
            />
          </Box>
        </Stack>
      </CardContent>
    </Card>
  )
}
