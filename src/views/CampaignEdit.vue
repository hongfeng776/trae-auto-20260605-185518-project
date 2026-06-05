<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign'
import { useChannelStore } from '@/stores/channel'
import { validateCampaign, canActivate, hasErrors } from '@/utils/validators'
import type { Campaign, Rule, ChannelConfig, ValidationIssue, RuleConditionType, RuleActionType } from '@/types'
import { CONDITION_TYPE_LABELS, ACTION_TYPE_LABELS, OPERATOR_OPTIONS } from '@/types'
import {
  Save,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Shield,
  Smartphone,
  Bell,
  MessageSquare,
  Monitor,
  Lightbulb,
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const campaignStore = useCampaignStore()
const channelStore = useChannelStore()

const isNew = computed(() => route.path === '/campaigns/create')
const campaignId = computed(() => route.params.id as string)

const form = ref<Partial<Campaign>>({
  name: '',
  description: '',
  priority: 10,
  startTime: '',
  endTime: '',
  rules: [],
  channelConfigs: [],
})

const validationIssues = ref<ValidationIssue[]>([])
const showValidation = ref(true)
const expandedChannels = ref<Set<string>>(new Set())
const ruleChannelFilter = ref<string>('all')

const selectedChannelIds = computed(() =>
  (form.value.channelConfigs || []).map((cc) => cc.channelId)
)

const filteredRules = computed(() => {
  if (!form.value.rules) return []
  if (ruleChannelFilter.value === 'all') return form.value.rules
  return form.value.rules.filter(
    (r) => r.channelId === '' || r.channelId === ruleChannelFilter.value
  )
})

function getRuleChannelCount(channelId: string): number {
  if (!form.value.rules) return 0
  return form.value.rules.filter((r) => r.channelId === channelId).length
}

function getChannelDisplayName(channelId: string): string {
  if (!channelId) return '全部渠道'
  return channelStore.getChannel(channelId)?.name || '未知渠道'
}

watch(
  () => campaignId.value,
  (id) => {
    if (!isNew.value && id) {
      const c = campaignStore.getCampaign(id)
      if (c) {
        form.value = JSON.parse(JSON.stringify(c))
      }
    }
  },
  { immediate: true }
)

watch(
  form,
  () => {
    const c = form.value as Campaign
    if (c) {
      validationIssues.value = validateCampaign(c, channelStore.allChannels)
    }
  },
  { deep: true }
)

const errorCount = computed(() => validationIssues.value.filter((i) => i.severity === 'error').length)
const warningCount = computed(() => validationIssues.value.filter((i) => i.severity === 'warning').length)

const channelIconMap: Record<string, typeof Smartphone> = {
  ch1: Smartphone,
  ch2: Bell,
  ch3: MessageSquare,
  ch4: Monitor,
}

function getChannelIcon(channelId: string) {
  return channelIconMap[channelId] || Smartphone
}

function addRule() {
  if (!form.value.rules) form.value.rules = []
  form.value.rules.push({
    id: `r_${Date.now()}`,
    campaignId: campaignId.value || '',
    type: 'user_tag',
    field: '',
    operator: '',
    value: '',
    actionType: 'popup',
    actionValue: '',
    channelId: '',
  })
}

function removeRule(index: number) {
  form.value.rules?.splice(index, 1)
}

function toggleChannel(channelId: string) {
  if (!form.value.channelConfigs) form.value.channelConfigs = []
  const idx = form.value.channelConfigs.findIndex((cc) => cc.channelId === channelId)
  if (idx >= 0) {
    form.value.channelConfigs.splice(idx, 1)
    expandedChannels.value.delete(channelId)
    if (ruleChannelFilter.value === channelId) {
      ruleChannelFilter.value = 'all'
    }
    if (form.value.rules) {
      form.value.rules.forEach((r) => {
        if (r.channelId === channelId) {
          r.channelId = ''
        }
      })
    }
  } else {
    form.value.channelConfigs.push({
      id: `cc_${Date.now()}`,
      campaignId: campaignId.value || '',
      channelId,
      displayDuration: 5,
      frequencyCap: 3,
      materialSize: '750x400',
      extraParams: {},
    })
    expandedChannels.value.add(channelId)
  }
}

function isChannelSelected(channelId: string): boolean {
  return !!form.value.channelConfigs?.some((cc) => cc.channelId === channelId)
}

function toggleChannelExpand(channelId: string) {
  if (expandedChannels.value.has(channelId)) {
    expandedChannels.value.delete(channelId)
  } else {
    expandedChannels.value = new Set([...expandedChannels.value, channelId])
  }
}

function getChannelConfig(channelId: string): ChannelConfig | undefined {
  return form.value.channelConfigs?.find((cc) => cc.channelId === channelId)
}

function save() {
  if (isNew.value) {
    const c = campaignStore.createCampaign(form.value as Campaign)
    router.push(`/campaigns/${c.id}/edit`)
  } else {
    campaignStore.updateCampaign(campaignId.value, form.value as Campaign)
  }
}

function tryActivate() {
  const c = form.value as Campaign
  const blockers = canActivate(c, channelStore.allChannels)
  if (blockers.length > 0) {
    validationIssues.value = [...validationIssues.value, ...blockers]
    showValidation.value = true
    return
  }
  if (isNew.value) {
    const created = campaignStore.createCampaign(form.value as Campaign)
    campaignStore.activateCampaign(created.id)
    router.push('/campaigns')
  } else {
    campaignStore.updateCampaign(campaignId.value, form.value as Campaign)
    campaignStore.activateCampaign(campaignId.value)
    router.push('/campaigns')
  }
}
</script>

<template>
  <div class="p-6 max-w-[1400px] mx-auto flex gap-6">
    <div class="flex-1 min-w-0">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-white">{{ isNew ? '新建活动' : '编辑活动' }}</h1>
          <p class="text-sm text-slate-400 mt-1">配置活动基础信息、投放规则与渠道参数</p>
        </div>
        <div class="flex items-center gap-3">
          <button
            @click="save"
            class="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-sm font-medium transition-colors"
          >
            <Save class="w-4 h-4 inline mr-1.5 -mt-0.5" />
            保存草稿
          </button>
          <button
            @click="tryActivate"
            class="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-emerald-500/20"
          >
            保存并上架
          </button>
        </div>
      </div>

      <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5 mb-5">
        <h2 class="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <div class="w-1 h-4 bg-emerald-500 rounded-full"></div>
          基础信息
        </h2>
        <div class="grid grid-cols-2 gap-4">
          <div class="col-span-2">
            <label class="block text-xs text-slate-400 mb-1.5">活动名称 <span class="text-rose-400">*</span></label>
            <input
              v-model="form.name"
              type="text"
              placeholder="请输入活动名称"
              class="w-full px-3 py-2.5 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
            />
          </div>
          <div class="col-span-2">
            <label class="block text-xs text-slate-400 mb-1.5">活动描述</label>
            <textarea
              v-model="form.description"
              placeholder="请输入活动描述"
              rows="2"
              class="w-full px-3 py-2.5 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all resize-none"
            />
          </div>
          <div>
            <label class="block text-xs text-slate-400 mb-1.5">开始时间 <span class="text-rose-400">*</span></label>
            <input
              v-model="form.startTime"
              type="datetime-local"
              class="w-full px-3 py-2.5 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
            />
          </div>
          <div>
            <label class="block text-xs text-slate-400 mb-1.5">结束时间 <span class="text-rose-400">*</span></label>
            <input
              v-model="form.endTime"
              type="datetime-local"
              class="w-full px-3 py-2.5 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
            />
          </div>
          <div>
            <label class="block text-xs text-slate-400 mb-1.5">优先级</label>
            <input
              v-model.number="form.priority"
              type="number"
              min="1"
              max="100"
              class="w-full px-3 py-2.5 bg-slate-900/50 border border-slate-700/50 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
            />
          </div>
        </div>
      </div>

      <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5 mb-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <div class="w-1 h-4 bg-sky-500 rounded-full"></div>
            规则引擎
          </h2>
          <button
            @click="addRule"
            class="flex items-center gap-1.5 px-3 py-1.5 bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 rounded-lg text-xs font-medium transition-colors"
          >
            <Plus class="w-3.5 h-3.5" />
            添加规则
          </button>
        </div>

        <div class="flex items-center gap-1.5 mb-4 bg-slate-900/40 border border-slate-700/30 rounded-lg p-1">
          <button
            @click="ruleChannelFilter = 'all'"
            class="px-3 py-1.5 rounded-md text-xs font-medium transition-all"
            :class="ruleChannelFilter === 'all' ? 'bg-sky-500/15 text-sky-400' : 'text-slate-500 hover:text-slate-300'"
          >
            全部
            <span class="ml-1 text-[10px]" :class="ruleChannelFilter === 'all' ? 'text-sky-400/70' : 'text-slate-600'">
              {{ form.rules?.length || 0 }}
            </span>
          </button>
          <button
            v-for="chId in selectedChannelIds"
            :key="chId"
            @click="ruleChannelFilter = chId"
            class="flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all"
            :class="ruleChannelFilter === chId ? 'bg-sky-500/15 text-sky-400' : 'text-slate-500 hover:text-slate-300'"
          >
            <component :is="getChannelIcon(chId)" class="w-3 h-3" />
            {{ channelStore.getChannel(chId)?.name || '未知' }}
            <span class="text-[10px]" :class="ruleChannelFilter === chId ? 'text-sky-400/70' : 'text-slate-600'">
              {{ getRuleChannelCount(chId) }}
            </span>
          </button>
          <span v-if="selectedChannelIds.length === 0" class="px-3 py-1.5 text-xs text-slate-600">
            请先选择投放渠道
          </span>
        </div>

        <div v-if="!form.rules || form.rules.length === 0" class="text-center py-10">
          <p class="text-sm text-slate-500">暂无规则，点击"添加规则"开始配置</p>
        </div>

        <div v-if="form.rules && form.rules.length > 0 && filteredRules.length === 0" class="text-center py-8">
          <p class="text-sm text-slate-500">当前渠道筛选下无匹配规则</p>
          <p class="text-xs text-slate-600 mt-1">切换其他渠道或选择"全部"查看</p>
        </div>

        <div v-for="(rule, index) in filteredRules" :key="rule.id" class="mb-3 last:mb-0">
          <div
            class="bg-slate-900/40 border rounded-lg p-4 transition-all"
            :class="rule.channelId && !selectedChannelIds.includes(rule.channelId)
              ? 'border-amber-500/40 bg-amber-500/5'
              : rule.channelId
                ? 'border-sky-500/20'
                : 'border-slate-700/30'"
          >
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2">
                <span class="text-xs font-medium text-slate-400">规则 {{ form.rules?.indexOf(rule) + 1 }}</span>
                <span v-if="rule.channelId" class="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-sky-500/10 text-sky-400">
                  <component :is="getChannelIcon(rule.channelId)" class="w-2.5 h-2.5" />
                  {{ getChannelDisplayName(rule.channelId) }}
                </span>
                <span v-else class="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-700/50 text-slate-500">
                  全部渠道
                </span>
              </div>
              <button
                @click="removeRule(form.rules!.indexOf(rule))"
                class="p-1 rounded text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            </div>
            <div class="grid grid-cols-4 gap-3 mb-3">
              <div>
                <label class="block text-[10px] text-slate-500 mb-1">条件类型</label>
                <select
                  v-model="rule.type"
                  class="w-full px-2 py-1.5 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 transition-all"
                >
                  <option v-for="(label, key) in CONDITION_TYPE_LABELS" :key="key" :value="key">
                    {{ label }}
                  </option>
                </select>
              </div>
              <div>
                <label class="block text-[10px] text-slate-500 mb-1">条件字段</label>
                <input
                  v-model="rule.field"
                  type="text"
                  placeholder="字段名"
                  class="w-full px-2 py-1.5 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-all"
                />
              </div>
              <div>
                <label class="block text-[10px] text-slate-500 mb-1">运算符</label>
                <select
                  v-model="rule.operator"
                  class="w-full px-2 py-1.5 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 transition-all"
                >
                  <option value="">请选择</option>
                  <option v-for="op in OPERATOR_OPTIONS" :key="op.value" :value="op.value">
                    {{ op.label }}
                  </option>
                </select>
              </div>
              <div>
                <label class="block text-[10px] text-slate-500 mb-1">条件值</label>
                <input
                  v-model="rule.value"
                  type="text"
                  placeholder="值"
                  class="w-full px-2 py-1.5 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-all"
                />
              </div>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="block text-[10px] text-slate-500 mb-1">执行动作</label>
                <select
                  v-model="rule.actionType"
                  class="w-full px-2 py-1.5 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 transition-all"
                >
                  <option v-for="(label, key) in ACTION_TYPE_LABELS" :key="key" :value="key">
                    {{ label }}
                  </option>
                </select>
              </div>
              <div>
                <label class="block text-[10px] text-slate-500 mb-1">动作内容</label>
                <input
                  v-model="rule.actionValue"
                  type="text"
                  placeholder="如：满200减50券"
                  class="w-full px-2 py-1.5 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-all"
                />
              </div>
              <div>
                <label class="block text-[10px] text-slate-500 mb-1">关联渠道</label>
                <select
                  v-model="rule.channelId"
                  class="w-full px-2 py-1.5 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 transition-all"
                >
                  <option value="">全部渠道</option>
                  <option
                    v-for="chId in selectedChannelIds"
                    :key="chId"
                    :value="chId"
                  >
                    {{ channelStore.getChannel(chId)?.name || '未知' }}
                  </option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5">
        <h2 class="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <div class="w-1 h-4 bg-amber-500 rounded-full"></div>
          投放渠道
        </h2>

        <div class="grid grid-cols-2 gap-3">
          <div
            v-for="channel in channelStore.allChannels"
            :key="channel.id"
            class="border rounded-xl p-4 cursor-pointer transition-all duration-200"
            :class="
              isChannelSelected(channel.id)
                ? channel.available
                  ? 'border-emerald-500/50 bg-emerald-500/5 shadow-lg shadow-emerald-500/5'
                  : 'border-rose-500/50 bg-rose-500/5'
                : 'border-slate-700/40 bg-slate-900/30 hover:border-slate-600'
            "
            @click="toggleChannel(channel.id)"
          >
            <div class="flex items-center justify-between mb-2">
              <div class="flex items-center gap-2.5">
                <component :is="getChannelIcon(channel.id)" class="w-4.5 h-4.5" :class="isChannelSelected(channel.id) ? 'text-emerald-400' : 'text-slate-500'" style="width:18px;height:18px" />
                <span class="text-sm font-medium" :class="isChannelSelected(channel.id) ? 'text-slate-200' : 'text-slate-400'">
                  {{ channel.name }}
                </span>
              </div>
              <div class="flex items-center gap-2">
                <span
                  v-if="isChannelSelected(channel.id) && getRuleChannelCount(channel.id) > 0"
                  class="text-[10px] px-1.5 py-0.5 bg-sky-500/15 text-sky-400 rounded-full"
                >
                  {{ getRuleChannelCount(channel.id) }} 条规则
                </span>
                <span
                  v-if="!channel.available"
                  class="text-[10px] px-1.5 py-0.5 bg-rose-500/20 text-rose-400 rounded-full"
                >
                  不可用
                </span>
                <div
                  class="w-4 h-4 rounded border-2 flex items-center justify-center transition-all"
                  :class="isChannelSelected(channel.id) ? 'border-emerald-500 bg-emerald-500' : 'border-slate-600'"
                >
                  <svg v-if="isChannelSelected(channel.id)" class="w-2.5 h-2.5 text-white" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6L5 9L10 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </div>
              </div>
            </div>
            <p class="text-[11px] text-slate-500 leading-relaxed">{{ channel.description }}</p>

            <transition name="expand">
              <div
                v-if="isChannelSelected(channel.id) && expandedChannels.has(channel.id)"
                class="mt-3 pt-3 border-t border-slate-700/30 space-y-2"
                @click.stop
              >
                <div class="grid grid-cols-3 gap-2">
                  <div>
                    <label class="block text-[10px] text-slate-500 mb-1">展示时长(秒)</label>
                    <input
                      :value="getChannelConfig(channel.id)?.displayDuration"
                      @input="(e: Event) => { const cc = getChannelConfig(channel.id); if(cc) cc.displayDuration = Number((e.target as HTMLInputElement).value) }"
                      type="number"
                      min="0"
                      class="w-full px-2 py-1 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 transition-all"
                    />
                  </div>
                  <div>
                    <label class="block text-[10px] text-slate-500 mb-1">频次限制(次/人)</label>
                    <input
                      :value="getChannelConfig(channel.id)?.frequencyCap"
                      @input="(e: Event) => { const cc = getChannelConfig(channel.id); if(cc) cc.frequencyCap = Number((e.target as HTMLInputElement).value) }"
                      type="number"
                      min="0"
                      class="w-full px-2 py-1 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 transition-all"
                    />
                  </div>
                  <div>
                    <label class="block text-[10px] text-slate-500 mb-1">素材尺寸</label>
                    <input
                      :value="getChannelConfig(channel.id)?.materialSize"
                      @input="(e: Event) => { const cc = getChannelConfig(channel.id); if(cc) cc.materialSize = (e.target as HTMLInputElement).value }"
                      type="text"
                      placeholder="如750x400"
                      class="w-full px-2 py-1 bg-slate-800/60 border border-slate-700/40 rounded text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-all"
                    />
                  </div>
                </div>
              </div>
            </transition>

            <button
              v-if="isChannelSelected(channel.id)"
              @click.stop="toggleChannelExpand(channel.id)"
              class="mt-2 flex items-center gap-1 text-[10px] text-slate-500 hover:text-emerald-400 transition-colors"
            >
              <component :is="expandedChannels.has(channel.id) ? ChevronUp : ChevronDown" class="w-3 h-3" />
              {{ expandedChannels.has(channel.id) ? '收起参数' : '展开参数' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div
      class="w-80 flex-shrink-0 transition-all duration-300"
      :class="showValidation ? '' : 'w-10'"
    >
      <div class="sticky top-6">
        <div class="bg-slate-800/50 border border-slate-700/40 rounded-xl overflow-hidden">
          <div
            class="flex items-center justify-between px-4 py-3 border-b border-slate-700/40 cursor-pointer hover:bg-slate-700/20 transition-colors"
            @click="showValidation = !showValidation"
          >
            <div class="flex items-center gap-2">
              <Shield class="w-4 h-4" :class="errorCount > 0 ? 'text-rose-400' : 'text-emerald-400'" />
              <span class="text-sm font-medium text-slate-200">校验面板</span>
            </div>
            <div class="flex items-center gap-2">
              <span v-if="errorCount > 0" class="text-[10px] px-1.5 py-0.5 bg-rose-500/20 text-rose-400 rounded-full">
                {{ errorCount }} 错误
              </span>
              <span v-if="warningCount > 0" class="text-[10px] px-1.5 py-0.5 bg-amber-500/20 text-amber-400 rounded-full">
                {{ warningCount }} 警告
              </span>
              <span v-if="errorCount === 0 && warningCount === 0" class="text-[10px] px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full">
                通过
              </span>
            </div>
          </div>

          <div v-if="showValidation" class="p-4 max-h-[calc(100vh-200px)] overflow-y-auto">
            <div v-if="validationIssues.length === 0" class="text-center py-6">
              <CheckCircle2 class="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p class="text-sm text-emerald-400">所有校验已通过</p>
            </div>

            <div
              v-for="issue in validationIssues"
              :key="issue.id"
              class="mb-2.5 p-3 rounded-lg border transition-all"
              :class="
                issue.severity === 'error'
                  ? 'bg-rose-500/5 border-rose-500/20'
                  : 'bg-amber-500/5 border-amber-500/20'
              "
            >
              <div class="flex items-start gap-2">
                <XCircle v-if="issue.severity === 'error'" class="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
                <AlertTriangle v-else class="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <div class="min-w-0">
                  <p class="text-xs font-medium" :class="issue.severity === 'error' ? 'text-rose-300' : 'text-amber-300'">
                    {{ issue.message }}
                  </p>
                  <div class="flex items-start gap-1 mt-1.5">
                    <Lightbulb class="w-3 h-3 text-slate-500 mt-0.5 flex-shrink-0" />
                    <p class="text-[11px] text-slate-500">{{ issue.suggestion }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.expand-enter-active,
.expand-leave-active {
  transition: all 0.2s ease;
  overflow: hidden;
}
.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}
</style>
