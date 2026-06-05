import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CampaignStats } from '@/types'
import { mockStats } from '@/mock/stats'

export const useStatsStore = defineStore('stats', () => {
  const statsMap = ref<Record<string, CampaignStats>>(JSON.parse(JSON.stringify(mockStats)))

  function getStats(campaignId: string): CampaignStats | null {
    return statsMap.value[campaignId] || null
  }

  const hasStats = computed(() => (campaignId: string) => {
    return !!statsMap.value[campaignId]
  })

  function generateMockStats(campaignId: string): CampaignStats {
    if (statsMap.value[campaignId]) return statsMap.value[campaignId]

    const pv = Math.floor(Math.random() * 50000) + 5000
    const uv = Math.floor(pv * 0.35)
    const clicks = Math.floor(pv * (Math.random() * 0.05 + 0.05))
    const conversions = Math.floor(clicks * (Math.random() * 0.1 + 0.05))

    const stats: CampaignStats = {
      campaignId,
      pv,
      uv,
      clicks,
      conversions,
      ctr: Math.round((clicks / pv) * 10000) / 100,
      cvr: Math.round((conversions / clicks) * 10000) / 100,
      dailyStats: Array.from({ length: 7 }, (_, i) => {
        const d = new Date()
        d.setDate(d.getDate() - 6 + i)
        return {
          date: `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
          pv: Math.floor(pv / 7 * (0.6 + Math.random() * 0.8)),
          uv: Math.floor(uv / 7 * (0.6 + Math.random() * 0.8)),
          clicks: Math.floor(clicks / 7 * (0.6 + Math.random() * 0.8)),
          conversions: Math.floor(conversions / 7 * (0.6 + Math.random() * 0.8)),
        }
      }),
      channelStats: [],
    }
    statsMap.value[campaignId] = stats
    return stats
  }

  return {
    statsMap,
    getStats,
    hasStats,
    generateMockStats,
  }
})
