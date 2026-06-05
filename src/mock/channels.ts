import type { Channel } from '@/types'

export const mockChannels: Channel[] = [
  {
    id: 'ch1',
    name: 'App弹窗',
    code: 'app_popup',
    available: true,
    icon: 'smartphone',
    description: '在APP内弹出全屏或半屏弹窗，适合高优先级活动通知',
  },
  {
    id: 'ch2',
    name: '推送通知',
    code: 'push',
    available: true,
    icon: 'bell',
    description: '系统级推送通知，触达用户锁屏和通知栏',
  },
  {
    id: 'ch3',
    name: '短信',
    code: 'sms',
    available: true,
    icon: 'message-square',
    description: '短信触达，适合重要活动及沉默用户召回',
  },
  {
    id: 'ch4',
    name: 'Web浮层',
    code: 'web_float',
    available: false,
    icon: 'monitor',
    description: '网页端浮动弹窗，当前维护中暂不可用',
  },
]
