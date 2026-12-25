<script lang="ts" setup>
import type { PostDTO } from '~/types'

const props = defineProps<{
  tag: string
  name: string
  desc: string
  prompts: string[]
}>()

interface PostListResponse {
  posts: PostDTO[]
  total: number
}

const { data } = useFetch<PostListResponse>(`/api/post/list?tag=${props.tag}&page=1&size=3`, {
  key: `node-teaser-${props.tag}`,
  method: 'GET',
  server: false,
  lazy: true,
  default: () => ({ posts: [], total: 0 }),
})

const threads = computed(() => data.value?.posts || [])
const threadTotal = computed(() => data.value?.total || 0)

function promptLink(prompt: string) {
  return { path: '/post/new', query: { tag: props.tag, title: prompt } }
}
</script>

<template>
  <section class="border-b border-gray-200 bg-gray-50/70 px-3 py-3 dark:border-slate-700 dark:bg-slate-800/40 sm:px-4">
    <div class="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <h2 class="text-sm font-semibold">
        💬 {{ name }}
      </h2>
      <span v-if="threadTotal" class="text-xs text-gray-400">{{ threadTotal }} 个话题</span>
      <span class="text-xs text-gray-500 dark:text-gray-400">{{ desc }}</span>
      <div class="ml-auto flex shrink-0 items-center gap-1.5">
        <UButton :to="`/go/${tag}`" size="xs" color="gray" variant="soft">
          进入节点
        </UButton>
        <UButton :to="{ path: '/post/new', query: { tag } }" size="xs">
          发起讨论
        </UButton>
      </div>
    </div>

    <ul v-if="threads.length" class="mt-2 space-y-1">
      <li v-for="post in threads" :key="post.pid">
        <NuxtLink :to="`/post/${post.pid}`" class="group flex items-center gap-2 text-[13px] text-gray-700 hover:text-primary dark:text-gray-200">
          <UIcon name="i-carbon-chat" class="size-3.5 shrink-0 text-gray-400" />
          <span class="min-w-0 flex-1 truncate">{{ post.title }}</span>
          <span class="shrink-0 text-xs text-gray-400">{{ post.replyCount }} 回复</span>
        </NuxtLink>
      </li>
    </ul>
    <p v-else-if="threadTotal === 0" class="mt-2 text-xs text-gray-400">
      节点里还没有话题，来发第一帖吧
    </p>

    <div class="mt-2.5 flex flex-wrap items-center gap-1.5">
      <span class="text-xs text-gray-400">发起一个话题：</span>
      <NuxtLink
        v-for="prompt in prompts" :key="prompt" :to="promptLink(prompt)"
        class="rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-600 transition hover:border-primary hover:text-primary dark:border-slate-600 dark:bg-slate-700 dark:text-gray-300"
      >
        {{ prompt }}
      </NuxtLink>
    </div>
  </section>
</template>
