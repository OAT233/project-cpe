/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:21:46
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:05:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/components/DeviceInfoCard.tsx
 * @Description: PRTS hardware nameplate bar (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState } from 'react'
import { Box, Card, CardContent, Typography, IconButton, Tooltip } from '@mui/material'
import { Memory, Visibility, VisibilityOff } from '@mui/icons-material'
import { AK_COLORS, AK_FONTS } from '@/styles/prtsTokens'
import { getSensitiveStyle } from '../utils'
import type { DeviceInfo, SystemStatsResponse } from '@/api/types'

interface DeviceInfoCardProps {
  loading?: boolean
  deviceInfo: DeviceInfo | null
  systemStats: SystemStatsResponse | null
}

export function DeviceInfoCard({ loading = false, deviceInfo, systemStats }: DeviceInfoCardProps) {
  const [showInfo, setShowInfo] = useState(false)
  const fallback = loading && !deviceInfo ? '同步中...' : '—'

  const items = [
    {
      label: 'IMEI 序列号',
      value: deviceInfo?.imei || fallback,
      sensitive: Boolean(deviceInfo?.imei),
    },
    {
      label: '基带厂商',
      value: deviceInfo?.manufacturer || fallback,
      sensitive: false,
    },
    {
      label: '硬件型号',
      value: deviceInfo?.model || fallback,
      sensitive: false,
    },
    {
      label: '架构环境',
      value: systemStats?.system_info
        ? `${systemStats.system_info.sysname} / ${systemStats.system_info.machine}`
        : fallback,
      sensitive: false,
    },
    {
      label: 'Linux 内核',
      value: systemStats?.system_info?.release || fallback,
      sensitive: false,
    },
  ]

  return (
    <Card>
      <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.25}>
          <Box display="flex" alignItems="center" gap={1}>
            <Memory sx={{ fontSize: 18, color: AK_COLORS.primary }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              终端铭牌与内核参数
            </Typography>
          </Box>
          <Tooltip title={showInfo ? '隐藏 IMEI' : '显示 IMEI'}>
            <IconButton
              size="small"
              aria-label={showInfo ? '隐藏设备 IMEI' : '显示设备 IMEI'}
              onClick={() => setShowInfo(!showInfo)}
              sx={{ width: 26, height: 26, borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
            >
              {showInfo ? <VisibilityOff sx={{ fontSize: 15 }} /> : <Visibility sx={{ fontSize: 15 }} />}
            </IconButton>
          </Tooltip>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' },
            gap: 1,
          }}
        >
          {items.map((item) => (
            <Box
              key={item.label}
              sx={{
                p: 1,
                bgcolor: 'var(--bg-surface-2)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '3px',
                minWidth: 0,
              }}
            >
              <Typography variant="caption" color="text.secondary" display="block">
                {item.label}
              </Typography>
              <Typography
                noWrap
                sx={{
                  mt: 0.25,
                  fontFamily: AK_FONTS.tech,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  ...(item.sensitive ? getSensitiveStyle(showInfo) : {}),
                }}
              >
                {item.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </CardContent>
    </Card>
  )
}
