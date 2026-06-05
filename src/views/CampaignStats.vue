<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign'
import { useChannelStore } from '@/stores/channel'
import { useStatsStore } from '@/stores/stats'
import { STATUS_LABELS, STATUS_COLORS, type CampaignStats } from '@/types'
import {
  Eye,
  Users,
  MousePointerClick,
  Target,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Activity,
  AlertCircle,
  Pause,
  Play,
  Square,
  Clock,
  Calendar,
  Layers,
  Smartphone,
  Bell,
  MessageSquare,
  Monitor,
  RefreshCw,
  Edit3,
} from 'lucide-vue-next'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Line, Bar } from 'vue-chartjs'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler)

const route = useRoute()
const router = useRouter()
const campaignStore = useCampaignStore()
const channelStore = useChannelStore()
const statsStore = useStatsStore()

const campaignId = computed(() => route.params.id as string)
const campaign = computed(() => campaignStore.getCampaign(campaignId.value))
const stats = ref<CampaignStats | null>(null)

onMounted(() => {
  if (campaignId.value) {
    stats.value = statsStore.getStats(campaignId.value) || statsStore.generateMockStats(campaignId.value)
  }
})

watch(campaignId, (id) => {
  if (id) {
    stats.value = statsStore.getStats(id) || statsStore.generateMockStats(id)
  }
})

watch(() => campaign.value?.status, (status, oldStatus) => {
  if (status && oldStatus && status !== oldStatus) {
    if (status === 'active' && stats.value) {
      const multiplier = 1 + Math.random() * 0.1
      stats.value.pv = Math.round(stats.value.pv * multiplier)
      stats.value.uv = Math.round(stats.value.uv * multiplier)
      stats.value.clicks = Math.round(stats.value.clicks * multiplier)
      stats.value.conversions = Math.round(stats.value.conversions * multiplier)
      stats.value.ctr = Math.round((stats.value.clicks / stats.value.pv) * 10000) / 100
      stats.value.cvr = Math.round((stats.value.conversions / stats.value.clicks) * 10000) / 100
    }
  }
})

function formatNum(n: number): string {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K'
  return String(n)
}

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

const statusBanner = computed((): { text: string; type: string } | null => {
  if (!campaign.value) return null
  switch (campaign.value.status) {
    case 'draft': return { text: '活动尚未上架，数据为预估值', type: 'slate' }
    case 'paused': return { text: '活动已暂停，数据停止更新', type: 'amber' }
    case 'ended': return { text: '活动已结束，以下为最终数据', type: 'zinc' }
    case 'error': return { text: '活动存在异常，数据可能不完整', type: 'rose' }
    default: return null
  }
})

const effectiveStats = computed((): CampaignStats | null => {
  if (!stats.value) return null
  if (campaign.value?.status === 'draft') {
    return {
      ...stats.value,
      pv: 0,
      uv: 0,
      clicks: 0,
      conversions: 0,
      ctr: 0,
      cvr: 0,
      dailyStats: stats.value.dailyStats.map((d) => ({
        ...d,
        pv: 0, uv: 0, clicks: 0, conversions: 0,
      })),
    }
  }
  return stats.value
})

const syncedChannelStats = computed(() => {
  if (!campaign.value || !stats.value) return []
  const configs = campaign.value.channelConfigs
  const existingChannelStats = stats.value.channelStats || []

  return configs.map((cc) => {
    const existing = existingChannelStats.find((cs) => cs.channelId === cc.channelId)
    if (existing) return existing
    const channel = channelStore.getChannel(cc.channelId)
    return {
      channelId: cc.channelId,
      channelName: channel?.name || '未知渠道',
      pv: 0,
      uv: 0,
      clicks: 0,
      conversions: 0,
    }
  }).filter((cs) => cs.pv > 0 || cs.uv > 0)
})

const metricCards = computed(() => {
  if (!effectiveStats.value) return []
  const s = effectiveStats.value
  const isActive = campaign.value?.status === 'active'
  return [
    { label: '浏览量 PV', value: formatNum(s.pv), icon: Eye, color: 'text-sky-400', bg: 'bg-sky-500/10', change: isActive ? '+12.5%' : '—', up: isActive },
    { label: '访客数 UV', value: formatNum(s.uv), icon: Users, color: 'text-emerald-400', bg: 'bg-emerald-500/10', change: isActive ? '+8.3%' : '—', up: isActive },
    { label: '点击量', value: formatNum(s.clicks), icon: MousePointerClick, color: 'text-amber-400', bg: 'bg-amber-500/10', change: isActive ? '+5.7%' : '—', up: isActive },
    { label: '转化量', value: formatNum(s.conversions), icon: Target, color: 'text-rose-400', bg: 'bg-rose-500/10', change: isActive ? '+3.2%' : '—', up: isActive },
  ]
})

