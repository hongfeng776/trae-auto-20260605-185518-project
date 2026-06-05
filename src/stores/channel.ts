import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Channel } from '@/types'
import { mockChannels } from '@/mock/channels'

export const useChannelStore = defineStore('channel', () => {
  const channels = ref<Channel[]>(JSON.parse(JSON.stringify(mockChannels)))

  const availableChannels = computed(() => channels.value.filter((ch) => ch.available))
  const allChannels = computed(() => channels.value)

  function getChannel(id: string): Channel | undefined {
    return channels.value.find((ch) => ch.id === id)
  }

  function getChannelByCode(code: string): Channel | undefined {
    return channels.value.find((ch) => ch.code === code)
  }

  function toggleAvailability(id: string): void {
    const ch = channels.value.find((c) => c.id === id)
    if (ch) {
      ch.available = !ch.available
    }
  }

  return {
    channels,
    availableChannels,
    allChannels,
    getChannel,
    getChannelByCode,
    toggleAvailability,
  }
})
