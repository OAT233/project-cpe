/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-07 12:46:40
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:07:00
 * @FilePath: /udx710-backend/frontend/src/pages/Terminal.tsx
 * @Description: PRTS Root Shell iframe page (Modified 2026-12-06: localized copy & fixed ttyd bezel/clipping)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState, useRef, useEffect } from 'react'
import { Box, Typography, Button } from '@mui/material'
import { OpenInNew as OpenInNewIcon, Fullscreen as FullscreenIcon, FullscreenExit } from '@mui/icons-material'
import { PageHeader } from '../components/tactical/PageHeader'
import { AK_COLORS, AK_FONTS } from '../styles/prtsTokens'

export default function Terminal() {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const ttydUrl = `${window.location.protocol}//${window.location.hostname}:7681`

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const handleOpenInNewTab = () => {
    window.open(ttydUrl, '_blank', 'noopener,noreferrer')
  }

  const handleFullscreen = () => {
    if (!containerRef.current) return
    if (!document.fullscreenElement) {
      void containerRef.current.requestFullscreen()
    } else {
      void document.exitFullscreen()
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100dvh - 116px)' }}>
      <PageHeader
        sectorCode="10 // ROOT SHELL"
        title="Web 终端"
        subtitle="基于 ttyd 的本地 USB 接口交互式终端会话"
        actions={
          <>
            <Button
              size="small"
              variant="outlined"
              onClick={handleFullscreen}
              startIcon={isFullscreen ? <FullscreenExit fontSize="small" /> : <FullscreenIcon fontSize="small" />}
            >
              {isFullscreen ? '退出全屏' : '全屏模式'}
            </Button>
            <Button
              size="small"
              variant="contained"
              onClick={handleOpenInNewTab}
              startIcon={<OpenInNewIcon fontSize="small" />}
            >
              独立窗口打开
            </Button>
          </>
        }
      />

      <Box
        ref={containerRef}
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: { xs: '62dvh', md: 'calc(100dvh - 230px)' },
          border: '1px solid var(--border-hairline)',
          borderTop: `2px solid ${AK_COLORS.primary}`,
          borderRadius: '10px 10px 0 0',
          bgcolor: '#000000',
          pt: 0.75,
          px: 0.5,
          pb: 0.5,
        }}
      >
        <iframe
          src={ttydUrl}
          title="UDX710 Web 终端会话"
          style={{
            display: 'block',
            width: '100%',
            flexGrow: 1,
            minHeight: isFullscreen ? 'calc(100dvh - 16px)' : '520px',
            border: 'none',
            backgroundColor: '#000000',
          }}
          allow="clipboard-read; clipboard-write"
        />
      </Box>

      <Typography
        variant="caption"
        sx={{
          mt: 1,
          textAlign: 'right',
          fontFamily: AK_FONTS.tech,
          color: 'text.disabled',
        }}
      >
        SESSION ENDPOINT // {ttydUrl}
      </Typography>
    </Box>
  )
}
