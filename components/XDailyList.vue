<script lang="ts" setup>
import type { PostDTO } from '~/types'

const { data: dailyData } = useFetch<{ posts: PostDTO[] }>('/api/post/list?tag=dsh-daily&page=1&size=10', {
  method: 'GET',
  key: 'sidebarDailyList',
  server: false,
  lazy: true,
  default: () => ({ posts: [] }),
})

const dailyPosts = computed(() => {
  return [...(dailyData.value?.posts || [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10)
})
</script>

<template>
  <UCard
    v-if="dailyPosts.length > 0" class="w-full mt-2"
    :ui="{ header: { padding: 'px-0 py-0 sm:px-0' }, body: { padding: 'px-0 py-0 sm:px-0' } }"
  >
    <template #header>
      <div class="px-4 items-center flex justify-between py-1 rounded-t sm:px-6 text-primary bg-gray-100 dark:bg-slate-500">
        <div>DSH 速报</div>
        <NuxtLink to="/go/dsh-daily" class="text-sm hover:underline">全部</NuxtLink>
      </div>
    </template>
    <div class="py-1 sm:px-2">
      <div class="flex flex-col border rounded dark:border-slate-700">
        <NuxtLink
          v-for="item in dailyPosts" :key="item.pid" :to="`/post/${item.pid}`"
          class="cursor-pointer hover:bg-slate-50 border-b dark:border-slate-700 px-2 py-2 flex gap-x-2 text-sm items-center"
        >
          <span class="flex-1 truncate" :title="item.title">{{ item.title }}</span>
          <span class="text-xs text-gray-400 shrink-0">{{ dateFormat(item.createdAt, 'MM-DD') }}</span>
        </NuxtLink>
      </div>
    </div>
  </UCard>
</template>
