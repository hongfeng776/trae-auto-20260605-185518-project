export const CAMPAIGN_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  PAUSED: 'paused',
  ENDED: 'ended',
  ERROR: 'error',
} as const

export type CampaignStatus = (typeof CAMPAIGN_STATUS)[keyof typeof CAMPAIGN_STATUS]

export const RULE_CONDITION_TYPES = {
  USER_TAG: 'user_tag',
  BEHAVIOR: 'behavior',
  REGION: 'region',
  DEVICE: 'device',
} as const

export type RuleConditionType = (typeof RULE_CONDITION_TYPES)[keyof typeof RULE_CONDITION_TYPES]

export const RULE_ACTION_TYPES = {
  COUPON: 'coupon',
  POPUP: 'popup',
  REDIRECT: 'redirect',
} as const

export type RuleActionType = (typeof RULE_ACTION_TYPES)[keyof typeof RULE_ACTION_TYPES]

export const CHANNEL_CODES = {
  APP_POPUP: 'app_popup',
  PUSH: 'push',
  SMS: 'sms',
  WEB_FLOAT: 'web_float',
} as const

export type ChannelCode = (typeof CHANNEL_CODES)[keyof typeof CHANNEL_CODES]

export const VALIDATION_SEVERITY = {
  ERROR: 'error',
  WARNING: 'warning',
} as const

export type ValidationSeverity = (typeof VALIDATION_SEVERITY)[keyof typeof VALIDATION_SEVERITY]

export interface Campaign {
  id: string
  name: string
  description: string
  status: CampaignStatus
  priority: number
  startTime: string
  endTime: string
  createdAt: string
  updatedAt: string
  rules: Rule[]
  channelConfigs: ChannelConfig[]
}

export interface Rule {
  id: string
  campaignId: string
  type: RuleConditionType
  field: string
  operator: string
  value: string
  actionType: RuleActionType
  actionValue: string
  channelId: string
}

export interface Channel {
  id: string
  name: string
  code: ChannelCode
  available: boolean
  icon: string
  description: string
}

export interface ChannelConfig {
  id: string
  campaignId: string
  channelId: string
  displayDuration: number
  frequencyCap: number
  materialSize: string
  extraParams: Record<string, unknown>
}

export interface CampaignStats {
  campaignId: string
  pv: number
  uv: number
  clicks: number
  conversions: number
  ctr: number
  cvr: number
  dailyStats: DailyStat[]
  channelStats: ChannelStat[]
}

export interface DailyStat {
  date: string
  pv: number
  uv: number
  clicks: number
  conversions: number
}

export interface ChannelStat {
  channelId: string
  channelName: string
  pv: number
  uv: number
  clicks: number
  conversions: number
}

export interface ValidationIssue {
  id: string
  severity: ValidationSeverity
  message: string
  suggestion: string
  field?: string
}

export const STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: '草稿',
  active: '进行中',
  paused: '已暂停',
  ended: '已结束',
  error: '异常',
}

export const STATUS_COLORS: Record<CampaignStatus, string> = {
  draft: 'bg-slate-500/20 text-slate-300',
  active: 'bg-emerald-500/20 text-emerald-400',
  paused: 'bg-amber-500/20 text-amber-400',
  ended: 'bg-zinc-500/20 text-zinc-400',
  error: 'bg-rose-500/20 text-rose-400',
}

export const CONDITION_TYPE_LABELS: Record<RuleConditionType, string> = {
  user_tag: '用户标签',
  behavior: '用户行为',
  region: '地域',
  device: '设备类型',
}

export const ACTION_TYPE_LABELS: Record<RuleActionType, string> = {
  coupon: '发券',
  popup: '弹窗',
  redirect: '跳转',
}

export const OPERATOR_OPTIONS = [
  { value: 'eq', label: '等于' },
  { value: 'neq', label: '不等于' },
  { value: 'gt', label: '大于' },
  { value: 'lt', label: '小于' },
  { value: 'contains', label: '包含' },
  { value: 'not_contains', label: '不包含' },
]
