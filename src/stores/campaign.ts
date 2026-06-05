import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Campaign, CampaignStatus } from '@/types'
import { mockCampaigns } from '@/mock/campaigns'

export const useCampaignStore = defineStore('campaign', () => {
  const campaigns = ref<Campaign[]>(JSON.parse(JSON.stringify(mockCampaigns)))
  const searchQuery = ref('')
  const statusFilter = ref<CampaignStatus | ''>('')
  const channelFilter = ref('')

  const filteredCampaigns = computed(() => {
    let result = campaigns.value

    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      result = result.filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
    }

    if (statusFilter.value) {
      result = result.filter((c) => c.status === statusFilter.value)
    }

    if (channelFilter.value) {
      result = result.filter((c) => c.channelConfigs.some((cc) => cc.channelId === channelFilter.value))
    }

    return result
  })

  function getCampaign(id: string): Campaign | undefined {
    return campaigns.value.find((c) => c.id === id)
  }

  function createCampaign(data: Partial<Campaign>): Campaign {
    const now = new Date().toISOString()
    const campaign: Campaign = {
      id: `c${Date.now()}`,
      name: data.name || '',
      description: data.description || '',
      status: 'draft',
      priority: data.priority || 10,
      startTime: data.startTime || '',
      endTime: data.endTime || '',
      createdAt: now,
      updatedAt: now,
      rules: data.rules || [],
      channelConfigs: data.channelConfigs || [],
    }
    campaigns.value.unshift(campaign)
    return campaign
  }

  function updateCampaign(id: string, data: Partial<Campaign>): boolean {
    const idx = campaigns.value.findIndex((c) => c.id === id)
    if (idx === -1) return false
    campaigns.value[idx] = {
      ...campaigns.value[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    }
    return true
  }

  function deleteCampaign(id: string): boolean {
    const idx = campaigns.value.findIndex((c) => c.id === id)
    if (idx === -1) return false
    campaigns.value.splice(idx, 1)
    return true
  }

  function duplicateCampaign(id: string): Campaign | null {
    const source = campaigns.value.find((c) => c.id === id)
    if (!source) return null
    const now = new Date().toISOString()
    const newCampaign: Campaign = {
      ...JSON.parse(JSON.stringify(source)),
      id: `c${Date.now()}`,
      name: `${source.name} (副本)`,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    }
    newCampaign.rules.forEach((r) => {
      r.id = `r${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
      r.campaignId = newCampaign.id
    })
    newCampaign.channelConfigs.forEach((cc) => {
      cc.id = `cc${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
      cc.campaignId = newCampaign.id
    })
    campaigns.value.unshift(newCampaign)
    return newCampaign
  }

  function activateCampaign(id: string): boolean {
    const campaign = campaigns.value.find((c) => c.id === id)
    if (!campaign) return false
    campaign.status = 'active'
    campaign.updatedAt = new Date().toISOString()
    return true
  }

  function pauseCampaign(id: string): boolean {
    const campaign = campaigns.value.find((c) => c.id === id)
    if (!campaign) return false
    campaign.status = 'paused'
    campaign.updatedAt = new Date().toISOString()
    return true
  }

  function endCampaign(id: string): boolean {
    const campaign = campaigns.value.find((c) => c.id === id)
    if (!campaign) return false
    campaign.status = 'ended'
    campaign.updatedAt = new Date().toISOString()
    return true
  }

  return {
    campaigns,
    searchQuery,
    statusFilter,
    channelFilter,
    filteredCampaigns,
    getCampaign,
    createCampaign,
    updateCampaign,
    deleteCampaign,
    duplicateCampaign,
    activateCampaign,
    pauseCampaign,
    endCampaign,
  }
})
