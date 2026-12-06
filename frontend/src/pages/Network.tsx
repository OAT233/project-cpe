/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-11 17:44:29
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:18:00
 * @FilePath: /udx710-backend/frontend/src/pages/Network.tsx
 * @Description: PRTS RF Matrix page (Modified 2026-12-06: scrollable mobile tabs with affordance, one-click band/cell lock, privacy mask, translated statuses)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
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
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  LinearProgress,
  Alert,
  Button,
  Snackbar,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  FormControlLabel,
  Checkbox,
  Switch,
  Stack,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Tooltip,
} from '@mui/material'
import {
  CellTower,
  Business,
  Search,
  Refresh,
  ExpandMore,
  MyLocation,
  ContentCopy,
  Lock,
  LockOpen,
  Router,
  Tune,
  SimCard,
  NetworkCheck,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material'
import Grid from '@mui/material/Grid'
import { api, type RadioMode, type BandLockStatus, type BandLockRequest } from '../api'
import { useRefreshInterval } from '../contexts/RefreshContext'
import ErrorSnackbar from '../components/ErrorSnackbar'
import { PageHeader } from '../components/tactical/PageHeader'
import { StatusBadge } from '../components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS, formatOperatorStatus, getRsrpTierInfo } from '../styles/prtsTokens'
import type {
  CellsResponse,
  OperatorListResponse,
  CellLocationResponse,
  CellLockStatusResponse,
  NetworkInterfaceInfo,
  IpAddress,
  ApnContext,
} from '../api/types'

const LTE_FDD_BANDS = [1, 3, 5, 8]
const LTE_TDD_BANDS = [39, 41]
const NR_FDD_BANDS = [1, 3, 28]
const NR_TDD_BANDS = [41, 77, 78, 79]

const NETWORK_TABS = [
  { id: 'cells', label: '扇区与频段锁定', icon: CellTower },
  { id: 'apn', label: 'APN 接入点', icon: SimCard },
  { id: 'interfaces', label: '网络接口', icon: Router },
  { id: 'operators', label: '运营商管理', icon: Business },
]

export default function NetworkPage() {
  const { refreshInterval, refreshKey } = useRefreshInterval()
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [tabValue, setTabValue] = useState(0)
  const [showCellIds, setShowCellIds] = useState(false)

  const [cellsInfo, setCellsInfo] = useState<CellsResponse | null>(null)
  const [operators, setOperators] = useState<OperatorListResponse | null>(null)
  const [cellLocation, setCellLocation] = useState<CellLocationResponse | null>(null)
  const [scanning, setScanning] = useState(false)
  const [registering, setRegistering] = useState(false)

  const [lockingCell, setLockingCell] = useState<string | null>(null)
  const [unlocking, setUnlocking] = useState(false)
  const [cellLockStatus, setCellLockStatus] = useState<CellLockStatusResponse | null>(null)

  const [interfaces, setInterfaces] = useState<NetworkInterfaceInfo[]>([])
  const [showDownInterfaces, setShowDownInterfaces] = useState(false)
  const [showIpAddresses, setShowIpAddresses] = useState(false)

  const [currentRadioMode, setCurrentRadioMode] = useState<RadioMode>('auto')
  const [lockMode, setLockMode] = useState<'unlocked' | 'custom'>('unlocked')
  const [lteFddBands, setLteFddBands] = useState<number[]>([])
  const [lteTddBands, setLteTddBands] = useState<number[]>([])
  const [nrFddBands, setNrFddBands] = useState<number[]>([])
  const [nrTddBands, setNrTddBands] = useState<number[]>([])
  const [_bandLockStatus, setBandLockStatus] = useState<BandLockStatus | null>(null)
  const [modeLoading, setModeLoading] = useState(false)
  const [bandLoading, setBandLoading] = useState(false)

  const [apnContexts, setApnContexts] = useState<ApnContext[]>([])
  const [selectedContext, setSelectedContext] = useState<string>('')
  const [apnForm, setApnForm] = useState({
    apn: '',
    protocol: 'dual',
    username: '',
    password: '',
    auth_method: 'chap',
  })
  const [apnSaving, setApnSaving] = useState(false)
  const apnInitializedRef = useRef(false)
  const [bandConfigRefreshing, setBandConfigRefreshing] = useState(false)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const loadBandLockConfig = useCallback(async () => {
    try {
      setBandConfigRefreshing(true)
      const [radioModeRes, bandLockRes] = await Promise.all([
        api.getRadioMode(),
        api.getBandLockStatus(),
      ])

      if (radioModeRes.data) {
        const mode = radioModeRes.data.mode
        if (mode === 'auto' || mode === 'lte' || mode === 'nr') {
          setCurrentRadioMode(mode)
        }
      }

      if (bandLockRes.data) {
        setBandLockStatus(bandLockRes.data)
        const isLocked = bandLockRes.data.locked
        const hasAnyBands =
          bandLockRes.data.lte_fdd_bands.length > 0 ||
          bandLockRes.data.lte_tdd_bands.length > 0 ||
          bandLockRes.data.nr_fdd_bands.length > 0 ||
          bandLockRes.data.nr_tdd_bands.length > 0

        if (!isLocked || !hasAnyBands) {
          setLockMode('unlocked')
          setLteFddBands([])
          setLteTddBands([])
          setNrFddBands([])
          setNrTddBands([])
        } else {
          setLockMode('custom')
          setLteFddBands(bandLockRes.data.lte_fdd_bands)
          setLteTddBands(bandLockRes.data.lte_tdd_bands)
          setNrFddBands(bandLockRes.data.nr_fdd_bands)
          setNrTddBands(bandLockRes.data.nr_tdd_bands)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBandConfigRefreshing(false)
    }
  }, [])

  const loadData = useCallback(async () => {
    setError(null)
    try {
      const [cellsRes, operatorsRes, cellLocRes, cellLockRes, interfacesRes, apnRes] =
        await Promise.all([
          api.getCellsInfo(),
          api.getOperators(),
          api.getCellLocationInfo(),
          api.getCellLockStatus(),
          api.getNetworkInterfaces(),
          api.getApnList(),
        ])

      if (cellsRes.data) setCellsInfo(cellsRes.data)
      if (operatorsRes.data) setOperators(operatorsRes.data)
      if (cellLocRes.data) setCellLocation(cellLocRes.data)
      if (cellLockRes.data) setCellLockStatus(cellLockRes.data)
      if (interfacesRes.data) setInterfaces(interfacesRes.data.interfaces)

      if (apnRes.data?.contexts) {
        setApnContexts(apnRes.data.contexts)
        if (!apnInitializedRef.current) {
          const activeContext = apnRes.data.contexts.find((c) => c.apn) || apnRes.data.contexts[0]
          if (activeContext) {
            setSelectedContext(activeContext.path)
            setApnForm({
              apn: activeContext.apn,
              protocol: activeContext.protocol,
              username: activeContext.username,
              password: activeContext.password,
              auth_method: activeContext.auth_method,
            })
          }
          apnInitializedRef.current = true
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setInitialLoading(false)
    }
  }, [])

  const loadAllData = useCallback(async () => {
    await Promise.all([loadData(), loadBandLockConfig()])
  }, [loadBandLockConfig, loadData])

  useEffect(() => {
    void loadAllData()
    if (refreshInterval > 0) {
      const interval = setInterval(() => {
        void loadData()
      }, refreshInterval)
      return () => clearInterval(interval)
    }
    return undefined
  }, [loadAllData, loadData, refreshInterval, refreshKey])

  const selectTab = (idx: number) => {
    setTabValue(idx)
    const btn = tabRefs.current[idx]
    if (btn) {
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }

  const scanOperators = async () => {
    setScanning(true)
    setError(null)
    try {
      const response = await api.scanOperators()
      if (response.status === 'ok' && response.data) {
        setOperators(response.data)
        setSuccess(`搜网完成，发现 ${response.data.operators.length} 个可用运营商`)
      } else {
        setError(response.message || '搜网失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setScanning(false)
    }
  }

  const registerManual = async (mccmnc: string) => {
    setRegistering(true)
    setError(null)
    try {
      const response = await api.registerOperatorManual(mccmnc)
      if (response.status === 'ok') {
        setSuccess(`正在请求驻留至 PLMN ${mccmnc}...`)
        setTimeout(() => void loadData(), 3000)
      } else {
        setError(response.message || '手动注册失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setRegistering(false)
    }
  }

  const registerAuto = async () => {
    setRegistering(true)
    setError(null)
    try {
      const response = await api.registerOperatorAuto()
      if (response.status === 'ok') {
        setSuccess('已恢复自动选网注册模式...')
        setTimeout(() => void loadData(), 3000)
      } else {
        setError(response.message || '自动注册失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setRegistering(false)
    }
  }

  const getAllLocationCells = () => {
    if (!cellLocation?.available) return []
    const cells: typeof cellLocation.neighbor_cells = []
    if (cellLocation.cell_info) {
      cells.push(cellLocation.cell_info)
    }
    cells.push(...cellLocation.neighbor_cells)
    return cells
  }

  const handleCopyCellLocation = () => {
    const cells = getAllLocationCells()
    if (!cells.length) return
    void navigator.clipboard.writeText(JSON.stringify(cells[0], null, 2))
    setSuccess('已复制基站定位 JSON 到剪贴板')
  }

  const handleLockCell = async (tech: string, arfcn: string, pci: string) => {
    const cellKey = `${tech}-${arfcn}-${pci}`
    setLockingCell(cellKey)
    setError(null)
    try {
      const rat = tech.toLowerCase() === 'nr' ? 16 : 12
      const arfcnNum = parseInt(arfcn, 10)
      const pciNum = parseInt(pci, 10)
      if (Number.isNaN(arfcnNum) || Number.isNaN(pciNum)) {
        setError('无效的频点或 PCI 参数')
        return
      }
      const result = await api.setCellLock({
        rat,
        enable: true,
        arfcn: arfcnNum,
        pci: pciNum,
      })
      if (result.status === 'ok') {
        setSuccess(`已锁定至 ${tech.toUpperCase()} 扇区 (ARFCN=${arfcn}, PCI=${pci})`)
        setTimeout(() => void loadData(), 2000)
      } else {
        setError(result.message || '锁定扇区失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLockingCell(null)
    }
  }

  const handleQuickLockBand = async (bandRaw: string) => {
    const clean = bandRaw.trim().toLowerCase()
    const numMatch = clean.match(/(\d+)/)
    if (!numMatch) return
    const bandNum = parseInt(numMatch[1], 10)
    const isNr = clean.startsWith('n')

    const req: BandLockRequest = {
      lte_fdd_bands: !isNr && LTE_FDD_BANDS.includes(bandNum) ? [bandNum] : [],
      lte_tdd_bands: !isNr && LTE_TDD_BANDS.includes(bandNum) ? [bandNum] : [],
      nr_fdd_bands: isNr && NR_FDD_BANDS.includes(bandNum) ? [bandNum] : [],
      nr_tdd_bands: isNr && NR_TDD_BANDS.includes(bandNum) ? [bandNum] : [],
    }

    if (
      req.lte_fdd_bands.length === 0 &&
      req.lte_tdd_bands.length === 0 &&
      req.nr_fdd_bands.length === 0 &&
      req.nr_tdd_bands.length === 0
    ) {
      setError(`频段 ${bandRaw} 不在当前模块可独立锁定的频段掩码表内`)
      return
    }

    setBandLoading(true)
    setError(null)
    try {
      const res = await api.setBandLock(req)
      setSuccess(res.message || `已单独锁定频段 ${bandRaw.toUpperCase()}`)
      setTimeout(() => void loadBandLockConfig(), 1000)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBandLoading(false)
    }
  }

  const handleUnlockAllCells = async () => {
    setUnlocking(true)
    setError(null)
    try {
      const result = await api.unlockAllCells()
      if (result.status === 'ok') {
        setSuccess('已解除全部小区锁定')
        setTimeout(() => void loadData(), 2000)
      } else {
        setError(result.message || '解锁失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setUnlocking(false)
    }
  }

  const handleRadioModeChange = async (mode: RadioMode) => {
    setModeLoading(true)
    setError(null)
    try {
      const response = await api.setRadioMode(mode)
      setSuccess(response.message || '射频制式偏好已更新')
      setCurrentRadioMode(mode)
      setTimeout(() => void loadBandLockConfig(), 2500)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setModeLoading(false)
    }
  }

  const handleApplyBandLock = async () => {
    setBandLoading(true)
    setError(null)
    const request: BandLockRequest =
      lockMode === 'unlocked'
        ? { lte_fdd_bands: [], lte_tdd_bands: [], nr_fdd_bands: [], nr_tdd_bands: [] }
        : {
            lte_fdd_bands: lteFddBands,
            lte_tdd_bands: lteTddBands,
            nr_fdd_bands: nrFddBands,
            nr_tdd_bands: nrTddBands,
          }
    try {
      const response = await api.setBandLock(request)
      setSuccess(response.message || '频段掩码配置已下发')
      setTimeout(() => void loadBandLockConfig(), 1000)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBandLoading(false)
    }
  }

  const handleUnlockAllBands = async () => {
    setBandLoading(true)
    setError(null)
    try {
      const response = await api.setBandLock({
        lte_fdd_bands: [],
        lte_tdd_bands: [],
        nr_fdd_bands: [],
        nr_tdd_bands: [],
      })
      setSuccess(response.message || '已放开全频段驻留许可')
      setLteFddBands([])
      setLteTddBands([])
      setNrFddBands([])
      setNrTddBands([])
      setLockMode('unlocked')
      setTimeout(() => void loadBandLockConfig(), 1000)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBandLoading(false)
    }
  }

  const toggleBand = (band: number, setter: React.Dispatch<React.SetStateAction<number[]>>) => {
    setter((prev) => (prev.includes(band) ? prev.filter((b) => b !== band) : [...prev, band]))
  }

  const handleContextChange = (path: string) => {
    setSelectedContext(path)
    const context = apnContexts.find((c) => c.path === path)
    if (context) {
      setApnForm({
        apn: context.apn,
        protocol: context.protocol,
        username: context.username,
        password: context.password,
        auth_method: context.auth_method,
      })
    }
  }

  const saveApn = async () => {
    if (!selectedContext) {
      setError('请先选择 APN 上下文槽位')
      return
    }
    try {
      setError(null)
      setSuccess(null)
      setApnSaving(true)
      await api.setApn({
        context_path: selectedContext,
        apn: apnForm.apn || undefined,
        protocol: apnForm.protocol || undefined,
        username: apnForm.username || undefined,
        password: apnForm.password || undefined,
        auth_method: apnForm.auth_method || undefined,
      })
      setSuccess('APN 上下文参数已保存')
      setTimeout(() => void loadData(), 1000)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setApnSaving(false)
    }
  }

  const getProtocolName = (protocol: string) => {
    if (protocol === 'ip') return 'IPv4'
    if (protocol === 'ipv6') return 'IPv6'
    if (protocol === 'dual') return 'IPv4v6 双栈'
    return protocol
  }

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`
  }

  const getScopeLabel = (scope: string) => {
    switch (scope.toLowerCase()) {
      case 'public':
        return '公网地址'
      case 'private':
        return '内网地址'
      case 'loopback':
        return '本地回环'
      case 'link-local':
        return '链路本地'
      default:
        return scope
    }
  }

  const getSensitiveStyle = (show: boolean) => ({
    filter: show ? 'none' : 'blur(5px)',
    transition: 'filter 0.2s ease',
    userSelect: show ? ('auto' as const) : ('none' as const),
  })

  const convertSignalValue = (value: string | number | undefined): number | null => {
    if (value === undefined || value === null) return null
    const numValue = typeof value === 'string' ? parseFloat(value) : value
    if (Number.isNaN(numValue)) return null
    return numValue / 100
  }

  const formatSignalValue = (value: string | number | undefined): string => {
    const converted = convertSignalValue(value)
    if (converted === null) return '—'
    return converted.toFixed(1)
  }

  const filteredInterfaces = showDownInterfaces
    ? interfaces
    : interfaces.filter((iface) => iface.status.toLowerCase() !== 'down')

  return (
    <Box>
      <ErrorSnackbar error={error} onClose={() => setError(null)} />
      <Snackbar open={Boolean(success)} autoHideDuration={3000} onClose={() => setSuccess(null)} anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert severity="success" variant="filled" onClose={() => setSuccess(null)}>{success}</Alert>
      </Snackbar>

      <PageHeader
        sectorCode="03 // RF MATRIX"
        title="网络状态"
        subtitle="驻留基站扇区锁定、频段掩码、APN 上下文与网络接口遥测"
        actions={
          <Button
            size="small"
            variant="outlined"
            startIcon={<Refresh fontSize="small" />}
            onClick={() => void loadAllData()}
            disabled={initialLoading}
          >
            同步射频矩阵
          </Button>
        }
      />

      {initialLoading && (
        <Box sx={{ mb: 2 }}>
          <LinearProgress />
        </Box>
      )}

      {/* Responsive PRTS Tab Strip with Mobile Scroll Affordance */}
      <Box
        sx={{
          position: 'relative',
          mb: 2.5,
          bgcolor: 'var(--bg-panel-deep)',
          border: '1px solid var(--border-subtle)',
          borderBottom: '2px solid var(--border-hairline)',
          '&::after': {
            content: '""',
            display: { xs: 'block', md: 'none' },
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: 28,
            pointerEvents: 'none',
            background: 'linear-gradient(to right, transparent, var(--bg-panel-deep))',
          },
        }}
      >
        <Box
          role="tablist"
          aria-label="网络管理分页"
          className="ak-tab-scroller"
          sx={{ display: 'flex', width: '100%' }}
        >
          {NETWORK_TABS.map((tab, idx) => {
            const IconComp = tab.icon
            const selected = tabValue === idx
            return (
              <Box
                key={tab.id}
                ref={(el: HTMLButtonElement | null) => {
                  tabRefs.current[idx] = el
                }}
                component="button"
                type="button"
                role="tab"
                id={`net-tab-${idx}`}
                aria-selected={selected}
                onClick={() => selectTab(idx)}
                sx={{
                  position: 'relative',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 1,
                  minHeight: 46,
                  px: { xs: 1.75, sm: 2.5 },
                  py: 1,
                  border: 'none',
                  borderRight: '1px solid var(--border-subtle)',
                  bgcolor: selected ? 'var(--bg-panel)' : 'transparent',
                  color: selected ? 'var(--fg-ink)' : 'text.disabled',
                  fontFamily: AK_FONTS.cjk,
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  scrollSnapAlign: 'start',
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
                <IconComp sx={{ fontSize: 17, color: selected ? AK_COLORS.primary : 'inherit' }} />
                <span>{tab.label}</span>
              </Box>
            )
          })}
        </Box>
      </Box>

      {/* Tab 0: Cells & Band Lock */}
      <Box role="tabpanel" aria-labelledby="net-tab-0" hidden={tabValue !== 0}>
        {tabValue === 0 && (
          <Stack spacing={2.5}>
            {cellLockStatus?.any_locked && (
              <Alert
                severity="warning"
                icon={<Lock fontSize="small" />}
                action={
                  <Button
                    color="warning"
                    variant="contained"
                    size="small"
                    startIcon={unlocking ? <CircularProgress size={12} color="inherit" /> : <LockOpen fontSize="small" />}
                    onClick={() => void handleUnlockAllCells()}
                    disabled={unlocking}
                  >
                    解除小区锁
                  </Button>
                }
              >
                当前生效的小区锁定：
                {cellLockStatus.rat_status
                  .filter((s) => s.enabled)
                  .map((s) => ` ${s.rat_name} (ARFCN=${s.arfcn}, PCI=${s.pci})`)
                  .join(' · ')}
              </Alert>
            )}

            {/* Sector Table */}
            <Card>
              <CardHeader
                avatar={<CellTower sx={{ color: AK_COLORS.primary }} />}
                title="驻留与邻近基站扇区"
                action={
                  <Stack direction="row" spacing={1} alignItems="center">
                    {cellsInfo?.cells && (
                      <StatusBadge label={`SECTORS: ${cellsInfo.cells.length}`} tone="normal" showDot={false} />
                    )}
                    <Tooltip title={showCellIds ? '隐藏 CID / TAC' : '显示 CID / TAC'}>
                      <IconButton
                        size="small"
                        aria-label={showCellIds ? '隐藏基站 CID 与 TAC' : '显示基站 CID 与 TAC'}
                        onClick={() => setShowCellIds(!showCellIds)}
                        sx={{ borderRadius: '3px', border: '1px solid var(--border-subtle)' }}
                      >
                        {showCellIds ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                    <Button
                      variant="outlined"
                      color="warning"
                      size="small"
                      startIcon={unlocking ? <CircularProgress size={14} /> : <LockOpen fontSize="small" />}
                      onClick={() => void handleUnlockAllCells()}
                      disabled={unlocking}
                    >
                      {unlocking ? '解锁中...' : '解除小区锁'}
                    </Button>
                  </Stack>
                }
              />
              <CardContent>
                {cellsInfo?.serving_cell && (
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 1.5,
                      mb: 1.5,
                      px: 1.5,
                      py: 1,
                      bgcolor: 'var(--bg-panel-deep)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <StatusBadge label={`RAT ${cellsInfo.serving_cell.tech?.toUpperCase() || '—'}`} tone="selected" showDot={false} />
                    <Typography variant="caption" sx={{ fontFamily: AK_FONTS.tech }}>
                      CID:{' '}
                      <Box component="strong" sx={getSensitiveStyle(showCellIds)}>
                        {cellsInfo.serving_cell.cell_id}
                      </Box>
                    </Typography>
                    <Typography variant="caption" sx={{ fontFamily: AK_FONTS.tech }}>
                      TAC:{' '}
                      <Box component="strong" sx={getSensitiveStyle(showCellIds)}>
                        {cellsInfo.serving_cell.tac}
                      </Box>
                    </Typography>
                  </Box>
                )}

                <TableContainer
                  role="region"
                  aria-label="小区与锁频操作表"
                  tabIndex={0}
                  sx={{ maxHeight: 380, border: '1px solid var(--border-subtle)', bgcolor: 'var(--bg-panel-deep)' }}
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
                        <TableCell component="th" scope="col" align="center">战术锁定</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {cellsInfo?.cells && cellsInfo.cells.length > 0 ? (
                        cellsInfo.cells.map((cell, idx) => {
                          const arfcn = String(cell.arfcn ?? cell.earfcn ?? cell.nrarfcn ?? '')
                          const pci = cell.pci !== undefined ? String(cell.pci) : ''
                          const tech = cell.tech || (cell.type === 'NR' ? 'nr' : 'lte')
                          const cellArfcn = Number(arfcn || 0)
                          const cellPci = Number(pci || 0)
                          const isLocked = Boolean(
                            cellLockStatus?.rat_status.some(
                              (s) =>
                                s.enabled &&
                                s.arfcn === cellArfcn &&
                                s.pci === cellPci &&
                                ((tech.toLowerCase() === 'nr' && s.rat === 16) ||
                                  (tech.toLowerCase() !== 'nr' && s.rat === 12))
                            )
                          )
                          const cellKey = `${tech}-${arfcn}-${pci}`
                          const isLocking = lockingCell === cellKey
                          const rsrpDbm = convertSignalValue(cell.rsrp ?? cell.ssb_rsrp)
                          const tier = getRsrpTierInfo(rsrpDbm)
                          const bandStr = cell.band && cell.band !== '0' ? String(cell.band) : ''

                          return (
                            <TableRow
                              key={idx}
                              sx={{
                                bgcolor: isLocked
                                  ? 'rgba(254, 120, 0, 0.15)'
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
                                    <Box sx={{ width: 6, height: 6, bgcolor: AK_COLORS.accentGreen, flexShrink: 0 }} />
                                  ) : null}
                                  <Typography sx={{ fontFamily: AK_FONTS.tech, fontWeight: cell.is_serving ? 700 : 500 }}>
                                    {bandStr || '—'}
                                  </Typography>
                                </Box>
                              </TableCell>
                              <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech }}>
                                {arfcn || '—'}
                              </TableCell>
                              <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech }}>
                                {pci || '—'}
                              </TableCell>
                              <TableCell align="right" className="tabular-nums">
                                <Typography component="span" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, color: tier.color }}>
                                  {formatSignalValue(cell.rsrp ?? cell.ssb_rsrp)}
                                </Typography>
                              </TableCell>
                              <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech }}>
                                {formatSignalValue(cell.rsrq ?? cell.ssb_rsrq)}
                              </TableCell>
                              <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech }}>
                                {formatSignalValue(cell.sinr ?? cell.ssb_sinr)}
                              </TableCell>
                              <TableCell align="center">
                                <Stack direction="row" spacing={0.5} justifyContent="center">
                                  {arfcn && pci ? (
                                    <Button
                                      size="small"
                                      variant={isLocked ? 'contained' : 'outlined'}
                                      color={isLocked ? 'warning' : 'primary'}
                                      onClick={() =>
                                        isLocked
                                          ? void handleUnlockAllCells()
                                          : void handleLockCell(tech, arfcn, pci)
                                      }
                                      disabled={isLocking || Boolean(lockingCell) || unlocking}
                                      sx={{ minHeight: 26, py: 0, px: 1, fontSize: '0.72rem' }}
                                    >
                                      {isLocking ? '锁定中' : isLocked ? '解锁扇区' : '锁小区'}
                                    </Button>
                                  ) : (
                                    '—'
                                  )}
                                  {bandStr && (
                                    <Button
                                      size="small"
                                      variant="outlined"
                                      onClick={() => void handleQuickLockBand(bandStr)}
                                      disabled={bandLoading}
                                      sx={{ minHeight: 26, py: 0, px: 1, fontSize: '0.72rem' }}
                                    >
                                      锁 {bandStr}
                                    </Button>
                                  )}
                                </Stack>
                              </TableCell>
                            </TableRow>
                          )
                        })
                      ) : (
                        <TableRow>
                          <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                            <Typography variant="caption" color="text.secondary">暂无小区回报数据</Typography>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>

            {/* Radio Mode & Band Mask Matrix */}
            <Card>
              <CardHeader
                avatar={<Tune sx={{ color: AK_COLORS.primary }} />}
                title="射频制式与频段掩码"
                action={
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={bandConfigRefreshing ? <CircularProgress size={14} /> : <Refresh fontSize="small" />}
                    onClick={() => void loadBandLockConfig()}
                    disabled={bandConfigRefreshing}
                  >
                    读取当前掩码
                  </Button>
                }
              />
              <CardContent>
                {/* Radio Mode Toggle Family */}
                <Box mb={2.5}>
                  <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                    射频制式偏好 (RAT PREFERENCE)
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                    {(
                      [
                        { mode: 'auto', label: '5G / 4G 自动协同' },
                        { mode: 'nr', label: '仅 5G NR (SA)' },
                        { mode: 'lte', label: '仅 4G LTE' },
                      ] as const
                    ).map((item) => {
                      const active = currentRadioMode === item.mode
                      return (
                        <Button
                          key={item.mode}
                          size="small"
                          variant={active ? 'contained' : 'outlined'}
                          onClick={() => void handleRadioModeChange(item.mode)}
                          disabled={modeLoading}
                        >
                          {item.label}
                        </Button>
                      )
                    })}
                    {modeLoading && <CircularProgress size={16} />}
                  </Stack>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Band Lock Mode */}
                <Box mb={2}>
                  <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                    频段掩码策略 (BAND MASK)
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Button
                      size="small"
                      variant={lockMode === 'unlocked' ? 'contained' : 'outlined'}
                      onClick={() => setLockMode('unlocked')}
                      disabled={bandLoading}
                      startIcon={<LockOpen fontSize="small" />}
                    >
                      全频段开放
                    </Button>
                    <Button
                      size="small"
                      variant={lockMode === 'custom' ? 'contained' : 'outlined'}
                      color={lockMode === 'custom' ? 'warning' : 'primary'}
                      onClick={() => setLockMode('custom')}
                      disabled={bandLoading}
                      startIcon={<Lock fontSize="small" />}
                    >
                      自定义频段掩码
                    </Button>
                  </Stack>
                </Box>

                {lockMode === 'custom' ? (
                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid size={{ xs: 6, sm: 3 }}>
                      <Paper variant="outlined" sx={{ p: 1.5, height: '100%' }}>
                        <Typography variant="caption" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700 }} display="block" mb={1}>
                          LTE FDD
                        </Typography>
                        {LTE_FDD_BANDS.map((band) => (
                          <FormControlLabel
                            key={`lte-fdd-${band}`}
                            control={
                              <Checkbox
                                checked={lteFddBands.includes(band)}
                                onChange={() => toggleBand(band, setLteFddBands)}
                                size="small"
                              />
                            }
                            label={<Typography sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.82rem' }}>B{band}</Typography>}
                          />
                        ))}
                      </Paper>
                    </Grid>
                    <Grid size={{ xs: 6, sm: 3 }}>
                      <Paper variant="outlined" sx={{ p: 1.5, height: '100%' }}>
                        <Typography variant="caption" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700 }} display="block" mb={1}>
                          LTE TDD
                        </Typography>
                        {LTE_TDD_BANDS.map((band) => (
                          <FormControlLabel
                            key={`lte-tdd-${band}`}
                            control={
                              <Checkbox
                                checked={lteTddBands.includes(band)}
                                onChange={() => toggleBand(band, setLteTddBands)}
                                size="small"
                              />
                            }
                            label={<Typography sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.82rem' }}>B{band}</Typography>}
                          />
                        ))}
                      </Paper>
                    </Grid>
                    <Grid size={{ xs: 6, sm: 3 }}>
                      <Paper variant="outlined" sx={{ p: 1.5, height: '100%' }}>
                        <Typography variant="caption" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700 }} display="block" mb={1}>
                          5G NR FDD
                        </Typography>
                        {NR_FDD_BANDS.map((band) => (
                          <FormControlLabel
                            key={`nr-fdd-${band}`}
                            control={
                              <Checkbox
                                checked={nrFddBands.includes(band)}
                                onChange={() => toggleBand(band, setNrFddBands)}
                                size="small"
                              />
                            }
                            label={<Typography sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.82rem' }}>n{band}</Typography>}
                          />
                        ))}
                      </Paper>
                    </Grid>
                    <Grid size={{ xs: 6, sm: 3 }}>
                      <Paper variant="outlined" sx={{ p: 1.5, height: '100%' }}>
                        <Typography variant="caption" sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700 }} display="block" mb={1}>
                          5G NR TDD
                        </Typography>
                        {NR_TDD_BANDS.map((band) => (
                          <FormControlLabel
                            key={`nr-tdd-${band}`}
                            control={
                              <Checkbox
                                checked={nrTddBands.includes(band)}
                                onChange={() => toggleBand(band, setNrTddBands)}
                                size="small"
                              />
                            }
                            label={<Typography sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.82rem' }}>n{band}</Typography>}
                          />
                        ))}
                      </Paper>
                    </Grid>
                  </Grid>
                ) : (
                  <Alert severity="info" sx={{ mb: 2 }}>
                    当前允许基带在支持的全部频段（B1/B3/B5/B8/B39/B41 及 n1/n3/n28/n41/n77/n78/n79）间自动优选。
                  </Alert>
                )}

                <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                  <Button
                    variant="contained"
                    color="warning"
                    onClick={() => void handleApplyBandLock()}
                    disabled={bandLoading}
                    startIcon={bandLoading ? <CircularProgress size={14} color="inherit" /> : <Lock fontSize="small" />}
                  >
                    应用频段设置
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => void handleUnlockAllBands()}
                    disabled={bandLoading}
                    startIcon={<LockOpen fontSize="small" />}
                  >
                    恢复全频段默认
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            {/* Cell Geolocation Parameters */}
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box display="flex" alignItems="center" gap={1}>
                  <MyLocation sx={{ color: AK_COLORS.primary }} />
                  <Typography fontWeight={700}>基站定位参考参数</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                {(() => {
                  const cells = getAllLocationCells()
                  return cells.length > 0 ? (
                    <>
                      <TableContainer sx={{ border: '1px solid var(--border-subtle)', mb: 1.5 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell component="th" scope="col">MCC</TableCell>
                              <TableCell component="th" scope="col">MNC</TableCell>
                              <TableCell component="th" scope="col">LAC / TAC</TableCell>
                              <TableCell component="th" scope="col">CID</TableCell>
                              <TableCell component="th" scope="col">信号强度</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {cells.map((cell, idx) => (
                              <TableRow key={idx}>
                                <TableCell sx={{ fontFamily: AK_FONTS.tech }}>{cell.mcc}</TableCell>
                                <TableCell sx={{ fontFamily: AK_FONTS.tech }}>{cell.mnc}</TableCell>
                                <TableCell sx={{ fontFamily: AK_FONTS.tech, ...getSensitiveStyle(showCellIds) }}>{cell.lac}</TableCell>
                                <TableCell sx={{ fontFamily: AK_FONTS.tech, ...getSensitiveStyle(showCellIds) }}>{cell.cid}</TableCell>
                                <TableCell sx={{ fontFamily: AK_FONTS.tech }}>{cell.signal_strength} dBm</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<ContentCopy fontSize="small" />}
                        onClick={handleCopyCellLocation}
                      >
                        复制定位 JSON
                      </Button>
                    </>
                  ) : (
                    <Alert severity="info">当前基带未上报扩展定位字典，可参考上方扇区表的 CID / TAC。</Alert>
                  )
                })()}
              </AccordionDetails>
            </Accordion>
          </Stack>
        )}
      </Box>

      {/* Tab 1: APN Config */}
      <Box role="tabpanel" aria-labelledby="net-tab-1" hidden={tabValue !== 1}>
        {tabValue === 1 && (
          <Grid container spacing={2.5} alignItems="stretch">
            <Grid size={{ xs: 12, md: 8 }}>
              <Card sx={{ height: '100%' }}>
                <CardHeader
                  avatar={<SimCard sx={{ color: AK_COLORS.primary }} />}
                  title="PDP 接入点上下文 (APN)"
                />
                <CardContent>
                  {apnContexts.length === 0 ? (
                    <Alert severity="warning">未读取到可用的 APN 上下文槽位。</Alert>
                  ) : (
                    <Stack spacing={2.25}>
                      <FormControl fullWidth size="small">
                        <InputLabel>选择上下文槽位</InputLabel>
                        <Select
                          value={selectedContext}
                          label="选择上下文槽位"
                          onChange={(e) => handleContextChange(e.target.value)}
                        >
                          {apnContexts.map((ctx) => (
                            <MenuItem key={ctx.path} value={ctx.path}>
                              <Box display="flex" alignItems="center" gap={1}>
                                <span>{ctx.name} ({ctx.path.split('/').pop()})</span>
                                {ctx.active && <StatusBadge label="已激活" tone="on" mono={false} />}
                                {ctx.apn && <StatusBadge label={ctx.apn} tone="selected" showDot={false} />}
                              </Box>
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <TextField
                        size="small"
                        label="APN 接入点名称"
                        value={apnForm.apn}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setApnForm({ ...apnForm, apn: e.target.value })}
                        fullWidth
                        placeholder="例如 ctnet / cmnet / 3gnet / cbnet"
                      />

                      <FormControl fullWidth size="small">
                        <InputLabel>承载协议栈</InputLabel>
                        <Select
                          value={apnForm.protocol}
                          label="承载协议栈"
                          onChange={(e) => setApnForm({ ...apnForm, protocol: e.target.value })}
                        >
                          <MenuItem value="ip">仅 IPv4</MenuItem>
                          <MenuItem value="ipv6">仅 IPv6</MenuItem>
                          <MenuItem value="dual">IPv4v6 双栈（推荐）</MenuItem>
                        </Select>
                      </FormControl>

                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            size="small"
                            label="鉴权用户名（可选）"
                            value={apnForm.username}
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              setApnForm({ ...apnForm, username: e.target.value })
                            }
                            fullWidth
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            size="small"
                            label="鉴权密码（可选）"
                            type="password"
                            value={apnForm.password}
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              setApnForm({ ...apnForm, password: e.target.value })
                            }
                            fullWidth
                          />
                        </Grid>
                      </Grid>

                      <FormControl fullWidth size="small">
                        <InputLabel>鉴权方式</InputLabel>
                        <Select
                          value={apnForm.auth_method}
                          label="鉴权方式"
                          onChange={(e) => setApnForm({ ...apnForm, auth_method: e.target.value })}
                        >
                          <MenuItem value="none">无鉴权</MenuItem>
                          <MenuItem value="pap">PAP</MenuItem>
                          <MenuItem value="chap">CHAP（推荐）</MenuItem>
                        </Select>
                      </FormControl>

                      <Box>
                        <Button
                          variant="contained"
                          color="warning"
                          onClick={() => void saveApn()}
                          disabled={apnSaving || !selectedContext || !apnForm.apn}
                        >
                          {apnSaving ? '保存中...' : '保存 APN 配置'}
                        </Button>
                      </Box>
                    </Stack>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Stack spacing={2.5} sx={{ height: '100%' }}>
                {selectedContext && (
                  <Card>
                    <CardHeader title="当前槽位状态" />
                    <CardContent>
                      <Stack spacing={1} alignItems="flex-start">
                        <StatusBadge
                          label={
                            apnContexts.find((c) => c.path === selectedContext)?.active
                              ? 'PDP 已激活'
                              : 'PDP 未激活'
                          }
                          tone={apnContexts.find((c) => c.path === selectedContext)?.active ? 'on' : 'off'}
                          mono={false}
                        />
                        <StatusBadge
                          label={`协议: ${getProtocolName(apnContexts.find((c) => c.path === selectedContext)?.protocol || 'ip')}`}
                          tone="normal"
                          mono={false}
                          showDot={false}
                        />
                        {apnContexts.find((c) => c.path === selectedContext)?.apn && (
                          <StatusBadge
                            label={`APN: ${apnContexts.find((c) => c.path === selectedContext)?.apn}`}
                            tone="selected"
                            showDot={false}
                          />
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                )}

                <Card sx={{ flexGrow: 1 }}>
                  <CardHeader title="国内运营商常用 APN" />
                  <CardContent>
                    <Table size="small">
                      <TableBody>
                        <TableRow>
                          <TableCell component="th" scope="row">中国电信</TableCell>
                          <TableCell sx={{ fontFamily: AK_FONTS.tech }}>ctnet / ctlte</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell component="th" scope="row">中国移动</TableCell>
                          <TableCell sx={{ fontFamily: AK_FONTS.tech }}>cmnet</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell component="th" scope="row">中国联通</TableCell>
                          <TableCell sx={{ fontFamily: AK_FONTS.tech }}>3gnet</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell component="th" scope="row">中国广电</TableCell>
                          <TableCell sx={{ fontFamily: AK_FONTS.tech }}>cbnet</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </Stack>
            </Grid>
          </Grid>
        )}
      </Box>

      {/* Tab 2: Network Interfaces */}
      <Box role="tabpanel" aria-labelledby="net-tab-2" hidden={tabValue !== 2}>
        {tabValue === 2 && (
          <Box>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1.5,
                mb: 2,
                p: 1.5,
                bgcolor: 'var(--bg-panel)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Stack direction="row" spacing={2} flexWrap="wrap">
                <FormControlLabel
                  control={
                    <Switch
                      checked={showIpAddresses}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setShowIpAddresses(e.target.checked)}
                    />
                  }
                  label={<Typography variant="body2">显示明文 IP 地址</Typography>}
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={showDownInterfaces}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setShowDownInterfaces(e.target.checked)}
                    />
                  }
                  label={<Typography variant="body2">包含未启用虚拟接口</Typography>}
                />
              </Stack>
              <StatusBadge
                label={`展示 ${filteredInterfaces.length} / 总计 ${interfaces.length} 个接口`}
                tone="selected"
                mono={false}
              />
            </Box>

            <Grid container spacing={2}>
              {filteredInterfaces.map((iface) => (
                <Grid key={iface.name} size={12}>
                  <Card>
                    <CardHeader
                      avatar={<NetworkCheck sx={{ color: AK_COLORS.primary }} />}
                      title={
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700, fontSize: '1rem' }}>
                            {iface.name}
                          </Typography>
                          <StatusBadge
                            label={iface.status.toUpperCase()}
                            tone={iface.status.toLowerCase() === 'up' ? 'on' : 'off'}
                          />
                        </Stack>
                      }
                      action={
                        <Stack direction="row" spacing={1.5} sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.75rem', color: 'text.secondary' }}>
                          {iface.mac_address && <span>MAC {iface.mac_address}</span>}
                          <span>MTU {iface.mtu}</span>
                        </Stack>
                      }
                    />
                    <CardContent>
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <Typography variant="subtitle2" gutterBottom>
                            分配地址栈 ({iface.ip_addresses.length})
                          </Typography>
                          {iface.ip_addresses.length > 0 ? (
                            <Stack spacing={1}>
                              {iface.ip_addresses.map((ip: IpAddress, idx: number) => (
                                <Box
                                  key={idx}
                                  sx={{
                                    p: 1.25,
                                    bgcolor: 'var(--bg-surface-2)',
                                    border: '1px solid var(--border-subtle)',
                                  }}
                                >
                                  <Stack direction="row" spacing={0.75} mb={0.5}>
                                    <StatusBadge
                                      label={getScopeLabel(ip.scope)}
                                      tone={ip.scope.toLowerCase() === 'public' ? 'on' : 'selected'}
                                      mono={false}
                                    />
                                    <StatusBadge label={ip.ip_type.toUpperCase()} tone="normal" showDot={false} />
                                  </Stack>
                                  <Typography
                                    sx={{
                                      fontFamily: AK_FONTS.tech,
                                      fontSize: '0.85rem',
                                      wordBreak: 'break-all',
                                      ...getSensitiveStyle(showIpAddresses),
                                    }}
                                  >
                                    {ip.address}/{ip.prefix_len}
                                  </Typography>
                                </Box>
                              ))}
                            </Stack>
                          ) : (
                            <Typography variant="body2" color="text.secondary">当前未绑定 IP 地址</Typography>
                          )}
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                          <Typography variant="subtitle2" gutterBottom>
                            收发报文统计
                          </Typography>
                          <TableContainer sx={{ border: '1px solid var(--border-subtle)' }}>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell component="th" scope="col">方向</TableCell>
                                  <TableCell component="th" scope="col" align="right">累计流量</TableCell>
                                  <TableCell component="th" scope="col" align="right">数据包</TableCell>
                                  <TableCell component="th" scope="col" align="right">错误计数</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                <TableRow>
                                  <TableCell><StatusBadge label="RX 下行" tone="on" showDot={false} /></TableCell>
                                  <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech }}>{formatBytes(iface.rx_bytes)}</TableCell>
                                  <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech }}>{iface.rx_packets.toLocaleString()}</TableCell>
                                  <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, color: iface.rx_errors > 0 ? AK_COLORS.dangerRed : 'inherit' }}>
                                    {iface.rx_errors}
                                  </TableCell>
                                </TableRow>
                                <TableRow>
                                  <TableCell><StatusBadge label="TX 上行" tone="selected" showDot={false} /></TableCell>
                                  <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech }}>{formatBytes(iface.tx_bytes)}</TableCell>
                                  <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech }}>{iface.tx_packets.toLocaleString()}</TableCell>
                                  <TableCell align="right" className="tabular-nums" sx={{ fontFamily: AK_FONTS.tech, color: iface.tx_errors > 0 ? AK_COLORS.dangerRed : 'inherit' }}>
                                    {iface.tx_errors}
                                  </TableCell>
                                </TableRow>
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}
      </Box>

      {/* Tab 3: Operators */}
      <Box role="tabpanel" aria-labelledby="net-tab-3" hidden={tabValue !== 3}>
        {tabValue === 3 && (
          <Grid container spacing={2.5} alignItems="stretch">
            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: '100%' }}>
                <CardHeader
                  avatar={<Business sx={{ color: AK_COLORS.primary }} />}
                  title="已知运营商列表 (PLMN)"
                  action={
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<Refresh fontSize="small" />}
                      onClick={() => void loadData()}
                    >
                      刷新
                    </Button>
                  }
                />
                <CardContent>
                  {operators?.operators?.length ? (
                    <List disablePadding>
                      {operators.operators.map((op, idx) => {
                        const statusMeta = formatOperatorStatus(op.status)
                        return (
                          <ListItem key={idx} divider sx={{ px: 1 }}>
                            <ListItemText
                              primary={
                                <Stack direction="row" spacing={1} alignItems="center">
                                  <Typography fontWeight={700}>{op.name}</Typography>
                                  <StatusBadge label={statusMeta.label} tone={statusMeta.tone} mono={false} />
                                </Stack>
                              }
                              secondary={
                                <Typography variant="caption" sx={{ fontFamily: AK_FONTS.tech, display: 'block', mt: 0.5 }}>
                                  PLMN {op.mcc}-{op.mnc} · RAT: {op.technologies?.join(', ') || '—'}
                                </Typography>
                              }
                            />
                            <ListItemSecondaryAction>
                              {op.status !== 'current' && op.status !== 'forbidden' && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={() => void registerManual(`${op.mcc}${op.mnc}`)}
                                  disabled={registering}
                                >
                                  手动驻留
                                </Button>
                              )}
                            </ListItemSecondaryAction>
                          </ListItem>
                        )
                      })}
                    </List>
                  ) : (
                    <Alert severity="info">暂无缓存的邻近运营商列表，可在右侧发起主动搜网。</Alert>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: '100%' }}>
                <CardHeader
                  avatar={<Search sx={{ color: AK_COLORS.primary }} />}
                  title="全频段邻网扫描与选网"
                />
                <CardContent>
                  <Alert severity="warning" sx={{ mb: 2.5 }}>
                    主动全频段扫描周围运营商需耗时约 <strong>1–2 分钟</strong>，搜网期间当前蜂窝数据业务将暂时挂起。
                  </Alert>
                  <Stack spacing={1.5}>
                    <Button
                      variant="contained"
                      color="warning"
                      startIcon={scanning ? <CircularProgress size={16} color="inherit" /> : <Search />}
                      onClick={() => void scanOperators()}
                      disabled={scanning}
                    >
                      {scanning ? '正在全频段搜网...' : '开始扫描可用运营商'}
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={registering ? <CircularProgress size={16} /> : <Refresh />}
                      onClick={() => void registerAuto()}
                      disabled={registering}
                    >
                      {registering ? '注册中...' : '恢复自动优选运营商'}
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}
      </Box>
    </Box>
  )
}
