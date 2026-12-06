/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-09 17:34:01
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:12:00
 * @FilePath: /udx710-backend/frontend/src/pages/SMS.tsx
 * @Description: PRTS SMS Transceiver master-detail page (Modified 2026-12-06: labeled actions, tactical message bubbles, streamlined empty state)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState, useEffect, useRef, useCallback, type ChangeEvent, type KeyboardEvent } from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  List,
  ListItemText,
  ListItemButton,
  Alert,
  CircularProgress,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  useMediaQuery,
  InputAdornment,
  Stack,
} from '@mui/material'
import type { Theme } from '@mui/material/styles'
import {
  Sms as SmsIcon,
  Send,
  Refresh,
  ArrowBack,
  Add,
  DeleteSweep,
} from '@mui/icons-material'
import { api, type SmsMessage, type SmsStats } from '../api'
import { useRefreshInterval } from '../contexts/RefreshContext'
import { PageHeader } from '../components/tactical/PageHeader'
import { StatusBadge } from '../components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '../styles/prtsTokens'

interface ConversationGroup {
  phoneNumber: string
  messages: SmsMessage[]
  lastMessage: SmsMessage
  unreadCount: number
}

export default function SMSPage() {
  const isMobile = useMediaQuery<Theme>((theme: Theme) => theme.breakpoints.down('md'))
  const { refreshInterval, refreshKey } = useRefreshInterval()

  const [messages, setMessages] = useState<SmsMessage[]>([])
  const [stats, setStats] = useState<SmsStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [sendLoading, setSendLoading] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [newChatDialogOpen, setNewChatDialogOpen] = useState(false)
  const [newChatNumber, setNewChatNumber] = useState('')

  const [conversations, setConversations] = useState<ConversationGroup[]>([])
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
  const [conversationMessages, setConversationMessages] = useState<SmsMessage[]>([])
  const [conversationLoading, setConversationLoading] = useState(false)

  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputFocusedRef = useRef(false)

  const scrollToBottom = useCallback(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const groupConversations = useCallback((msgs: SmsMessage[]) => {
    const groups = new Map<string, SmsMessage[]>()

    msgs.forEach((msg) => {
      const key = msg.phone_number
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      groups.get(key)?.push(msg)
    })

    const conversationList: ConversationGroup[] = []
    groups.forEach((itemMsgs, phone) => {
      itemMsgs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      conversationList.push({
        phoneNumber: phone,
        messages: itemMsgs,
        lastMessage: itemMsgs[0],
        unreadCount: itemMsgs.filter((m) => m.direction === 'incoming' && m.status === 'received').length,
      })
    })

    conversationList.sort(
      (a, b) => new Date(b.lastMessage.timestamp).getTime() - new Date(a.lastMessage.timestamp).getTime()
    )

    setConversations(conversationList)
  }, [])

  const fetchMessages = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.getSmsList({ limit: 100, offset: 0 })
      if (response.status === 'ok' && response.data) {
        setMessages(response.data)
        groupConversations(response.data)
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [groupConversations])

  const fetchConversation = useCallback(
    async (phone: string) => {
      setConversationLoading(true)
      try {
        const response = await api.getSmsConversation({ phone_number: phone })
        if (response.status === 'ok' && response.data) {
          const sorted = [...response.data].sort(
            (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
          )
          setConversationMessages(sorted)
          setTimeout(scrollToBottom, 100)
        }
      } catch {
        const localMsgs = messages.filter((m) => m.phone_number === phone)
        const sorted = [...localMsgs].sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
        setConversationMessages(sorted)
        setTimeout(scrollToBottom, 100)
      } finally {
        setConversationLoading(false)
      }
    },
    [messages, scrollToBottom]
  )

  const fetchStats = useCallback(async () => {
    try {
      const response = await api.getSmsStats()
      if (response.status === 'ok' && response.data) {
        setStats(response.data)
      }
    } catch (err) {
      console.error('获取短信统计失败:', err)
    }
  }, [])

  useEffect(() => {
    void fetchMessages()
    void fetchStats()
    if (refreshInterval <= 0) {
      return undefined
    }

    const interval = window.setInterval(() => {
      if (inputFocusedRef.current) return
      void fetchMessages()
      void fetchStats()
    }, refreshInterval)
    return () => window.clearInterval(interval)
  }, [fetchMessages, fetchStats, refreshInterval, refreshKey])

  const handleSelectConversation = (phone: string) => {
    setSelectedConversation(phone)
    setPhoneNumber(phone)
    void fetchConversation(phone)
  }

  const handleBackToList = () => {
    setSelectedConversation(null)
    setConversationMessages([])
  }

  const handleStartNewChat = () => {
    const trimmed = newChatNumber.trim()
    if (!trimmed) {
      setError('请输入收件人号码')
      return
    }
    setNewChatDialogOpen(false)
    setSelectedConversation(trimmed)
    setPhoneNumber(trimmed)
    setConversationMessages([])
    setNewChatNumber('')
  }

  const handleSend = async () => {
    if (!phoneNumber.trim()) {
      setError('请输入收件人号码')
      return
    }
    if (!content.trim()) {
      setError('请输入短信正文')
      return
    }

    setSendLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const response = await api.sendSms(phoneNumber, content)
      if (response.status === 'ok') {
        setSuccess(`报文已投递至 ${phoneNumber}`)
        setContent('')
        setTimeout(() => {
          void fetchMessages()
          void fetchStats()
          if (selectedConversation) {
            void fetchConversation(selectedConversation)
          }
        }, 1000)
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSendLoading(false)
    }
  }

  const handleClearAll = async () => {
    setError(null)
    setSuccess(null)
    setClearDialogOpen(false)

    try {
      const response = await api.clearAllSms()
      if (response.status === 'ok') {
        setSuccess('本地短信数据库已清空')
        setMessages([])
        setConversations([])
        setSelectedConversation(null)
        void fetchStats()
      } else {
        setError(response.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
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

  const formatShortTime = (timestamp: string) => {
    try {
      const date = new Date(timestamp)
      const now = new Date()
      if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      }
      return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
    } catch {
      return timestamp
    }
  }

  const conversationListContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'var(--bg-panel-deep)' }}>
      {/* Compact Stats Bar */}
      {stats && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 1,
            p: 1.5,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <Box sx={{ p: 1, bgcolor: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
            <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, color: AK_COLORS.primary }}>
              {stats.total}
            </Typography>
            <Typography variant="caption" color="text.secondary">总报文</Typography>
          </Box>
          <Box sx={{ p: 1, bgcolor: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
            <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, color: AK_COLORS.accentGreen }}>
              {stats.incoming}
            </Typography>
            <Typography variant="caption" color="text.secondary">下行接收</Typography>
          </Box>
          <Box sx={{ p: 1, bgcolor: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
            <Typography className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, color: AK_COLORS.brandYellow }}>
              {stats.outgoing}
            </Typography>
            <Typography variant="caption" color="text.secondary">上行发送</Typography>
          </Box>
        </Box>
      )}

      {/* List Toolbar */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          px: 1.5,
          py: 1,
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          会话索引 ({conversations.length})
        </Typography>
        <Stack direction="row" spacing={0.5}>
          <Tooltip title="新建短信会话">
            <IconButton
              size="small"
              aria-label="新建短信会话"
              onClick={() => setNewChatDialogOpen(true)}
              sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)', color: AK_COLORS.primary }}
            >
              <Add fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="刷新短信列表">
            <IconButton
              size="small"
              aria-label="刷新短信列表"
              onClick={() => void fetchMessages()}
              disabled={loading}
              sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
            >
              <Refresh fontSize="small" />
            </IconButton>
          </Tooltip>
          {conversations.length > 0 && (
            <Tooltip title="清空全部短信">
              <IconButton
                size="small"
                aria-label="清空全部短信"
                color="error"
                onClick={() => setClearDialogOpen(true)}
                sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
              >
                <DeleteSweep fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Box>

      {loading && conversations.length === 0 ? (
        <Box display="flex" justifyContent="center" py={4}>
          <CircularProgress size={24} />
        </Box>
      ) : conversations.length === 0 ? (
        <Box sx={{ p: 2.5, textAlign: 'center' }}>
          <Typography variant="caption" color="text.disabled" display="block" mb={1.5}>
            队列中暂无历史会话记录
          </Typography>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Add fontSize="small" />}
            onClick={() => setNewChatDialogOpen(true)}
          >
            发起新短信
          </Button>
        </Box>
      ) : (
        <List sx={{ flex: 1, overflowY: 'auto', py: 0 }}>
          {conversations.map((conv) => {
            const isSelected = selectedConversation === conv.phoneNumber
            return (
              <Box key={conv.phoneNumber} sx={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <ListItemButton
                  disableRipple
                  onClick={() => handleSelectConversation(conv.phoneNumber)}
                  selected={isSelected}
                  sx={{
                    py: 1.25,
                    px: 1.5,
                    borderLeft: isSelected ? `4px solid ${AK_COLORS.primary}` : '4px solid transparent',
                  }}
                >
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" justifyContent="space-between" gap={1}>
                        <Typography sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '0.9rem' }} noWrap>
                          {conv.phoneNumber}
                        </Typography>
                        <Typography variant="caption" color="text.disabled" sx={{ fontFamily: AK_FONTS.tech }}>
                          {formatShortTime(conv.lastMessage.timestamp)}
                        </Typography>
                      </Box>
                    }
                    secondary={
                      <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mt={0.5}>
                        <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 190 }}>
                          {conv.lastMessage.direction === 'outgoing' ? '↑ ' : '↓ '}
                          {conv.lastMessage.content}
                        </Typography>
                        <StatusBadge label={conv.messages.length} tone="normal" showDot={false} />
                      </Box>
                    }
                  />
                </ListItemButton>
              </Box>
            )
          })}
        </List>
      )}
    </Box>
  )

  const chatAreaContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Contact Header */}
      <Box
        sx={{
          px: 2,
          py: 1.25,
          borderBottom: '1px solid var(--border-subtle)',
          bgcolor: 'var(--bg-surface-3)',
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
        }}
      >
        {isMobile && (
          <IconButton aria-label="返回会话列表" onClick={handleBackToList} size="small">
            <ArrowBack fontSize="small" />
          </IconButton>
        )}
        <StatusBadge label="PEER" tone="selected" showDot={false} />
        <Typography sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '1.05rem' }}>
          {selectedConversation}
        </Typography>
      </Box>

      {/* Message Stream */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          p: 2,
          bgcolor: 'var(--bg-canvas)',
        }}
      >
        {conversationLoading ? (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress size={24} />
          </Box>
        ) : conversationMessages.length === 0 ? (
          <Box display="flex" justifyContent="center" alignItems="center" height="100%">
            <Typography variant="body2" color="text.secondary">
              已建立通往 {selectedConversation} 的信道，在下方输入报文发送
            </Typography>
          </Box>
        ) : (
          <>
            {conversationMessages.map((msg, idx) => {
              const isOut = msg.direction === 'outgoing'
              return (
                <Box
                  key={msg.id || idx}
                  display="flex"
                  justifyContent={isOut ? 'flex-end' : 'flex-start'}
                  mb={1.5}
                >
                  <Box
                    sx={{
                      p: 1.5,
                      maxWidth: { xs: '86%', sm: '72%' },
                      bgcolor: isOut ? AK_COLORS.primary : 'var(--bg-panel)',
                      color: isOut ? AK_COLORS.onPrimary : 'var(--fg-ink)',
                      border: `1px solid ${isOut ? AK_COLORS.deepBlue : 'var(--border-hairline)'}`,
                      borderRadius: isOut ? '8px 8px 0 8px' : '8px 8px 8px 0',
                    }}
                  >
                    <Typography variant="body2" sx={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                      {msg.content}
                    </Typography>
                    <Box display="flex" alignItems="center" justifyContent="flex-end" gap={1} mt={0.75}>
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: AK_FONTS.tech,
                          fontSize: '0.68rem',
                          opacity: 0.8,
                        }}
                      >
                        {formatTime(msg.timestamp)}
                      </Typography>
                      {isOut && (
                        <Typography
                          variant="caption"
                          sx={{
                            fontFamily: AK_FONTS.tech,
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            color: msg.status === 'failed' ? AK_COLORS.brandYellow : 'inherit',
                          }}
                        >
                          {msg.status === 'sent' ? '[DELIVERED]' : msg.status === 'failed' ? '[FAILED]' : '[PENDING]'}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Box>
              )
            })}
            <div ref={chatEndRef} />
          </>
        )}
      </Box>

      {/* Input Dock */}
      <Box
        sx={{
          p: 1.5,
          borderTop: '1px solid var(--border-subtle)',
          bgcolor: 'var(--bg-panel)',
        }}
      >
        <TextField
          fullWidth
          multiline
          maxRows={4}
          aria-label="编辑短信内容"
          value={content}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setContent(e.target.value)}
          placeholder="输入短报文正文..."
          disabled={sendLoading}
          onFocus={() => {
            inputFocusedRef.current = true
          }}
          onBlur={() => {
            inputFocusedRef.current = false
          }}
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              void handleSend()
            }
          }}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <Button
                    size="small"
                    variant="contained"
                    color="warning"
                    onClick={() => void handleSend()}
                    disabled={sendLoading || !content.trim()}
                    startIcon={sendLoading ? <CircularProgress size={14} color="inherit" /> : <Send fontSize="small" />}
                  >
                    发送
                  </Button>
                </InputAdornment>
              ),
            },
          }}
        />
        <Typography variant="caption" color="text.disabled" sx={{ mt: 0.5, display: 'block', fontFamily: AK_FONTS.tech }}>
          LEN: {content.length} CHARS · ENTER 发送 / SHIFT+ENTER 换行
        </Typography>
      </Box>
    </Box>
  )

  const emptyStateContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: 4,
        bgcolor: 'var(--bg-canvas)',
      }}
    >
      <SmsIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
      <Typography sx={{ fontFamily: AK_FONTS.display, letterSpacing: '0.1em', color: 'text.secondary', mb: 0.5 }}>
        SMS TRANSCEIVER // READY
      </Typography>
      <Typography variant="body2" color="text.disabled" mb={2}>
        从左侧索引选择既有号码会话，或直接新建投递目标
      </Typography>
      <Button
        variant="contained"
        startIcon={<Add fontSize="small" />}
        onClick={() => setNewChatDialogOpen(true)}
      >
        新建短信会话
      </Button>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100dvh - 116px)' }}>
      <PageHeader
        sectorCode="05 // SMS TRANSCEIVER"
        title="短信管理"
        subtitle="PDU 短报文实时收发与联系会话归档"
        actions={
          <Button
            size="small"
            variant="contained"
            startIcon={<Add fontSize="small" />}
            onClick={() => setNewChatDialogOpen(true)}
          >
            新建短信
          </Button>
        }
      />

      <Snackbar open={Boolean(error)} autoHideDuration={4000} onClose={() => setError(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert severity="error" onClose={() => setError(null)} variant="filled">{error}</Alert>
      </Snackbar>
      <Snackbar open={Boolean(success)} autoHideDuration={3000} onClose={() => setSuccess(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert severity="success" onClose={() => setSuccess(null)} variant="filled">{success}</Alert>
      </Snackbar>

      <Card sx={{ flex: 1, minHeight: 500, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <CardContent sx={{ flex: 1, p: 0, '&:last-child': { pb: 0 }, display: 'flex' }}>
          {isMobile ? (
            <Box sx={{ width: '100%', flex: 1 }}>
              {selectedConversation ? chatAreaContent : conversationListContent}
            </Box>
          ) : (
            <Box sx={{ display: 'flex', width: '100%', flex: 1 }}>
              <Box
                sx={{
                  width: 310,
                  borderRight: '1px solid var(--border-hairline)',
                  flexShrink: 0,
                }}
              >
                {conversationListContent}
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                {selectedConversation ? chatAreaContent : emptyStateContent}
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>

      <Dialog open={clearDialogOpen} onClose={() => setClearDialogOpen(false)}>
        <DialogTitle>清空全部短报文</DialogTitle>
        <DialogContent>
          <Typography variant="body2">确定要删除设备数据库中的全部历史短信吗？此操作无法撤销。</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button variant="outlined" onClick={() => setClearDialogOpen(false)}>取消</Button>
          <Button onClick={() => void handleClearAll()} color="error" variant="contained">确认清空</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={newChatDialogOpen} onClose={() => setNewChatDialogOpen(false)}>
        <DialogTitle>新建短信会话</DialogTitle>
        <DialogContent sx={{ minWidth: { sm: 360 } }}>
          <TextField
            autoFocus
            fullWidth
            label="目标电话号码"
            value={newChatNumber}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setNewChatNumber(e.target.value)}
            placeholder="例如 10001 或 +8613800000000"
            sx={{ mt: 1, '& input': { fontFamily: AK_FONTS.tech } }}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
              if (e.key === 'Enter') {
                handleStartNewChat()
              }
            }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button variant="outlined" onClick={() => setNewChatDialogOpen(false)}>取消</Button>
          <Button onClick={handleStartNewChat} variant="contained" color="warning">建立会话</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
