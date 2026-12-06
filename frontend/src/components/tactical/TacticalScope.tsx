/*
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 * Modified 2026-12-06: Zero-dependency pure-SVG PRTS tactical oscilloscope (GPLv3).
 */
import { useId } from 'react'
import { Box, Typography } from '@mui/material'
import { AK_FONTS } from '../../styles/prtsTokens'

interface TacticalScopeProps {
  data: number[]
  color: string
  height?: number
  minDomain?: number
  maxDomain?: number
  unit?: string
  ariaLabel: string
  formatValue?: (val: number) => string
  showStats?: boolean
}

export function TacticalScope({
  data,
  color,
  height = 56,
  minDomain,
  maxDomain,
  unit = '',
  ariaLabel,
  formatValue,
  showStats = false,
}: TacticalScopeProps) {
  const gradId = useId().replace(/:/g, '')
  const validPoints = data.filter((v) => Number.isFinite(v))

  const rawMin = validPoints.length > 0 ? Math.min(...validPoints) : 0
  const rawMax = validPoints.length > 0 ? Math.max(...validPoints) : 1
  const lo = minDomain !== undefined ? Math.min(minDomain, rawMin) : rawMin
  const hi = maxDomain !== undefined ? Math.max(maxDomain, rawMax) : rawMax
  const span = hi - lo > 0.0001 ? hi - lo : 1

  const width = 300
  const padY = 4
  const plotH = height - padY * 2

  const coords = validPoints.map((val, idx) => {
    const x =
      validPoints.length === 1
        ? width
        : (idx / (validPoints.length - 1)) * width
    const ratio = Math.min(1, Math.max(0, (val - lo) / span))
    const y = padY + plotH * (1 - ratio)
    return { x, y }
  })

  const polylinePoints = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const areaPath =
    coords.length >= 2
      ? `M ${coords[0].x.toFixed(1)},${height} ` +
        coords.map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') +
        ` L ${coords[coords.length - 1].x.toFixed(1)},${height} Z`
      : ''

  const fmt = (v: number) => (formatValue ? formatValue(v) : `${v.toFixed(1)}${unit}`)
  const lastCoord = coords.length > 0 ? coords[coords.length - 1] : null

  return (
    <Box sx={{ width: '100%' }}>
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          height,
          bgcolor: 'var(--bg-scope-screen)',
          border: '1px solid var(--border-subtle)',
          overflow: 'hidden',
        }}
      >
        {/* Corner fiducial ticks */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            borderLeft: `2px solid ${color}`,
          }}
        />
        <svg
          role="img"
          aria-label={ariaLabel}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          style={{ display: 'block', width: '100%', height: '100%' }}
        >
          <defs>
            <linearGradient id={`scope-fill-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.32" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Tactical graticule lines */}
          <line
            x1="0"
            y1={height * 0.25}
            x2={width}
            y2={height * 0.25}
            stroke="var(--border-scope-grid)"
            strokeDasharray="3 3"
            strokeWidth="0.75"
          />
          <line
            x1="0"
            y1={height * 0.5}
            x2={width}
            y2={height * 0.5}
            stroke="var(--border-scope-grid)"
            strokeDasharray="4 2"
            strokeWidth="0.85"
          />
          <line
            x1="0"
            y1={height * 0.75}
            x2={width}
            y2={height * 0.75}
            stroke="var(--border-scope-grid)"
            strokeDasharray="3 3"
            strokeWidth="0.75"
          />
          <line x1={width * 0.25} y1="0" x2={width * 0.25} y2={height} stroke="var(--border-scope-grid)" strokeOpacity="0.6" strokeWidth="0.75" />
          <line x1={width * 0.5} y1="0" x2={width * 0.5} y2={height} stroke="var(--border-scope-grid)" strokeOpacity="0.6" strokeWidth="0.75" />
          <line x1={width * 0.75} y1="0" x2={width * 0.75} y2={height} stroke="var(--border-scope-grid)" strokeOpacity="0.6" strokeWidth="0.75" />

          {areaPath && <path d={areaPath} fill={`url(#scope-fill-${gradId})`} />}

          {coords.length >= 2 && (
            <polyline
              fill="none"
              stroke={color}
              strokeWidth="1.8"
              strokeLinejoin="bevel"
              points={polylinePoints}
              vectorEffect="non-scaling-stroke"
            />
          )}

          {lastCoord && (
            <line
              x1="0"
              y1={lastCoord.y}
              x2={width}
              y2={lastCoord.y}
              stroke={color}
              strokeOpacity="0.28"
              strokeDasharray="2 2"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {validPoints.length < 2 && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <Typography
              variant="caption"
              sx={{
                fontFamily: AK_FONTS.tech,
                color: 'text.disabled',
                letterSpacing: '0.1em',
                fontSize: '0.7rem',
              }}
            >
              SAMPLING WAVEFORM...
            </Typography>
          </Box>
        )}
      </Box>

      {showStats && validPoints.length > 0 && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            mt: 0.5,
            fontFamily: AK_FONTS.tech,
            fontVariantNumeric: 'tabular-nums',
            fontSize: '0.7rem',
            color: 'text.secondary',
          }}
        >
          <span>MIN {fmt(rawMin)}</span>
          <span>PEAK {fmt(rawMax)}</span>
          <span>Δ {(rawMax - rawMin).toFixed(1)}{unit}</span>
        </Box>
      )}
    </Box>
  )
}
