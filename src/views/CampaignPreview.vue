<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign'
import { useChannelStore } from '@/stores/channel'
import { STATUS_LABELS, STATUS_COLORS, type CampaignStatus } from '@/types'
import {
  Smartphone,
  Bell,
  MessageSquare,
  Monitor,
  Play,
  Pause,
  Square,
  AlertCircle,
  Clock,
  Calendar,
  Layers,
  Edit3,
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const campaignStore = useCampaignStore()
const channelStore = useChannelStore()

const campaignId = computed(() => route.params.id as string)
const campaign = computed(() => campaignStore.getCampaign(campaignId.value))

const activeChannel = ref<string>('all')

const channelTabs = computed(() => {
  if (!campaign.value) return []
  const selectedChannelIds = campaign.value.channelConfigs.map((cc) => cc.channelId)
  return channelStore.allChannels.filter((ch) => selectedChannelIds.includes(ch.id))
})

const channelIconMap: Record<string, typeof Smartphone> = {
  ch1: Smartphone,
  ch2: Bell,
  ch3: MessageSquare,
  ch4: Monitor,
}

const channelCodeMap: Record<string, string> = {
  ch1: 'app_popup',
  ch2: 'push',
  ch3: 'sms',
  ch4: 'web_float',
}

const rulesForChannel = computed(() => {
  if (!campaign.value) return []
  if (activeChannel.value === 'all') return campaign.value.rules
  return campaign.value.rules.filter(
    (r) => r.channelId === '' || r.channelId === activeChannel.value
  )
})

const channelName = computed(() => {
  if (activeChannel.value === 'all') return '全部渠道'
  return channelStore.getChannel(activeChannel.value)?.name || ''
})

const previewStyle = computed(() => {
  const code = activeChannel.value === 'all' ? 'app_popup' : channelCodeMap[activeChannel.value]
  switch (code) {
    case 'app_popup': return 'phone'
    case 'push': return 'notification'
    case 'sms': return 'sms'
    case 'web_float': return 'browser'
    default: return 'phone'
  }
})

const isChannelAvailable = computed(() => {
  if (activeChannel.value === 'all') return true
  return channelStore.getChannel(activeChannel.value)?.available ?? true
})

const statusOverlayText = computed((): string | null => {
  if (!campaign.value) return null
  switch (campaign.value.status) {
    case 'draft': return '活动未上架'
    case 'paused': return '活动已暂停'
    case 'ended': return '活动已结束'
    case 'error': return '活动存在异常'
    default: return null
  }
})

const statusOverlayColor = computed(() => {
  if (!campaign.value) return 'from-slate-900/80'
  switch (campaign.value.status) {
    case 'draft': return 'from-slate-900/80'
    case 'paused': return 'from-amber-900/60'
    case 'ended': return 'from-zinc-900/80'
    case 'error': return 'from-rose-900/60'
    default: return ''
  }
})

function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function isTimeActive(): boolean {
  if (!campaign.value) return false
  const now = Date.now()
  const start = new Date(campaign.value.startTime).getTime()
  const end = new Date(campaign.value.endTime).getTime()
  return now >= start && now <= end
}

function toggleStatus() {
  if (!campaign.value) return
  if (campaign.value.status === 'active') {
    campaignStore.pauseCampaign(campaignId.value)
  } else if (campaign.value.status === 'paused' || campaign.value.status === 'draft') {
    campaignStore.activateCampaign(campaignId.value)
  }
}

function endCampaign() {
  if (confirm('确定要结束此活动吗？')) {
    campaignStore.endCampaign(campaignId.value)
  }
}

const conditionTypeLabels: Record<string, string> = {
  user_tag: '用户标签',
  behavior: '用户行为',
  region: '地域',
  device: '设备类型',
}

const actionTypeLabels: Record<string, string> = {
  coupon: '发券',
  popup: '弹窗',
  redirect: '跳转',
}

const operatorLabels: Record<string, string> = {
  eq: '等于',
  neq: '不等于',
  gt: '大于',
  gte: '大于等于',
  lt: '小于',
  lte: '小于等于',
  contains: '包含',
  not_contains: '不包含',
}
</script>

<template>
  <div class="p-6 max-w-[1200px] mx-auto">
    <div class="flex items-start justify-between mb-5">
      <div>
        <h1 class="text-2xl font-bold text-white">实时预览</h1>
        <p class="text-sm text-slate-400 mt-1">
          {{ campaign?.name || '未知活动' }} — 按渠道查看规则渲染效果
        </p>
      </div>
      <button
        @click="router.push(`/campaigns/${campaignId}/edit`)"
        class="flex items-center gap-1.5 px-3 py-2 bg-slate-700/50 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors"
      >
        <Edit3 class="w-3.5 h-3.5" />
        编辑活动
      </button>
    </div>

    <div v-if="!campaign" class="text-center py-20">
      <p class="text-slate-500">活动不存在</p>
    </div>

    <template v-else>
      <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-4 mb-5">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-4">
            <span
              class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
              :class="STATUS_COLORS[campaign.status]"
            >
              <AlertCircle v-if="campaign.status === 'error'" class="w-3 h-3" />
              {{ STATUS_LABELS[campaign.status] }}
            </span>
            <div class="flex items-center gap-1.5 text-xs text-slate-500">
              <Clock class="w-3.5 h-3.5" />
              <span v-if="isTimeActive()" class="text-emerald-400/80">进行中</span>
              <span v-else class="text-slate-500">{{ isTimeActive() ? '' : '未在有效期' }}</span>
            </div>
            <div class="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar class="w-3.5 h-3.5" />
              {{ formatDate(campaign.startTime) }} ~ {{ formatDate(campaign.endTime) }}
            </div>
            <div class="flex items-center gap-1.5 text-xs text-slate-500">
              <Layers class="w-3.5 h-3.5" />
              {{ campaign.rules.length }} 条规则 · {{ campaign.channelConfigs.length }} 个渠道
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button
              v-if="campaign.status === 'active'"
              @click="toggleStatus"
              class="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 rounded-lg text-xs font-medium transition-colors"
            >
              <Pause class="w-3.5 h-3.5" />
              暂停
            </button>
            <button
              v-if="campaign.status === 'paused' || campaign.status === 'draft'"
              @click="toggleStatus"
              class="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-lg text-xs font-medium transition-colors"
            >
              <Play class="w-3.5 h-3.5" />
              上架
            </button>
            <button
              v-if="campaign.status === 'active' || campaign.status === 'paused'"
              @click="endCampaign"
              class="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 rounded-lg text-xs font-medium transition-colors"
            >
              <Square class="w-3.5 h-3.5" />
              结束
            </button>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2 mb-5 bg-slate-800/30 border border-slate-700/40 rounded-xl p-1.5">
        <button
          @click="activeChannel = 'all'"
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all"
          :class="activeChannel === 'all' ? 'bg-emerald-500/15 text-emerald-400' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/30'"
        >
          全部渠道
        </button>
        <button
          v-for="tab in channelTabs"
          :key="tab.id"
          @click="activeChannel = tab.id"
          class="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all"
          :class="activeChannel === tab.id ? 'bg-emerald-500/15 text-emerald-400' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/30'"
        >
          <component :is="channelIconMap[tab.id] || Smartphone" class="w-3.5 h-3.5" />
          {{ tab.name }}
          <span v-if="!tab.available" class="w-1.5 h-1.5 bg-rose-400 rounded-full"></span>
        </button>
      </div>

      <div class="flex gap-6">
        <div class="flex-1">
          <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl overflow-hidden">
            <div class="px-5 py-3 border-b border-slate-700/40 flex items-center justify-between">
              <span class="text-xs text-slate-500">预览渲染 — {{ channelName }}</span>
              <div class="flex items-center gap-2">
                <span v-if="!isChannelAvailable" class="text-[10px] px-2 py-0.5 bg-rose-500/15 text-rose-400 rounded-full">
                  渠道不可用
                </span>
                <span class="text-[10px] text-slate-600">模拟效果</span>
              </div>
            </div>

            <div class="flex justify-center p-8 min-h-[480px] relative">
              <transition name="overlay-fade">
                <div
                  v-if="statusOverlayText"
                  class="absolute inset-0 z-20 flex items-center justify-center bg-gradient-to-br to-slate-900/90 rounded-b-xl"
                  :class="statusOverlayColor"
                >
                  <div class="text-center">
                    <div class="w-14 h-14 rounded-full mx-auto mb-3 flex items-center justify-center"
                      :class="{
                        'bg-slate-700/50': campaign.status === 'draft' || campaign.status === 'ended',
                        'bg-amber-500/20': campaign.status === 'paused',
                        'bg-rose-500/20': campaign.status === 'error',
                      }"
                    >
                      <Pause v-if="campaign.status === 'paused'" class="w-6 h-6 text-amber-400" />
                      <Square v-else-if="campaign.status === 'ended'" class="w-6 h-6 text-zinc-400" />
                      <AlertCircle v-else-if="campaign.status === 'error'" class="w-6 h-6 text-rose-400" />
                      <Play v-else class="w-6 h-6 text-slate-400" />
                    </div>
                    <p class="text-lg font-semibold text-white mb-1">{{ statusOverlayText }}</p>
                    <p class="text-xs text-slate-400" v-if="campaign.status === 'draft'">活动尚未上架，用户端无法看到此内容</p>
                    <p class="text-xs text-slate-400" v-else-if="campaign.status === 'paused'">活动已暂停投放，恢复后用户可继续看到</p>
                    <p class="text-xs text-slate-400" v-else-if="campaign.status === 'ended'">活动已结束，投放内容已下线</p>
                    <p class="text-xs text-slate-400" v-else-if="campaign.status === 'error'">活动存在配置异常，请检查校验面板</p>
                  </div>
                </div>
              </transition>

              <div
                v-if="!isChannelAvailable"
                class="absolute inset-0 z-10 flex items-center justify-center"
              >
                <div class="text-center">
                  <AlertCircle class="w-10 h-10 text-rose-400/60 mx-auto mb-2" />
                  <p class="text-sm text-rose-300">渠道当前不可用</p>
                  <p class="text-xs text-slate-500 mt-1">该渠道正在维护中，预览仅为历史效果</p>
                </div>
              </div>

              <div
                v-if="previewStyle === 'phone'"
                class="w-[320px] h-[560px] bg-slate-900 rounded-[2rem] border-4 border-slate-700 p-3 relative overflow-hidden"
              >
                <div class="w-20 h-5 bg-slate-800 rounded-full mx-auto mb-3"></div>
                <div class="bg-slate-800/50 rounded-xl p-3 h-full overflow-hidden relative">
                  <div class="text-[10px] text-slate-600 mb-2">APP首页</div>
                  <div class="space-y-2">
                    <div class="h-8 bg-slate-700/50 rounded"></div>
                    <div class="h-8 bg-slate-700/50 rounded"></div>
                    <div class="h-20 bg-slate-700/50 rounded"></div>
                  </div>
                  <div
                    v-for="rule in rulesForChannel.filter((r) => r.actionType === 'popup')"
                    :key="rule.id"
                    class="absolute inset-x-3 top-1/3 bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border border-emerald-500/30 rounded-xl p-4 backdrop-blur-sm"
                  >
                    <div class="text-xs font-medium text-emerald-300 mb-1">{{ rule.actionValue || '弹窗内容' }}</div>
                    <div class="text-[10px] text-slate-400">
                      条件: {{ conditionTypeLabels[rule.type] }} {{ rule.field }} {{ operatorLabels[rule.operator] || rule.operator }} {{ rule.value }}
                    </div>
                    <div class="mt-3 flex gap-2">
                      <div class="px-3 py-1 bg-emerald-500 rounded text-[10px] text-white font-medium">立即参与</div>
                      <div class="px-3 py-1 bg-slate-700/50 rounded text-[10px] text-slate-400">关闭</div>
                    </div>
                  </div>
                  <div
                    v-for="rule in rulesForChannel.filter((r) => r.actionType === 'coupon')"
                    :key="'c_'+rule.id"
                    class="absolute inset-x-3 bottom-6 bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/30 rounded-lg p-3 backdrop-blur-sm"
                  >
                    <div class="text-[10px] font-medium text-amber-300">{{ rule.actionValue || '优惠券' }}</div>
                    <div class="text-[9px] text-slate-500 mt-0.5">条件: {{ conditionTypeLabels[rule.type] }} {{ rule.field }}</div>
                  </div>
                </div>
              </div>

              <div
                v-else-if="previewStyle === 'notification'"
                class="w-[360px] space-y-3 pt-8"
              >
                <div class="bg-slate-800/80 border border-slate-700/50 rounded-xl p-4 backdrop-blur-sm">
                  <div class="flex items-start gap-3">
                    <div class="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Bell class="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <div class="text-xs font-medium text-slate-200 mb-0.5">活动推送</div>
                      <div
                        v-for="rule in rulesForChannel.filter((r) => r.actionType !== 'popup')"
                        :key="rule.id"
                        class="text-[11px] text-slate-400"
                      >
                        {{ rule.actionValue || '推送内容' }}
                      </div>
                    </div>
                  </div>
                  <div class="text-[10px] text-slate-600 mt-2">刚刚</div>
                </div>
                <div
                  v-for="rule in rulesForChannel.filter((r) => r.actionType === 'popup')"
                  :key="rule.id"
                  class="bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border border-emerald-500/20 rounded-xl p-5 text-center"
                >
                  <div class="text-sm font-medium text-emerald-300 mb-2">{{ rule.actionValue || '弹窗' }}</div>
                  <div class="text-xs text-slate-400">
                    {{ conditionTypeLabels[rule.type] }}: {{ rule.field }} {{ operatorLabels[rule.operator] || rule.operator }} {{ rule.value }}
                  </div>
                  <div class="mt-3 inline-block px-4 py-1.5 bg-emerald-500 rounded text-xs text-white font-medium">查看详情</div>
                </div>
                <div
                  v-for="rule in rulesForChannel.filter((r) => r.actionType === 'coupon')"
                  :key="'c_'+rule.id"
                  class="bg-gradient-to-r from-amber-500/10 to-amber-600/5 border border-amber-500/20 rounded-xl p-4 flex items-center gap-3"
                >
                  <div class="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                    <span class="text-amber-400 text-sm font-bold">券</span>
                  </div>
                  <div>
                    <div class="text-xs font-medium text-amber-300">{{ rule.actionValue || '优惠券' }}</div>
                    <div class="text-[10px] text-slate-500">{{ conditionTypeLabels[rule.type] }}: {{ rule.field }}</div>
                  </div>
                </div>
              </div>

              <div
                v-else-if="previewStyle === 'sms'"
                class="w-[320px] space-y-3 pt-8"
              >
                <div class="text-[10px] text-slate-600 mb-1 px-2">短信预览</div>
                <div
                  v-for="rule in rulesForChannel"
                  :key="rule.id"
                  class="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl rounded-tl-sm p-4 max-w-[280px]"
                >
                  <div class="text-xs text-emerald-300 mb-1">{{ rule.actionValue || '短信内容' }}</div>
                  <div class="text-[10px] text-slate-500">
                    条件: {{ conditionTypeLabels[rule.type] }} {{ rule.field }}
                  </div>
                </div>
                <div v-if="rulesForChannel.length === 0" class="text-center py-10">
                  <p class="text-sm text-slate-500">该渠道暂无规则</p>
                </div>
              </div>

              <div
                v-else-if="previewStyle === 'browser'"
                class="w-[440px]"
              >
                <div class="bg-slate-800 rounded-t-lg border border-slate-700/50 border-b-0 p-2 flex items-center gap-2">
                  <div class="flex gap-1.5">
                    <div class="w-2.5 h-2.5 bg-rose-500/60 rounded-full"></div>
                    <div class="w-2.5 h-2.5 bg-amber-500/60 rounded-full"></div>
                    <div class="w-2.5 h-2.5 bg-emerald-500/60 rounded-full"></div>
                  </div>
                  <div class="flex-1 bg-slate-900/50 rounded px-2 py-0.5 text-[10px] text-slate-500">www.example.com</div>
                </div>
                <div class="bg-slate-900/50 border border-slate-700/50 border-t-0 rounded-b-lg p-4 min-h-[400px] relative">
                  <div class="space-y-2 mb-4">
                    <div class="h-6 bg-slate-700/30 rounded w-3/4"></div>
                    <div class="h-4 bg-slate-700/20 rounded w-1/2"></div>
                  </div>
                  <div
                    v-for="rule in rulesForChannel.filter((r) => r.actionType === 'popup' || r.actionType === 'redirect')"
                    :key="rule.id"
                    class="absolute bottom-4 right-4 w-48 bg-gradient-to-br from-emerald-500/15 to-emerald-600/5 border border-emerald-500/30 rounded-xl p-4 backdrop-blur-sm shadow-xl"
                  >
                    <div class="text-xs font-medium text-emerald-300 mb-1">{{ rule.actionValue || '浮层内容' }}</div>
                    <div class="text-[10px] text-slate-500 mb-2">
                      {{ conditionTypeLabels[rule.type] }}: {{ rule.field }}
                    </div>
                    <div class="px-3 py-1 bg-emerald-500 rounded text-[10px] text-white font-medium text-center">了解详情</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="w-72 flex-shrink-0 space-y-4">
          <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl sticky top-6">
            <div class="px-4 py-3 border-b border-slate-700/40 flex items-center justify-between">
              <span class="text-xs font-medium text-slate-400">规则列表</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded-full"
                :class="rulesForChannel.length > 0 ? 'bg-sky-500/15 text-sky-400' : 'bg-slate-700/50 text-slate-500'">
                {{ rulesForChannel.length }}
              </span>
            </div>
            <div class="p-3 max-h-[360px] overflow-y-auto">
              <div
                v-for="rule in rulesForChannel"
                :key="rule.id"
                class="mb-2 p-3 bg-slate-900/40 border border-slate-700/30 rounded-lg"
              >
                <div class="flex items-center gap-1.5 mb-1.5">
                  <span class="text-[10px] px-1.5 py-0.5 bg-sky-500/15 text-sky-400 rounded">
                    {{ conditionTypeLabels[rule.type] || rule.type }}
                  </span>
                  <span class="text-[10px] px-1.5 py-0.5 bg-amber-500/15 text-amber-400 rounded">
                    {{ actionTypeLabels[rule.actionType] || rule.actionType }}
                  </span>
                </div>
                <div class="text-[11px] text-slate-400">
                  {{ rule.field || '未设置字段' }} {{ operatorLabels[rule.operator] || '?' }} {{ rule.value || '未设置值' }}
                </div>
                <div class="text-[11px] text-emerald-400/70 mt-1">
                  → {{ rule.actionValue || '未设置动作值' }}
                </div>
              </div>
              <div v-if="rulesForChannel.length === 0" class="text-center py-6">
                <p class="text-xs text-slate-500">该渠道暂无规则</p>
              </div>
            </div>
          </div>

          <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-4">
            <div class="text-xs font-medium text-slate-400 mb-3">渠道覆盖</div>
            <div class="space-y-2">
              <div
                v-for="ch in channelTabs"
                :key="ch.id"
                class="flex items-center justify-between py-1.5"
              >
                <div class="flex items-center gap-2">
                  <component :is="channelIconMap[ch.id] || Smartphone" class="w-3.5 h-3.5" :class="ch.available ? 'text-emerald-400' : 'text-rose-400'" />
                  <span class="text-xs" :class="ch.available ? 'text-slate-300' : 'text-slate-500'">{{ ch.name }}</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <span class="text-[10px] text-slate-500">
                    {{ campaign.rules.filter((r) => r.channelId === ch.id).length }} 规则
                  </span>
                  <span v-if="!ch.available" class="w-1.5 h-1.5 bg-rose-400 rounded-full"></span>
                </div>
              </div>
              <div v-if="channelTabs.length === 0" class="text-[11px] text-slate-600">未选择投放渠道</div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.overlay-fade-enter-active,
.overlay-fade-leave-active {
  transition: opacity 0.3s ease, backdrop-filter 0.3s ease;
}
.overlay-fade-enter-from,
.overlay-fade-leave-to {
  opacity: 0;
}
</style>