const trendChartData = computed(() => {
  if (!effectiveStats.value?.dailyStats) return null
  const daily = effectiveStats.value.dailyStats
  return {
    labels: daily.map((d) => d.date),
    datasets: [
      {
        label: 'PV',
        data: daily.map((d) => d.pv),
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#38bdf8',
      },
      {
        label: 'UV',
        data: daily.map((d) => d.uv),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#10b981',
      },
      {
        label: '点击',
        data: daily.map((d) => d.clicks),
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.05)',
        fill: false,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#f59e0b',
      },
    ],
  }
})

const channelChartData = computed(() => {
  const ch = syncedChannelStats.value
  if (ch.length === 0) return null
  return {
    labels: ch.map((c) => c.channelName),
    datasets: [
      {
        label: 'PV',
        data: ch.map((c) => c.pv),
        backgroundColor: 'rgba(56, 189, 248, 0.7)',
        borderRadius: 4,
      },
      {
        label: '点击',
        data: ch.map((c) => c.clicks),
        backgroundColor: 'rgba(245, 158, 11, 0.7)',
        borderRadius: 4,
      },
      {
        label: '转化',
        data: ch.map((c) => c.conversions),
        backgroundColor: 'rgba(16, 185, 129, 0.7)',
        borderRadius: 4,
      },
    ],
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: { color: '#94a3b8', font: { size: 11 } },
    },
    tooltip: {
      backgroundColor: '#1e293b',
      borderColor: '#334155',
      borderWidth: 1,
      titleColor: '#e2e8f0',
      bodyColor: '#94a3b8',
    },
  },
  scales: {
    x: {
      ticks: { color: '#64748b', font: { size: 10 } },
      grid: { color: 'rgba(51,65,85,0.3)' },
    },
    y: {
      ticks: { color: '#64748b', font: { size: 10 } },
      grid: { color: 'rgba(51,65,85,0.3)' },
    },
  },
}

