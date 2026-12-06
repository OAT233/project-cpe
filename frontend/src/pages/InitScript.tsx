/*
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 * Modified 2026-12-06: PRTS Boot Sequence editor — fixed flex button wrapping & comment quote false-positives (GPLv3).
 */
import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  FormControlLabel,
  LinearProgress,
  Paper,
  Snackbar,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import {
  CheckCircle,
  FactCheck,
  Refresh,
  RocketLaunch,
  Save,
  WarningAmber,
  DeleteOutline,
} from '@mui/icons-material'
import { api } from '../api'
import ErrorSnackbar from '../components/ErrorSnackbar'
import { PageHeader } from '../components/tactical/PageHeader'
import { StatusBadge } from '../components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '../styles/prtsTokens'

const FORMAT_CHECK_ENABLED_KEY = 'init-script-format-check-enabled'

interface ScriptNotice {
  title: string
  description: string
  severity: 'info' | 'warning'
}

interface SensitiveCommandRule {
  label: string
  reason: string
  pattern: RegExp
}

interface SensitiveCommandMatch {
  lineNumber: number
  label: string
  reason: string
  line: string
}

const SENSITIVE_COMMAND_RULES: SensitiveCommandRule[] = [
  { label: 'rm -rf', reason: '可能删除系统文件或持久化数据', pattern: /\brm\s+-rf\b/i },
  { label: 'dd', reason: '可能直接覆盖块设备或镜像', pattern: /\bdd\b/i },
  { label: 'mkfs', reason: '可能格式化分区或存储设备', pattern: /\bmkfs(?:\.[\w-]+)?\b/i },
  { label: 'reboot', reason: '会触发设备重启', pattern: /\breboot\b/i },
  { label: 'poweroff', reason: '会触发设备关机', pattern: /\bpoweroff\b/i },
  { label: 'halt', reason: '会停止系统服务或关机', pattern: /\bhalt\b/i },
  { label: 'kill', reason: '可能终止关键进程', pattern: /\bkill(?:all)?\b/i },
  { label: 'iptables', reason: '会修改内核防火墙规则', pattern: /\bip6?tables\b/i },
  { label: 'ifconfig down', reason: '可能直接关闭网络接口', pattern: /\bifconfig\b.*\bdown\b/i },
  { label: 'ip link set down', reason: '可能直接关闭网络接口', pattern: /\bip\s+link\s+set\b.*\bdown\b/i },
  { label: 'mount remount', reason: '会修改文件系统挂载状态', pattern: /\bmount\b.*\bremount\b/i },
  { label: 'umount', reason: '可能卸载正在使用的文件系统', pattern: /\bumount\b/i },
]

function readStoredBoolean(key: string): boolean | null {
  if (typeof window === 'undefined') return null
  const value = localStorage.getItem(key)
  if (value === 'true') return true
  if (value === 'false') return false
  return null
}

function formatLineNumbers(lineNumbers: number[]): string {
  const preview = lineNumbers.slice(0, 5).join(', ')
  return lineNumbers.length > 5 ? `${preview} 等 ${lineNumbers.length} 行` : preview
}

/**
 * Strip full-line # comments and inline trailing # comments outside quotes
 */
function stripShellComments(script: string): string[] {
  return script
    .split('\n')
    .map((raw) => {
      const trimmed = raw.trim()
      if (!trimmed || trimmed.startsWith('#')) return ''
      let inSingle = false
      let inDouble = false
      for (let i = 0; i < raw.length; i += 1) {
        const ch = raw[i]
        const prev = i > 0 ? raw[i - 1] : ''
        if (ch === "'" && !inDouble) {
          inSingle = !inSingle
        } else if (ch === '"' && !inSingle && prev !== '\\') {
          inDouble = !inDouble
        } else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(prev))) {
          return raw.slice(0, i).trim()
        }
      }
      return trimmed
    })
    .filter((line) => line.length > 0)
}

function countKeywordMatches(lines: string[], keyword: string): number {
  const pattern = new RegExp(`\\b${keyword}\\b`, 'g')
  return lines.reduce((count, line) => count + (line.match(pattern)?.length ?? 0), 0)
}

