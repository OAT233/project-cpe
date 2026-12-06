/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:21:27
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:04:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/components/CellInfo.tsx
 * @Description: PRTS serving & neighbor cell matrix with one-click cell lock (GPLv3)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState } from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  IconButton,
  Tooltip,
  Button,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material'
import { CellTower, Visibility, VisibilityOff, Lock, LockOpen } from '@mui/icons-material'
import { StatusBadge } from '@/components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS, getRsrpTierInfo } from '@/styles/prtsTokens'
import { getSensitiveStyle, formatSignalValue, convertSignalValue } from '../utils'
import type { CellsResponse, CellLockStatusResponse } from '@/api/types'

interface CellInfoProps {
  loading?: boolean
  cellsInfo: CellsResponse | null
  cellLockStatus: CellLockStatusResponse | null
  lockingCellKey: string | null
  unlockingCells: boolean
  onLockCell: (tech: string, arfcn: string, pci: string) => void
  onUnlockAllCells: () => void
}

export function CellInfo({
  loading = false,
  cellsInfo,
  cellLockStatus,
  lockingCellKey,
  unlockingCells,
  onLockCell,
  onUnlockAllCells,
}: CellInfoProps) {
  const [showInfo, setShowInfo] = useState(false)

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={1.5}>
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <CellTower sx={{ fontSize: 18, color: AK_COLORS.primary }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              基站扇区矩阵
            </Typography>
            {cellsInfo?.cells && (
              <StatusBadge label={`SECTORS: ${cellsInfo.cells.length}`} tone="normal" showDot={false} />
            )}
            {cellLockStatus?.any_locked && <StatusBadge label="已锁定扇区" tone="locked" mono={false} />}
          </Box>

          <Box display="flex" alignItems="center" gap={0.75}>
            {cellLockStatus?.any_locked && (
              <Button
                size="small"
                variant="contained"
                color="warning"
                onClick={onUnlockAllCells}
                disabled={unlockingCells}
                startIcon={unlockingCells ? <CircularProgress size={12} color="inherit" /> : <LockOpen sx={{ fontSize: 14 }} />}
              >
                {unlockingCells ? '解锁中' : '解除全部锁定'}
              </Button>
            )}
            <Tooltip title={showInfo ? '隐藏基站 CID/TAC' : '显示基站 CID/TAC'}>
              <IconButton
                size="small"
                aria-label={showInfo ? '隐藏基站标识' : '显示基站标识'}
                onClick={() => setShowInfo(!showInfo)}
                sx={{ width: 28, height: 28, borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
              >
                {showInfo ? <VisibilityOff sx={{ fontSize: 15 }} /> : <Visibility sx={{ fontSize: 15 }} />}
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {cellsInfo?.serving_cell && (
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1.5,
              mb: 1.5,
              px: 1.25,
              py: 0.75,
              bgcolor: 'var(--bg-panel-deep)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '3px',
            }}
          >
            <StatusBadge
              label={`RAT ${cellsInfo.serving_cell.tech?.toUpperCase() || '—'}`}
              tone="selected"
              showDot={false}
            />
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: AK_FONTS.tech }}>
              CID:{' '}
              <Box component="strong" sx={{ color: 'var(--fg-ink)', ...getSensitiveStyle(showInfo) }}>
                {cellsInfo.serving_cell.cell_id}
              </Box>
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: AK_FONTS.tech }}>
              TAC:{' '}
              <Box component="strong" sx={{ color: 'var(--fg-ink)', ...getSensitiveStyle(showInfo) }}>
                {cellsInfo.serving_cell.tac}
              </Box>
            </Typography>
          </Box>
        )}

        <TableContainer
          role="region"
          aria-label="驻留与邻区信号列表"
          tabIndex={0}
          sx={{
            maxHeight: 310,
            border: '1px solid var(--border-subtle)',
            bgcolor: 'var(--bg-panel-deep)',
          }}
        >
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell component="th" scope="col">频段</TableCell>
                <TableCell component="th" scope="col" align="right">ARFCN</TableCell>
                <TableCell component="th" scope="col" align="right">PCI</TableCell>
                <TableCell component="th" scope="col" align="right">RSRP</TableCell>
                <TableCell component="th" scope="col" align="right">RSRQ</TableCell>
                <TableCell component="th" scope="col" align="right">SINR</TableCell>
                <TableCell component="th" scope="col" align="center">锁定操作</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {cellsInfo?.cells && cellsInfo.cells.length > 0 ? (
                cellsInfo.cells.map((cell, idx) => {
                  const arfcnStr = String(cell.arfcn ?? cell.nrarfcn ?? cell.earfcn ?? '')
                  const pciStr = cell.pci !== undefined ? String(cell.pci) : ''
                  const techStr = cell.tech || (cell.type === 'NR' ? 'nr' : 'lte')
                  const arfcnNum = Number(arfcnStr || 0)
                  const pciNum = Number(pciStr || 0)
                  const isLocked = Boolean(
                    cellLockStatus?.rat_status.some(
                      (s) =>
                        s.enabled &&
                        s.arfcn === arfcnNum &&
                        s.pci === pciNum &&
                        ((techStr.toLowerCase() === 'nr' && s.rat === 16) ||
                          (techStr.toLowerCase() !== 'nr' && s.rat === 12))
                    )
                  )
                  const cellKey = `${techStr}-${arfcnStr}-${pciStr}`
                  const isLocking = lockingCellKey === cellKey
                  const rsrpDbm = convertSignalValue(cell.rsrp ?? cell.ssb_rsrp)
                  const tier = getRsrpTierInfo(rsrpDbm)

                  return (
                    <TableRow
                      key={idx}
                      sx={{
                        bgcolor: isLocked
                          ? 'rgba(254, 120, 0, 0.14)'
                          : cell.is_serving
                            ? 'rgba(0, 152, 220, 0.12)'
                            : 'transparent',
                      }}
                    >
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={0.75}>
                          {isLocked ? (
                            <Lock sx={{ fontSize: 13, color: AK_COLORS.upgradeOrange }} />
                          ) : cell.is_serving ? (
                            <Box
                              aria-label="主服务小区"
                              sx={{ width: 6, height: 6, bgcolor: AK_COLORS.accentGreen, flexShrink: 0 }}
                            />
                          ) : null}
                          <Typography
                            sx={{
                              fontFamily: AK_FONTS.tech,
                              fontSize: '0.82rem',
                              fontWeight: cell.is_serving ? 700 : 500,
                            }}
                          >
                            {cell.band && cell.band !== '0' ? cell.band : '—'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.8rem' }}>
                        {arfcnStr || '—'}
                      </TableCell>
                      <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.8rem' }}>
                        {pciStr || '—'}
                      </TableCell>
                      <TableCell align="right" className="tabular-nums">
                        <Box
                          component="span"
                          sx={{
                            fontFamily: AK_FONTS.tech,
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            color: tier.color,
                          }}
                        >
                          {formatSignalValue(cell.rsrp ?? cell.ssb_rsrp)}
                        </Box>
                      </TableCell>
                      <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.8rem' }}>
                        {formatSignalValue(cell.rsrq ?? cell.ssb_rsrq)}
                      </TableCell>
                      <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.8rem' }}>
                        {formatSignalValue(cell.sinr ?? cell.ssb_sinr)}
                      </TableCell>
                      <TableCell align="center">
                        {arfcnStr && pciStr ? (
                          isLocked ? (
                            <Button
                              size="small"
                              variant="outlined"
                              color="warning"
                              onClick={onUnlockAllCells}
                              disabled={unlockingCells}
                              aria-label={`解锁小区 PCI ${pciStr}`}
                              sx={{ minHeight: 26, py: 0, px: 1, fontSize: '0.72rem' }}
                            >
                              已锁 · 解锁
                            </Button>
                          ) : (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => onLockCell(techStr, arfcnStr, pciStr)}
                              disabled={Boolean(lockingCellKey)}
                              aria-label={`锁定小区 ARFCN ${arfcnStr} PCI ${pciStr}`}
                              startIcon={
                                isLocking ? (
                                  <CircularProgress size={11} color="inherit" />
                                ) : (
                                  <Lock sx={{ fontSize: 12 }} />
                                )
                              }
                              sx={{ minHeight: 26, py: 0, px: 1, fontSize: '0.72rem' }}
                            >
                              锁定
                            </Button>
                          )
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                    <Typography variant="caption" color="text.secondary">
                      {loading ? '正在扫描扇区遥测数据...' : '当前未回报小区列表'}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  )
}
