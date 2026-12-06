/*
 * @Author: 1orz cloudorzi@gmail.com
 * @Date: 2025-12-10 09:19:05
 * @LastEditors: 1orz cloudorzi@gmail.com
 * @LastEditTime: 2026-12-06 13:10:00
 * @FilePath: /udx710-backend/frontend/src/pages/OtaUpdate.tsx
 * @Description: PRTS Firmware Overwrite page (Modified 2026-12-06: drag-drop zone, warning severity, StatusBadge)
 *
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 */
import { useState, useEffect, useCallback, useRef, type DragEvent } from 'react'
import {
  Box,
  Typography,
  Card,
  CardContent,
  CardHeader,
  Button,
  Alert,
  AlertTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Divider,
} from '@mui/material'
import {
  CloudUpload,
  CheckCircle,
  Error as ErrorIcon,
  Warning,
  Info,
  Refresh,
  SystemUpdateAlt,
  Cancel,
  RestartAlt,
} from '@mui/icons-material'
import { api } from '../api'
import { PageHeader } from '../components/tactical/PageHeader'
import { StatusBadge } from '../components/tactical/StatusBadge'
import { AK_COLORS, AK_FONTS } from '../styles/prtsTokens'
import type { OtaStatusResponse, OtaUploadResponse } from '../api/types'

