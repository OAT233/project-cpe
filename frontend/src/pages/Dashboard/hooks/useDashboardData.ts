/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:15:57
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:00:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/hooks/useDashboardData.ts
 * @Description: Dashboard telemetry & actions hook (Modified 2026-12-06: added 60-pt RF history & cell-lock actions)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState, useCallback, useRef } from 'react'
import { api } from '@/api'
import {
  getAdaptiveRefreshInterval,
  useAdaptivePolling,
  usePageVisibility,
} from '@/hooks/useAdaptivePolling'
import { convertSignalValue } from '../utils'
import type {
  DeviceInfo,
  NetworkInfo,
  CellsResponse,
  QosInfo,
  SimInfo,
  SystemStatsResponse,
  AirplaneModeResponse,
  ImsStatusResponse,
  RoamingResponse,
  CellLockStatusResponse,
} from '@/api/types'

export const SPEED_HISTORY_MAX_POINTS = 30
export const RF_HISTORY_MAX_POINTS = 60

export interface InterfaceSpeedHistory {
  rx: number[]
  tx: number[]
  totalRx: number
  totalTx: number
}

export interface RfTelemetryHistory {
  rsrp: number[]
  sinr: number[]
  currentRsrp: number | null
  currentSinr: number | null
  currentRsrq: number | null
  band: string
  pci: string
  arfcn: string
}

export interface ConnectivityResult {
  ipv4: { success: boolean; latency_ms?: number }
  ipv6: { success: boolean; latency_ms?: number }
}

export interface DashboardData {
  deviceInfo: DeviceInfo | null
  simInfo: SimInfo | null
  systemStats: SystemStatsResponse | null
  networkInfo: NetworkInfo | null
  dataStatus: boolean | null
  cellsInfo: CellsResponse | null
  cellLockStatus: CellLockStatusResponse | null
  qosInfo: QosInfo | null
  airplaneMode: AirplaneModeResponse | null
  imsStatus: ImsStatusResponse | null
  connectivity: ConnectivityResult | null
  speedHistory: Record<string, InterfaceSpeedHistory>
  rfHistory: RfTelemetryHistory
  roaming: RoamingResponse | null
}

export interface DashboardActions {
  toggleData: () => Promise<void>
  toggleAirplaneMode: () => Promise<void>
  toggleRoaming: () => Promise<void>
  lockCell: (tech: string, arfcn: string, pci: string) => Promise<void>
  unlockAllCells: () => Promise<void>
  loadData: () => Promise<void>
}

const CONNECTIVITY_MIN_REFRESH_INTERVAL = 15_000
const CONNECTIVITY_HIDDEN_MIN_REFRESH_INTERVAL = 60_000

const INITIAL_RF_HISTORY: RfTelemetryHistory = {
  rsrp: [],
  sinr: [],
  currentRsrp: null,
  currentSinr: null,
  currentRsrq: null,
  band: '-',
  pci: '-',
  arfcn: '-',
}

