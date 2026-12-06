/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-03 13:58:02
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:14:00
 * @FilePath: /udx710-backend/frontend/src/pages/Phone.tsx
 * @Description: PRTS Voice Channel page (Modified 2026-12-06: fixed tab underline bug, added +/backspace tactical dialpad, fixed nested chips)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState, useEffect, useCallback, type ChangeEvent } from 'react'
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
  Button,
  TextField,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
  Slider,
  Switch,
  FormControlLabel,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Snackbar,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
} from '@mui/material'
import Grid from '@mui/material/Grid'
import {
  Phone as PhoneIcon,
  CallEnd,
  Refresh,
  PhoneCallback,
  VolumeUp,
  Mic,
  MicOff,
  ExpandMore,
  PhoneForwarded,
  Settings,
  CallReceived,
  PhoneMissed,
  Dialpad,
  History,
  Delete,
  DeleteSweep,
  CallMade,
  Call,
  Backspace,
} from '@mui/icons-material'
import {
  api,
  type CallInfo,
  type CallVolumeResponse,
  type CallForwardingResponse,
  type CallSettingsResponse,
  type CallRecord,
  type CallStats,
} from '../api'
import { useRefreshInterval } from '../contexts/RefreshContext'
import { PageHeader } from '../components/tactical/PageHeader'
import { StatusBadge } from '../components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '../styles/prtsTokens'

const DIALPAD_ROWS = [
  [
    { main: '1', sub: 'VOICEMAIL' },
    { main: '2', sub: 'ABC' },
    { main: '3', sub: 'DEF' },
  ],
  [
    { main: '4', sub: 'GHI' },
    { main: '5', sub: 'JKL' },
    { main: '6', sub: 'MNO' },
  ],
  [
    { main: '7', sub: 'PQRS' },
    { main: '8', sub: 'TUV' },
    { main: '9', sub: 'WXYZ' },
  ],
  [
    { main: '*', sub: 'TONE' },
    { main: '0', sub: '+' },
    { main: '#', sub: 'SEND' },
  ],
]

const VOICE_TABS = [
  { id: 'dial', label: '战术拨号盘', icon: Dialpad },
  { id: 'history', label: '通话记录', icon: History },
  { id: 'settings', label: '增益与呼转设置', icon: Settings },
]