function countUnescapedQuotes(codeWithoutComments: string, quote: '"' | "'"): number {
  let count = 0
  for (let index = 0; index < codeWithoutComments.length; index += 1) {
    if (codeWithoutComments[index] !== quote) continue
    let slashCount = 0
    for (let cursor = index - 1; cursor >= 0 && codeWithoutComments[cursor] === '\\'; cursor -= 1) {
      slashCount += 1
    }
    if (slashCount % 2 === 0) {
      count += 1
    }
  }
  return count
}

function analyzeScriptFormat(script: string): ScriptNotice[] {
  const notices: ScriptNotice[] = []
  if (!script.trim()) return notices

  if (script.includes('\r')) {
    notices.push({
      title: '检测到 Windows 换行符 (CRLF)',
      description: '当前脚本包含 CRLF 换行，Linux BusyBox ash 需要使用 LF 换行。',
      severity: 'warning',
    })
  }

  const lines = script.split('\n')
  const checkableLines = stripShellComments(script)
  const strippedCode = checkableLines.join('\n')

  const trailingWhitespaceLines = lines.reduce<number[]>((result, line, index) => {
    if (/[ \t]+$/.test(line)) {
      result.push(index + 1)
    }
    return result
  }, [])

  if (trailingWhitespaceLines.length > 0) {
    notices.push({
      title: '检测到行尾多余空白',
      description: `第 ${formatLineNumbers(trailingWhitespaceLines)} 行末尾存在多余空格或制表符。`,
      severity: 'info',
    })
  }

  if (countUnescapedQuotes(strippedCode, '"') % 2 !== 0) {
    notices.push({
      title: '双引号可能未闭合',
      description: '在非注释语句中检测到未配对的双引号，建议检查变量拼接与字符串字面量。',
      severity: 'warning',
    })
  }

  if (countUnescapedQuotes(strippedCode, "'") % 2 !== 0) {
    notices.push({
      title: '单引号可能未闭合',
      description: '在非注释语句中检测到未配对的单引号，建议检查字符串字面量是否完整。',
      severity: 'warning',
    })
  }

  const blockPairs: Array<[string, string, string]> = [
    ['if', 'fi', 'if / fi'],
    ['case', 'esac', 'case / esac'],
    ['do', 'done', 'do / done'],
  ]

  for (const [startKeyword, endKeyword, label] of blockPairs) {
    const startCount = countKeywordMatches(checkableLines, startKeyword)
    const endCount = countKeywordMatches(checkableLines, endKeyword)

    if (startCount !== endCount) {
      notices.push({
        title: `${label} 控制块不平衡`,
        description: `${startKeyword} 共 ${startCount} 处，${endKeyword} 共 ${endCount} 处，建议检查分支闭合。`,
        severity: 'warning',
      })
    }
  }

  // Only warn on dangling continuation at EOF or before an empty line
  const danglingContinuationLines = lines.reduce<number[]>((result, line, index) => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) return result
    if (/(?:&&|\|\||\||\\)$/.test(trimmed)) {
      const nextLine = (lines[index + 1] ?? '').trim()
      if (!nextLine || nextLine.startsWith('#')) {
        result.push(index + 1)
      }
    }
    return result
  }, [])

  if (danglingContinuationLines.length > 0) {
    notices.push({
      title: '悬空续行符提醒',
      description: `第 ${formatLineNumbers(danglingContinuationLines)} 行以续行符结尾，但下一行无有效接续语句。`,
      severity: 'warning',
    })
  }

  return notices
}

function analyzeSensitiveCommands(script: string): SensitiveCommandMatch[] {
  const matches: SensitiveCommandMatch[] = []
  script.split('\n').forEach((rawLine, index) => {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('#')) return
    for (const rule of SENSITIVE_COMMAND_RULES) {
      if (rule.pattern.test(trimmed)) {
        matches.push({
          lineNumber: index + 1,
          label: rule.label,
          reason: rule.reason,
          line: rawLine,
        })
      }
    }
  })
  return matches
}

function buildSensitiveLineMap(matches: SensitiveCommandMatch[]): Record<number, SensitiveCommandMatch[]> {
  return matches.reduce<Record<number, SensitiveCommandMatch[]>>((result, match) => {
    if (!result[match.lineNumber]) {
      result[match.lineNumber] = []
    }
    result[match.lineNumber].push(match)
    return result
  }, {})
}

