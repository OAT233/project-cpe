/*
 * Copyright (c) 2025 by 1orz, All Rights Reserved.
 * Modified 2026-12-06: Added PRTS operational terminal design tokens and telemetry helpers (GPLv3).
 */

export const AK_COLORS = {
  primary: '#0098DC',
  onPrimary: '#FEFEFE',
  canvas: '#000000',
  ink: '#FEFEFE',
  inkPure: '#FFFFFF',
  panel: '#313131',
  panelDeep: '#1B1B1B',
  surface2: '#242424',
  surface3: '#202020',
  surface4: '#434343',
  surface5: '#4B4B4B',
  surface6: '#535353',
  surfaceRaised: '#303030',
  hairline: '#555555',
  inkDisabled: '#898989',
  inkMuted: '#707070',
  inkSoft: '#626262',
  inkLight1: '#D2D2D2',
  inkLight2: '#E5E5E5',
  inkLight3: '#F4F4F4',
  brandYellow: '#FED800',
  brandYellowLight: '#FFD704',
  confirmGold: '#E8C400',
  star: '#FEDC01',
  currencyBlue: '#22BBFE',
  deepBlue: '#0074A9',
  upgradeOrange: '#FE7800',
  upgradeOrangeDeep: '#FE6800',
  dangerRed: '#EC3140',
  dangerRedDeep: '#C82A36',
  dangerVoid: '#A40000',
  accentViolet: '#A67DFE',
  accentGreen: '#7EA403',
  rarity1: '#FEFEFE',
  rarity2: '#DCE535',
  rarity3: '#00B1FE',
  rarity4: '#D4B9C1',
  rarity5: '#FED879',
  rarity6: '#FE7200',
  eliteSurface: '#141516',
} as const

export const AK_FONTS = {
  display: "'Archivo', 'Arial Narrow', 'Helvetica Neue', sans-serif",
  tech: "'Barlow', 'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas, monospace",
  cjk: "'Noto Sans SC', 'Source Han Sans CN', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
} as const

export interface RouteMetaItem {
  path: string
  indexNum: string
  sectorCode: string
  label: string
  subtitle: string
}

export const ROUTE_META: RouteMetaItem[] = [
  {
    path: '/',
    indexNum: '01',
    sectorCode: '01 // LINK OVERVIEW',
    label: '仪表盘',
    subtitle: '实时蜂窝链路遥测、射频波形与核心控制矩阵',
  },
  {
    path: '/device',
    indexNum: '02',
    sectorCode: '02 // TERMINAL DOSSIER',
    label: '设备信息',
    subtitle: '基带模组铭牌、SIM 识别参数与双卡槽路由',
  },
  {
    path: '/network',
    indexNum: '03',
    sectorCode: '03 // RF MATRIX',
    label: '网络状态',
    subtitle: '驻留扇区锁定、频段掩码、APN 上下文与网络接口',
  },
  {
    path: '/phone',
    indexNum: '04',
    sectorCode: '04 // VOICE CHANNEL',
    label: '电话管理',
    subtitle: 'CS/VoLTE 拨号终端、增益控制与呼叫转移策略',
  },
  {
    path: '/sms',
    indexNum: '05',
    sectorCode: '05 // SMS TRANSCEIVER',
    label: '短信管理',
    subtitle: 'PDU 短报文收发队列与会话归档',
  },
  {
    path: '/config',
    indexNum: '06',
    sectorCode: '06 // SYSTEM PARAMS',
    label: '系统配置',
    subtitle: 'USB 枚举协议、数据链路、Webhook 与推送通道',
  },
  {
    path: '/init-script',
    indexNum: '07',
    sectorCode: '07 // BOOT SEQUENCE',
    label: '开机脚本',
    subtitle: '持久化启动钩子 init.sh 编写与静态安全审计',
  },
  {
    path: '/ota',
    indexNum: '08',
    sectorCode: '08 // FIRMWARE OVERWRITE',
    label: 'OTA 更新',
    subtitle: '全量固件包校验、暂存与热替换升级',
  },
  {
    path: '/at-console',
    indexNum: '09',
    sectorCode: '09 // AT COMMAND BUS',
    label: 'AT 控制台',
    subtitle: '直通调制解调器串口指令交互与串号维护',
  },
  {
    path: '/terminal',
    indexNum: '10',
    sectorCode: '10 // ROOT SHELL',
    label: 'Web 终端',
    subtitle: '嵌入式 Linux 系统级交互终端 (usb0:7681)',
  },
]