export default function PhonePage() {
  const { refreshInterval, refreshKey } = useRefreshInterval()
  const [tabValue, setTabValue] = useState(0)
  const [calls, setCalls] = useState<CallInfo[]>([])
  const [_loading, setLoading] = useState(false)
  const [dialNumber, setDialNumber] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [dialLoading, setDialLoading] = useState(false)

  const [callHistory, setCallHistory] = useState<CallRecord[]>([])
  const [callStats, setCallStats] = useState<CallStats | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)

  const [_volume, setVolume] = useState<CallVolumeResponse | null>(null)
  const [speakerVolume, setSpeakerVolume] = useState(50)
  const [micVolume, setMicVolume] = useState(50)
  const [muted, setMuted] = useState(false)
  const [volumeLoading, setVolumeLoading] = useState(false)

  const [forwarding, setForwarding] = useState<CallForwardingResponse | null>(null)
  const [forwardingLoading, setForwardingLoading] = useState(false)
  const [forwardType, setForwardType] = useState('unconditional')
  const [forwardNumber, setForwardNumber] = useState('')
  const [forwardTimeout, setForwardTimeout] = useState(20)

  const [callSettings, setCallSettings] = useState<CallSettingsResponse | null>(null)
  const [settingsLoading, setSettingsLoading] = useState(false)

  const fetchCalls = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.getCalls()
      if (response.status === 'ok' && response.data) {
        setCalls(response.data.calls)
      }
    } catch (err) {
      console.error('获取通话列表失败:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchCallHistory = useCallback(async () => {
    setHistoryLoading(true)
    try {
      const response = await api.getCallHistory(100, 0)
      if (response.status === 'ok' && response.data) {
        setCallHistory(response.data.records)
        setCallStats(response.data.stats)
      }
    } catch (err) {
      console.error('获取通话记录失败:', err)
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  const fetchVolume = useCallback(async () => {
    try {
      const response = await api.getCallVolume()
      if (response.status === 'ok' && response.data) {
        setVolume(response.data)
        setSpeakerVolume(response.data.speaker_volume)
        setMicVolume(response.data.microphone_volume)
        setMuted(response.data.muted)
      }
    } catch (err) {
      console.warn('获取音量设置失败:', err)
    }
  }, [])

  const fetchForwarding = async () => {
    setForwardingLoading(true)
    try {
      const response = await api.getCallForwarding()
      if (response.status === 'ok' && response.data) {
        setForwarding(response.data)
      }
    } catch (err) {
      console.warn('获取呼叫转移设置失败:', err)
    } finally {
      setForwardingLoading(false)
    }
  }

  const fetchCallSettings = async () => {
    setSettingsLoading(true)
    try {
      const response = await api.getCallSettings()
      if (response.status === 'ok' && response.data) {
        setCallSettings(response.data)
      }
    } catch (err) {
      console.warn('获取通话设置失败:', err)
    } finally {
      setSettingsLoading(false)
    }
  }

  useEffect(() => {
    void fetchCalls()
    void fetchVolume()
    void fetchCallHistory()

    if (refreshInterval <= 0) {
      return undefined
    }

    const interval = window.setInterval(() => {
      void fetchCalls()
      void fetchVolume()
      if (tabValue === 1) {
        void fetchCallHistory()
      }
    }, refreshInterval)
    return () => window.clearInterval(interval)
  }, [fetchCallHistory, fetchCalls, fetchVolume, refreshInterval, refreshKey, tabValue])

  const handleDialpadPress = (digit: string) => {
    setDialNumber((prev) => prev + digit)
  }

  const handleBackspace = () => {
    setDialNumber((prev) => prev.slice(0, -1))
  }

  const handleDial = async () => {
    if (!dialNumber.trim()) {
      setError('请输入目标电话号码')
      return
    }

    setDialLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const response = await api.dialCall(dialNumber)
      if (response.status === 'ok') {
        setSuccess(`正在呼叫 ${dialNumber}...`)
        setDialNumber('')
        void fetchCalls()
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setDialLoading(false)
    }
  }

  const handleHangupAll = async () => {
    setError(null)
    setSuccess(null)
    try {
      const response = await api.hangupAllCalls()
      if (response.status === 'ok') {
        setSuccess('已挂断当前全部语音会话')
        void fetchCalls()
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleAnswer = async (path: string, phoneNumber: string) => {
    setError(null)
    setSuccess(null)
    try {
      const response = await api.answerCall(path)
      if (response.status === 'ok') {
        setSuccess(`已接听 ${phoneNumber}`)
        void fetchCalls()
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleDialFromHistory = (phoneNumber: string) => {
    setDialNumber(phoneNumber)
    setTabValue(0)
  }

  const handleDeleteRecord = async (id: number) => {
    try {
      const response = await api.deleteCallRecord(id)
      if (response.status === 'ok') {
        setSuccess('通话记录已移除')
        void fetchCallHistory()
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleClearHistory = async () => {
    setClearDialogOpen(false)
    try {
      const response = await api.clearCallHistory()
      if (response.status === 'ok') {
        setSuccess('全部通话记录已清空')
        void fetchCallHistory()
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const saveVolume = async () => {
    setVolumeLoading(true)
    try {
      const response = await api.setCallVolume({
        speaker_volume: speakerVolume,
        microphone_volume: micVolume,
        muted,
      })
      if (response.status === 'ok') {
        setSuccess('语音通道增益设置已保存')
        void fetchVolume()
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setVolumeLoading(false)
    }
  }

  const applyForwarding = async () => {
    setForwardingLoading(true)
    try {
      const response = await api.setCallForwarding({
        forward_type: forwardType,
        number: forwardNumber,
        timeout: forwardType === 'noreply' ? forwardTimeout : undefined,
      })
      if (response.status === 'ok') {
        setSuccess('呼叫转移规则已更新')
        void fetchForwarding()
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setForwardingLoading(false)
    }
  }

  const handleSetCallSetting = async (property: string, value: string) => {
    setSettingsLoading(true)
    try {
      const response = await api.setCallSettings({ property, value })
      if (response.status === 'ok') {
        setSuccess('通话补充业务参数已保存')
        void fetchCallSettings()
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSettingsLoading(false)
    }
  }

  const getStateLabel = (state: string) => {
    const labels: Record<string, string> = {
      active: '通话中',
      dialing: '呼叫中',
      alerting: '振铃中',
      incoming: '来电振铃',
      held: '通话保持',
    }
    return labels[state] || state
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatTime = (timestamp: string) => {
    try {
      const date = new Date(timestamp)
      const now = new Date()
      if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      }
      return date.toLocaleDateString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return timestamp
    }
  }

  const getCallIcon = (direction: string, answered: boolean) => {
    if (direction === 'missed') return <PhoneMissed sx={{ color: AK_COLORS.dangerRed }} />
    if (direction === 'incoming') {
      return answered ? (
        <CallReceived sx={{ color: AK_COLORS.accentGreen }} />
      ) : (
        <PhoneMissed sx={{ color: AK_COLORS.dangerRed }} />
      )
    }
    return <CallMade sx={{ color: AK_COLORS.primary }} />
  }

  return (
    <Box>
      <PageHeader
        sectorCode="04 // VOICE CHANNEL"
        title="电话管理"
        subtitle="VoLTE / CS 语音拨号终端、通话审计记录与呼叫转移策略"
      />

      <Snackbar open={Boolean(error)} autoHideDuration={4000} onClose={() => setError(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert severity="error" onClose={() => setError(null)} variant="filled">{error}</Alert>
      </Snackbar>
      <Snackbar open={Boolean(success)} autoHideDuration={3000} onClose={() => setSuccess(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert severity="success" onClose={() => setSuccess(null)} variant="filled">{success}</Alert>
      </Snackbar>

      {/* Active Call Banner */}
      {calls.length > 0 && (
        <Paper
          sx={{
            mb: 2.5,
            p: 2,
            bgcolor: 'rgba(126, 164, 3, 0.22)',
            border: `2px solid ${AK_COLORS.accentGreen}`,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Box display="flex" alignItems="center" gap={1.5}>
            <PhoneCallback sx={{ color: AK_COLORS.rarity2 }} />
            <Box>
              <Typography sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '1.1rem' }}>
                {calls.length === 1 ? calls[0].phone_number : `${calls.length} 路并发语音会话`}
              </Typography>
              {calls.length === 1 && (
                <Typography variant="body2" color="text.secondary">
                  {getStateLabel(calls[0].state)} · {calls[0].direction === 'incoming' ? '下行来电' : '上行呼出'}
                </Typography>
              )}
            </Box>
          </Box>
          <Stack direction="row" spacing={1}>
            {calls.length === 1 && calls[0].state === 'incoming' && (
              <Button
                variant="contained"
                color="warning"
                startIcon={<Call />}
                onClick={() => void handleAnswer(calls[0].path, calls[0].phone_number)}
              >
                接听来电
              </Button>
            )}
            <Button
              variant="contained"
              color="error"
              startIcon={<CallEnd />}
              onClick={() => void handleHangupAll()}
            >
              挂断{calls.length > 1 ? '全部' : ''}
            </Button>
          </Stack>
        </Paper>
      )}

      {/* Custom PRTS Semantic Tablist (eliminates MUI Tabs underline misalignment bug) */}
      <Box
        role="tablist"
        aria-label="电话功能视图"
        className="ak-tab-scroller"
        sx={{
          display: 'flex',
          mb: 2.5,
          bgcolor: 'var(--bg-panel-deep)',
          border: '1px solid var(--border-subtle)',
          borderBottom: '2px solid var(--border-hairline)',
        }}
      >
        {VOICE_TABS.map((tab, idx) => {
          const IconComp = tab.icon
          const selected = tabValue === idx
          return (
            <Box
              key={tab.id}
              component="button"
              type="button"
              role="tab"
              id={`voice-tab-${idx}`}
              aria-selected={selected}
              onClick={() => setTabValue(idx)}
              sx={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                minHeight: 46,
                px: 2.5,
                py: 1,
                border: 'none',
                borderRight: '1px solid var(--border-subtle)',
                bgcolor: selected ? 'var(--bg-panel)' : 'transparent',
                color: selected ? 'var(--fg-ink)' : 'text.disabled',
                fontFamily: AK_FONTS.cjk,
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                '&::after': selected
                  ? {
                      content: '""',
                      position: 'absolute',
                      inset: 'auto 0 0 0',
                      borderBottom: `3px solid ${AK_COLORS.primary}`,
                    }
                  : undefined,
              }}
            >
              <IconComp sx={{ fontSize: 18, color: selected ? AK_COLORS.primary : 'inherit' }} />
              <span>{tab.label}</span>
            </Box>
          )
        })}
      </Box>

      {/* Panel 0: Tactical Dialpad */}
      <Box role="tabpanel" aria-labelledby="voice-tab-0" hidden={tabValue !== 0}>
        {tabValue === 0 && (
          <Grid container spacing={2.5} alignItems="stretch">
            <Grid size={{ xs: 12, md: 6, lg: 5 }}>
              <Card sx={{ height: '100%' }}>
                <CardHeader
                  avatar={<Dialpad sx={{ color: AK_COLORS.primary }} />}
                  title="数字矩阵拨号台"
                />
                <CardContent>
                  <Box sx={{ maxWidth: 360, mx: 'auto' }}>
                    {/* Number Screen */}
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        mb: 2,
                        p: 1,
                        bgcolor: 'var(--bg-panel-deep)',
                        border: '1px solid var(--border-hairline)',
                        borderLeft: `3px solid ${AK_COLORS.primary}`,
                      }}
                    >
                      <TextField
                        fullWidth
                        variant="standard"
                        aria-label="拨号目标号码"
                        value={dialNumber}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setDialNumber(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && dialNumber.trim()) {
                            void handleDial()
                          }
                        }}
                        placeholder="输入号码..."
                        InputProps={{
                          disableUnderline: true,
                          sx: {
                            fontFamily: AK_FONTS.tech,
                            fontSize: '1.45rem',
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            px: 1,
                          },
                        }}
                      />
                      <Tooltip title="插入国际冠字 +">
                        <Button
                          size="small"
                          variant="outlined"
                          aria-label="输入加号"
                          onClick={() => handleDialpadPress('+')}
                          sx={{ minWidth: 34, px: 0.75, fontFamily: AK_FONTS.tech, fontWeight: 700 }}
                        >
                          +
                        </Button>
                      </Tooltip>
                      <Tooltip title="退格删除">
                        <span>
                          <IconButton
                            size="small"
                            aria-label="退格删除"
                            onClick={handleBackspace}
                            disabled={!dialNumber}
                            sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
                          >
                            <Backspace fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Box>

                    {/* 3x4 Tactical Key Matrix */}
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: 1,
                        mb: 2,
                      }}
                    >
                      {DIALPAD_ROWS.flat().map((keyItem) => (
                        <Button
                          key={keyItem.main}
                          variant="outlined"
                          onClick={() => handleDialpadPress(keyItem.main)}
                          sx={{
                            height: 56,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            borderRadius: '3px',
                            bgcolor: 'var(--bg-surface-2)',
                          }}
                        >
                          <Typography sx={{ fontFamily: AK_FONTS.tech, fontSize: '1.3rem', fontWeight: 700, lineHeight: 1 }}>
                            {keyItem.main}
                          </Typography>
                          <Typography sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.6rem', color: 'text.disabled', mt: 0.25 }}>
                            {keyItem.sub}
                          </Typography>
                        </Button>
                      ))}
                    </Box>

                    <Button
                      fullWidth
                      size="large"
                      variant="contained"
                      color="warning"
                      startIcon={dialLoading ? <CircularProgress size={18} color="inherit" /> : <PhoneIcon />}
                      onClick={() => void handleDial()}
                      disabled={dialLoading || !dialNumber.trim()}
                    >
                      {dialLoading ? '正在建立语音链路...' : '发起呼叫'}
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6, lg: 7 }}>
              <Card sx={{ height: '100%' }}>
                <CardHeader
                  avatar={<History sx={{ color: AK_COLORS.primary }} />}
                  title="最近通话概览"
                  action={
                    <Button size="small" variant="outlined" onClick={() => setTabValue(1)}>
                      查看完整记录
                    </Button>
                  }
                />
                <CardContent>
                  {callStats && (
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        gap: 1,
                        mb: 2,
                      }}
                    >
                      <Box sx={{ p: 1.25, bgcolor: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                        <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '1.25rem', fontWeight: 700, color: AK_COLORS.primary }}>
                          {callStats.total}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">总计</Typography>
                      </Box>
                      <Box sx={{ p: 1.25, bgcolor: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                        <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '1.25rem', fontWeight: 700, color: AK_COLORS.accentGreen }}>
                          {callStats.incoming}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">呼入</Typography>
                      </Box>
                      <Box sx={{ p: 1.25, bgcolor: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                        <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '1.25rem', fontWeight: 700, color: AK_COLORS.currencyBlue }}>
                          {callStats.outgoing}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">呼出</Typography>
                      </Box>
                      <Box sx={{ p: 1.25, bgcolor: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }}>
                        <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '1.25rem', fontWeight: 700, color: AK_COLORS.dangerRed }}>
                          {callStats.missed}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">未接</Typography>
                      </Box>
                    </Box>
                  )}

                  {callHistory.length === 0 ? (
                    <Alert severity="info">当前暂无最近通话记录；VoLTE 注册就绪后可直接发起语音呼叫。</Alert>
                  ) : (
                    <List disablePadding>
                      {callHistory.slice(0, 5).map((rec) => (
                        <ListItem
                          key={rec.id}
                          divider
                          sx={{ px: 1 }}
                          secondaryAction={
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => setDialNumber(rec.phone_number)}
                            >
                              填入号码
                            </Button>
                          }
                        >
                          <Box sx={{ mr: 1.5, display: 'flex' }}>{getCallIcon(rec.direction, rec.answered)}</Box>
                          <ListItemText
                            primary={
                              <Typography sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700 }}>
                                {rec.phone_number}
                              </Typography>
                            }
                            secondary={formatTime(rec.start_time)}
                          />
                        </ListItem>
                      ))}
                    </List>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
      </Box>

      {/* Panel 1: Call History */}
      <Box role="tabpanel" aria-labelledby="voice-tab-1" hidden={tabValue !== 1}>
        {tabValue === 1 && (
          <Card>
            <CardHeader
              avatar={<History sx={{ color: AK_COLORS.primary }} />}
              title={`通话审计日志 (${callHistory.length})`}
              action={
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<Refresh fontSize="small" />}
                    onClick={() => void fetchCallHistory()}
                    disabled={historyLoading}
                  >
                    刷新
                  </Button>
                  {callHistory.length > 0 && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteSweep fontSize="small" />}
                      onClick={() => setClearDialogOpen(true)}
                    >
                      清空记录
                    </Button>
                  )}
                </Stack>
              }
            />
            <CardContent>
              {historyLoading && callHistory.length === 0 ? (
                <Box display="flex" justifyContent="center" py={4}>
                  <CircularProgress size={24} />
                </Box>
              ) : callHistory.length === 0 ? (
                <Alert severity="info">数据库内暂无历史通话记录。</Alert>
              ) : (
                <List sx={{ maxHeight: 440, overflowY: 'auto' }} disablePadding>
                  {callHistory.map((record) => (
                    <ListItem key={record.id} divider sx={{ px: 1.5 }}>
                      <Box sx={{ mr: 2, display: 'flex' }}>
                        {getCallIcon(record.direction, record.answered)}
                      </Box>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700 }}>
                              {record.phone_number}
                            </Typography>
                            {record.duration > 0 && (
                              <StatusBadge label={formatDuration(record.duration)} tone="normal" showDot={false} />
                            )}
                          </Box>
                        }
                        secondary={formatTime(record.start_time)}
                      />
                      <ListItemSecondaryAction>
                        <Stack direction="row" spacing={0.75}>
                          <Tooltip title="回拨此号码">
                            <IconButton
                              size="small"
                              aria-label={`回拨 ${record.phone_number}`}
                              onClick={() => handleDialFromHistory(record.phone_number)}
                              sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)', color: AK_COLORS.primary }}
                            >
                              <PhoneIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="删除此条记录">
                            <IconButton
                              size="small"
                              aria-label="删除通话记录"
                              color="error"
                              onClick={() => void handleDeleteRecord(record.id)}
                              sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        )}
      </Box>

      {/* Panel 2: Volume, Call Forwarding & Call Settings */}
      <Box role="tabpanel" aria-labelledby="voice-tab-2" hidden={tabValue !== 2}>
        {tabValue === 2 && (
          <Grid container spacing={2.5} alignItems="flex-start">
            <Grid size={12}>
              <Card>
                <CardHeader
                  avatar={<VolumeUp sx={{ color: AK_COLORS.primary }} />}
                  title="语音通道音频增益"
                />
                <CardContent>
                  <Stack spacing={2} sx={{ maxWidth: 680 }}>
                    <Box display="flex" alignItems="center" gap={2}>
                      <VolumeUp sx={{ color: 'text.secondary' }} />
                      <Typography sx={{ minWidth: 80 }}>扬声器</Typography>
                      <Slider
                        aria-label="扬声器增益"
                        value={speakerVolume}
                        onChange={(_, v: number | number[]) => setSpeakerVolume(Array.isArray(v) ? v[0] : v)}
                        min={0}
                        max={100}
                        valueLabelDisplay="auto"
                      />
                      <Typography className="tabular-nums" sx={{ minWidth: 46, fontFamily: AK_FONTS.tech, fontWeight: 700 }}>
                        {speakerVolume}%
                      </Typography>
                    </Box>

                    <Box display="flex" alignItems="center" gap={2}>
                      <Mic sx={{ color: 'text.secondary' }} />
                      <Typography sx={{ minWidth: 80 }}>麦克风</Typography>
                      <Slider
                        aria-label="麦克风增益"
                        value={micVolume}
                        onChange={(_, v: number | number[]) => setMicVolume(Array.isArray(v) ? v[0] : v)}
                        min={0}
                        max={100}
                        valueLabelDisplay="auto"
                      />
                      <Typography className="tabular-nums" sx={{ minWidth: 46, fontFamily: AK_FONTS.tech, fontWeight: 700 }}>
                        {micVolume}%
                      </Typography>
                    </Box>

                    <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2} pt={1}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={muted}
                            onChange={(e: ChangeEvent<HTMLInputElement>) => setMuted(e.target.checked)}
                          />
                        }
                        label={
                          <Box display="flex" alignItems="center" gap={0.75}>
                            <MicOff fontSize="small" />
                            <span>上行麦克风静音</span>
                          </Box>
                        }
                      />

                      <Button
                        variant="contained"
                        color="warning"
                        onClick={() => void saveVolume()}
                        disabled={volumeLoading}
                      >
                        {volumeLoading ? '保存中...' : '保存音量设置'}
                      </Button>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Box display="flex" alignItems="center" gap={1} width="100%" pr={1}>
                    <PhoneForwarded sx={{ color: AK_COLORS.primary }} />
                    <Typography fontWeight={700}>呼叫转移规则</Typography>
                    <Box sx={{ ml: 'auto' }}>
                      <StatusBadge label="信令查询较慢" tone="warning" mono={false} showDot={false} />
                    </Box>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Box display="flex" justifyContent="flex-end" mb={2}>
                    <Button
                      startIcon={forwardingLoading ? <CircularProgress size={14} /> : <Refresh fontSize="small" />}
                      onClick={() => void fetchForwarding()}
                      disabled={forwardingLoading}
                      size="small"
                      variant="outlined"
                    >
                      {forwardingLoading ? '查询中...' : '读取当前状态'}
                    </Button>
                  </Box>
                  {forwardingLoading ? (
                    <Box display="flex" flexDirection="column" alignItems="center" py={2}>
                      <CircularProgress size={22} />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        正在向运营商核心网查询呼转参数...
                      </Typography>
                    </Box>
                  ) : (
                    <>
                      {forwarding && (
                        <Stack spacing={0.75} mb={2}>
                          <StatusBadge label={`无条件转移: ${forwarding.voice_unconditional || '未设置'}`} tone="normal" mono={false} />
                          <StatusBadge label={`遇忙转移: ${forwarding.voice_busy || '未设置'}`} tone="normal" mono={false} />
                          <StatusBadge label={`无应答转移: ${forwarding.voice_no_reply || '未设置'}`} tone="normal" mono={false} />
                        </Stack>
                      )}
                      <Divider sx={{ my: 2 }} />
                      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                        <InputLabel>转移条件</InputLabel>
                        <Select value={forwardType} label="转移条件" onChange={(e) => setForwardType(e.target.value)}>
                          <MenuItem value="unconditional">无条件转移</MenuItem>
                          <MenuItem value="busy">占线时转移</MenuItem>
                          <MenuItem value="noreply">无应答时转移</MenuItem>
                          <MenuItem value="notreachable">不可达时转移</MenuItem>
                        </Select>
                      </FormControl>
                      <TextField
                        fullWidth
                        size="small"
                        label="目标转移号码"
                        value={forwardNumber}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setForwardNumber(e.target.value)}
                        placeholder="留空保存即注销该项转移"
                        sx={{ mb: 2 }}
                      />
                      {forwardType === 'noreply' && (
                        <Box mb={2}>
                          <Typography variant="body2" gutterBottom>
                            振铃超时：{forwardTimeout} 秒
                          </Typography>
                          <Slider
                            value={forwardTimeout}
                            onChange={(_, v: number | number[]) => setForwardTimeout(Array.isArray(v) ? v[0] : v)}
                            min={5}
                            max={60}
                            step={5}
                            marks
                            valueLabelDisplay="auto"
                          />
                        </Box>
                      )}
                      <Button
                        variant="contained"
                        color="warning"
                        onClick={() => void applyForwarding()}
                        disabled={forwardingLoading}
                      >
                        提交呼转设置
                      </Button>
                    </>
                  )}
                </AccordionDetails>
              </Accordion>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Box display="flex" alignItems="center" gap={1} width="100%" pr={1}>
                    <Settings sx={{ color: AK_COLORS.primary }} />
                    <Typography fontWeight={700}>补充业务设置</Typography>
                    <Box sx={{ ml: 'auto' }}>
                      <StatusBadge label="信令查询较慢" tone="warning" mono={false} showDot={false} />
                    </Box>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Box display="flex" justifyContent="flex-end" mb={2}>
                    <Button
                      startIcon={settingsLoading ? <CircularProgress size={14} /> : <Refresh fontSize="small" />}
                      onClick={() => void fetchCallSettings()}
                      disabled={settingsLoading}
                      size="small"
                      variant="outlined"
                    >
                      {settingsLoading ? '查询中...' : '读取补充业务'}
                    </Button>
                  </Box>
                  {settingsLoading ? (
                    <Box display="flex" flexDirection="column" alignItems="center" py={2}>
                      <CircularProgress size={22} />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        正在读取来电显示与呼叫等待状态...
                      </Typography>
                    </Box>
                  ) : callSettings ? (
                    <Stack spacing={2}>
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" fontWeight={600}>主叫号码隐藏 (CLIR)</Typography>
                        <FormControl size="small" sx={{ minWidth: 130 }}>
                          <Select
                            value={callSettings.hide_caller_id}
                            onChange={(e) => void handleSetCallSetting('HideCallerId', e.target.value)}
                          >
                            <MenuItem value="default">网络默认</MenuItem>
                            <MenuItem value="enabled">隐藏本机号码</MenuItem>
                            <MenuItem value="disabled">展示本机号码</MenuItem>
                          </Select>
                        </FormControl>
                      </Box>
                      <Divider />
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" fontWeight={600}>呼叫等待 (CW)</Typography>
                        <FormControl size="small" sx={{ minWidth: 130 }}>
                          <Select
                            value={callSettings.voice_call_waiting}
                            onChange={(e) => void handleSetCallSetting('VoiceCallWaiting', e.target.value)}
                          >
                            <MenuItem value="enabled">启用</MenuItem>
                            <MenuItem value="disabled">禁用</MenuItem>
                          </Select>
                        </FormControl>
                      </Box>
                    </Stack>
                  ) : (
                    <Alert severity="info">点击右上角「读取补充业务」向运营商查询当前状态。</Alert>
                  )}
                </AccordionDetails>
              </Accordion>
            </Grid>
          </Grid>
        )}
      </Box>

      <Dialog open={clearDialogOpen} onClose={() => setClearDialogOpen(false)}>
        <DialogTitle>清空全部通话记录</DialogTitle>
        <DialogContent>
          <Typography variant="body2">确定要清空所有历史通话记录吗？此操作无法恢复。</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button variant="outlined" onClick={() => setClearDialogOpen(false)}>取消</Button>
          <Button onClick={() => void handleClearHistory()} color="error" variant="contained">确认清空</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
