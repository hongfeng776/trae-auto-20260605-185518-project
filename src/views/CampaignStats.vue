<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign'
import { useStatsStore } from '@/stores/stats'
import type { CampaignStats } from '@/types'
import {
  Eye,
  Users,
  MousePointerClick,
  Target,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Activity,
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
const campaignStore = useCampaignStore()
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

function formatNum(n: number): string {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K'
  return String(n)
}

const metricCards = computed(() => {
  if (!stats.value) return []
  const s = stats.value
  return [
    { label: '浏览量 PV', value: formatNum(s.pv), icon: Eye, color: 'text-sky-400', bg: 'bg-sky-500/10', change: '+12.5%', up: true },
    { label: '访客数 UV', value: formatNum(s.uv), icon: Users, color: 'text-emerald-400', bg: 'bg-emerald-500/10', change: '+8.3%', up: true },
    { label: '点击量', value: formatNum(s.clicks), icon: MousePointerClick, color: 'text-amber-400', bg: 'bg-amber-500/10', change: '+5.7%', up: true },
    { label: '转化量', value: formatNum(s.conversions), icon: Target, color: 'text-rose-400', bg: 'bg-rose-500/10', change: '+3.2%', up: true },
  ]
})

const trendChartData = computed(() => {
  if (!stats.value?.dailyStats) return null
  const daily = stats.value.dailyStats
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
  if (!stats.value?.channelStats || stats.value.channelStats.length === 0) return null
  const ch = stats.value.channelStats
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
</script>

<template>
  <div class="p-6 max-w-[1200px] mx-auto">
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-white">数据概览</h1>
      <p class="text-sm text-slate-400 mt-1">{{ campaign?.name || '未知活动' }} — 核心指标与趋势分析</p>
    </div>

    <div v-if="!stats" class="text-center py-20">
      <Activity class="w-10 h-10 text-slate-600 mx-auto mb-3" />
      <p class="text-slate-500">暂无数据</p>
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
          <div class="text-2xl font-bold text-white mb-1">{{ card.value }}</div>
          <div class="flex items-center gap-1">
            <TrendingUp v-if="card.up" class="w-3 h-3 text-emerald-400" />
            <TrendingDown v-else class="w-3 h-3 text-rose-400" />
            <span class="text-[11px]" :class="card.up ? 'text-emerald-400' : 'text-rose-400'">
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
            <p class="text-sm text-slate-500">暂无渠道数据</p>
          </div>
        </div>
      </div>

      <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl p-5">
        <h3 class="text-sm font-medium text-slate-200 mb-4 flex items-center gap-2">
          <Target class="w-4 h-4 text-emerald-400" />
          核心转化率
        </h3>
        <div class="grid grid-cols-2 gap-6">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs text-slate-500">点击率 CTR</span>
              <span class="text-sm font-medium text-sky-400">{{ stats.ctr }}%</span>
            </div>
            <div class="h-2 bg-slate-700/50 rounded-full overflow-hidden">
              <div
                class="h-full bg-gradient-to-r from-sky-500 to-sky-400 rounded-full transition-all duration-1000"
                :style="{ width: Math.min(stats.ctr * 5, 100) + '%' }"
              />
            </div>
          </div>
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs text-slate-500">转化率 CVR</span>
              <span class="text-sm font-medium text-emerald-400">{{ stats.cvr }}%</span>
            </div>
            <div class="h-2 bg-slate-700/50 rounded-full overflow-hidden">
              <div
                class="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-1000"
                :style="{ width: Math.min(stats.cvr * 5, 100) + '%' }"
              />
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
