<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useCampaignStore } from '@/stores/campaign'
import { ChevronRight } from 'lucide-vue-next'

const route = useRoute()
const campaignStore = useCampaignStore()

const breadcrumbItems = computed(() => {
  const items: { label: string; path?: string }[] = [{ label: '活动列表', path: '/campaigns' }]

  const id = route.params.id as string
  if (id) {
    const campaign = campaignStore.getCampaign(id)
    const name = campaign?.name || '新建活动'
    items.push({ label: name })

    if (route.path.includes('/edit')) {
      items.push({ label: '规则编辑' })
    } else if (route.path.includes('/preview')) {
      items.push({ label: '实时预览' })
    } else if (route.path.includes('/stats')) {
      items.push({ label: '数据概览' })
    }
  }

  if (route.path === '/campaigns/create') {
    items.push({ label: '新建活动' })
  }

  return items
})

const pageTitle = computed(() => {
  if (route.path === '/campaigns') return '活动列表'
  if (route.path === '/campaigns/create') return '新建活动'
  if (route.path.includes('/edit')) return '规则编辑'
  if (route.path.includes('/preview')) return '实时预览'
  if (route.path.includes('/stats')) return '数据概览'
  return ''
})
</script>

<template>
  <header class="h-16 border-b border-slate-700/50 flex items-center justify-between px-6" style="background: rgba(15,23,42,0.8); backdrop-filter: blur(12px)">
    <div class="flex items-center gap-3">
      <div class="flex items-center gap-2 text-sm">
        <template v-for="(item, idx) in breadcrumbItems" :key="idx">
          <router-link
            v-if="item.path"
            :to="item.path"
            class="text-slate-400 hover:text-emerald-400 transition-colors"
          >
            {{ item.label }}
          </router-link>
          <span v-else class="text-slate-200">{{ item.label }}</span>
          <span v-if="idx < breadcrumbItems.length - 1" class="text-slate-600">/</span>
        </template>
      </div>
    </div>
    <div class="flex items-center gap-4">
      <div class="text-xs text-slate-500">
        运营活动配置台 v1.0
      </div>
    </div>
  </header>
</template>
