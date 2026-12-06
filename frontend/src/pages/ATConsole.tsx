/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-03 13:58:02
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:09:00
 * @FilePath: /udx710-backend/frontend/src/pages/ATConsole.tsx
 * @Description: PRTS AT Command Bus (Modified 2026-12-06: Enter-to-send, deduplicated IMEI tool button)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState, useRef, useEffect, type ChangeEvent } from 'react'
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Alert,
  Divider,
  IconButton,
  Tooltip,
  Collapse,
  Stack,
} from '@mui/material'
import {
  ContentCopy,
  Fingerprint,
  Send,
  Delete,
} from '@mui/icons-material'
import { api } from '../api'
import ErrorSnackbar from '../components/ErrorSnackbar'
import { PageHeader } from '../components/tactical/PageHeader'
import { StatusBadge } from '../components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '../styles/prtsTokens'

interface CommandHistory {
  command: string
  response: string
  timestamp: Date
  success: boolean
}

const QUICK_COMMANDS = [
  { label: '查询 IMEI', cmd: 'AT+CGSN', desc: '查询设备 IMEI (AT+CGSN)' },
  { label: '查询 ICCID', cmd: 'AT+CCID', desc: '查询 SIM 卡 ICCID (AT+CCID)' },
  { label: '查询 IMSI', cmd: 'AT+CIMI', desc: '查询 IMSI (AT+CIMI)' },
  { label: '信号质量', cmd: 'AT+CSQ', desc: '查询信号强度 (AT+CSQ)' },
  { label: '注册状态', cmd: 'AT+CREG?', desc: '查询网络注册状态 (AT+CREG?)' },
  { label: '当前运营商', cmd: 'AT+COPS?', desc: '查询驻留运营商 (AT+COPS?)' },
  { label: '5G 签约速率', cmd: 'AT+C5GQOSRDP', desc: '查询 5G QoS 速率参数' },
]

