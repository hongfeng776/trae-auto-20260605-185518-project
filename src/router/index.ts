import { createRouter, createWebHistory } from 'vue-router'
import CampaignList from '@/views/CampaignList.vue'
import CampaignEdit from '@/views/CampaignEdit.vue'
import CampaignPreview from '@/views/CampaignPreview.vue'
import CampaignStats from '@/views/CampaignStats.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/campaigns',
    },
    {
      path: '/campaigns',
      name: 'CampaignList',
      component: CampaignList,
    },
    {
      path: '/campaigns/create',
      name: 'CampaignCreate',
      component: CampaignEdit,
    },
    {
      path: '/campaigns/:id/edit',
      name: 'CampaignEdit',
      component: CampaignEdit,
    },
    {
      path: '/campaigns/:id/preview',
      name: 'CampaignPreview',
      component: CampaignPreview,
    },
    {
      path: '/campaigns/:id/stats',
      name: 'CampaignStats',
      component: CampaignStats,
    },
  ],
})

export default router
