/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 09:19:05
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:08:00
 * @FilePath: /udx710-backend/frontend/src/pages/DeviceInfo.tsx
 * @Description: PRTS Terminal Dossier page (Modified 2026-12-06: equal-height 2x2 grid, translated PIN/slot values)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useEffect, useState } from 'react'
import {
  Box,
  Typography,
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  LinearProgress,
  Button,
  Tooltip,
  Snackbar,
  Alert,
  IconButton,
  CircularProgress,
  Stack,
} from '@mui/material'
import {
  PhoneAndroid,
  Tag,
  SimCard,
  Visibility,
  VisibilityOff,
  SwapHoriz,
  Refresh,
} from '@mui/icons-material'
import Grid from '@mui/material/Grid'
import { api } from '../api'
import ErrorSnackbar from '../components/ErrorSnackbar'
import { PageHeader } from '../components/tactical/PageHeader'
import { StatusBadge } from '../components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS, formatPinStatus } from '../styles/prtsTokens'
import type { DeviceInfo, SimInfo, SimSlotResponse, ImeisvResponse } from '../api/types'

export default function DeviceInfoPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showDeviceId, setShowDeviceId] = useState(false)
  const [showSimInfo, setShowSimInfo] = useState(false)

  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null)
  const [simInfo, setSimInfo] = useState<SimInfo | null>(null)
  const [imeisv, setImeisv] = useState<ImeisvResponse | null>(null)
  const [simSlot, setSimSlot] = useState<SimSlotResponse | null>(null)
  const [switchingSlot, setSwitchingSlot] = useState(false)

  const loadData = async () => {
    setLoading(true)
    setError(null)

    try {
      const [deviceRes, simRes] = await Promise.all([
        api.getDeviceInfo(),
        api.getSimInfo(),
      ])

      if (deviceRes.data) setDeviceInfo(deviceRes.data)
      if (simRes.data) setSimInfo(simRes.data)

      try {
        const [imeisvRes, simSlotRes] = await Promise.all([
          api.getImeisv(),
          api.getSimSlot(),
        ])
        if (imeisvRes.data) setImeisv(imeisvRes.data)
        if (simSlotRes.data) setSimSlot(simSlotRes.data)
      } catch (extErr) {
        console.warn('部分扩展信息加载失败:', extErr)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  const switchSimSlot = async () => {
    if (!simSlot) return
    const targetSlot = simSlot.active_slot === 1 ? 2 : 1
    setSwitchingSlot(true)
    try {
      const res = await api.switchSimSlot(targetSlot)
      if (res.status === 'ok') {
        setSuccess(`已下发切卡指令，正在切换至卡槽 ${targetSlot}...`)
        setTimeout(() => void loadData(), 2000)
      } else {
        setError(res.message || '切换卡槽失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSwitchingSlot(false)
    }
  }

  const getSensitiveStyle = (show: boolean) => ({
    filter: show ? 'none' : 'blur(5px)',
    transition: 'filter 0.2s ease',
    userSelect: show ? ('auto' as const) : ('none' as const),
    cursor: show ? 'text' : 'default',
  })

  useEffect(() => {
    void loadData()
  }, [])

  return (
    <Box>
      <PageHeader
        sectorCode="02 // TERMINAL DOSSIER"
        title="设备信息"
        subtitle="基带模组铭牌、SIM 识别参数与物理双卡槽切换"
        actions={
          <Button
            size="small"
            variant="outlined"
            startIcon={<Refresh fontSize="small" />}
            onClick={() => void loadData()}
            disabled={loading}
          >
            刷新档案
          </Button>
        }
      />

      {loading && (
        <Box sx={{ mb: 2 }}>
          <LinearProgress />
        </Box>
      )}

      <ErrorSnackbar error={error} onClose={() => setError(null)} />
      {success && (
        <Snackbar
          open
          autoHideDuration={3000}
          onClose={() => setSuccess(null)}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert severity="success" variant="filled" onClose={() => setSuccess(null)}>
            {success}
          </Alert>
        </Snackbar>
      )}

      <Grid container spacing={2.5} alignItems="stretch">
        {/* Card 1: Modem Status */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader
              avatar={<PhoneAndroid sx={{ color: AK_COLORS.primary }} />}
              title="调制解调器状态"
            />
            <CardContent>
              <TableContainer>
                <Table size="small">
                  <TableBody>
                    <TableRow>
                      <TableCell component="th" scope="row" width="38%">射频在线状态</TableCell>
                      <TableCell>
                        <StatusBadge
                          label={deviceInfo?.online ? '射频在线' : '离线静默'}
                          tone={deviceInfo?.online ? 'on' : 'danger'}
                          mono={false}
                        />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">电源供电状态</TableCell>
                      <TableCell>
                        <StatusBadge
                          label={deviceInfo?.powered ? '已上电' : '已断电'}
                          tone={deviceInfo?.powered ? 'selected' : 'off'}
                          mono={false}
                        />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">基带制造商</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>
                        {deviceInfo?.manufacturer || '—'}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">模组型号</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>
                        {deviceInfo?.model || '—'}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">基带固件修订</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>
                        {deviceInfo?.revision || '—'}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Card 2: Hardware Identifiers */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader
              avatar={<Tag sx={{ color: AK_COLORS.primary }} />}
              title="硬件与网络唯一标识"
              action={
                <Tooltip title={showDeviceId ? '隐藏敏感串号' : '显示完整串号'}>
                  <IconButton
                    size="small"
                    aria-label={showDeviceId ? '隐藏设备敏感标识' : '显示设备敏感标识'}
                    onClick={() => setShowDeviceId(!showDeviceId)}
                    sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
                  >
                    {showDeviceId ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                  </IconButton>
                </Tooltip>
              }
            />
            <CardContent>
              <TableContainer>
                <Table size="small">
                  <TableBody>
                    <TableRow>
                      <TableCell component="th" scope="row" width="38%">IMEI</TableCell>
                      <TableCell
                        className="tabular-nums"
                        sx={{
                          fontFamily: AK_FONTS.tech,
                          fontSize: '0.9rem',
                          fontWeight: 600,
                          ...(deviceInfo?.imei ? getSensitiveStyle(showDeviceId) : {}),
                        }}
                      >
                        {deviceInfo?.imei || '—'}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">IMEISV (软件序列)</TableCell>
                      <TableCell className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.9rem' }}>
                        {imeisv?.software_version_number || '—'}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">ICCID</TableCell>
                      <TableCell
                        className="tabular-nums"
                        sx={{
                          fontFamily: AK_FONTS.tech,
                          fontSize: '0.9rem',
                          ...(simInfo?.iccid ? getSensitiveStyle(showDeviceId) : {}),
                        }}
                      >
                        {simInfo?.iccid || '—'}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">IMSI</TableCell>
                      <TableCell
                        className="tabular-nums"
                        sx={{
                          fontFamily: AK_FONTS.tech,
                          fontSize: '0.9rem',
                          ...(simInfo?.imsi ? getSensitiveStyle(showDeviceId) : {}),
                        }}
                      >
                        {simInfo?.imsi || '—'}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Card 3: SIM Detailed Profile */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader
              avatar={<SimCard sx={{ color: AK_COLORS.primary }} />}
              title="SIM 签约详情"
              action={
                <Tooltip title={showSimInfo ? '隐藏号码信息' : '显示号码信息'}>
                  <IconButton
                    size="small"
                    aria-label={showSimInfo ? '隐藏 SIM 号码' : '显示 SIM 号码'}
                    onClick={() => setShowSimInfo(!showSimInfo)}
                    sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
                  >
                    {showSimInfo ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                  </IconButton>
                </Tooltip>
              }
            />
            <CardContent>
              <TableContainer>
                <Table size="small">
                  <TableBody>
                    <TableRow>
                      <TableCell component="th" scope="row" width="38%">在位检测</TableCell>
                      <TableCell>
                        <StatusBadge
                          label={simInfo?.present ? '在位正常' : '未检出卡'}
                          tone={simInfo?.present ? 'on' : 'danger'}
                          mono={false}
                        />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">PIN 保护状态</TableCell>
                      <TableCell>{formatPinStatus(simInfo?.pin_required)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">本机号码</TableCell>
                      <TableCell
                        className="tabular-nums"
                        sx={{
                          fontFamily: AK_FONTS.tech,
                          fontSize: '0.9rem',
                          ...(simInfo?.phone_numbers?.length ? getSensitiveStyle(showSimInfo) : {}),
                        }}
                      >
                        {simInfo?.phone_numbers?.length ? simInfo.phone_numbers.join(', ') : '—'}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">归属网络 (MCC-MNC)</TableCell>
                      <TableCell className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.9rem' }}>
                        {simInfo?.mcc && simInfo?.mnc ? `${simInfo.mcc}-${simInfo.mnc}` : '—'}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">短信中心 (SMSC)</TableCell>
                      <TableCell
                        className="tabular-nums"
                        sx={{
                          fontFamily: AK_FONTS.tech,
                          fontSize: '0.9rem',
                          ...(simInfo?.sms_center ? getSensitiveStyle(showSimInfo) : {}),
                        }}
                      >
                        {simInfo?.sms_center || '—'}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">卡内语言偏好</TableCell>
                      <TableCell>
                        {simInfo?.preferred_languages && simInfo.preferred_languages.length > 0 ? (
                          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                            {simInfo.preferred_languages.map((lang) => (
                              <StatusBadge key={lang} label={lang.toUpperCase()} tone="normal" showDot={false} />
                            ))}
                          </Stack>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Card 4: Dual SIM Slot Router */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardHeader
              avatar={<SwapHoriz sx={{ color: AK_COLORS.primary }} />}
              title="物理双卡槽通道"
            />
            <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 2 }}>
              <Box
                sx={{
                  p: 2,
                  bgcolor: 'var(--bg-surface-2)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '3px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block" mb={0.75}>
                    当前激活卡槽通道
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <StatusBadge
                      label={simSlot?.active_slot ? `SLOT 0${simSlot.active_slot} · 卡槽 ${simSlot.active_slot}` : '未知卡槽'}
                      tone="selected"
                    />
                    {simSlot?.raw_value !== undefined && (
                      <Typography
                        variant="caption"
                        sx={{ fontFamily: AK_FONTS.tech, color: 'text.disabled' }}
                      >
                        REG: 0x{Number(simSlot.raw_value).toString(16).toUpperCase()} ({simSlot.raw_value})
                      </Typography>
                    )}
                  </Stack>
                </Box>

                <Button
                  variant="contained"
                  color="warning"
                  startIcon={switchingSlot ? <CircularProgress size={16} color="inherit" /> : <SwapHoriz />}
                  onClick={() => void switchSimSlot()}
                  disabled={switchingSlot || !simSlot}
                >
                  {switchingSlot
                    ? '切换中...'
                    : `切换至卡槽 ${simSlot?.active_slot === 1 ? 2 : 1}`}
                </Button>
              </Box>

              <Alert severity="info">
                切换物理 SIM 卡槽会触发基带重新搜网与鉴权，期间蜂窝数据连接将短暂中断约 5–15 秒。
              </Alert>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
