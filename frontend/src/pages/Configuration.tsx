/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-09 17:34:01
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:16:00
 * @FilePath: /udx710-backend/frontend/src/pages/Configuration.tsx
 * @Description: PRTS System Params page (Modified 2026-12-06: eliminated nested buttons in AccordionSummary, aligned summary cards)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import {
  Box,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Switch,
  FormControlLabel,
  Radio,
  RadioGroup,
  FormControl,
  FormLabel,
  Button,
  Divider,
  Alert,
  CircularProgress,
  Chip,
  Snackbar,
  Card,
  CardContent,
  CardHeader,
  LinearProgress,
  TextField,
  IconButton,
  MenuItem,
  Stack,
} from '@mui/material'
import Grid from '@mui/material/Grid'
import {
  ExpandMore,
  Wifi,
  Usb,
  FlashOn,
  HealthAndSafety,
  FlightTakeoff,
  Webhook,
  Sms,
  Add,
  PlayArrow,
  Refresh,
  RestartAlt,
} from '@mui/icons-material'
import { api } from '../api'
import ErrorSnackbar from '../components/ErrorSnackbar'
import { useRefreshInterval } from '../contexts/RefreshContext'
import { PageHeader } from '../components/tactical/PageHeader'
import { StatusBadge } from '../components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '../styles/prtsTokens'
import type {
  UsbModeResponse,
  AirplaneModeResponse,
  WebhookConfig,
  SmsPushConfig,
  SmsPushProvider,
} from '../api/types'
import {
  DEFAULT_SMS_TEMPLATE,
  DEFAULT_CALL_TEMPLATE,
  DEFAULT_SMS_PUSH_TITLE_TEMPLATE,
  DEFAULT_SMS_PUSH_BODY_TEMPLATE,
} from '../api/types'

interface HealthStatus {
  status: string
  timestamp?: string
}

interface SmsPushProviderOption {
  value: SmsPushProvider
  label: string
  defaultServerUrl: string
  credentialLabel: string
  credentialPlaceholder: string
  credentialRequired: boolean
  topicLabel?: string
  topicPlaceholder?: string
  topicRequired?: boolean
}

const SMS_PUSH_PROVIDER_OPTIONS: SmsPushProviderOption[] = [
  {
    value: 'pushplus',
    label: 'PushPlus',
    defaultServerUrl: 'https://www.pushplus.plus/send',
    credentialLabel: 'Token',
    credentialPlaceholder: '输入 PushPlus token',
    credentialRequired: true,
    topicLabel: 'Topic (可选)',
    topicPlaceholder: '输入 PushPlus topic',
  },
  {
    value: 'serverchan',
    label: 'Server酱 Turbo',
    defaultServerUrl: 'https://sctapi.ftqq.com',
    credentialLabel: 'SendKey',
    credentialPlaceholder: '输入 Server酱 SendKey',
    credentialRequired: true,
  },
  {
    value: 'pushdeer',
    label: 'PushDeer',
    defaultServerUrl: 'https://api2.pushdeer.com/message/push',
    credentialLabel: 'PushKey',
    credentialPlaceholder: '输入 PushDeer pushkey',
    credentialRequired: true,
  },
  {
    value: 'bark',
    label: 'Bark',
    defaultServerUrl: 'https://api.day.app/push',
    credentialLabel: 'Device Key',
    credentialPlaceholder: '输入 Bark device key',
    credentialRequired: true,
    topicLabel: '分组 (可选)',
    topicPlaceholder: '输入 Bark group',
  },
  {
    value: 'ntfy',
    label: 'ntfy',
    defaultServerUrl: 'https://ntfy.sh',
    credentialLabel: '访问令牌 (可选)',
    credentialPlaceholder: '留空表示匿名发布',
    credentialRequired: false,
    topicLabel: '主题 / Topic',
    topicPlaceholder: '输入 ntfy topic',
    topicRequired: true,
  },
]

function getSmsPushProviderOption(provider: SmsPushProvider): SmsPushProviderOption {
  return SMS_PUSH_PROVIDER_OPTIONS.find((option) => option.value === provider) ?? SMS_PUSH_PROVIDER_OPTIONS[0]
}

function normalizeSmsPushConfig(config: SmsPushConfig): SmsPushConfig {
  const option = getSmsPushProviderOption(config.provider)
  return {
    ...config,
    server_url: config.server_url || option.defaultServerUrl,
  }
}