const channelIconMap: Record<string, typeof Smartphone> = {
  ch1: Smartphone,
  ch2: Bell,
  ch3: MessageSquare,
  ch4: Monitor,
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
</script>

<template>
  <div class="p-6 max-w-[1200px] mx-auto">
    <div class="flex items-start justify-between mb-5">
      <div>
        <h1 class="text-2xl font-bold text-white">数据概览</h1>
        <p class="text-sm text-slate-400 mt-1">{{ campaign?.name || '未知活动' }} — 核心指标与趋势分析</p>
      </div>
      <div class="flex items-center gap-2">
        <button
          @click="router.push(`/campaigns/${campaignId}/edit`)"
          class="flex items-center gap-1.5 px-3 py-2 bg-slate-700/50 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors"
        >
          <Edit3 class="w-3.5 h-3.5" />
          编辑活动
        </button>
        <button
          @click="router.push(`/campaigns/${campaignId}/preview`)"
          class="flex items-center gap-1.5 px-3 py-2 bg-slate-700/50 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors"
        >
          <Eye class="w-3.5 h-3.5" />
          预览
        </button>
      </div>
    </div>

    <div v-if="!campaign" class="text-center py-20">
      <Activity class="w-10 h-10 text-slate-600 mx-auto mb-3" />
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
              <span v-else class="text-slate-500">未在有效期</span>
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

      <div
        v-if="statusBanner"
        class="mb-5 px-4 py-3 rounded-xl border flex items-center gap-3"
        :class="{
          'bg-slate-800/30 border-slate-700/40': statusBanner.type === 'slate',
          'bg-amber-500/5 border-amber-500/20': statusBanner.type === 'amber',
          'bg-zinc-800/30 border-zinc-700/40': statusBanner.type === 'zinc',
          'bg-rose-500/5 border-rose-500/20': statusBanner.type === 'rose',
        }"
      >
        <AlertCircle class="w-4 h-4 flex-shrink-0"
          :class="{
            'text-slate-500': statusBanner.type === 'slate',
            'text-amber-400': statusBanner.type === 'amber',
            'text-zinc-400': statusBanner.type === 'zinc',
            'text-rose-400': statusBanner.type === 'rose',
          }"
        />
        <span class="text-xs"
          :class="{
            'text-slate-400': statusBanner.type === 'slate',
            'text-amber-300': statusBanner.type === 'amber',
            'text-zinc-400': statusBanner.type === 'zinc',
            'text-rose-300': statusBanner.type === 'rose',
          }"
        >{{ statusBanner.text }}</span>
        <span v-if="campaign.status === 'active'" class="ml-auto flex items-center gap-1.5 text-[10px] text-emerald-400">
          <RefreshCw class="w-3 h-3 animate-spin" style="animation-duration: 3s" />
          实时更新中
        </span>
      </div>

      <div v-if="!stats && campaign.status === 'draft'" class="text-center py-16">
        <Activity class="w-10 h-10 text-slate-600 mx-auto mb-3" />
        <p class="text-slate-400 text-sm font-medium">活动尚未上架</p>
        <p class="text-slate-600 text-xs mt-1">上架后将开始收集投放数据</p>
      </div>

      <template v-else>
        <div class="grid grid-cols-4 gap-4 mb-6">
          <div
            v-for="card in metricCards"
            :key="card.label"
            class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5 hover:border-slate-600/50 transition-all"
          >
            <div class="flex items-center justify-between mb-3">
              <span class="text-xs text-slate-500">{{ card.label }}</span>
              <div class="w-8 h-8 rounded-lg flex items-center justify-center" :class="card.bg">
                <component :is="card.icon" class="w-4 h-4" :class="card.color" />
              </div>
            </div>
            <div class="text-2xl font-bold text-white mb-1 animate-count-up">{{ card.value }}</div>
            <div class="flex items-center gap-1">
              <TrendingUp v-if="card.up" class="w-3 h-3 text-emerald-400" />
              <TrendingDown v-else-if="card.change !== '—'" class="w-3 h-3 text-rose-400" />
              <span class="text-[11px]" :class="card.up ? 'text-emerald-400' : 'text-slate-600'">
                {{ card.change }}
              </span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4 mb-6">
          <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-sm font-medium text-slate-200 flex items-center gap-2">
                <Activity class="w-4 h-4 text-sky-400" />
                指标趋势
              </h3>
              <span v-if="campaign.status !== 'active'" class="text-[10px] text-slate-600">
                {{ campaign.status === 'draft' ? '无数据' : '已停止更新' }}
              </span>
            </div>
            <div class="h-64" v-if="trendChartData">
              <Line :data="trendChartData" :options="chartOptions" />
            </div>
          </div>

          <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-sm font-medium text-slate-200 flex items-center gap-2">
                <BarChart3 class="w-4 h-4 text-amber-400" />
                渠道对比
              </h3>
            </div>
            <div class="h-64" v-if="channelChartData">
              <Bar :data="channelChartData" :options="chartOptions" />
            </div>
            <div v-else class="h-64 flex items-center justify-center">
              <div class="text-center">
                <p class="text-sm text-slate-500">暂无渠道数据</p>
                <p class="text-xs text-slate-600 mt-1">活动上架后开始收集各渠道投放数据</p>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4 mb-6">
          <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5">
            <h3 class="text-sm font-medium text-slate-200 mb-4 flex items-center gap-2">
              <Target class="w-4 h-4 text-emerald-400" />
              核心转化率
            </h3>
            <div v-if="effectiveStats" class="space-y-4">
              <div>
                <div class="flex items-center justify-between mb-2">
                  <span class="text-xs text-slate-500">点击率 CTR</span>
                  <span class="text-sm font-medium text-sky-400">{{ effectiveStats.ctr }}%</span>
                </div>
                <div class="h-2 bg-slate-700/50 rounded-full overflow-hidden">
                  <div
                    class="h-full bg-gradient-to-r from-sky-500 to-sky-400 rounded-full transition-all duration-1000"
                    :style="{ width: Math.min(effectiveStats.ctr * 5, 100) + '%' }"
                  />
                </div>
              </div>
              <div>
                <div class="flex items-center justify-between mb-2">
                  <span class="text-xs text-slate-500">转化率 CVR</span>
                  <span class="text-sm font-medium text-emerald-400">{{ effectiveStats.cvr }}%</span>
                </div>
                <div class="h-2 bg-slate-700/50 rounded-full overflow-hidden">
                  <div
                    class="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-1000"
                    :style="{ width: Math.min(effectiveStats.cvr * 5, 100) + '%' }"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5">
            <h3 class="text-sm font-medium text-slate-200 mb-4 flex items-center gap-2">
              <Layers class="w-4 h-4 text-sky-400" />
              渠道明细
            </h3>
            <div class="space-y-2 max-h-[160px] overflow-y-auto">
              <div
                v-for="ch in syncedChannelStats"
                :key="ch.channelId"
                class="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-slate-700/20 transition-colors"
              >
                <div class="flex items-center gap-2">
                  <component :is="channelIconMap[ch.channelId] || Smartphone" class="w-3.5 h-3.5 text-emerald-400" />
                  <span class="text-xs text-slate-300">{{ ch.channelName }}</span>
                </div>
                <div class="flex items-center gap-3 text-[10px] text-slate-500">
                  <span>PV {{ formatNum(ch.pv) }}</span>
                  <span>点击 {{ formatNum(ch.clicks) }}</span>
                  <span>转化 {{ formatNum(ch.conversions) }}</span>
                </div>
              </div>
              <div v-if="syncedChannelStats.length === 0" class="text-center py-4">
                <p class="text-xs text-slate-600">暂无渠道投放数据</p>
              </div>
            </div>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>
