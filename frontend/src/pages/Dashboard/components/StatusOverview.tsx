/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:16:39
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:00:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/components/StatusOverview.tsx
 * @Description: PRTS link telemetry hero bar with integrated tactical state switches (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { Box, Typography, Paper, Switch } from '@mui/material'
import { SignalCellularAlt, NetworkCheck, TravelExplore, FlightTakeoff } from '@mui/icons-material'
import { formatCarrierName, getCarrierLogo } from '@/utils/carriers'
import { StatusBadge } from '@/components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '@/styles/prtsTokens'
import type {
  DeviceInfo,
  NetworkInfo,
  CellsResponse,
  AirplaneModeResponse,
  ImsStatusResponse,
  RoamingResponse,
} from '@/api/types'

interface StatusOverviewProps {
  loading?: boolean
  deviceInfo: DeviceInfo | null
  networkInfo: NetworkInfo | null
  cellsInfo: CellsResponse | null
  dataStatus: boolean | null
  airplaneMode: AirplaneModeResponse | null
  imsStatus: ImsStatusResponse | null
  roaming?: RoamingResponse | null
  onToggleData: () => void
  onToggleRoaming: () => void
  onToggleAirplaneMode: () => void
}

export function StatusOverview({
  loading = false,
  deviceInfo,
  networkInfo,
  cellsInfo,
  dataStatus,
  airplaneMode,
  imsStatus,
  roaming,
  onToggleData,
  onToggleRoaming,
  onToggleAirplaneMode,
}: StatusOverviewProps) {
  const networkTech = (() => {
    if (cellsInfo?.serving_cell?.tech) {
      const t = cellsInfo.serving_cell.tech.toUpperCase()
      return t === 'NR' ? '5G NR' : t
    }
    if (networkInfo?.technology_preference) {
      if (networkInfo.technology_preference.includes('NR')) return '5G NR'
      if (networkInfo.technology_preference.includes('LTE')) return '4G LTE'
    }
    return loading ? 'SYNC' : '—'
  })()

  const signalStrength = networkInfo?.signal_strength
  const carrierLabel = networkInfo
    ? formatCarrierName(networkInfo.mcc, networkInfo.mnc)
    : loading
      ? '识别网络中...'
      : '未知运营商'
  const carrierLogo = networkInfo ? getCarrierLogo(networkInfo.mcc, networkInfo.mnc) : null

  const registrationMeta = (() => {
    if (!networkInfo) return { label: '同步中', tone: 'normal' as const }
    if (networkInfo.registration_status === 'registered') return { label: '驻留正常', tone: 'on' as const }
    if (networkInfo.registration_status === 'roaming') return { label: '漫游驻留', tone: 'warning' as const }
    return { label: networkInfo.registration_status || '未注册', tone: 'danger' as const }
  })()

  const modemMeta = (() => {
    if (!deviceInfo) return { label: '基带同步中', tone: 'normal' as const }
    return deviceInfo.online
      ? { label: '射频在线', tone: 'selected' as const }
      : { label: '射频静默', tone: 'off' as const }
  })()

  return (
    <Paper
      className="ak-plate-offset"
      sx={{
        p: { xs: 1.5, sm: 2 },
        mb: 2.5,
        bgcolor: 'var(--bg-panel)',
        border: '1px solid var(--border-hairline)',
        borderLeft: `4px solid ${AK_COLORS.primary}`,
        borderRadius: '10px 10px 0 0',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', lg: 'row' },
          alignItems: { xs: 'stretch', lg: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        {/* Left: Carrier + Signal + Tactical Status Badges */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              px: 1.25,
              height: 36,
              bgcolor: 'var(--bg-panel-deep)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '3px',
            }}
          >
            {carrierLogo && (
              <Box
                sx={{
                  bgcolor: '#F4F4F4',
                  px: 0.75,
                  py: 0.25,
                  borderRadius: '2px',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <Box
                  component="img"
                  src={carrierLogo}
                  alt={carrierLabel}
                  sx={{ height: 18, width: 'auto', objectFit: 'contain', display: 'block' }}
                />
              </Box>
            )}
            <Typography sx={{ fontWeight: 700, fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
              {carrierLabel}
            </Typography>
          </Box>

          {/* Signal % Readout */}
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              px: 1.25,
              height: 36,
              bgcolor: 'var(--bg-panel-deep)',
              border: '1px solid var(--border-subtle)',
              borderBottom: `2px solid ${AK_COLORS.brandYellow}`,
              borderRadius: '3px',
            }}
          >
            <SignalCellularAlt sx={{ fontSize: 18, color: AK_COLORS.brandYellow }} />
            <Typography
              className="tabular-nums"
              sx={{
                fontFamily: AK_FONTS.tech,
                fontWeight: 700,
                fontSize: '1.05rem',
                color: 'var(--fg-ink)',
              }}
            >
              {signalStrength === undefined ? '—' : `${signalStrength}%`}
            </Typography>
          </Box>

          <StatusBadge
            label={networkTech}
            tone={networkTech.includes('5G') ? 'gold' : 'selected'}
            showDot={false}
          />
          <StatusBadge label={registrationMeta.label} tone={registrationMeta.tone} mono={false} />
          <StatusBadge label={modemMeta.label} tone={modemMeta.tone} mono={false} />

          {imsStatus?.registered && <StatusBadge label="IMS / VoLTE" tone="selected" />}
          {airplaneMode?.enabled && <StatusBadge label="飞行静默中" tone="locked" mono={false} />}
        </Box>

        {/* Right: Integrated Tactical Control Switches (replaces cramped QuickControls card) */}
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
            pt: { xs: 1.25, lg: 0 },
            borderTop: { xs: '1px solid var(--border-subtle)', lg: 'none' },
          }}
        >
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              height: 36,
              px: 1.25,
              bgcolor: 'var(--bg-panel-deep)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '3px',
              flex: { xs: '1 1 auto', sm: '0 0 auto' },
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <NetworkCheck sx={{ fontSize: 16, color: dataStatus ? AK_COLORS.accentGreen : 'text.disabled' }} />
              <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                数据链路
              </Typography>
            </Box>
            <Switch
              checked={dataStatus ?? false}
              onChange={onToggleData}
              disabled={dataStatus === null}
              inputProps={{ 'aria-label': '切换移动数据链路' }}
            />
          </Box>

          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              height: 36,
              px: 1.25,
              bgcolor: 'var(--bg-panel-deep)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '3px',
              flex: { xs: '1 1 auto', sm: '0 0 auto' },
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <TravelExplore sx={{ fontSize: 16, color: roaming?.roaming_allowed ? AK_COLORS.currencyBlue : 'text.disabled' }} />
              <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                数据漫游
              </Typography>
            </Box>
            <Switch
              checked={roaming?.roaming_allowed ?? false}
              onChange={onToggleRoaming}
              disabled={!roaming}
              inputProps={{ 'aria-label': '切换数据漫游许可' }}
            />
          </Box>

          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              height: 36,
              px: 1.25,
              bgcolor: 'var(--bg-panel-deep)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '3px',
              flex: { xs: '1 1 auto', sm: '0 0 auto' },
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <FlightTakeoff sx={{ fontSize: 16, color: airplaneMode?.enabled ? AK_COLORS.upgradeOrange : 'text.disabled' }} />
              <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                飞行模式
              </Typography>
            </Box>
            <Switch
              checked={airplaneMode?.enabled ?? false}
              onChange={onToggleAirplaneMode}
              disabled={!airplaneMode}
              inputProps={{ 'aria-label': '切换飞行模式' }}
            />
          </Box>
        </Box>
      </Box>
    </Paper>
  )
}