export default function InitScriptPage() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [script, setScript] = useState('')
  const [initPath, setInitPath] = useState('/home/root/init.sh')
  const [loaderPath, setLoaderPath] = useState('/home/root/loader.sh')
  const [loaderHooked, setLoaderHooked] = useState(false)
  const [formatCheckEnabled, setFormatCheckEnabled] = useState(() => {
    return readStoredBoolean(FORMAT_CHECK_ENABLED_KEY) ?? true
  })

  const formatNotices = formatCheckEnabled ? analyzeScriptFormat(script) : []
  const sensitiveMatches = analyzeSensitiveCommands(script)
  const sensitiveLineMap = buildSensitiveLineMap(sensitiveMatches)
  const scriptLines = script.split('\n')

  const loadScript = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.getInitScript()
      if (response.data) {
        setScript(response.data.script || '')
        setInitPath(response.data.init_path)
        setLoaderPath(response.data.loader_path)
        setLoaderHooked(response.data.loader_hooked)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadScript()
  }, [loadScript])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(FORMAT_CHECK_ENABLED_KEY, formatCheckEnabled ? 'true' : 'false')
    }
  }, [formatCheckEnabled])

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const normalizedScript = script && !script.endsWith('\n') ? `${script}\n` : script
      const response = await api.setInitScript(normalizedScript)
      if (response.data) {
        setScript(response.data.script || '')
        setInitPath(response.data.init_path)
        setLoaderPath(response.data.loader_path)
        setLoaderHooked(response.data.loader_hooked)
      }
      setSuccess('init.sh 已保存并同步确认 loader.sh 启动钩子。')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box>
      <PageHeader
        sectorCode="07 // BOOT SEQUENCE"
        title="开机脚本"
        subtitle={
          <>
            维护持久化启动脚本 <code>{initPath}</code>（由 <code>{loaderPath}</code> 自动异步调用）
          </>
        }
        actions={
          <>
            <Button
              variant="contained"
              color="warning"
              onClick={() => void handleSave()}
              disabled={saving || loading}
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save fontSize="small" />}
            >
              {saving ? '保存中...' : '保存脚本'}
            </Button>
            <Button
              variant="outlined"
              onClick={() => void loadScript()}
              disabled={loading || saving}
              startIcon={<Refresh fontSize="small" />}
            >
              重新加载
            </Button>
            <Button
              variant="outlined"
              color="error"
              onClick={() => setScript('')}
              disabled={saving || loading || !script}
              startIcon={<DeleteOutline fontSize="small" />}
            >
              清空编辑器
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

      <Stack spacing={2.5}>
        {/* Script Editor Card */}
        <Card>
          <CardHeader
            title="Shell 脚本编辑器"
            action={
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                <StatusBadge
                  label={loaderHooked ? '钩子已挂载' : '钩子待挂载'}
                  tone={loaderHooked ? 'on' : 'warning'}
                  mono={false}
                />
                <StatusBadge
                  label={
                    !formatCheckEnabled
                      ? '语法检查关闭'
                      : formatNotices.length === 0
                        ? '语法检查通过'
                        : `${formatNotices.length} 条格式提醒`
                  }
                  tone={!formatCheckEnabled ? 'off' : formatNotices.length === 0 ? 'on' : 'warning'}
                  mono={false}
                />
                <StatusBadge
                  label={sensitiveMatches.length > 0 ? `特权指令 ${sensitiveMatches.length} 处` : '无特权指令'}
                  tone={sensitiveMatches.length > 0 ? 'locked' : 'normal'}
                  mono={false}
                />
              </Stack>
            }
          />
          <CardContent>
            <TextField
              fullWidth
              multiline
              minRows={13}
              aria-label="编辑 init.sh 启动脚本"
              value={script}
              onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setScript(event.target.value)}
              placeholder={'#!/bin/sh\n# 在此编写开机自启防火墙、路由或守护逻辑\n'}
              InputProps={{
                sx: {
                  fontFamily: AK_FONTS.tech,
                  alignItems: 'flex-start',
                  fontSize: '0.9rem',
                  lineHeight: 1.55,
                  bgcolor: '#141516',
                  color: AK_COLORS.ink,
                },
              }}
            />
          </CardContent>
        </Card>

        {/* Options & Boot Entry Info */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
            gap: 2.5,
          }}
        >
          <Card>
            <CardHeader
              avatar={<FactCheck sx={{ color: AK_COLORS.primary }} />}
              title="静态语法检查"
            />
            <CardContent>
              <FormControlLabel
                control={
                  <Switch
                    checked={formatCheckEnabled}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      setFormatCheckEnabled(event.target.checked)
                    }
                  />
                }
                label="启用 Shell 结构与引号配对检查（自动忽略 # 注释行）"
              />

              <Box sx={{ mt: 1.5 }}>
                {!formatCheckEnabled ? (
                  <Alert severity="info">已关闭静态语法提醒，特权系统命令审计仍保持生效。</Alert>
                ) : formatNotices.length === 0 ? (
                  <Alert severity="success" icon={<CheckCircle fontSize="inherit" />}>
                    脚本结构、控制块闭合及引号配对均正常。
                  </Alert>
                ) : (
                  <Stack spacing={1}>
                    {formatNotices.map((notice) => (
                      <Alert key={`${notice.title}-${notice.description}`} severity={notice.severity}>
                        <AlertTitle>{notice.title}</AlertTitle>
                        {notice.description}
                      </Alert>
                    ))}
                  </Stack>
                )}
              </Box>
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              avatar={<RocketLaunch sx={{ color: AK_COLORS.primary }} />}
              title="引导链挂载路径"
            />
            <CardContent>
              <TableContainer>
                <Table size="small">
                  <TableBody>
                    <TableRow>
                      <TableCell component="th" scope="row" sx={{ width: 140 }}>主引导脚本</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>{loaderPath}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">用户钩子脚本</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>{initPath}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">挂载调用方式</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>sh /home/root/init.sh &amp;</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Box>

        {/* Command Audit Preview */}
        {script.trim() && (
          <Card>
            <CardHeader
              avatar={
                <WarningAmber
                  sx={{ color: sensitiveMatches.length > 0 ? AK_COLORS.upgradeOrange : 'text.disabled' }}
                />
              }
              title="指令审计与行号预览"
            />
            <CardContent>
              {sensitiveMatches.length > 0 && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  <AlertTitle>识别到系统级特权指令（仅作提示，不阻止保存）</AlertTitle>
                  {sensitiveMatches.map((match) => (
                    <Typography
                      key={`${match.lineNumber}-${match.label}-${match.line}`}
                      variant="body2"
                      sx={{ '& + &': { mt: 0.5 } }}
                    >
                      L{match.lineNumber}: <strong>{match.label}</strong> — {match.reason}
                    </Typography>
                  ))}
                </Alert>
              )}

              <Paper variant="outlined" sx={{ bgcolor: '#141516', overflow: 'hidden' }}>
                {scriptLines.map((line: string, index: number) => {
                  const lineNumber = index + 1
                  const matches = sensitiveLineMap[lineNumber] ?? []
                  const isSensitive = matches.length > 0

                  return (
                    <Box
                      key={`${lineNumber}-${line}`}
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: isMobile ? '38px minmax(0, 1fr)' : '52px minmax(0, 1fr)',
                        gap: 1.5,
                        px: 1.5,
                        py: 0.5,
                        borderBottom: index === scriptLines.length - 1 ? 'none' : '1px solid #242424',
                        bgcolor: isSensitive ? 'rgba(254, 120, 0, 0.10)' : 'transparent',
                      }}
                    >
                      <Typography
                        className="tabular-nums"
                        sx={{
                          fontFamily: AK_FONTS.tech,
                          fontSize: '0.78rem',
                          color: isSensitive ? AK_COLORS.upgradeOrange : AK_COLORS.inkSoft,
                        }}
                      >
                        {String(lineNumber).padStart(2, '0')}
                      </Typography>
                      <Box sx={{ minWidth: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                        <Box
                          component="pre"
                          sx={{
                            m: 0,
                            fontSize: '0.82rem',
                            fontFamily: AK_FONTS.tech,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            color: line.trim().startsWith('#')
                              ? AK_COLORS.inkDisabled
                              : isSensitive
                                ? AK_COLORS.brandYellowLight
                                : AK_COLORS.ink,
                          }}
                        >
                          {line || ' '}
                        </Box>
                        {matches.length > 0 && (
                          <Stack direction="row" spacing={0.5} flexWrap="wrap">
                            {matches.map((match) => (
                              <StatusBadge key={`${lineNumber}-${match.label}`} label={match.label} tone="locked" showDot={false} />
                            ))}
                          </Stack>
                        )}
                      </Box>
                    </Box>
                  )
                })}
              </Paper>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Box>
  )
}
