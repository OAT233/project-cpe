/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:17:25
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:02:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/components/SystemResources.tsx
 * @Description: PRTS compute, memory & primary UBIFS storage telemetry (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { Box, Card, CardContent, Typography, Stack, LinearProgress, Tooltip } from '@mui/material'
import { Memory, Info } from '@mui/icons-material'
import { StatusBadge } from '@/components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '@/styles/prtsTokens'
import { formatBytes, getCpuColor, getMemoryColor } from '../utils'
import type { SystemStatsResponse } from '@/api/types'

interface SystemResourcesProps {
  loading?: boolean
  systemStats: SystemStatsResponse | null
}

const PRIMARY_MOUNTS = new Set(['/', '/home', '/mnt/userdata'])

export function SystemResources({ loading = false, systemStats }: SystemResourcesProps) {
  const primaryDisks =
    systemStats?.disk?.filter((d) => PRIMARY_MOUNTS.has(d.mount_point)) ??
    systemStats?.disk?.slice(0, 2) ??
    []

  const cpuCores = systemStats?.cpu_load?.core_count
  const cpuPct = systemStats?.cpu_load?.load_percent ?? 0
  const memPct = systemStats?.memory?.used_percent ?? 0

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Box display="flex" alignItems="center" gap={1}>
            <Memory sx={{ fontSize: 18, color: AK_COLORS.primary, flexShrink: 0 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
              核心算力与存储
            </Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={0.5}>
            <StatusBadge
              label={systemStats?.usb_mode?.current_mode_name || (loading ? 'SYNC' : 'USB —')}
              tone="selected"
              showDot={false}
            />
            {systemStats?.usb_mode?.needs_reboot && (
              <Tooltip title="USB 模式变更待重启生效">
                <Info sx={{ fontSize: 16, color: AK_COLORS.upgradeOrange }} />
              </Tooltip>
            )}
          </Box>
        </Box>

        <Stack spacing={1.5}>
          {/* CPU Load */}
          <Box>
            <Box display="flex" justifyContent="space-between" alignItems="baseline" mb={0.5}>
              <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                CPU {cpuCores ? `(${cpuCores} 核)` : ''} · LOAD{' '}
                {systemStats?.cpu_load
                  ? `${systemStats.cpu_load.load_1min.toFixed(2)} / ${systemStats.cpu_load.load_5min.toFixed(2)}`
                  : '—'}
              </Typography>
              <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '0.85rem' }}>
                {systemStats?.cpu_load ? `${cpuPct.toFixed(0)}%` : '—'}
              </Typography>
            </Box>
            <LinearProgress variant="determinate" value={cpuPct} color={getCpuColor(cpuPct)} />
          </Box>

          {/* Memory */}
          <Box>
            <Box display="flex" justifyContent="space-between" alignItems="baseline" mb={0.5} gap={1}>
              <Typography variant="caption" color="text.secondary" noWrap>
                RAM{' '}
                {systemStats?.memory
                  ? `${formatBytes(systemStats.memory.used_bytes)} / ${formatBytes(systemStats.memory.total_bytes)}`
                  : '—'}
              </Typography>
              <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '0.85rem' }}>
                {systemStats?.memory ? `${memPct.toFixed(0)}%` : '—'}
              </Typography>
            </Box>
            <LinearProgress variant="determinate" value={memPct} color={getMemoryColor(memPct)} />
          </Box>

          {/* Primary UBIFS Storage (/ and /home) */}
          {primaryDisks.map((disk) => (
            <Box key={disk.mount_point}>
              <Box display="flex" justifyContent="space-between" alignItems="baseline" mb={0.5} gap={1}>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ fontFamily: AK_FONTS.tech }}>
                  FLASH {disk.mount_point} ({disk.fs_type})
                </Typography>
                <Typography
                  className="tabular-nums"
                  sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap' }}
                >
                  {formatBytes(disk.used_bytes)} / {formatBytes(disk.total_bytes)} ({disk.used_percent.toFixed(0)}%)
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={disk.used_percent}
                color={getMemoryColor(disk.used_percent)}
                sx={{ height: 6 }}
              />
            </Box>
          ))}

          {/* Uptime Footer Row */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              minHeight: 30,
              px: 1.25,
              bgcolor: 'var(--bg-surface-2)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '3px',
            }}
          >
            <Typography variant="caption" color="text.secondary">
              持续在线时长
            </Typography>
            <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.82rem', fontWeight: 600 }}>
              {systemStats?.uptime?.uptime_formatted || (loading ? '同步中...' : '—')}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  )
}
