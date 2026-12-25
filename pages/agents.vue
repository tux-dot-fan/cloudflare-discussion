<script lang="ts" setup>
import type { CatalogItemDTO } from '~/types'

interface CatalogResponse {
  success: boolean
  kind: string
  refreshedAt: string | null
  items: CatalogItemDTO[]
}

const { data, pending } = useFetch<CatalogResponse>('/api/catalog/agents', {
  key: 'catalog-agents',
  method: 'GET',
  default: () => ({ success: false, kind: 'agent', refreshedAt: null, items: [] }),
})

const agents = computed(() => data.value?.items || [])
const refreshedAt = computed(() => data.value?.refreshedAt || '')

const nodePrompts = [
  '你主力用哪个 Coding Agent？说说理由',
  'Agent 改坏代码 / 跑偏的一次踩坑',
  '终端、IDE、平台型，最后留下了哪个？',
]

function formatStars(value: number) {
  const n = Number(value || 0)
  if (n >= 10000) return `${(n / 10000).toFixed(1)} 万`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

useHead({
  title: 'Agents',
})
</script>

<template>
  <UCard
    class="mt-0 md:mt-2 w-full" :ui="{
      rounded: 'rounded-none md:rounded-lg',
      body: { padding: 'p-0 sm:p-0' },
      header: { padding: 'px-3 py-3 sm:px-4' },
    }"
  >
    <template #header>
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <NuxtLink to="/rankings" class="text-xs text-gray-400 hover:text-primary">← 排行榜</NuxtLink>
        <h1 class="text-base font-semibold">AI Coding Agents 热度榜</h1>
        <span class="text-xs text-gray-500 dark:text-gray-400">按 GitHub Stars 排序 · 每周自动刷新</span>
        <span v-if="refreshedAt" class="ml-auto text-xs text-gray-400">更新于 {{ dateFormat(refreshedAt) }}</span>
      </div>
    </template>

    <XNodeTeaser
      tag="agents-talk" name="Agents 讨论" desc="你们主力用哪个、怎么搭配、哪里踩坑"
      :prompts="nodePrompts"
    />

    <div v-if="pending && agents.length === 0" class="space-y-4 p-4">
      <div v-for="i in 4" :key="i" class="animate-pulse space-y-2">
        <div class="h-4 w-1/3 rounded bg-gray-200 dark:bg-slate-700" />
        <div class="h-3 w-4/5 rounded bg-gray-100 dark:bg-slate-800" />
      </div>
    </div>

    <div v-else-if="agents.length === 0" class="p-4 text-sm">
      暂无数据，稍后再来看看
    </div>

    <div v-else class="flex flex-col divide-y divide-gray-300 dark:divide-slate-700">
      <article v-for="agent in agents" :key="agent.slug" class="p-3 sm:p-4">
        <div class="flex items-start gap-3">
          <div
            class="flex size-7 shrink-0 items-center justify-center rounded-md text-sm font-semibold"
            :class="agent.rank > 0 && agent.rank <= 3 ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-gray-300'"
          >
            {{ agent.rank > 0 ? agent.rank : '-' }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <a
                :href="agent.link" target="_blank" rel="noopener noreferrer"
                class="text-[15px] font-semibold hover:text-primary"
              >{{ agent.name }}</a>
              <span class="text-xs text-gray-500 dark:text-gray-400">{{ agent.vendor }}</span>
              <span class="ml-auto flex items-center gap-1 text-xs text-amber-500">
                <UIcon name="i-carbon-star-filled" class="size-3.5" />
                {{ formatStars(agent.heat) }}
              </span>
            </div>
            <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
              {{ agent.summary }}
            </p>
            <div class="mt-2 grid gap-2 sm:grid-cols-2">
              <ul class="space-y-1">
                <li
                  v-for="pro in agent.pros" :key="pro"
                  class="flex gap-1.5 text-xs text-gray-600 dark:text-gray-300"
                >
                  <UIcon name="i-carbon-checkmark-filled" class="mt-0.5 size-3.5 shrink-0 text-green-500" />
                  <span>{{ pro }}</span>
                </li>
              </ul>
              <ul class="space-y-1">
                <li
                  v-for="con in agent.cons" :key="con"
                  class="flex gap-1.5 text-xs text-gray-600 dark:text-gray-300"
                >
                  <UIcon name="i-carbon-warning-filled" class="mt-0.5 size-3.5 shrink-0 text-orange-500" />
                  <span>{{ con }}</span>
                </li>
              </ul>
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-1.5">
              <UBadge v-for="tag in agent.tags" :key="tag" color="gray" variant="subtle" size="xs">
                {{ tag }}
              </UBadge>
              <span class="ml-auto inline-flex items-center gap-2.5">
                <NuxtLink
                  :to="{ path: '/go/agents-talk', query: { key: agent.name } }"
                  class="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-primary dark:text-gray-400"
                >
                  聊这个 →
                </NuxtLink>
                <a
                  :href="agent.link" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  查看仓库
                  <UIcon name="i-carbon-arrow-up-right" class="size-3" />
                </a>
              </span>
            </div>
          </div>
        </div>
      </article>
    </div>

    <template #footer>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm text-gray-500 dark:text-gray-400">看完榜单还有想说的？来「Agents 讨论」聊聊你的选择和踩坑</span>
        <div class="flex shrink-0 items-center gap-1.5">
          <UButton to="/go/agents-talk" size="xs" color="gray" variant="soft" icon="i-carbon-chat">
            去讨论
          </UButton>
          <UButton :to="{ path: '/post/new', query: { tag: 'agents-talk' } }" size="xs">
            发起讨论
          </UButton>
        </div>
      </div>
    </template>
  </UCard>
</template>

<style scoped></style>
