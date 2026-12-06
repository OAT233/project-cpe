/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 10:22:12
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:06:00
 * @FilePath: /udx710-backend/frontend/src/pages/Dashboard/index.tsx
 * @Description: PRTS Link Overview Dashboard (Modified 2026-12-06: asymmetric 3+2+2+1 grid, RF scope, one-click cell lock)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { Box, LinearProgress, Snackbar, Alert } from '@mui/material'
import Grid from '@mui/material/Grid'
import { useRefreshInterval } from '@/contexts/RefreshContext'
import ErrorSnackbar from '@/components/ErrorSnackbar'
import { useDashboardData } from './hooks/useDashboardData'
import {
  StatusOverview,
  SystemResources,
  NetworkSpeed,
  RfSignalScope,
  ConnectionStatus,
  SimCardInfo,
  TemperatureMonitor,
  CellInfo,
  DeviceInfoCard,
} from './components'

export default function Dashboard() {
  const { refreshInterval, refreshKey } = useRefreshInterval()
  const {
    initialLoading,
    error,
    setError,
    notice,
    setNotice,
    lockingCellKey,
    unlockingCells,
    data,
    actions,
  } = useDashboardData(refreshInterval, refreshKey)

  return (
    <Box>
      <ErrorSnackbar error={error} onClose={() => setError(null)} />
      {notice && (
        <Snackbar
          open
          autoHideDuration={2600}
          onClose={() => setNotice(null)}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert severity="success" variant="filled" onClose={() => setNotice(null)}>
            {notice}
          </Alert>
        </Snackbar>
      )}

      {initialLoading && (
        <Box sx={{ mb: 1.5 }}>
          <LinearProgress />
        </Box>
      )}

      {/* Flagship Link Telemetry Strip + Tactical State Switches */}
      <StatusOverview
        loading={initialLoading}
        deviceInfo={data.deviceInfo}
        networkInfo={data.networkInfo}
        cellsInfo={data.cellsInfo}
        dataStatus={data.dataStatus}
        airplaneMode={data.airplaneMode}
        imsStatus={data.imsStatus}
        roaming={data.roaming}
        onToggleData={() => void actions.toggleData()}
        onToggleRoaming={() => void actions.toggleRoaming()}
        onToggleAirplaneMode={() => void actions.toggleAirplaneMode()}
      />

      <Grid container spacing={2}>
        {/* Row 1: 3 spacious tactical cards (eliminates 4-column label wrapping) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <ConnectionStatus
            loading={initialLoading}
            qosInfo={data.qosInfo}
            connectivity={data.connectivity}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <SimCardInfo loading={initialLoading} simInfo={data.simInfo} />
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <SystemResources loading={initialLoading} systemStats={data.systemStats} />
        </Grid>

        {/* Row 2: Dual Real-Time Oscilloscopes (5G RF RSRP/SINR + Interface Throughput) */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <RfSignalScope rfHistory={data.rfHistory} />
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <NetworkSpeed systemStats={data.systemStats} speedHistory={data.speedHistory} />
        </Grid>

        {/* Row 3: Sector Cell Matrix (with one-click Cell Lock) + Readable Thermal Array */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <CellInfo
            loading={initialLoading}
            cellsInfo={data.cellsInfo}
            cellLockStatus={data.cellLockStatus}
            lockingCellKey={lockingCellKey}
            unlockingCells={unlockingCells}
            onLockCell={(tech, arfcn, pci) => void actions.lockCell(tech, arfcn, pci)}
            onUnlockAllCells={() => void actions.unlockAllCells()}
          />
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <TemperatureMonitor loading={initialLoading} systemStats={data.systemStats} />
        </Grid>

        {/* Row 4: Hardware Nameplate */}
        <Grid size={12}>
          <DeviceInfoCard
            loading={initialLoading}
            deviceInfo={data.deviceInfo}
            systemStats={data.systemStats}
          />
        </Grid>
      </Grid>
    </Box>
  )
}
