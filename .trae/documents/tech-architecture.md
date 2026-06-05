## 1. 架构设计

```mermaid
flowchart TB
    subgraph "前端层"
        A["Vue 3 SPA"]
        A1["活动列表"]
        A2["规则编辑"]
        A3["实时预览"]
        A4["数据概览"]
        A5["校验引擎"]
    end
    subgraph "数据层"
        B["Pinia Store"]
        B1["活动Store"]
        B2["渠道Store"]
        B3["校验Store"]
        B4["统计Store"]
    end
    subgraph "Mock数据层"
        C["本地JSON数据"]
        C1["活动数据"]
        C2["渠道数据"]
        C3["统计数据"]
    end
    A --> B
    B --> C
```

## 2. 技术说明

- **前端框架**：Vue 3 + Composition API
- **构建工具**：Vite
- **样式方案**：Tailwind CSS 3
- **状态管理**：Pinia
- **路由**：Vue Router 4
- **图表**：Chart.js（轻量SVG图表）
- **图标**：Lucide Icons（Vue版本）
- **后端**：无后端，纯前端Mock数据模拟
- **校验**：前端本地规则引擎，无服务端依赖

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 重定向到活动列表 |
| `/campaigns` | 活动列表页，展示所有活动及筛选 |
| `/campaigns/create` | 新建活动（规则编辑页） |
| `/campaigns/:id/edit` | 编辑活动（规则编辑页） |
| `/campaigns/:id/preview` | 活动实时预览面板 |
| `/campaigns/:id/stats` | 活动数据概览 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    Campaign ||--o{ Rule : "包含"
    Campaign ||--o{ ChannelConfig : "配置"
    Campaign ||--o{ CampaignStats : "拥有"
    Channel ||--o{ ChannelConfig : "被引用"

    Campaign {
        string id PK
        string name
        string description
        string status
        number priority
        string startTime
        string endTime
        string createdAt
        string updatedAt
    }

    Rule {
        string id PK
        string campaignId FK
        string type
        string field
        string operator
        string value
        string actionType
        string actionValue
        string channelId FK
    }

    Channel {
        string id PK
        string name
        string code
        boolean available
        string icon
        string description
    }

    ChannelConfig {
        string id PK
        string campaignId FK
        string channelId FK
        number displayDuration
        number frequencyCap
        string materialSize
        object extraParams
    }

    CampaignStats {
        string campaignId FK
        number pv
        number uv
        number clicks
        number conversions
        number ctr
        number cvr
        array dailyStats
        array channelStats
    }
```

### 4.2 数据定义

```javascript
// 活动状态枚举
const CAMPAIGN_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  PAUSED: 'paused',
  ENDED: 'ended',
  ERROR: 'error'
}

// 规则条件类型
const RULE_CONDITION_TYPES = {
  USER_TAG: 'user_tag',
  BEHAVIOR: 'behavior',
  REGION: 'region',
  DEVICE: 'device'
}

// 规则动作类型
const RULE_ACTION_TYPES = {
  COUPON: 'coupon',
  POPUP: 'popup',
  REDIRECT: 'redirect'
}

// 渠道代码
const CHANNEL_CODES = {
  APP_POPUP: 'app_popup',
  PUSH: 'push',
  SMS: 'sms',
  WEB_FLOAT: 'web_float'
}

// 校验错误级别
const VALIDATION_SEVERITY = {
  ERROR: 'error',
  WARNING: 'warning'
}
```

## 5. 校验引擎设计

### 5.1 校验规则

| 校验项 | 级别 | 触发时机 | 修复建议 |
|--------|------|----------|----------|
| 活动名称为空 | error | 实时 | 请输入活动名称 |
| 活动时间未设置 | error | 实时 | 请设置活动起止时间 |
| 结束时间早于开始时间 | error | 实时 | 结束时间必须晚于开始时间 |
| 未添加任何规则 | warning | 实时 | 建议至少添加一条规则 |
| 规则条件字段缺失 | error | 实时 | 请补充完整的条件信息 |
| 规则动作未配置 | error | 实时 | 请为规则配置执行动作 |
| 未选择投放渠道 | warning | 实时 | 建议至少选择一个投放渠道 |
| 已选渠道不可用 | error | 实时 | 渠道"{name}"当前不可用，请取消选择或联系管理员 |
| 渠道差异化参数缺失 | warning | 实时 | 渠道"{name}"的{param}参数建议配置 |
| 活动时间为空且尝试上架 | error | 上下架时 | 活动时间未设置，无法上架 |
| 活动无规则且尝试上架 | error | 上下架时 | 活动未配置任何规则，无法上架 |
| 空活动 | error | 保存时 | 活动信息不完整，请补充必要字段 |

### 5.2 校验流程

```mermaid
flowchart TD
    "用户操作触发" --> "收集当前活动数据"
    "收集当前活动数据" --> "基础信息校验"
    "收集当前活动数据" --> "规则完整性校验"
    "收集当前活动数据" --> "渠道可用性校验"
    "基础信息校验" --> "汇总校验结果"
    "规则完整性校验" --> "汇总校验结果"
    "渠道可用性校验" --> "汇总校验结果"
    "汇总校验结果" --> "更新校验面板"
    "汇总校验结果" --> "阻止/允许操作"
```

## 6. 项目目录结构

```
src/
├── assets/              # 静态资源
├── components/          # 通用组件
│   ├── layout/          # 布局组件（侧边栏、顶栏）
│   ├── common/          # 通用UI组件（按钮、标签、输入框）
│   └── charts/          # 图表组件
├── views/               # 页面视图
│   ├── CampaignList.vue
│   ├── CampaignEdit.vue
│   ├── CampaignPreview.vue
│   └── CampaignStats.vue
├── stores/              # Pinia状态仓库
│   ├── campaign.js
│   ├── channel.js
│   ├── validation.js
│   └── stats.js
├── composables/         # 组合式函数
│   ├── useValidation.js
│   └── useCampaignForm.js
├── mock/                # Mock数据
│   ├── campaigns.js
│   ├── channels.js
│   └── stats.js
├── router/              # 路由配置
│   └── index.js
├── utils/               # 工具函数
│   └── validators.js
├── App.vue
└── main.js
```