export default function ATConsolePage() {
  const [command, setCommand] = useState('')
  const [history, setHistory] = useState<CommandHistory[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showImeiPanel, setShowImeiPanel] = useState(false)
  const responseEndRef = useRef<HTMLDivElement>(null)

  const [currentImei, setCurrentImei] = useState('')
  const [imeiLoading, setImeiLoading] = useState(false)

  useEffect(() => {
    responseEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history])

  useEffect(() => {
    void fetchCurrentImei()
  }, [])

  const fetchCurrentImei = async () => {
    setImeiLoading(true)
    try {
      const response = await api.sendAtCommand('AT+SPIMEI?')
      const match = response.match(/["']?(\d{15})["']?/)
      if (match) {
        setCurrentImei(match[1])
      }
    } catch (err) {
      console.error('Failed to fetch IMEI:', err)
    } finally {
      setImeiLoading(false)
    }
  }

  const sendCommand = async (cmd?: string) => {
    const commandToSend = (cmd ?? command).trim()
    if (!commandToSend) return

    setLoading(true)
    setError(null)

    try {
      const response = await api.sendAtCommand(commandToSend)
      const newEntry: CommandHistory = {
        command: commandToSend,
        response,
        timestamp: new Date(),
        success: !response.toLowerCase().includes('error'),
      }
      setHistory((prev) => [...prev, newEntry])
      if (!cmd) {
        setCommand('')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void sendCommand()
    }
  }

  const handleSubmitImei = async () => {
    const trimmed = currentImei.trim()
    if (trimmed.length !== 15 || !/^\d+$/.test(trimmed)) {
      setError('IMEI 必须为 15 位纯数字')
      return
    }
    await sendCommand(`AT+SPIMEI=0,"${trimmed}"`)
    setTimeout(() => {
      void fetchCurrentImei()
    }, 1000)
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100dvh - 116px)' }}>
      <ErrorSnackbar error={error} onClose={() => setError(null)} />

      <PageHeader
        sectorCode="09 // AT COMMAND BUS"
        title="AT 控制台"
        subtitle="直通 ofono 基带串口指令总线（按 Enter 直接发送指令）"
        actions={
          <>
            <StatusBadge label={`LOGS: ${history.length}`} tone="normal" showDot={false} />
            <Button
              size="small"
              variant="outlined"
              color="warning"
              startIcon={<Fingerprint fontSize="small" />}
              onClick={() => setShowImeiPanel(!showImeiPanel)}
            >
              {showImeiPanel ? '收起串号工具' : 'IMEI 读写工具'}
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="error"
              startIcon={<Delete fontSize="small" />}
              onClick={() => setHistory([])}
              disabled={history.length === 0}
            >
              清空记录
            </Button>
          </>
        }
      />

      {/* Collapsible IMEI Maintenance Drawer */}
      <Collapse in={showImeiPanel}>
        <Paper
          sx={{
            p: 2,
            mb: 2,
            bgcolor: 'var(--bg-panel)',
            border: `1px solid ${AK_COLORS.upgradeOrange}`,
            borderRadius: '5px 5px 0 0',
          }}
        >
          <Alert severity="warning" sx={{ mb: 1.5 }}>
            请仅在合法合规的模块维修测试场景下使用串号恢复功能（需严格满足 15 位数字校验）。
          </Alert>
          <Box display="flex" gap={1.25} flexWrap="wrap" alignItems="flex-start">
            <TextField
              label="15 位设备 IMEI"
              value={currentImei}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                setCurrentImei(e.target.value.replace(/\D/g, '').slice(0, 15))
              }}
              placeholder="860000000000000"
              disabled={imeiLoading}
              size="small"
              inputProps={{ maxLength: 15, inputMode: 'numeric' }}
              helperText={`已输入 ${currentImei.length} / 15 位`}
              sx={{
                flex: '1 1 240px',
                '& input': { fontFamily: AK_FONTS.tech, fontSize: '0.95rem', letterSpacing: '0.05em' },
              }}
            />
            <Button
              variant="contained"
              color="warning"
              onClick={() => void handleSubmitImei()}
              disabled={loading || imeiLoading || currentImei.length !== 15}
              sx={{ height: 40 }}
            >
              写入 AT+SPIMEI
            </Button>
            <Button
              variant="outlined"
              onClick={() => void fetchCurrentImei()}
              disabled={loading || imeiLoading}
              sx={{ height: 40 }}
            >
              重新读取
            </Button>
          </Box>
        </Paper>
      </Collapse>

      {/* Command Output Stream */}
      <Paper
        sx={{
          flex: 1,
          mb: 2,
          minHeight: { xs: 260, md: 360 },
          maxHeight: { md: 'calc(100dvh - 340px)' },
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#141516',
          border: '1px solid var(--border-hairline)',
          borderTop: `2px solid ${AK_COLORS.primary}`,
          overflow: 'hidden',
        }}
      >
        {history.length === 0 ? (
          <Box
            sx={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              p: 3,
            }}
          >
            <Typography sx={{ fontFamily: AK_FONTS.display, color: AK_COLORS.inkSoft, letterSpacing: '0.12em' }}>
              AT SERIAL BUS // STANDBY
            </Typography>
            <Typography variant="body2" sx={{ color: AK_COLORS.inkDisabled }}>
              点击下方预设指令或在输入框键入自定义 AT 命令并按 Enter 执行
            </Typography>
          </Box>
        ) : (
          <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
            {history.map((entry, idx) => (
              <Box key={idx} mb={1.75}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <StatusBadge
                      label={entry.timestamp.toLocaleTimeString()}
                      tone="off"
                      showDot={false}
                    />
                    <StatusBadge
                      label={entry.success ? 'OK' : 'ERROR'}
                      tone={entry.success ? 'on' : 'danger'}
                    />
                  </Stack>
                  <Tooltip title="复制响应文本">
                    <IconButton
                      size="small"
                      aria-label="复制 AT 响应"
                      onClick={() => void navigator.clipboard.writeText(entry.response)}
                      sx={{ color: AK_COLORS.inkDisabled }}
                    >
                      <ContentCopy sx={{ fontSize: 14 }} />
                    </IconButton>
                  </Tooltip>
                </Box>

                <Box
                  sx={{
                    bgcolor: '#1B1B1B',
                    border: '1px solid #313131',
                    px: 1.25,
                    py: 0.5,
                    mb: 0.5,
                  }}
                >
                  <Typography sx={{ fontFamily: AK_FONTS.tech, color: AK_COLORS.currencyBlue, fontSize: '0.85rem' }}>
                    &gt; {entry.command}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    bgcolor: '#0B0C0D',
                    px: 1.25,
                    py: 0.75,
                    borderLeft: `3px solid ${entry.success ? AK_COLORS.accentGreen : AK_COLORS.dangerRed}`,
                  }}
                >
                  <Typography
                    component="pre"
                    sx={{
                      m: 0,
                      fontFamily: AK_FONTS.tech,
                      color: entry.success ? AK_COLORS.inkLight1 : '#FF808B',
                      fontSize: '0.8rem',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-all',
                    }}
                  >
                    {entry.response}
                  </Typography>
                </Box>

                {idx < history.length - 1 && <Divider sx={{ mt: 1.5, borderColor: '#242424' }} />}
              </Box>
            ))}
            <div ref={responseEndRef} />
          </Box>
        )}
      </Paper>

      {/* Command Input Dock */}
      <Paper
        sx={{
          p: 2,
          bgcolor: 'var(--bg-panel)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap mb={1.5}>
          {QUICK_COMMANDS.map((item) => (
            <Tooltip key={item.cmd} title={item.desc} placement="top">
              <Button
                size="small"
                variant="outlined"
                onClick={() => void sendCommand(item.cmd)}
                disabled={loading}
                sx={{ fontFamily: AK_FONTS.cjk, fontSize: '0.75rem', minHeight: 28, py: 0.25, px: 1.25 }}
              >
                {item.label}
              </Button>
            </Tooltip>
          ))}
        </Stack>

        <Box display="flex" gap={1} alignItems="stretch">
          <TextField
            fullWidth
            aria-label="输入 AT 指令"
            value={command}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入 AT 指令，例如 AT+CGSN（按 Enter 立即发送）"
            disabled={loading}
            size="small"
            sx={{
              '& input': {
                fontFamily: AK_FONTS.tech,
                fontSize: '0.92rem',
              },
            }}
          />
          <Button
            variant="contained"
            onClick={() => void sendCommand()}
            disabled={loading || !command.trim()}
            startIcon={<Send fontSize="small" />}
            sx={{ px: 2.5 }}
          >
            {loading ? '执行中' : '发送指令'}
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}
