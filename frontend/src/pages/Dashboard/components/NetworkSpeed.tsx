/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:17:51
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:03:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/components/NetworkSpeed.tsx
 * @Description: PRTS throughput oscilloscope replacing @mui/x-charts (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { Box, Card, CardContent, Typography, Stack } from '@mui/material'
import { Speed, ArrowDownward, ArrowUpward } from '@mui/icons-material'
import { TacticalScope } from '@/components/tactical/TacticalScope'
import { StatusBadge } from '@/components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '@/styles/prtsTokens'
import { formatBytes, formatSpeed } from '../utils'
import { SPEED_HISTORY_MAX_POINTS, type InterfaceSpeedHistory } from '../hooks/useDashboardData'
import type { SystemStatsResponse } from '@/api/types'

interface NetworkSpeedProps {
  systemStats: SystemStatsResponse | null
  speedHistory: Record<string, InterfaceSpeedHistory>
}

export function NetworkSpeed({ systemStats, speedHistory }: NetworkSpeedProps) {
  const interfaces = systemStats?.network_speed?.interfaces ?? []

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Box display="flex" alignItems="center" gap={1}>
            <Speed sx={{ fontSize: 18, color: AK_COLORS.primary }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              接口吞吐示波器
            </Typography>
          </Box>
          <StatusBadge label={`WINDOW ${SPEED_HISTORY_MAX_POINTS}F`} tone="normal" showDot={false} />
        </Box>

        {interfaces.length > 0 ? (
          <Stack spacing={1.5}>
            {interfaces.map((iface) => {
              const history = speedHistory[iface.interface]
              const rxData = history?.rx || []
              const txData = history?.tx || []
              const maxSpeed = Math.max(Math.max(...rxData, 1024), Math.max(...txData, 1024))

              return (
                <Box
                  key={iface.interface}
                  sx={{
                    p: 1.5,
                    bgcolor: 'var(--bg-surface-2)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '3px',
                  }}
                >
                  <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={1.25}>
                    <StatusBadge label={iface.interface.toUpperCase()} tone="selected" />
                    <Typography
                      className="tabular-nums"
                      variant="caption"
                      color="text.secondary"
                      sx={{ fontFamily: AK_FONTS.tech }}
                    >
                      累计 ↓ {formatBytes(iface.total_rx_bytes)} · ↑ {formatBytes(iface.total_tx_bytes)}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                      gap: 1.5,
                    }}
                  >
                    <Box>
                      <Box display="flex" alignItems="center" justifyContent="space-between" mb={0.5}>
                        <Box display="flex" alignItems="center" gap={0.5}>
                          <ArrowDownward sx={{ fontSize: 14, color: AK_COLORS.accentGreen }} />
                          <Typography variant="caption" color="text.secondary">
                            下行 RX
                          </Typography>
                        </Box>
                        <Typography
                          className="tabular-nums"
                          sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '0.9rem', color: 'var(--fg-telemetry-lime)' }}
                        >
                          {formatSpeed(iface.rx_bytes_per_sec)}
                        </Typography>
                      </Box>
                      <TacticalScope
                        data={rxData}
                        color={AK_COLORS.accentGreen}
                        height={44}
                        minDomain={0}
                        maxDomain={maxSpeed * 1.1}
                        ariaLabel={`${iface.interface} 下行速率趋势`}
                      />
                    </Box>

                    <Box>
                      <Box display="flex" alignItems="center" justifyContent="space-between" mb={0.5}>
                        <Box display="flex" alignItems="center" gap={0.5}>
                          <ArrowUpward sx={{ fontSize: 14, color: AK_COLORS.primary }} />
                          <Typography variant="caption" color="text.secondary">
                            上行 TX
                          </Typography>
                        </Box>
                        <Typography
                          className="tabular-nums"
                          sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '0.9rem', color: 'var(--fg-telemetry-cyan)' }}
                        >
                          {formatSpeed(iface.tx_bytes_per_sec)}
                        </Typography>
                      </Box>
                      <TacticalScope
                        data={txData}
                        color={AK_COLORS.primary}
                        height={44}
                        minDomain={0}
                        maxDomain={maxSpeed * 1.1}
                        ariaLabel={`${iface.interface} 上行速率趋势`}
                      />
                    </Box>
                  </Box>
                </Box>
              )
            })}
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary">
            同步接口流量遥测中...
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}
