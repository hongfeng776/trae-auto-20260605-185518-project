<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign'
import { useChannelStore } from '@/stores/channel'
import {
  Search,
  Plus,
  Copy,
  Trash2,
  Play,
  Pause,
  Square,
  Eye,
  BarChart3,
  Edit3,
  Filter,
  AlertCircle,
  ChevronDown,
} from 'lucide-vue-next'
import { STATUS_LABELS, STATUS_COLORS, type CampaignStatus } from '@/types'

const router = useRouter()
const campaignStore = useCampaignStore()
const channelStore = useChannelStore()

const showStatusDropdown = ref(false)

const statusOptions: { value: CampaignStatus | ''; label: string }[] = [
  { value: '', label: '全部状态' },
  { value: 'draft', label: '草稿' },
  { value: 'active', label: '进行中' },
  { value: 'paused', label: '已暂停' },
  { value: 'ended', label: '已结束' },
  { value: 'error', label: '异常' },
]

const channelOptions = computed(() => [
  { value: '', label: '全部渠道' },
  ...channelStore.allChannels.map((ch) => ({ value: ch.id, label: ch.name })),
])

function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getChannelNames(campaignId: string): string {
  const campaign = campaignStore.getCampaign(campaignId)
  if (!campaign) return '-'
  return campaign.channelConfigs
    .map((cc) => channelStore.getChannel(cc.channelId)?.name || '未知')
    .join('、') || '未配置'
}

function getRuleCount(campaignId: string): number {
  return campaignStore.getCampaign(campaignId)?.rules.length || 0
}

function createNew() {
  router.push('/campaigns/create')
}

function editCampaign(id: string) {
  router.push(`/campaigns/${id}/edit`)
}

function previewCampaign(id: string) {
  router.push(`/campaigns/${id}/preview`)
}

function viewStats(id: string) {
  router.push(`/campaigns/${id}/stats`)
}

function duplicateCampaign(id: string) {
  campaignStore.duplicateCampaign(id)
}

function deleteCampaign(id: string) {
  if (confirm('确定要删除此活动吗？此操作不可撤销。')) {
    campaignStore.deleteCampaign(id)
  }
}

function toggleStatus(id: string) {
  const campaign = campaignStore.getCampaign(id)
  if (!campaign) return
  if (campaign.status === 'active') {
    campaignStore.pauseCampaign(id)
  } else if (campaign.status === 'paused' || campaign.status === 'draft') {
    campaignStore.activateCampaign(id)
  }
}

function endCampaign(id: string) {
  if (confirm('确定要结束此活动吗？')) {
    campaignStore.endCampaign(id)
  }
}
</script>

