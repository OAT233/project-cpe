/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:18:44
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:05:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/components/TemperatureMonitor.tsx
 * @Description: PRTS thermal sensor matrix with readable Chinese labels & bar meters (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { Box, Card, CardContent, Typography, Tooltip } from '@mui/material'
import { Thermostat } from '@mui/icons-material'
import { AK_COLORS, AK_FONTS, formatThermalSensorName } from '@/styles/prtsTokens'
import type { SystemStatsResponse } from '@/api/types'

interface TemperatureMonitorProps {
  loading?: boolean
  systemStats: SystemStatsResponse | null
}

function getThermalAccent(temp: number): string {
  if (temp >= 70) return AK_COLORS.dangerRed
  if (temp >= 58) return AK_COLORS.upgradeOrange
  if (temp >= 48) return AK_COLORS.brandYellow
  return AK_COLORS.currencyBlue
}

export function TemperatureMonitor({ loading = false, systemStats }: TemperatureMonitorProps) {
  const sensors = systemStats?.temperature ?? []

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
          <Box display="flex" alignItems="center" gap={1}>
            <Thermostat sx={{ fontSize: 18, color: AK_COLORS.brandYellow }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              热敏传感阵列
            </Typography>
          </Box>
          <Typography variant="caption" color="text.disabled" sx={{ fontFamily: AK_FONTS.tech }}>
            {sensors.length > 0 ? `${sensors.length} ZONES` : 'SYNC'}
          </Typography>
        </Box>

        {sensors.length > 0 ? (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(128px, 1fr))',
              gap: 1,
            }}
          >
            {sensors.map((sensor) => {
              const accent = getThermalAccent(sensor.temperature)
              const pct = Math.min(100, Math.max(8, ((sensor.temperature - 20) / 65) * 100))

              return (
                <Tooltip key={sensor.zone} title={`${sensor.zone}: ${sensor.type}`}>
                  <Box
                    sx={{
                      p: 1,
                      bgcolor: 'var(--bg-surface-2)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '3px',
                    }}
                  >
                    <Box display="flex" justifyContent="space-between" alignItems="baseline" gap={0.5} mb={0.5}>
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: AK_FONTS.cjk,
                          fontWeight: 600,
                          color: 'text.secondary',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatThermalSensorName(sensor.type)}
                      </Typography>
                      <Typography
                        className="tabular-nums"
                        sx={{
                          fontFamily: AK_FONTS.tech,
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          color: accent,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {sensor.temperature.toFixed(1)}°C
                      </Typography>
                    </Box>
                    <Box sx={{ height: 4, width: '100%', bgcolor: 'var(--bg-track)' }}>
                      <Box sx={{ height: '100%', width: `${pct}%`, bgcolor: accent }} />
                    </Box>
                  </Box>
                </Tooltip>
              )
            })}
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {loading ? '读取热敏传感器中...' : '暂无传感器读数'}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}
