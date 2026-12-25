<script lang="ts" setup>
import type { CatalogItemDTO } from '~/types'

interface CatalogResponse {
  success: boolean
  kind: string
  refreshedAt: string | null
  items: CatalogItemDTO[]
}

const { data, pending } = useFetch<CatalogResponse>('/api/catalog/models', {
  key: 'catalog-models',
  method: 'GET',
  default: () => ({ success: false, kind: 'model', refreshedAt: null, items: [] }),
})

const models = computed(() => data.value?.items || [])
const refreshedAt = computed(() => data.value?.refreshedAt || '')

const nodePrompts = [
  '日常主力模型你选哪个？按任务说说',
  '又便宜又好用的模型求推荐',
  '图像 / 视频生成模型你实际在用什么？',
]

function formatTokens(value: number) {
  const n = Number(value || 0)
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)} 万亿`
  if (n >= 1e8) return `${(n / 1e8).toFixed(1)} 亿`
  if (n >= 1e4) return `${(n / 1e4).toFixed(1)} 万`
  return String(n)
}

function formatPrice(value: number) {
  const n = Number(value || 0)
  if (!n) return ''
  const fixed = n < 1 ? n.toFixed(3) : n.toFixed(2)
  return `$${fixed.replace(/0+$/, '').replace(/\.$/, '')}`
}

function formatContext(value: number) {
  const n = Number(value || 0)
  if (!n) return ''
  return n.toLocaleString('en-US')
}

useHead({
  title: 'Models',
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
        <h1 class="text-base font-semibold">大模型热度排行榜</h1>
        <span class="text-xs text-gray-500 dark:text-gray-400">按 OpenRouter 每日 token 用量排序 · 每周自动刷新</span>
        <span v-if="refreshedAt" class="ml-auto text-xs text-gray-400">更新于 {{ dateFormat(refreshedAt) }}</span>
      </div>
    </template>

    <XNodeTeaser
      tag="models-talk" name="Models 讨论" desc="选型、价格、长短板，说说你实际在用哪个"
      :prompts="nodePrompts"
    />

    <div v-if="pending && models.length === 0" class="space-y-4 p-4">
      <div v-for="i in 4" :key="i" class="animate-pulse space-y-2">
        <div class="h-4 w-1/3 rounded bg-gray-200 dark:bg-slate-700" />
        <div class="h-3 w-4/5 rounded bg-gray-100 dark:bg-slate-800" />
      </div>
    </div>

    <div v-else-if="models.length === 0" class="p-4 text-sm">
      暂无数据，稍后再来看看
    </div>

    <div v-else class="flex flex-col divide-y divide-gray-300 dark:divide-slate-700">
      <article v-for="model in models" :key="model.slug" class="p-3 sm:p-4">
        <div class="flex items-start gap-3">
          <div
            class="flex size-7 shrink-0 items-center justify-center rounded-md text-sm font-semibold"
            :class="model.rank > 0 && model.rank <= 3 ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-gray-300'"
          >
            {{ model.rank > 0 ? model.rank : '-' }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <a
                :href="model.link" target="_blank" rel="noopener noreferrer"
                class="text-[15px] font-semibold hover:text-primary"
              >{{ model.name }}</a>
              <span class="text-xs text-gray-500 dark:text-gray-400">{{ model.vendor }}</span>
              <span class="ml-auto flex items-center gap-1 text-xs font-medium text-primary">
                <UIcon name="i-carbon-chart-bar" class="size-3.5" />
                {{ formatTokens(model.heat) }} tokens / 日
              </span>
            </div>

            <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
              {{ model.summary }}
            </p>

            <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
              <span v-if="model.contextLength">上下文 {{ formatContext(model.contextLength) }}</span>
              <span v-if="model.priceIn">输入 {{ formatPrice(model.priceIn) }} / 百万 tokens</span>
              <span v-if="model.priceOut">输出 {{ formatPrice(model.priceOut) }} / 百万 tokens</span>
            </div>

            <div class="mt-2 grid gap-2 sm:grid-cols-2">
              <ul class="space-y-1">
                <li
                  v-for="pro in model.pros" :key="pro"
                  class="flex gap-1.5 text-xs text-gray-600 dark:text-gray-300"
                >
                  <UIcon name="i-carbon-checkmark-filled" class="mt-0.5 size-3.5 shrink-0 text-green-500" />
                  <span>{{ pro }}</span>
                </li>
              </ul>
              <ul class="space-y-1">
                <li
                  v-for="con in model.cons" :key="con"
                  class="flex gap-1.5 text-xs text-gray-600 dark:text-gray-300"
                >
                  <UIcon name="i-carbon-warning-filled" class="mt-0.5 size-3.5 shrink-0 text-orange-500" />
                  <span>{{ con }}</span>
                </li>
              </ul>
            </div>

            <div class="mt-2 flex flex-wrap items-center gap-1.5">
              <UBadge v-for="tag in model.tags" :key="tag" color="gray" variant="subtle" size="xs">
                {{ tag }}
              </UBadge>
              <span class="ml-auto inline-flex items-center gap-2.5">
                <NuxtLink
                  :to="{ path: '/go/models-talk', query: { key: model.name } }"
                  class="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-primary dark:text-gray-400"
                >
                  聊这个 →
                </NuxtLink>
                <a
                  :href="model.link" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  在 OpenRouter 查看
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
        <span class="text-sm text-gray-500 dark:text-gray-400">选型还在纠结？来「Models 讨论」说说你的场景，听听别人怎么选</span>
        <div class="flex shrink-0 items-center gap-1.5">
          <UButton to="/go/models-talk" size="xs" color="gray" variant="soft" icon="i-carbon-chat">
            去讨论
          </UButton>
          <UButton :to="{ path: '/post/new', query: { tag: 'models-talk' } }" size="xs">
            发起讨论
          </UButton>
        </div>
      </div>
    </template>
  </UCard>
</template>

<style scoped></style>
