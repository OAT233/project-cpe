/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:18:14
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:02:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/components/SimCardInfo.tsx
 * @Description: PRTS SIM telemetry card without initial-load false error flicker (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState } from 'react'
import { Box, Card, CardContent, Typography, Stack, IconButton, Tooltip } from '@mui/material'
import { SimCard, Visibility, VisibilityOff } from '@mui/icons-material'
import { StatusBadge } from '@/components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '@/styles/prtsTokens'
import { getSensitiveStyle } from '../utils'
import type { SimInfo } from '@/api/types'

interface SimCardInfoProps {
  loading?: boolean
  simInfo: SimInfo | null
}

export function SimCardInfo({ loading = false, simInfo }: SimCardInfoProps) {
  const [showInfo, setShowInfo] = useState(false)

  const simStatusMeta = (() => {
    if (!simInfo && loading) return { label: '读取中', tone: 'normal' as const }
    if (simInfo?.present) return { label: '在位正常', tone: 'on' as const }
    return { label: '未检出卡', tone: 'danger' as const }
  })()

  const rowSx = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 1.5,
    minHeight: 30,
    px: 1.25,
    bgcolor: 'var(--bg-surface-2)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '3px',
  }

  const placeholder = loading && !simInfo ? '同步中...' : '—'

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" gap={1} mb={2}>
          <SimCard sx={{ fontSize: 18, color: AK_COLORS.primary, flexShrink: 0 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
            SIM 识别模块
          </Typography>
          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <StatusBadge label={simStatusMeta.label} tone={simStatusMeta.tone} mono={false} />
            <Tooltip title={showInfo ? '隐藏敏感卡号' : '显示完整卡号'}>
              <IconButton
                size="small"
                aria-label={showInfo ? '隐藏 SIM 敏感信息' : '显示 SIM 敏感信息'}
                onClick={() => setShowInfo(!showInfo)}
                sx={{ width: 26, height: 26, borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
              >
                {showInfo ? <VisibilityOff sx={{ fontSize: 15 }} /> : <Visibility sx={{ fontSize: 15 }} />}
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        <Stack spacing={0.75}>
          <Box sx={rowSx}>
            <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
              ICCID
            </Typography>
            <Typography
              className="tabular-nums"
              noWrap
              sx={{
                fontFamily: AK_FONTS.tech,
                fontSize: '0.82rem',
                fontWeight: 600,
                ...(simInfo?.iccid ? getSensitiveStyle(showInfo) : {}),
              }}
            >
              {simInfo?.iccid || placeholder}
            </Typography>
          </Box>

          <Box sx={rowSx}>
            <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
              IMSI
            </Typography>
            <Typography
              className="tabular-nums"
              noWrap
              sx={{
                fontFamily: AK_FONTS.tech,
                fontSize: '0.82rem',
                fontWeight: 600,
                ...(simInfo?.imsi ? getSensitiveStyle(showInfo) : {}),
              }}
            >
              {simInfo?.imsi || placeholder}
            </Typography>
          </Box>

          <Box sx={rowSx}>
            <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
              本机号码
            </Typography>
            <Typography
              className="tabular-nums"
              noWrap
              sx={{
                fontFamily: AK_FONTS.tech,
                fontSize: '0.82rem',
                fontWeight: 600,
                ...(simInfo?.phone_numbers?.length ? getSensitiveStyle(showInfo) : {}),
              }}
            >
              {simInfo?.phone_numbers?.length ? simInfo.phone_numbers[0] : placeholder}
            </Typography>
          </Box>

          <Box sx={rowSx}>
            <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
              短信中心
            </Typography>
            <Typography
              className="tabular-nums"
              noWrap
              sx={{
                fontFamily: AK_FONTS.tech,
                fontSize: '0.82rem',
                fontWeight: 600,
                ...(simInfo?.sms_center ? getSensitiveStyle(showInfo) : {}),
              }}
            >
              {simInfo?.sms_center || placeholder}
            </Typography>
          </Box>

          <Box sx={rowSx}>
            <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
              PLMN (MCC-MNC)
            </Typography>
            <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.85rem', fontWeight: 700 }}>
              {simInfo?.mcc && simInfo?.mnc ? `${simInfo.mcc}-${simInfo.mnc}` : placeholder}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  )
}