export function getRouteMeta(pathname: string): RouteMetaItem {
  const exact = ROUTE_META.find((item) => item.path === pathname)
  if (exact) return exact
  const prefix = ROUTE_META.find((item) => item.path !== '/' && pathname.startsWith(item.path))
  return prefix ?? ROUTE_META[0]
}

const THERMAL_SENSOR_LABELS: Record<string, string> = {
  'soc-thmzone': 'SoC 核心',
  'nrcp-thmzone': '5G 基带',
  'apcpu0-thmzone': 'CPU 核 0',
  'apcpu1-thmzone': 'CPU 核 1',
  'cluster0-thmzone': '计算集群',
  'pa-thmzone': '4G 功放',
  'pa5g-thmzone': '5G 功放',
  'ank0-thmzone': '天线阵 0',
  'ank1-thmzone': '天线阵 1',
}

export function formatThermalSensorName(rawType: string): string {
  const normalized = rawType.trim().toLowerCase()
  if (THERMAL_SENSOR_LABELS[normalized]) {
    return THERMAL_SENSOR_LABELS[normalized]
  }
  return rawType.replace(/-thmzone$/i, '').toUpperCase()
}

export function formatPinStatus(pinRequired?: string): string {
  if (!pinRequired) return '—'
  const val = pinRequired.trim().toLowerCase()
  if (val === 'none' || val === '') return '无 PIN 锁'
  if (val === 'pin' || val === 'sim-pin') return '需验证 PIN'
  if (val === 'puk' || val === 'sim-puk') return '需验证 PUK'
  return pinRequired
}

export function formatOperatorStatus(status?: string): {
  label: string
  tone: 'on' | 'selected' | 'danger' | 'normal'
} {
  const val = (status || '').trim().toLowerCase()
  if (val === 'current') return { label: '当前驻留', tone: 'on' }
  if (val === 'available') return { label: '可用网络', tone: 'selected' }
  if (val === 'forbidden') return { label: '禁止接入', tone: 'danger' }
  return { label: status || '未知', tone: 'normal' }
}

/**
 * Map RSRP (dBm) onto the 6-step Arknights signal tier ramp (without stars)
 */
export function getRsrpTierInfo(rsrpDbm: number | null): {
  tier: string
  label: string
  color: string
  cssColor: string
} {
  if (rsrpDbm === null || Number.isNaN(rsrpDbm)) {
    return { tier: 'T0', label: '无读数', color: AK_COLORS.inkDisabled, cssColor: 'var(--fg-muted)' }
  }
  if (rsrpDbm >= -80) {
    return { tier: 'VI', label: '极佳', color: AK_COLORS.rarity6, cssColor: 'var(--fg-tier-6)' }
  }
  if (rsrpDbm >= -90) {
    return { tier: 'V', label: '优秀', color: AK_COLORS.rarity5, cssColor: 'var(--fg-tier-5)' }
  }
  if (rsrpDbm >= -100) {
    return { tier: 'III', label: '良好', color: AK_COLORS.rarity3, cssColor: 'var(--fg-tier-3)' }
  }
  if (rsrpDbm >= -110) {
    return { tier: 'II', label: '边缘', color: AK_COLORS.rarity2, cssColor: 'var(--fg-tier-2)' }
  }
  return { tier: 'I', label: '极弱', color: AK_COLORS.dangerRed, cssColor: 'var(--fg-tier-1)' }
}