export function useDashboardData(refreshInterval: number, refreshKey: number) {
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null)
  const [simInfo, setSimInfo] = useState<SimInfo | null>(null)
  const [systemStats, setSystemStats] = useState<SystemStatsResponse | null>(null)
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo | null>(null)
  const [dataStatus, setDataStatus] = useState<boolean | null>(null)
  const [cellsInfo, setCellsInfo] = useState<CellsResponse | null>(null)
  const [cellLockStatus, setCellLockStatus] = useState<CellLockStatusResponse | null>(null)
  const [qosInfo, setQosInfo] = useState<QosInfo | null>(null)
  const [airplaneMode, setAirplaneMode] = useState<AirplaneModeResponse | null>(null)
  const [imsStatus, setImsStatus] = useState<ImsStatusResponse | null>(null)
  const [connectivity, setConnectivity] = useState<ConnectivityResult | null>(null)
  const [roaming, setRoaming] = useState<RoamingResponse | null>(null)

  const [lockingCellKey, setLockingCellKey] = useState<string | null>(null)
  const [unlockingCells, setUnlockingCells] = useState(false)

  const [speedHistory, setSpeedHistory] = useState<Record<string, InterfaceSpeedHistory>>({})
  const speedHistoryRef = useRef<Record<string, InterfaceSpeedHistory>>({})

  const [rfHistory, setRfHistory] = useState<RfTelemetryHistory>(INITIAL_RF_HISTORY)
  const rfHistoryRef = useRef<RfTelemetryHistory>(INITIAL_RF_HISTORY)

  const requestIdRef = useRef(0)

  const updateSpeedHistory = useCallback((stats: SystemStatsResponse | null) => {
    if (!stats?.network_speed?.interfaces) return

    const newHistory = { ...speedHistoryRef.current }

    for (const iface of stats.network_speed.interfaces) {
      const existing = newHistory[iface.interface] || { rx: [], tx: [], totalRx: 0, totalTx: 0 }

      const rxHistory = [...existing.rx, iface.rx_bytes_per_sec]
      const txHistory = [...existing.tx, iface.tx_bytes_per_sec]

      if (rxHistory.length > SPEED_HISTORY_MAX_POINTS) {
        rxHistory.shift()
        txHistory.shift()
      }

      newHistory[iface.interface] = {
        rx: rxHistory,
        tx: txHistory,
        totalRx: iface.total_rx_bytes,
        totalTx: iface.total_tx_bytes,
      }
    }

    speedHistoryRef.current = newHistory
    setSpeedHistory(newHistory)
  }, [])

  const updateRfHistory = useCallback((cells: CellsResponse | null) => {
    if (!cells?.cells || cells.cells.length === 0) return

    const serving = cells.cells.find((c) => c.is_serving) ?? cells.cells[0]
    const rsrpVal = convertSignalValue(serving.rsrp ?? serving.ssb_rsrp)
    const sinrVal = convertSignalValue(serving.sinr ?? serving.ssb_sinr)
    const rsrqVal = convertSignalValue(serving.rsrq ?? serving.ssb_rsrq)

    const prev = rfHistoryRef.current
    const nextRsrp = rsrpVal !== null ? [...prev.rsrp, rsrpVal].slice(-RF_HISTORY_MAX_POINTS) : prev.rsrp
    const nextSinr = sinrVal !== null ? [...prev.sinr, sinrVal].slice(-RF_HISTORY_MAX_POINTS) : prev.sinr

    const updated: RfTelemetryHistory = {
      rsrp: nextRsrp,
      sinr: nextSinr,
      currentRsrp: rsrpVal,
      currentSinr: sinrVal,
      currentRsrq: rsrqVal,
      band: serving.band && serving.band !== '0' ? String(serving.band) : '-',
      pci: serving.pci !== undefined ? String(serving.pci) : '-',
      arfcn: String(serving.arfcn ?? serving.nrarfcn ?? serving.earfcn ?? '-'),
    }

    rfHistoryRef.current = updated
    setRfHistory(updated)
  }, [])

  const formatRequestError = useCallback((label: string, errorValue: unknown) => {
    const message = errorValue instanceof Error ? errorValue.message : String(errorValue)
    return `${label}: ${message}`
  }, [])

  const isPageVisible = usePageVisibility()
  const connectivityRefreshInterval = getAdaptiveRefreshInterval(
    Math.max(refreshInterval, CONNECTIVITY_MIN_REFRESH_INTERVAL),
    isPageVisible,
    {
      hiddenMinInterval: CONNECTIVITY_HIDDEN_MIN_REFRESH_INTERVAL,
      hiddenMultiplier: 4,
    }
  )

  const loadData = useCallback(async () => {
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    setError(null)

    const extendedRequests = Promise.allSettled([
      api.getImsStatus(),
      api.getRoamingStatus(),
      api.getCellLockStatus(),
    ])

    const baseResults = await Promise.allSettled([
      api.getDeviceInfo(),
      api.getSimInfo(),
      api.getSystemStats(),
      api.getNetworkInfo(),
      api.getDataStatus(),
      api.getCellsInfo(),
      api.getQosInfo(),
      api.getAirplaneMode(),
    ])

    if (requestId !== requestIdRef.current) {
      return
    }

    const baseErrors: string[] = []

    const deviceResult = baseResults[0]
    if (deviceResult.status === 'fulfilled') {
      if (deviceResult.value.data) setDeviceInfo(deviceResult.value.data)
    } else {
      baseErrors.push(formatRequestError('设备信息', deviceResult.reason))
    }

    const simResult = baseResults[1]
    if (simResult.status === 'fulfilled') {
      if (simResult.value.data) setSimInfo(simResult.value.data)
    } else {
      baseErrors.push(formatRequestError('SIM 信息', simResult.reason))
    }

    const statsResult = baseResults[2]
    if (statsResult.status === 'fulfilled') {
      if (statsResult.value.data) {
        setSystemStats(statsResult.value.data)
        updateSpeedHistory(statsResult.value.data)
      }
    } else {
      baseErrors.push(formatRequestError('系统状态', statsResult.reason))
    }

    const networkResult = baseResults[3]
    if (networkResult.status === 'fulfilled') {
      if (networkResult.value.data) setNetworkInfo(networkResult.value.data)
    } else {
      baseErrors.push(formatRequestError('网络信息', networkResult.reason))
    }

    const dataStatusResult = baseResults[4]
    if (dataStatusResult.status === 'fulfilled') {
      if (dataStatusResult.value.data) setDataStatus(dataStatusResult.value.data.active)
    } else {
      baseErrors.push(formatRequestError('数据连接状态', dataStatusResult.reason))
    }

    const cellsResult = baseResults[5]
    if (cellsResult.status === 'fulfilled') {
      if (cellsResult.value.data) {
        setCellsInfo(cellsResult.value.data)
        updateRfHistory(cellsResult.value.data)
      }
    } else {
      baseErrors.push(formatRequestError('小区信息', cellsResult.reason))
    }

    const qosResult = baseResults[6]
    if (qosResult.status === 'fulfilled') {
      if (qosResult.value.data) setQosInfo(qosResult.value.data)
    } else {
      baseErrors.push(formatRequestError('QoS 信息', qosResult.reason))
    }

    const airplaneModeResult = baseResults[7]
    if (airplaneModeResult.status === 'fulfilled') {
      if (airplaneModeResult.value.data) setAirplaneMode(airplaneModeResult.value.data)
    } else {
      baseErrors.push(formatRequestError('飞行模式状态', airplaneModeResult.reason))
    }

    setInitialLoading(false)
    if (baseErrors.length > 0) {
      setError(baseErrors[0])
    }

    const extendedResults = await extendedRequests
    if (requestId !== requestIdRef.current) {
      return
    }

    const imsResult = extendedResults[0]
    if (imsResult.status === 'fulfilled' && imsResult.value.data) {
      setImsStatus(imsResult.value.data)
    }

    const roamingResult = extendedResults[1]
    if (roamingResult.status === 'fulfilled' && roamingResult.value.data) {
      setRoaming(roamingResult.value.data)
    }

    const cellLockResult = extendedResults[2]
    if (cellLockResult.status === 'fulfilled' && cellLockResult.value.data) {
      setCellLockStatus(cellLockResult.value.data)
    }
  }, [formatRequestError, updateSpeedHistory, updateRfHistory])

  const loadConnectivity = useCallback(async () => {
    try {
      const response = await api.getConnectivity()
      if (response.data) {
        setConnectivity(response.data)
      }
    } catch (errorValue) {
      setError((currentError) => currentError ?? formatRequestError('连通性检测', errorValue))
    }
  }, [formatRequestError])

  const toggleData = useCallback(async () => {
    if (dataStatus === null) return

    try {
      const newStatus = !dataStatus
      await api.setDataStatus(newStatus)
      setDataStatus(newStatus)
      setNotice(newStatus ? '已开启移动数据连接' : '已断开移动数据连接')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [dataStatus])

  const toggleAirplaneMode = useCallback(async () => {
    if (!airplaneMode) return

    try {
      const newEnabled = !airplaneMode.enabled
      const response = await api.setAirplaneMode(newEnabled)
      if (response.data) {
        setAirplaneMode(response.data)
        setNotice(newEnabled ? '已进入飞行静默模式' : '已退出飞行静默模式')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [airplaneMode])

  const toggleRoaming = useCallback(async () => {
    if (!roaming) return

    try {
      const newAllowed = !roaming.roaming_allowed
      const response = await api.setRoamingAllowed(newAllowed)
      if (response.data) {
        setRoaming(response.data)
        setNotice(newAllowed ? '已允许数据漫游' : '已关闭数据漫游')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [roaming])

  const lockCell = useCallback(
    async (tech: string, arfcn: string, pci: string) => {
      const key = `${tech}-${arfcn}-${pci}`
      setLockingCellKey(key)
      setError(null)
      try {
        const rat = tech.toLowerCase() === 'nr' ? 16 : 12
        const arfcnNum = parseInt(arfcn, 10)
        const pciNum = parseInt(pci, 10)
        if (Number.isNaN(arfcnNum) || Number.isNaN(pciNum)) {
          setError('无效的频点或 PCI 参数')
          return
        }
        const res = await api.setCellLock({
          rat,
          enable: true,
          arfcn: arfcnNum,
          pci: pciNum,
        })
        if (res.status === 'ok') {
          setNotice(`已下发小区锁定: ${tech.toUpperCase()} ARFCN=${arfcn} / PCI=${pci}`)
          setTimeout(() => void loadData(), 1500)
        } else {
          setError(res.message || '小区锁定失败')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setLockingCellKey(null)
      }
    },
    [loadData]
  )

  const unlockAllCells = useCallback(async () => {
    setUnlockingCells(true)
    setError(null)
    try {
      const res = await api.unlockAllCells()
      if (res.status === 'ok') {
        setNotice('已解除所有小区锁定')
        setTimeout(() => void loadData(), 1500)
      } else {
        setError(res.message || '解除锁定失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setUnlockingCells(false)
    }
  }, [loadData])

  useAdaptivePolling({
    refreshInterval,
    refreshKey,
    onTick: loadData,
  })

  useAdaptivePolling({
    refreshInterval: connectivityRefreshInterval,
    refreshKey,
    onTick: loadConnectivity,
  })

  return {
    initialLoading,
    error,
    setError,
    notice,
    setNotice,
    lockingCellKey,
    unlockingCells,
    data: {
      deviceInfo,
      simInfo,
      systemStats,
      networkInfo,
      dataStatus,
      cellsInfo,
      cellLockStatus,
      qosInfo,
      airplaneMode,
      imsStatus,
      connectivity,
      speedHistory,
      rfHistory,
      roaming,
    } as DashboardData,
    actions: {
      toggleData,
      toggleAirplaneMode,
      toggleRoaming,
      lockCell,
      unlockAllCells,
      loadData,
    } as DashboardActions,
  }
}
