<script lang="ts" setup>
import type { PostDTO } from '~/types'

const route = useRoute()
function buildTagPostListUrl(tag: string, page: number, size: number, key?: string) {
  const params = new URLSearchParams({
    tag,
    page: String(page),
    size: String(size),
  })
  const keyword = String(key || '').trim()
  if (keyword)
    params.set('key', keyword)
  return `/api/post/list?${params.toString()}`
}

const state = reactive({
  page: 1,
  size: 20,
  tag: route.params.tag as string,
  key: String(route.query.key || ''),
})

state.page = Number.parseInt(route.query.page as any as string) || 1
const { data } = await useFetch(buildTagPostListUrl(state.tag, state.page, state.size, state.key), {
  method: 'GET',
})

async function loadList() {
  state.tag = route.params.tag as string
  state.page = Number.parseInt(route.query.page as any as string) || 1
  state.key = String(route.query.key || '')
  const res = await $fetch(buildTagPostListUrl(state.tag, state.page, state.size, state.key), {
    method: 'GET',
  })
  data.value = res
}
watch(() => route.fullPath, loadList)

watch(() => state.page, async () => {
  const query: Record<string, string | number> = {}
  if (state.page > 1)
    query.page = state.page
  if (state.key)
    query.key = state.key
  navigateTo({ path: `/go/${state.tag}`, query })
})

const postList = computed(() => {
  return (data.value?.posts || []) as any as PostDTO[]
})

const totalPosts = computed(() => {
  return data.value?.total || 0
})

function clearKey() {
  navigateTo(`/go/${state.tag}`)
}

function newPostLink() {
  const query: Record<string, string> = { tag: state.tag }
  if (state.key)
    query.title = `聊聊 ${state.key}：`
  return { path: '/post/new', query }
}

function pageLink(page: number) {
  return { query: state.key ? { page, key: state.key } : { page } }
}

useHead({
  title: `${state.tag}相关的帖子`,
})
</script>

<template>
  <UCard class="w-full mt-2" style="min-height: 300px;" :ui="{ body: { padding: 'px-0 sm:p-0' }, header: { padding: ' py-2 sm:px-4 px-2' } }">
    <template #header>
      <XTagList :selected="state.tag" />
    </template>

    <div class="flex items-center justify-between gap-2 border-b border-gray-100 px-3 py-2 dark:border-slate-700 sm:px-4">
      <span class="text-xs text-gray-500 dark:text-gray-400">本节点帖子</span>
      <UButton :to="{ path: '/post/new', query: { tag: state.tag } }" size="xs" icon="i-carbon-add-comment">
        发帖
      </UButton>
    </div>

    <div v-if="state.key" class="flex flex-wrap items-center gap-2 border-b border-gray-100 px-3 py-2 text-xs dark:border-slate-700 sm:px-4">
      <span class="text-gray-500 dark:text-gray-400">
        筛选标题含「<span class="font-medium text-gray-700 dark:text-gray-200">{{ state.key }}</span>」的讨论
      </span>
      <UButton size="xs" color="gray" variant="ghost" @click="clearKey">
        清除筛选
      </UButton>
    </div>

    <div class="flex flex-col divide-y divide-gray-100">
      <XPost v-for="post in postList" :key="post.pid" :show-avatar="true" v-bind="post" />
      <div v-if="postList.length === 0" class="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
        <p>{{ state.key ? `还没有关于「${state.key}」的讨论` : '这个节点还没有帖子' }}</p>
        <UButton class="mt-3" size="xs" :to="newPostLink()">
          {{ state.key ? `发起关于「${state.key}」的讨论` : '发起第一帖' }}
        </UButton>
      </div>
    </div>

    <UPagination
      v-if="totalPosts > state.size" v-model="state.page" size="sm" :to="pageLink" class="my-2" :page-count="state.size"
      :total="totalPosts"
    />
  </UCard>
</template>

<style></style>