<template>
  <div class="p-6 max-w-[1400px] mx-auto">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-white">活动列表</h1>
        <p class="text-sm text-slate-400 mt-1">管理所有运营活动的配置、投放与监控</p>
      </div>
      <button
        @click="createNew"
        class="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-emerald-500/20"
      >
        <Plus class="w-4 h-4" />
        新建活动
      </button>
    </div>

    <div class="flex items-center gap-3 mb-5">
      <div class="relative flex-1 max-w-sm">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          v-model="campaignStore.searchQuery"
          type="text"
          placeholder="搜索活动名称或描述..."
          class="w-full pl-10 pr-4 py-2.5 bg-slate-800/60 border border-slate-700/50 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
        />
      </div>

      <div class="relative">
        <button
          @click="showStatusDropdown = !showStatusDropdown"
          class="flex items-center gap-2 px-3 py-2.5 bg-slate-800/60 border border-slate-700/50 rounded-lg text-sm text-slate-300 hover:border-slate-600 transition-all"
        >
          <Filter class="w-4 h-4 text-slate-500" />
          {{ statusOptions.find((o) => o.value === campaignStore.statusFilter)?.label || '全部状态' }}
          <ChevronDown class="w-3.5 h-3.5 text-slate-500" />
        </button>
        <div
          v-if="showStatusDropdown"
          class="absolute top-full left-0 mt-1 w-36 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50 py-1"
        >
          <button
            v-for="opt in statusOptions"
            :key="opt.value"
            @click="campaignStore.statusFilter = opt.value; showStatusDropdown = false"
            class="w-full text-left px-3 py-2 text-sm hover:bg-slate-700/50 transition-colors"
            :class="campaignStore.statusFilter === opt.value ? 'text-emerald-400' : 'text-slate-300'"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <select
        v-model="campaignStore.channelFilter"
        class="px-3 py-2.5 bg-slate-800/60 border border-slate-700/50 rounded-lg text-sm text-slate-300 focus:outline-none focus:border-emerald-500/50 transition-all appearance-none cursor-pointer"
      >
        <option v-for="opt in channelOptions" :key="opt.value" :value="opt.value">
          {{ opt.label }}
        </option>
      </select>
    </div>

    <div
      v-if="showStatusDropdown"
      class="fixed inset-0 z-40"
      @click="showStatusDropdown = false"
    />

    <div class="bg-slate-800/30 border border-slate-700/40 rounded-xl overflow-hidden">
      <table class="w-full">
        <thead>
          <tr class="border-b border-slate-700/40">
            <th class="text-left px-5 py-3.5 text-xs font-medium text-slate-500 uppercase tracking-wider">活动名称</th>
            <th class="text-left px-5 py-3.5 text-xs font-medium text-slate-500 uppercase tracking-wider">状态</th>
            <th class="text-left px-5 py-3.5 text-xs font-medium text-slate-500 uppercase tracking-wider">渠道</th>
            <th class="text-left px-5 py-3.5 text-xs font-medium text-slate-500 uppercase tracking-wider">规则数</th>
            <th class="text-left px-5 py-3.5 text-xs font-medium text-slate-500 uppercase tracking-wider">活动时间</th>
            <th class="text-right px-5 py-3.5 text-xs font-medium text-slate-500 uppercase tracking-wider">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="campaign in campaignStore.filteredCampaigns"
            :key="campaign.id"
            class="border-b border-slate-700/20 hover:bg-slate-700/20 transition-colors group"
          >
            <td class="px-5 py-4">
              <div class="flex items-center gap-3">
                <div>
                  <div class="text-sm font-medium text-slate-200 group-hover:text-emerald-400 transition-colors">
                    {{ campaign.name }}
                  </div>
                  <div class="text-xs text-slate-500 mt-0.5 max-w-[240px] truncate">
                    {{ campaign.description || '暂无描述' }}
                  </div>
                </div>
              </div>
            </td>
            <td class="px-5 py-4">
              <span
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                :class="STATUS_COLORS[campaign.status]"
              >
                <AlertCircle v-if="campaign.status === 'error'" class="w-3 h-3" />
                {{ STATUS_LABELS[campaign.status] }}
              </span>
            </td>
            <td class="px-5 py-4">
              <span class="text-sm text-slate-400">{{ getChannelNames(campaign.id) }}</span>
            </td>
            <td class="px-5 py-4">
              <span class="text-sm text-slate-400">{{ getRuleCount(campaign.id) }}</span>
            </td>
            <td class="px-5 py-4">
              <div class="text-xs text-slate-500">
                {{ formatDate(campaign.startTime) }} ~ {{ formatDate(campaign.endTime) }}
              </div>
            </td>
            <td class="px-5 py-4">
              <div class="flex items-center justify-end gap-1">
                <button
                  @click="editCampaign(campaign.id)"
                  class="p-1.5 rounded-md text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-all"
                  title="编辑"
                >
                  <Edit3 class="w-4 h-4" />
                </button>
                <button
                  @click="previewCampaign(campaign.id)"
                  class="p-1.5 rounded-md text-slate-500 hover:text-sky-400 hover:bg-sky-500/10 transition-all"
                  title="预览"
                >
                  <Eye class="w-4 h-4" />
                </button>
                <button
                  @click="viewStats(campaign.id)"
                  class="p-1.5 rounded-md text-slate-500 hover:text-amber-400 hover:bg-amber-500/10 transition-all"
                  title="数据"
                >
                  <BarChart3 class="w-4 h-4" />
                </button>
                <button
                  v-if="campaign.status === 'active'"
                  @click="toggleStatus(campaign.id)"
                  class="p-1.5 rounded-md text-slate-500 hover:text-amber-400 hover:bg-amber-500/10 transition-all"
                  title="暂停"
                >
                  <Pause class="w-4 h-4" />
                </button>
                <button
                  v-else-if="campaign.status === 'paused' || campaign.status === 'draft'"
                  @click="toggleStatus(campaign.id)"
                  class="p-1.5 rounded-md text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-all"
                  title="上架"
                >
                  <Play class="w-4 h-4" />
                </button>
                <button
                  v-if="campaign.status === 'active' || campaign.status === 'paused'"
                  @click="endCampaign(campaign.id)"
                  class="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                  title="结束"
                >
                  <Square class="w-4 h-4" />
                </button>
                <button
                  @click="duplicateCampaign(campaign.id)"
                  class="p-1.5 rounded-md text-slate-500 hover:text-slate-300 hover:bg-slate-600/30 transition-all"
                  title="复制"
                >
                  <Copy class="w-4 h-4" />
                </button>
                <button
                  @click="deleteCampaign(campaign.id)"
                  class="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                  title="删除"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="campaignStore.filteredCampaigns.length === 0">
            <td colspan="6" class="px-5 py-16 text-center">
              <div class="text-slate-500">
                <Search class="w-10 h-10 mx-auto mb-3 opacity-50" />
                <p class="text-sm">未找到匹配的活动</p>
                <p class="text-xs mt-1">尝试调整筛选条件或创建新活动</p>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="mt-4 text-xs text-slate-500">
      共 {{ campaignStore.filteredCampaigns.length }} 个活动
    </div>
  </div>
</template>
