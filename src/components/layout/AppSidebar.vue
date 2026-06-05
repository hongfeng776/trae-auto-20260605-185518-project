<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutList,
  Settings,
  Eye,
  BarChart3,
  Megaphone,
  ChevronLeft,
  ChevronRight,
} from 'lucide-vue-next'

const props = defineProps<{ collapsed: boolean }>()
const emit = defineEmits<{ (e: 'toggle'): void }>()

const route = useRoute()
const router = useRouter()

const navItems = [
  { icon: LayoutList, label: '活动列表', path: '/campaigns' },
]

const isCampaignContext = computed(() => {
  return route.params.id !== undefined
})

const campaignId = computed(() => route.params.id as string)

const contextNavItems = computed(() => {
  if (!isCampaignContext.value) return []
  return [
    { icon: Settings, label: '规则编辑', path: `/campaigns/${campaignId.value}/edit` },
    { icon: Eye, label: '实时预览', path: `/campaigns/${campaignId.value}/preview` },
    { icon: BarChart3, label: '数据概览', path: `/campaigns/${campaignId.value}/stats` },
  ]
})

function navigateTo(path: string) {
  router.push(path)
}
</script>

<template>
  <aside
    class="fixed left-0 top-0 h-screen z-40 flex flex-col transition-all duration-300 border-r border-slate-700/50"
    :class="collapsed ? 'w-16' : 'w-56'"
    style="background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%)"
  >
    <div class="flex items-center gap-3 px-4 h-16 border-b border-slate-700/50">
      <div class="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center flex-shrink-0">
        <Megaphone class="w-4 h-4 text-white" />
      </div>
      <transition name="fade">
        <span v-if="!collapsed" class="text-white font-semibold text-sm whitespace-nowrap">活动配置台</span>
      </transition>
    </div>

    <nav class="flex-1 py-4 overflow-y-auto">
      <div class="px-3 mb-1" v-if="!collapsed">
        <span class="text-[10px] uppercase tracking-wider text-slate-500 font-medium">导航</span>
      </div>
      <div
        v-for="item in navItems"
        :key="item.path"
        class="mx-2 mb-0.5 flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200"
        :class="
          route.path === item.path
            ? 'bg-emerald-500/15 text-emerald-400'
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
        "
        @click="navigateTo(item.path)"
      >
        <component :is="item.icon" class="w-4.5 h-4.5 flex-shrink-0" style="width:18px;height:18px" />
        <transition name="fade">
          <span v-if="!collapsed" class="text-sm">{{ item.label }}</span>
        </transition>
      </div>

      <template v-if="contextNavItems.length > 0">
        <div class="px-3 mt-5 mb-1" v-if="!collapsed">
          <span class="text-[10px] uppercase tracking-wider text-slate-500 font-medium">当前活动</span>
        </div>
        <div
          v-for="item in contextNavItems"
          :key="item.path"
          class="mx-2 mb-0.5 flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200"
          :class="
            route.path === item.path
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
          "
          @click="navigateTo(item.path)"
        >
          <component :is="item.icon" class="w-4.5 h-4.5 flex-shrink-0" style="width:18px;height:18px" />
          <transition name="fade">
            <span v-if="!collapsed" class="text-sm">{{ item.label }}</span>
          </transition>
        </div>
      </template>
    </nav>

    <div class="border-t border-slate-700/50 p-2">
      <button
        class="w-full flex items-center justify-center py-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-700/50 transition-colors"
        @click="emit('toggle')"
      >
        <ChevronLeft v-if="!collapsed" class="w-4 h-4" />
        <ChevronRight v-else class="w-4 h-4" />
      </button>
    </div>
  </aside>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
