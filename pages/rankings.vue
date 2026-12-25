<script lang="ts" setup>
import type { CatalogItemDTO } from '~/types'

interface CatalogResponse {
  success: boolean
  kind: string
  refreshedAt: string | null
  items: CatalogItemDTO[]
}

const { data: agentsData } = await useFetch<CatalogResponse>('/api/catalog/agents', {
  key: 'catalog-agents',
  method: 'GET',
  default: () => ({ success: false, kind: 'agent', refreshedAt: null, items: [] }),
})
const { data: modelsData } = await useFetch<CatalogResponse>('/api/catalog/models', {
  key: 'catalog-models',
  method: 'GET',
  default: () => ({ success: false, kind: 'model', refreshedAt: null, items: [] }),
})

const agents = computed(() => agentsData.value?.items || [])
const models = computed(() => modelsData.value?.items || [])
const refreshedAt = computed(() => {
  return [agentsData.value?.refreshedAt, modelsData.value?.refreshedAt]
    .filter((v): v is string => Boolean(v))
    .sort()
    .at(-1) || ''
})

function formatStars(value: number) {
  const n = Number(value || 0)
  if (n >= 10000) return `${(n / 10000).toFixed(1)} 万★`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k★`
  return `${n}★`
}

function formatHeat(value: number) {
  const n = Number(value || 0)
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)} 万亿`
  if (n >= 1e8) return `${(n / 1e8).toFixed(1)} 亿`
  if (n >= 1e4) return `${(n / 1e4).toFixed(1)} 万`
  return String(n)
}

function formatPrice(value: number) {
  const n = Number(value || 0)
  if (!n) return '0'
  return n < 1 ? n.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}

interface BoardRow {
  slug: string
  name: string
  vendor: string
  metric: string
  hint: string
}

interface Board {
  key: string
  title: string
  subtitle: string
  rows: BoardRow[]
  detailTo: string
  discussTo: string
}

const boards = computed<Board[]>(() => {
  const agentSorted = [...agents.value].sort((a, b) => Number(b.heat) - Number(a.heat))
  const modelSorted = [...models.value].sort((a, b) => Number(b.heat) - Number(a.heat))
  const valueSorted = [...models.value]
    .filter(m => Number(m.priceOut) > 0)
    .sort((a, b) => Number(a.priceOut) - Number(b.priceOut) || Number(a.priceIn) - Number(b.priceIn))
  const openWeightSorted = modelSorted.filter(m => (m.tags || []).includes('开源权重'))

  return [
    {
      key: 'agents-hot',
      title: 'Coding Agents 热度榜',
      subtitle: '按 GitHub Stars 排序',
      rows: agentSorted.slice(0, 10).map(a => ({
        slug: a.slug,
        name: a.name,
        vendor: a.vendor,
        metric: formatStars(a.heat),
        hint: `GitHub Stars：${Number(a.heat).toLocaleString('en-US')}`,
      })),
      detailTo: '/agents',
      discussTo: '/go/agents-talk',
    },
    {
      key: 'models-hot',
      title: '大模型热度榜',
      subtitle: '按 OpenRouter 每日 token 用量排序',
      rows: modelSorted.slice(0, 10).map(m => ({
        slug: m.slug,
        name: m.name,
        vendor: m.vendor,
        metric: `${formatHeat(m.heat)} tokens/日`,
        hint: `每日 tokens：${formatHeat(m.heat)}`,
      })),
      detailTo: '/models',
      discussTo: '/go/models-talk',
    },
    {
      key: 'models-value',
      title: '模型性价比榜',
      subtitle: '按输出价格从低到高（$ / 百万 tokens）',
      rows: valueSorted.slice(0, 10).map(m => ({
        slug: m.slug,
        name: m.name,
        vendor: m.vendor,
        metric: `$${formatPrice(m.priceOut)} 输出`,
        hint: `输入 $${formatPrice(m.priceIn)} / 输出 $${formatPrice(m.priceOut)}（每百万 tokens）`,
      })),
      detailTo: '/models',
      discussTo: '/go/models-talk',
    },
    {
      key: 'models-open',
      title: '开源权重模型榜',
      subtitle: '标签「开源权重」· 按热度排序',
      rows: openWeightSorted.slice(0, 10).map(m => ({
        slug: m.slug,
        name: m.name,
        vendor: m.vendor,
        metric: `${formatHeat(m.heat)} tokens/日`,
        hint: `每日 tokens：${formatHeat(m.heat)}`,
      })),
      detailTo: '/models',
      discussTo: '/go/models-talk',
    },
  ]
})

useHead({
  title: '排行榜',
})
</script>

<template>
  <div class="mt-0 md:mt-2 flex flex-col gap-4">
    <UCard :ui="{ rounded: 'rounded-none md:rounded-lg', body: { padding: 'p-3 sm:p-4' } }">
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h1 class="text-base font-semibold">📊 排行榜</h1>
        <span class="text-xs text-gray-500 dark:text-gray-400">社区维护的 Agent 与大模型选型参考 · 每周自动刷新</span>
        <span v-if="refreshedAt" class="ml-auto text-xs text-gray-400">数据更新于 {{ dateFormat(refreshedAt) }}</span>
      </div>
    </UCard>

    <div class="grid gap-4 md:grid-cols-2">
      <UCard v-for="board in boards" :key="board.key" :ui="{ body: { padding: 'p-0 sm:p-0' }, header: { padding: 'px-3 py-2.5 sm:px-4' }, footer: { padding: 'px-3 py-2 sm:px-4' } }">
        <template #header>
          <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h2 class="text-sm font-semibold">{{ board.title }}</h2>
            <span class="text-xs text-gray-400">{{ board.subtitle }}</span>
          </div>
        </template>

        <ol class="divide-y divide-gray-100 dark:divide-slate-700">
          <li v-for="(row, index) in board.rows" :key="row.slug" class="flex items-center gap-2 px-3 py-2 sm:px-4">
            <span
              class="flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold"
              :class="index < 3 ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-gray-300'"
            >
              {{ index + 1 }}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium">{{ row.name }}</span>
              <span class="block truncate text-xs text-gray-400">{{ row.vendor }}</span>
            </span>
            <span class="shrink-0 text-xs text-gray-500 dark:text-gray-400" :title="row.hint">{{ row.metric }}</span>
          </li>
          <li v-if="board.rows.length === 0" class="px-4 py-6 text-center text-xs text-gray-400">
            暂无数据，稍后再来看看
          </li>
        </ol>

        <template #footer>
          <div class="flex items-center justify-between gap-2">
            <UButton :to="board.discussTo" size="xs" color="gray" variant="soft" icon="i-carbon-chat">
              去讨论
            </UButton>
            <UButton :to="board.detailTo" size="xs" variant="soft" trailing-icon="i-carbon-arrow-right">
              查看详细榜单
            </UButton>
          </div>
        </template>
      </UCard>
    </div>
  </div>
</template>

<style scoped></style>
