import type { Campaign, Channel, ValidationIssue, ValidationSeverity } from '@/types'

let issueId = 0

function createIssue(severity: ValidationSeverity, message: string, suggestion: string, field?: string): ValidationIssue {
  return { id: `vi_${++issueId}`, severity, message, suggestion, field }
}

export function validateCampaign(campaign: Campaign, channels: Channel[]): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  if (!campaign.name || campaign.name.trim() === '') {
    issues.push(createIssue('error', '活动名称为空', '请输入活动名称', 'name'))
  }

  if (!campaign.startTime || !campaign.endTime) {
    issues.push(createIssue('error', '活动时间未设置', '请设置活动起止时间', 'startTime'))
  } else if (new Date(campaign.endTime) <= new Date(campaign.startTime)) {
    issues.push(createIssue('error', '结束时间早于开始时间', '结束时间必须晚于开始时间', 'endTime'))
  }

  if (campaign.rules.length === 0) {
    issues.push(createIssue('warning', '未添加任何规则', '建议至少添加一条规则', 'rules'))
  }

  campaign.rules.forEach((rule, index) => {
    if (!rule.field || rule.field.trim() === '') {
      issues.push(createIssue('error', `规则${index + 1}条件字段缺失`, '请补充完整的条件信息', `rules.${index}.field`))
    }
    if (!rule.operator || rule.operator.trim() === '') {
      issues.push(createIssue('error', `规则${index + 1}条件运算符缺失`, '请选择条件运算符', `rules.${index}.operator`))
    }
    if (!rule.value || rule.value.trim() === '') {
      issues.push(createIssue('error', `规则${index + 1}条件值缺失`, '请输入条件值', `rules.${index}.value`))
    }
    if (!rule.actionType || rule.actionType.trim() === '') {
      issues.push(createIssue('error', `规则${index + 1}动作未配置`, '请为规则配置执行动作', `rules.${index}.actionType`))
    }
    if (!rule.actionValue || rule.actionValue.trim() === '') {
      issues.push(createIssue('warning', `规则${index + 1}动作值未设置`, '建议设置动作的具体内容', `rules.${index}.actionValue`))
    }
  })

  if (campaign.channelConfigs.length === 0) {
    issues.push(createIssue('warning', '未选择投放渠道', '建议至少选择一个投放渠道', 'channelConfigs'))
  }

  campaign.channelConfigs.forEach((config) => {
    const channel = channels.find((ch) => ch.id === config.channelId)
    if (channel && !channel.available) {
      issues.push(createIssue('error', `渠道"${channel.name}"当前不可用`, '请取消选择或联系管理员恢复渠道', `channelConfigs.${config.channelId}`))
    }
    if (config.displayDuration <= 0 && config.channelId !== 'ch3') {
      issues.push(createIssue('warning', `渠道${channel?.name || config.channelId}展示时长未设置`, '建议配置展示时长参数'))
    }
    if (config.frequencyCap <= 0) {
      issues.push(createIssue('warning', `渠道${channel?.name || config.channelId}频次限制未设置`, '建议配置频次限制参数'))
    }
  })

  return issues
}

export function canActivate(campaign: Campaign, channels: Channel[]): ValidationIssue[] {
  const issues = validateCampaign(campaign, channels)
  const blockers: ValidationIssue[] = []

  if (!campaign.startTime || !campaign.endTime) {
    blockers.push(createIssue('error', '活动时间未设置，无法上架', '请先设置活动起止时间'))
  }
  if (campaign.rules.length === 0) {
    blockers.push(createIssue('error', '活动未配置任何规则，无法上架', '请至少添加一条规则'))
  }
  if (campaign.channelConfigs.length === 0) {
    blockers.push(createIssue('error', '活动未选择投放渠道，无法上架', '请至少选择一个投放渠道'))
  }

  const hasErrors = issues.some((i) => i.severity === 'error')
  if (hasErrors && blockers.length === 0) {
    blockers.push(createIssue('error', '存在未解决的错误项，无法上架', '请先修复所有错误'))
  }

  return blockers
}

export function hasErrors(issues: ValidationIssue[]): boolean {
  return issues.some((i) => i.severity === 'error')
}