export default function OtaUpdate() {
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [applying, setApplying] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [status, setStatus] = useState<OtaStatusResponse | null>(null)
  const [uploadResult, setUploadResult] = useState<OtaUploadResponse | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<'apply' | 'cancel' | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadStatus = useCallback(async () => {
    try {
      const res = await api.getOtaStatus()
      if (res.data) {
        setStatus(res.data)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadStatus()
  }, [loadStatus])

  const processUploadFile = async (file: File) => {
    const validExtensions = ['.tar.gz', '.tgz', '.zip']
    const isValid = validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext))

    if (!isValid) {
      setError('仅支持上传 .tar.gz、.tgz 或 .zip 格式的 OTA 更新包')
      return
    }

    setUploading(true)
    setError(null)
    setSuccess(null)
    setUploadResult(null)

    try {
      const res = await api.uploadOta(file)
      if (res.status === 'ok' && res.data) {
        setUploadResult(res.data)
        if (res.data.validation.valid) {
          setSuccess('OTA 更新包上传成功，完整性与架构校验通过')
        } else {
          setError('OTA 包校验未通过：' + (res.data.validation.error || '未知校验错误'))
        }
        await loadStatus()
      } else {
        setError(res.message || '上传失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    await processUploadFile(file)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (uploading) return
    const file = event.dataTransfer.files?.[0]
    if (file) {
      void processUploadFile(file)
    }
  }

  const handleApply = async (restartNow: boolean) => {
    setConfirmDialog(null)
    setApplying(true)
    setError(null)
    setSuccess(null)

    try {
      const res = await api.applyOta(restartNow)
      if (res.status === 'ok') {
        setSuccess(
          restartNow
            ? '更新已写入，后台服务即将自动重启...'
            : '更新已写入磁盘，请稍后手动重启服务生效'
        )
        setUploadResult(null)
        await loadStatus()
      } else {
        setError(res.message || '应用更新失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setApplying(false)
    }
  }

  const handleCancel = async () => {
    setConfirmDialog(null)
    setError(null)
    setSuccess(null)

    try {
      const res = await api.cancelOta()
      if (res.status === 'ok') {
        setSuccess('已清理暂存区中的待安装更新包')
        setUploadResult(null)
        await loadStatus()
      } else {
        setError(res.message || '取消更新失败')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <Box>
      <PageHeader
        sectorCode="08 // FIRMWARE OVERWRITE"
        title="OTA 更新"
        subtitle="上传、校验并热替换 UDX710 前后端固件包"
        actions={
          <Button
            size="small"
            variant="outlined"
            startIcon={<Refresh fontSize="small" />}
            onClick={() => void loadStatus()}
            disabled={loading}
          >
            刷新状态
          </Button>
        }
      />

      {loading && (
        <Box sx={{ mb: 2 }}>
          <LinearProgress />
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <Stack spacing={2.5}>
        {/* Current Firmware Card */}
        <Card>
          <CardHeader
            avatar={<Info sx={{ color: AK_COLORS.primary }} />}
            title="当前运行固件"
          />
          <CardContent>
            <TableContainer>
              <Table size="small">
                <TableBody>
                  <TableRow>
                    <TableCell component="th" scope="row" sx={{ width: 160 }}>运行版本号</TableCell>
                    <TableCell>
                      <StatusBadge
                        label={status?.current_version ? `v${status.current_version}` : '—'}
                        tone="selected"
                        showDot={false}
                      />
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell component="th" scope="row">Git Commit</TableCell>
                    <TableCell sx={{ fontFamily: AK_FONTS.tech, fontWeight: 600 }}>
                      {status?.current_commit || '—'}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>

        {/* Staged Pending Update */}
        {status?.pending_update && status.pending_meta && (
          <Card sx={{ borderColor: AK_COLORS.confirmGold, borderTop: `3px solid ${AK_COLORS.confirmGold}` }}>
            <CardHeader
              avatar={<Warning sx={{ color: AK_COLORS.confirmGold }} />}
              title="暂存区待安装更新包"
              action={<StatusBadge label={`v${status.pending_meta.version}`} tone="gold" showDot={false} />}
            />
            <CardContent>
              <TableContainer>
                <Table size="small">
                  <TableBody>
                    <TableRow>
                      <TableCell component="th" scope="row" sx={{ width: 160 }}>目标版本</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700 }}>{status.pending_meta.version}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">Commit</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>{status.pending_meta.commit}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">构建时间</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>{status.pending_meta.build_time}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">目标架构</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>{status.pending_meta.arch}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
              <Divider sx={{ my: 2 }} />
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                <Button
                  variant="contained"
                  color="warning"
                  startIcon={<SystemUpdateAlt />}
                  onClick={() => setConfirmDialog('apply')}
                  disabled={applying}
                >
                  {applying ? '写入中...' : '确认写入更新'}
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<Cancel />}
                  onClick={() => setConfirmDialog('cancel')}
                >
                  丢弃暂存包
                </Button>
              </Stack>
            </CardContent>
          </Card>
        )}

        {/* Upload Zone */}
        <Card>
          <CardHeader
            avatar={<CloudUpload sx={{ color: AK_COLORS.primary }} />}
            title="上传固件更新包"
          />
          <CardContent>
            <Alert severity="warning" sx={{ mb: 2 }}>
              <AlertTitle>刷写安全警示</AlertTitle>
              请仅上传为 <code>aarch64-unknown-linux-musl</code> 架构打包的标准 <code>.tar.gz</code> 固件包；刷入不匹配的二进制可能导致管理后台无法启动。
            </Alert>

            <input
              ref={fileInputRef}
              type="file"
              accept=".gz,.tgz,.zip,application/gzip,application/x-gzip,application/x-tar,application/zip"
              style={{ display: 'none' }}
              onChange={(e) => void handleFileSelect(e)}
            />

            <Box
              onDragOver={(e) => {
                e.preventDefault()
                if (!uploading) setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => {
                if (!uploading) fileInputRef.current?.click()
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
                  e.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
              aria-label="选择或拖拽上传 OTA 固件更新包"
              sx={{
                p: 4,
                textAlign: 'center',
                cursor: uploading ? 'not-allowed' : 'pointer',
                bgcolor: isDragging ? 'rgba(0, 152, 220, 0.14)' : 'var(--bg-panel-deep)',
                border: `2px dashed ${isDragging ? AK_COLORS.primary : 'var(--border-hairline)'}`,
                borderRadius: '5px 5px 0 0',
                transition: 'border-color 0.15s ease, background-color 0.15s ease',
              }}
            >
              <CloudUpload sx={{ fontSize: 38, color: AK_COLORS.primary, mb: 1 }} />
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                {uploading ? '正在传输并校验固件包...' : '点击选择或将 OTA 包拖拽至此区域'}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: AK_FONTS.tech }}>
                SUPPORTED: .tar.gz / .tgz / .zip · MAX 50 MB
              </Typography>
            </Box>

            {uploading && (
              <Box sx={{ mt: 2 }}>
                <LinearProgress />
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Validation Result */}
        {uploadResult && (
          <Card>
            <CardHeader
              avatar={
                uploadResult.validation.valid ? (
                  <CheckCircle sx={{ color: AK_COLORS.accentGreen }} />
                ) : (
                  <ErrorIcon sx={{ color: AK_COLORS.dangerRed }} />
                )
              }
              title="镜像完整性校验报告"
              action={
                <StatusBadge
                  label={uploadResult.validation.valid ? '校验通过' : '校验失败'}
                  tone={uploadResult.validation.valid ? 'on' : 'danger'}
                  mono={false}
                />
              }
            />
            <CardContent>
              <TableContainer>
                <Table size="small">
                  <TableBody>
                    <TableRow>
                      <TableCell component="th" scope="row" sx={{ width: 160 }}>镜像版本</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech, fontWeight: 700 }}>{uploadResult.meta.version}</TableCell>
                      <TableCell align="right">
                        <StatusBadge
                          label={uploadResult.validation.is_newer ? '新版本' : '同版本/旧版'}
                          tone={uploadResult.validation.is_newer ? 'on' : 'warning'}
                          mono={false}
                        />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">Commit</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }} colSpan={2}>
                        {uploadResult.meta.commit}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">后端二进制 MD5</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.78rem' }}>
                        {uploadResult.meta.binary_md5}
                      </TableCell>
                      <TableCell align="right">
                        <StatusBadge
                          label={uploadResult.validation.binary_md5_match ? 'MD5 吻合' : 'MD5 异常'}
                          tone={uploadResult.validation.binary_md5_match ? 'on' : 'danger'}
                        />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">前端静态包 MD5</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech, fontSize: '0.78rem' }}>
                        {uploadResult.meta.frontend_md5}
                      </TableCell>
                      <TableCell align="right">
                        <StatusBadge
                          label={uploadResult.validation.frontend_md5_match ? 'MD5 吻合' : 'MD5 异常'}
                          tone={uploadResult.validation.frontend_md5_match ? 'on' : 'danger'}
                        />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component="th" scope="row">CPU 架构</TableCell>
                      <TableCell sx={{ fontFamily: AK_FONTS.tech }}>{uploadResult.meta.arch}</TableCell>
                      <TableCell align="right">
                        <StatusBadge
                          label={uploadResult.validation.arch_match ? '架构匹配' : '架构不符'}
                          tone={uploadResult.validation.arch_match ? 'on' : 'danger'}
                        />
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>

              {uploadResult.validation.error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {uploadResult.validation.error}
                </Alert>
              )}
            </CardContent>
          </Card>
        )}
      </Stack>

      <Dialog open={confirmDialog === 'apply'} onClose={() => setConfirmDialog(null)}>
        <DialogTitle>确认执行固件覆写</DialogTitle>
        <DialogContent>
          <DialogContentText>
            即将使用暂存区固件替换当前运行中的 <code>udx710</code> 后端程序与 <code>www</code> 前端资源。
          </DialogContentText>
          <Alert severity="warning" sx={{ mt: 2 }}>
            推荐选择「应用并重启」，系统将在约 30 秒内完成重启并加载新固件。
          </Alert>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button variant="outlined" onClick={() => setConfirmDialog(null)}>取消</Button>
          <Button variant="outlined" onClick={() => void handleApply(false)}>
            仅替换文件
          </Button>
          <Button
            variant="contained"
            color="warning"
            startIcon={<RestartAlt />}
            onClick={() => void handleApply(true)}
          >
            应用并重启
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={confirmDialog === 'cancel'} onClose={() => setConfirmDialog(null)}>
        <DialogTitle>丢弃暂存更新包</DialogTitle>
        <DialogContent>
          <DialogContentText>
            确定要清理已上传至暂存区的固件更新包吗？
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button variant="outlined" onClick={() => setConfirmDialog(null)}>返回</Button>
          <Button variant="contained" color="error" onClick={() => void handleCancel()}>
            确认丢弃
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