function createDefaultSmsPushConfig(): SmsPushConfig {
  return normalizeSmsPushConfig({
    enabled: false,
    provider: 'pushplus',
    credential: '',
    server_url: '',
    topic: '',
    title_template: DEFAULT_SMS_PUSH_TITLE_TEMPLATE,
    body_template: DEFAULT_SMS_PUSH_BODY_TEMPLATE,
  })
}

export default function ConfigurationPage() {
  const { refreshInterval, refreshKey } = useRefreshInterval()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | false>('usbConfig')

  const [dataStatus, setDataStatus] = useState(false)
  const [usbMode, setUsbMode] = useState<UsbModeResponse | null>(null)
  const [selectedUsbMode, setSelectedUsbMode] = useState<number>(1)
  const [usbModePermanent, setUsbModePermanent] = useState<boolean>(false)
  const [useHotSwitch, setUseHotSwitch] = useState<boolean>(false)
  const [rebooting, setRebooting] = useState(false)
  const [hotSwitching, setHotSwitching] = useState(false)

  const [airplaneMode, setAirplaneMode] = useState<AirplaneModeResponse | null>(null)
  const [airplaneSwitching, setAirplaneSwitching] = useState(false)

  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null)
  const [healthLoading, setHealthLoading] = useState(false)

  const [webhookConfig, setWebhookConfig] = useState<WebhookConfig>({
    enabled: false,
    url: '',
    forward_sms: true,
    forward_calls: true,
    headers: {},
    secret: '',
    sms_template: DEFAULT_SMS_TEMPLATE,
    call_template: DEFAULT_CALL_TEMPLATE,
  })
  const [webhookLoading, setWebhookLoading] = useState(false)
  const [webhookTesting, setWebhookTesting] = useState(false)
  const [newHeaderKey, setNewHeaderKey] = useState('')
  const [newHeaderValue, setNewHeaderValue] = useState('')

  const [smsPushConfig, setSmsPushConfig] = useState<SmsPushConfig>(createDefaultSmsPushConfig())
  const [smsPushLoading, setSmsPushLoading] = useState(false)
  const [smsPushTesting, setSmsPushTesting] = useState(false)

  const checkHealth = useCallback(async () => {
    setHealthLoading(true)
    try {
      const response = await api.health()
      setHealthStatus({
        status: response.status,
        timestamp: new Date().toISOString(),
      })
    } catch {
      setHealthStatus({
        status: 'error',
        timestamp: new Date().toISOString(),
      })
    } finally {
      setHealthLoading(false)
    }
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const [dataRes, usbRes, airplaneModeRes, webhookRes, smsPushRes] = await Promise.all([
        api.getDataStatus(),
        api.getUsbMode(),
        api.getAirplaneMode(),
        api.getWebhookConfig(),
        api.getSmsPushConfig(),
      ])

      if (dataRes.data) setDataStatus(dataRes.data.active)
      if (usbRes.data) {
        setUsbMode(usbRes.data)
        setSelectedUsbMode(usbRes.data.current_mode || 1)
      }
      if (airplaneModeRes.data) setAirplaneMode(airplaneModeRes.data)
      if (webhookRes.data) setWebhookConfig(webhookRes.data)
      if (smsPushRes.data) setSmsPushConfig(normalizeSmsPushConfig(smsPushRes.data))

      await checkHealth()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [checkHealth])

  useEffect(() => {
    void loadData()
    const pollInterval = refreshInterval > 0 ? Math.max(refreshInterval * 6, 30000) : 60000
    const interval = window.setInterval(() => {
      void checkHealth()
    }, pollInterval)
    return () => window.clearInterval(interval)
  }, [checkHealth, loadData, refreshInterval, refreshKey])

  const handleAccordionChange = (panel: string) => (_event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpanded(isExpanded ? panel : false)
  }

  const toggleDataConnection = async () => {
    try {
      setError(null)
      setSuccess(null)
      const newStatus = !dataStatus
      await api.setDataStatus(newStatus)
      setDataStatus(newStatus)
      setSuccess(`移动数据连接已${newStatus ? '开启' : '关闭'}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const toggleAirplaneMode = async () => {
    try {
      setError(null)
      setSuccess(null)
      setAirplaneSwitching(true)
      const newEnabled = !airplaneMode?.enabled
      const response = await api.setAirplaneMode(newEnabled)
      if (response.data) {
        setAirplaneMode(response.data)
        setSuccess(`飞行静默模式已${newEnabled ? '开启' : '关闭'}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setAirplaneSwitching(false)
    }
  }

  const getModeNameByValue = (mode: number) => {
    switch (mode) {
      case 1:
        return 'CDC-NCM'
      case 2:
        return 'CDC-ECM'
      case 3:
        return 'RNDIS'
      default:
        return 'Unknown'
    }
  }

  const applyUsbMode = async () => {
    try {
      setError(null)
      setSuccess(null)
      await api.setUsbMode(selectedUsbMode, usbModePermanent)
      const modeType = usbModePermanent ? '永久配置' : '单次启动配置'
      setSuccess(`USB 枚举协议已设为 ${getModeNameByValue(selectedUsbMode)} (${modeType})，重启设备后生效`)
      setTimeout(() => {
        void loadData()
      }, 1000)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const applyUsbModeHot = async () => {
    try {
      setError(null)
      setSuccess(null)
      setHotSwitching(true)
      await api.setUsbModeAdvance(selectedUsbMode)
      setSuccess(`USB 枚举协议已热切换至 ${getModeNameByValue(selectedUsbMode)}`)
      setTimeout(() => {
        void loadData()
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setHotSwitching(false)
    }
  }

  const handleUsbModeApply = () => {
    if (useHotSwitch) {
      void applyUsbModeHot()
    } else {
      void applyUsbMode()
    }
  }

  const rebootSystem = async () => {
    try {
      setError(null)
      setSuccess(null)
      setRebooting(true)
      await api.systemReboot(3)
      setSuccess('系统重启指令已下发，将在 3 秒后执行...')
    } catch (err) {
      setRebooting(false)
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleSaveWebhook = async () => {
    setWebhookLoading(true)
    setError(null)
    try {
      const response = await api.setWebhookConfig(webhookConfig)
      if (response.status === 'ok') {
        setSuccess('Webhook 配置已保存')
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setWebhookLoading(false)
    }
  }

  const handleTestWebhook = async () => {
    setWebhookTesting(true)
    setError(null)
    try {
      const response = await api.testWebhook()
      if (response.status === 'ok' && response.data) {
        if (response.data.success) {
          setSuccess(response.data.message)
        } else {
          setError(response.data.message)
        }
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setWebhookTesting(false)
    }
  }

  const handleAddHeader = () => {
    if (newHeaderKey.trim() && newHeaderValue.trim()) {
      setWebhookConfig({
        ...webhookConfig,
        headers: {
          ...webhookConfig.headers,
          [newHeaderKey.trim()]: newHeaderValue.trim(),
        },
      })
      setNewHeaderKey('')
      setNewHeaderValue('')
    }
  }

  const handleRemoveHeader = (key: string) => {
    const newHeaders = { ...webhookConfig.headers }
    delete newHeaders[key]
    setWebhookConfig({
      ...webhookConfig,
      headers: newHeaders,
    })
  }

  const handleSmsPushProviderChange = (provider: SmsPushProvider) => {
    const previousOption = getSmsPushProviderOption(smsPushConfig.provider)
    const nextOption = getSmsPushProviderOption(provider)

    setSmsPushConfig({
      ...smsPushConfig,
      provider,
      server_url:
        !smsPushConfig.server_url || smsPushConfig.server_url === previousOption.defaultServerUrl
          ? nextOption.defaultServerUrl
          : smsPushConfig.server_url,
      topic: nextOption.topicLabel ? smsPushConfig.topic : '',
    })
  }

  const handleSaveSmsPush = async () => {
    setSmsPushLoading(true)
    setError(null)
    try {
      const nextConfig = normalizeSmsPushConfig(smsPushConfig)
      const response = await api.setSmsPushConfig(nextConfig)
      if (response.status === 'ok') {
        setSmsPushConfig(nextConfig)
        setSuccess('短信推送配置已保存')
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSmsPushLoading(false)
    }
  }

  const handleTestSmsPush = async () => {
    setSmsPushTesting(true)
    setError(null)
    try {
      const nextConfig = normalizeSmsPushConfig(smsPushConfig)
      const saveResponse = await api.setSmsPushConfig(nextConfig)
      if (saveResponse.status !== 'ok') {
        setError(saveResponse.message)
        return
      }

      setSmsPushConfig(nextConfig)
      const response = await api.testSmsPush()
      if (response.status === 'ok' && response.data) {
        if (response.data.success) {
          setSuccess(response.data.message)
        } else {
          setError(response.data.message)
        }
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSmsPushTesting(false)
    }
  }

  const currentSmsPushProvider = getSmsPushProviderOption(smsPushConfig.provider)
  const smsPushCanTest =
    smsPushConfig.enabled &&
    (!currentSmsPushProvider.credentialRequired || Boolean(smsPushConfig.credential.trim())) &&
    (!currentSmsPushProvider.topicRequired || Boolean(smsPushConfig.topic.trim()))

  return (
    <Box>
      <PageHeader
        sectorCode="06 // SYSTEM PARAMS"
        title="系统配置"
        subtitle="管理蜂窝数据连接、USB 网卡协议、Webhook 与验证码推送服务"
        actions={
          <>
            <Button
              size="small"
              variant="outlined"
              startIcon={<Refresh fontSize="small" />}
              onClick={() => void loadData()}
              disabled={loading}
            >
              重新同步
            </Button>
            <Button
              size="small"
              variant="contained"
              color="error"
              startIcon={rebooting ? <CircularProgress size={14} color="inherit" /> : <RestartAlt fontSize="small" />}
              onClick={() => void rebootSystem()}
              disabled={rebooting}
            >
              {rebooting ? '重启中...' : '重启设备'}
            </Button>
          </>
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

      {/* Equal-Height System Overview Row */}
      <Grid container spacing={2.5} alignItems="stretch" sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader
              avatar={<HealthAndSafety sx={{ color: AK_COLORS.primary }} />}
              title="守护服务健康度"
              action={
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => void checkHealth()}
                  disabled={healthLoading}
                >
                  立即探测
                </Button>
              }
            />
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>
                    {healthStatus?.status === 'ok' ? 'UDX710 核心后端运行正常' : '后端心跳异常'}
                  </Typography>
                  {healthStatus?.timestamp && (
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: AK_FONTS.tech }}>
                      LAST CHECK: {new Date(healthStatus.timestamp).toLocaleTimeString()}
                    </Typography>
                  )}
                </Box>
                <StatusBadge
                  label={healthStatus?.status === 'ok' ? 'SERVICE ONLINE' : 'DEGRADED'}
                  tone={healthStatus?.status === 'ok' ? 'on' : 'danger'}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardHeader
              avatar={<Usb sx={{ color: AK_COLORS.primary }} />}
              title="硬件 USB 枚举状态"
              action={
                <StatusBadge
                  label={usbMode?.current_mode_name || 'N/A'}
                  tone="selected"
                  showDot={false}
                />
              }
            />
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
                <Box>
                  <Typography variant="body2" sx={{ fontFamily: AK_FONTS.tech }}>
                    枚举模式代码: <strong>MODE {usbMode?.current_mode ?? '—'}</strong> ({usbMode?.read_mode || 'hardware'})
                  </Typography>
                  {usbMode?.temporary_mode ? (
                    <Typography variant="caption" sx={{ color: AK_COLORS.brandYellow, display: 'block', mt: 0.5 }}>
                      下次重启将切换至: {getModeNameByValue(usbMode.temporary_mode)}
                    </Typography>
                  ) : (
                    <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
                      Linux / OpenWrt / macOS 路由器宿主推荐使用 CDC-NCM 协议以获得更低延迟
                    </Typography>
                  )}
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Configuration Accordions (Zero nested interactive elements inside AccordionSummary) */}
      <Box>
        {/* 1. USB Mode Config */}
        <Accordion expanded={expanded === 'usbConfig'} onChange={handleAccordionChange('usbConfig')}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Box display="flex" alignItems="center" gap={1.25} width="100%" pr={1}>
              <Usb sx={{ color: AK_COLORS.primary }} />
              <Typography fontWeight={700}>USB 网卡枚举协议</Typography>
              <Box sx={{ ml: 'auto' }}>
                <StatusBadge label={usbMode?.current_mode_name || 'N/A'} tone="selected" showDot={false} />
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend" sx={{ mb: 1, fontWeight: 600 }}>选择目标 USB 网卡驱动协议</FormLabel>
              <RadioGroup
                value={selectedUsbMode}
                onChange={(e) => setSelectedUsbMode(Number(e.target.value))}
              >
                <FormControlLabel
                  value={1}
                  control={<Radio />}
                  label={
                    <Box py={0.5}>
                      <Typography variant="body1" fontWeight={600}>CDC-NCM (推荐)</Typography>
                      <Typography variant="caption" color="text.secondary">
                        聚合帧高吞吐模式 — OpenWrt / GL.iNet / Linux / macOS 性能最佳
                      </Typography>
                    </Box>
                  }
                />
                <FormControlLabel
                  value={2}
                  control={<Radio />}
                  label={
                    <Box py={0.5}>
                      <Typography variant="body1" fontWeight={600}>CDC-ECM</Typography>
                      <Typography variant="caption" color="text.secondary">
                        标准以太网控制模型 — 适合旧版嵌入式内核与通用宿主
                      </Typography>
                    </Box>
                  }
                />
                <FormControlLabel
                  value={3}
                  control={<Radio />}
                  label={
                    <Box py={0.5}>
                      <Typography variant="body1" fontWeight={600}>RNDIS</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Windows 免驱兼容模式 — 高速负载下协议开销高于 NCM
                      </Typography>
                    </Box>
                  }
                />
              </RadioGroup>
            </FormControl>

            <Divider sx={{ my: 2 }} />

            <Box
              sx={{
                mb: 2,
                p: 1.5,
                bgcolor: useHotSwitch ? 'rgba(254, 120, 0, 0.14)' : 'var(--bg-surface-2)',
                border: `1px solid ${useHotSwitch ? AK_COLORS.upgradeOrange : 'var(--border-subtle)'}`,
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    checked={useHotSwitch}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setUseHotSwitch(e.target.checked)}
                  />
                }
                label={
                  <Box display="flex" alignItems="center" gap={1}>
                    <FlashOn sx={{ color: useHotSwitch ? AK_COLORS.upgradeOrange : 'text.disabled' }} />
                    <Box>
                      <Typography variant="body2" fontWeight={700}>
                        实验性热切换 (configfs 实时重枚举)
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        不重启直接重置 USB 端点，可能导致当前 ADB / 管理连接短暂中断
                      </Typography>
                    </Box>
                  </Box>
                }
              />
            </Box>

            {!useHotSwitch && (
              <FormControl component="fieldset" fullWidth sx={{ mb: 2 }}>
                <FormLabel component="legend" sx={{ mb: 1, fontWeight: 600 }}>写入持久化策略</FormLabel>
                <RadioGroup
                  value={usbModePermanent ? 'permanent' : 'temporary'}
                  onChange={(e) => setUsbModePermanent(e.target.value === 'permanent')}
                >
                  <FormControlLabel
                    value="temporary"
                    control={<Radio />}
                    label={
                      <Box py={0.25}>
                        <Typography variant="body2" fontWeight={600}>单次验证模式（推荐）</Typography>
                        <Typography variant="caption" color="text.secondary">
                          仅下次启动生效一次；若宿主路由器不支持该驱动，断电再重启即可自动回退原模式
                        </Typography>
                      </Box>
                    }
                  />
                  <FormControlLabel
                    value="permanent"
                    control={<Radio />}
                    label={
                      <Box py={0.25}>
                        <Typography variant="body2" fontWeight={600}>永久固化模式</Typography>
                        <Typography variant="caption" color="text.secondary">
                          写入 /mnt/data/mode.cfg，后续每次冷启动均保持此协议
                        </Typography>
                      </Box>
                    }
                  />
                </RadioGroup>
              </FormControl>
            )}

            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              <Button
                variant="contained"
                color="warning"
                onClick={handleUsbModeApply}
                disabled={hotSwitching || (selectedUsbMode === usbMode?.current_mode && !useHotSwitch)}
                startIcon={hotSwitching ? <CircularProgress size={16} color="inherit" /> : undefined}
              >
                {hotSwitching ? '切换中...' : useHotSwitch ? '立即执行热切换' : '写入 USB 配置'}
              </Button>
              {!useHotSwitch && (
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => void rebootSystem()}
                  disabled={rebooting}
                >
                  {rebooting ? '重启中...' : '立即重启生效'}
                </Button>
              )}
            </Stack>
          </AccordionDetails>
        </Accordion>

        {/* 2. Data Connection */}
        <Accordion expanded={expanded === 'dataConnection'} onChange={handleAccordionChange('dataConnection')}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Box display="flex" alignItems="center" gap={1.25} width="100%" pr={1}>
              <Wifi sx={{ color: AK_COLORS.primary }} />
              <Typography fontWeight={700}>蜂窝数据链路</Typography>
              <Box sx={{ ml: 'auto' }}>
                <StatusBadge
                  label={dataStatus ? '已激活' : '已断开'}
                  tone={dataStatus ? 'on' : 'off'}
                  mono={false}
                />
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <FormControlLabel
              control={<Switch checked={dataStatus} onChange={() => void toggleDataConnection()} />}
              label={
                <Box>
                  <Typography variant="body1" fontWeight={600}>
                    移动数据拨号开关（当前：{dataStatus ? '已激活' : '已断开'}）
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    切换 ofono PDP 上下文激活状态，关闭后将停止蜂窝外网转发
                  </Typography>
                </Box>
              }
            />
          </AccordionDetails>
        </Accordion>

        {/* 3. Airplane Mode */}
        <Accordion expanded={expanded === 'airplaneMode'} onChange={handleAccordionChange('airplaneMode')}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Box display="flex" alignItems="center" gap={1.25} width="100%" pr={1}>
              <FlightTakeoff sx={{ color: airplaneMode?.enabled ? AK_COLORS.upgradeOrange : AK_COLORS.primary }} />
              <Typography fontWeight={700}>射频静默（飞行模式）</Typography>
              <Box sx={{ ml: 'auto' }}>
                <StatusBadge
                  label={airplaneMode?.enabled ? '静默开启' : '正常发射'}
                  tone={airplaneMode?.enabled ? 'locked' : 'normal'}
                  mono={false}
                />
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <FormControlLabel
              control={
                <Switch
                  checked={airplaneMode?.enabled || false}
                  onChange={() => void toggleAirplaneMode()}
                  disabled={airplaneSwitching}
                />
              }
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  {airplaneSwitching && <CircularProgress size={16} />}
                  <Box>
                    <Typography variant="body1" fontWeight={600}>
                      {airplaneMode?.enabled ? '飞行静默已开启' : '飞行静默已关闭'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      控制基带 Online 状态，不影响本地 USB 管理网口通信
                    </Typography>
                  </Box>
                </Box>
              }
            />
            <Stack direction="row" spacing={1} mt={2} flexWrap="wrap" useFlexGap>
              <StatusBadge
                label={`Modem 电源: ${airplaneMode?.powered ? 'ON' : 'OFF'}`}
                tone={airplaneMode?.powered ? 'on' : 'off'}
              />
              <StatusBadge
                label={`RF 射频: ${airplaneMode?.online ? 'ONLINE' : 'OFFLINE'}`}
                tone={airplaneMode?.online ? 'selected' : 'danger'}
              />
            </Stack>
          </AccordionDetails>
        </Accordion>

        {/* 4. Webhook */}
        <Accordion expanded={expanded === 'webhook'} onChange={handleAccordionChange('webhook')}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Box display="flex" alignItems="center" gap={1.25} width="100%" pr={1}>
              <Webhook sx={{ color: AK_COLORS.primary }} />
              <Typography fontWeight={700}>自定义 Webhook 转发</Typography>
              <Box sx={{ ml: 'auto' }}>
                <StatusBadge
                  label={webhookConfig.enabled ? '已启用' : '未启用'}
                  tone={webhookConfig.enabled ? 'on' : 'off'}
                  mono={false}
                />
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <FormControlLabel
              control={
                <Switch
                  checked={webhookConfig.enabled}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setWebhookConfig({ ...webhookConfig, enabled: e.target.checked })
                  }
                />
              }
              label="启用短信与来电事件 HTTP Webhook 回调"
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              size="small"
              label="Webhook 目标 URL"
              value={webhookConfig.url}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setWebhookConfig({ ...webhookConfig, url: e.target.value })
              }
              placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
              sx={{ mb: 2 }}
              disabled={!webhookConfig.enabled}
            />

            <Box display="flex" gap={2} flexWrap="wrap" mb={2}>
              <FormControlLabel
                control={
                  <Switch
                    checked={webhookConfig.forward_sms}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setWebhookConfig({ ...webhookConfig, forward_sms: e.target.checked })
                    }
                    disabled={!webhookConfig.enabled}
                  />
                }
                label="转发下行短信"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={webhookConfig.forward_calls}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setWebhookConfig({ ...webhookConfig, forward_calls: e.target.checked })
                    }
                    disabled={!webhookConfig.enabled}
                  />
                }
                label="转发来电记录"
              />
            </Box>

            <TextField
              fullWidth
              size="small"
              label="HMAC 签名密钥 (可选)"
              value={webhookConfig.secret}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setWebhookConfig({ ...webhookConfig, secret: e.target.value })
              }
              type="password"
              sx={{ mb: 2 }}
              disabled={!webhookConfig.enabled}
              helperText="配置后自动附带 X-Webhook-Signature 请求头"
            />

            <Typography variant="subtitle2" gutterBottom>
              附加 HTTP 请求头
            </Typography>
            <Box display="flex" gap={1} mb={1.5}>
              <TextField
                size="small"
                label="Header Key"
                value={newHeaderKey}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNewHeaderKey(e.target.value)}
                disabled={!webhookConfig.enabled}
                sx={{ flex: 1 }}
              />
              <TextField
                size="small"
                label="Header Value"
                value={newHeaderValue}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNewHeaderValue(e.target.value)}
                disabled={!webhookConfig.enabled}
                sx={{ flex: 1 }}
              />
              <IconButton
                aria-label="添加自定义请求头"
                color="primary"
                onClick={handleAddHeader}
                disabled={!webhookConfig.enabled || !newHeaderKey.trim() || !newHeaderValue.trim()}
                sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
              >
                <Add />
              </IconButton>
            </Box>
            {Object.keys(webhookConfig.headers).length > 0 && (
              <Box mb={2}>
                {Object.entries(webhookConfig.headers).map(([key, value]) => (
                  <Chip
                    key={key}
                    label={`${key}: ${value}`}
                    onDelete={() => handleRemoveHeader(key)}
                    size="small"
                    sx={{ mr: 1, mb: 1 }}
                    disabled={!webhookConfig.enabled}
                  />
                ))}
              </Box>
            )}

            <Alert severity="info" sx={{ mb: 2 }}>
              可用占位变量：<code>{'{{phone_number}}'}</code>, <code>{'{{content}}'}</code>,{' '}
              <code>{'{{timestamp}}'}</code>, <code>{'{{direction}}'}</code>, <code>{'{{duration}}'}</code>,{' '}
              <code>{'{{answered}}'}</code>
            </Alert>

            <TextField
              fullWidth
              label="短信 JSON Payload 模板"
              value={webhookConfig.sms_template}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setWebhookConfig({ ...webhookConfig, sms_template: e.target.value })
              }
              multiline
              rows={5}
              sx={{ mb: 2 }}
              disabled={!webhookConfig.enabled}
              InputProps={{ sx: { fontFamily: AK_FONTS.tech, fontSize: '0.84rem' } }}
            />

            <TextField
              fullWidth
              label="通话 JSON Payload 模板"
              value={webhookConfig.call_template}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setWebhookConfig({ ...webhookConfig, call_template: e.target.value })
              }
              multiline
              rows={5}
              sx={{ mb: 2 }}
              disabled={!webhookConfig.enabled}
              InputProps={{ sx: { fontFamily: AK_FONTS.tech, fontSize: '0.84rem' } }}
            />

            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              <Button
                variant="contained"
                color="warning"
                onClick={() => void handleSaveWebhook()}
                disabled={webhookLoading}
              >
                {webhookLoading ? '保存中...' : '保存 Webhook 配置'}
              </Button>
              <Button
                variant="outlined"
                onClick={() => void handleTestWebhook()}
                disabled={webhookTesting || !webhookConfig.enabled || !webhookConfig.url}
                startIcon={webhookTesting ? <CircularProgress size={16} /> : <PlayArrow />}
              >
                发送测试报文
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() =>
                  setWebhookConfig({
                    ...webhookConfig,
                    sms_template: DEFAULT_SMS_TEMPLATE,
                    call_template: DEFAULT_CALL_TEMPLATE,
                  })
                }
                disabled={!webhookConfig.enabled}
              >
                恢复飞书默认模板
              </Button>
            </Stack>
          </AccordionDetails>
        </Accordion>

        {/* 5. SMS Push */}
        <Accordion expanded={expanded === 'smsPush'} onChange={handleAccordionChange('smsPush')}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Box display="flex" alignItems="center" gap={1.25} width="100%" pr={1}>
              <Sms sx={{ color: AK_COLORS.primary }} />
              <Typography fontWeight={700}>轻量验证码推送服务</Typography>
              <Box sx={{ ml: 'auto' }}>
                <StatusBadge
                  label={smsPushConfig.enabled ? currentSmsPushProvider.label : '未启用'}
                  tone={smsPushConfig.enabled ? 'on' : 'off'}
                />
              </Box>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <FormControlLabel
              control={
                <Switch
                  checked={smsPushConfig.enabled}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setSmsPushConfig({ ...smsPushConfig, enabled: e.target.checked })
                  }
                />
              }
              label="启用 Bark / PushPlus / Server酱 / PushDeer / ntfy 即时短信推送"
              sx={{ mb: 2 }}
            />

            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  select
                  label="推送通道"
                  value={smsPushConfig.provider}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    handleSmsPushProviderChange(e.target.value as SmsPushProvider)
                  }
                  disabled={!smsPushConfig.enabled}
                >
                  {SMS_PUSH_PROVIDER_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, md: 8 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="网关地址"
                  value={smsPushConfig.server_url}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setSmsPushConfig({ ...smsPushConfig, server_url: e.target.value })
                  }
                  disabled={!smsPushConfig.enabled}
                  helperText={`默认: ${currentSmsPushProvider.defaultServerUrl}`}
                />
              </Grid>
              <Grid size={{ xs: 12, md: currentSmsPushProvider.topicLabel ? 6 : 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  label={currentSmsPushProvider.credentialLabel}
                  value={smsPushConfig.credential}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setSmsPushConfig({ ...smsPushConfig, credential: e.target.value })
                  }
                  placeholder={currentSmsPushProvider.credentialPlaceholder}
                  disabled={!smsPushConfig.enabled}
                  type="password"
                />
              </Grid>
              {currentSmsPushProvider.topicLabel && (
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label={currentSmsPushProvider.topicLabel}
                    value={smsPushConfig.topic}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setSmsPushConfig({ ...smsPushConfig, topic: e.target.value })
                    }
                    placeholder={currentSmsPushProvider.topicPlaceholder}
                    disabled={!smsPushConfig.enabled}
                  />
                </Grid>
              )}
            </Grid>

            <TextField
              fullWidth
              size="small"
              label="推送标题模板"
              value={smsPushConfig.title_template}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setSmsPushConfig({ ...smsPushConfig, title_template: e.target.value })
              }
              sx={{ mb: 2 }}
              disabled={!smsPushConfig.enabled}
            />

            <TextField
              fullWidth
              label="推送正文模板"
              value={smsPushConfig.body_template}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setSmsPushConfig({ ...smsPushConfig, body_template: e.target.value })
              }
              multiline
              rows={5}
              sx={{ mb: 2 }}
              disabled={!smsPushConfig.enabled}
              InputProps={{ sx: { fontFamily: AK_FONTS.tech, fontSize: '0.84rem' } }}
            />

            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              <Button
                variant="contained"
                color="warning"
                onClick={() => void handleSaveSmsPush()}
                disabled={smsPushLoading}
              >
                {smsPushLoading ? '保存中...' : '保存推送配置'}
              </Button>
              <Button
                variant="outlined"
                onClick={() => void handleTestSmsPush()}
                disabled={smsPushTesting || !smsPushCanTest}
                startIcon={smsPushTesting ? <CircularProgress size={16} /> : <PlayArrow />}
              >
                发送测试推送
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() =>
                  setSmsPushConfig({
                    ...smsPushConfig,
                    title_template: DEFAULT_SMS_PUSH_TITLE_TEMPLATE,
                    body_template: DEFAULT_SMS_PUSH_BODY_TEMPLATE,
                  })
                }
                disabled={!smsPushConfig.enabled}
              >
                重置默认模板
              </Button>
            </Stack>
          </AccordionDetails>
        </Accordion>
      </Box>
    </Box>
  )
}
