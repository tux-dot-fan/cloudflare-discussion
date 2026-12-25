<script setup lang="ts">
import { useColorMode } from '@vueuse/core'
import type { UserDTO } from '~/types'

defineProps({
  siteName: {
    type: String,
    required: true,
    default: 'Discussion',
  },
})
const router = useRouter()
const route = useRoute()
const mode = useColorMode()
const config = useRuntimeConfig()
const token = useCookie(config.public.tokenKey)
const userinfo = useState<UserDTO | undefined>('userinfo', () => ({} as UserDTO))
async function logout() {
  token.value = ''
  userinfo.value = {} as UserDTO
  await navigateTo('/')
}

const userMenuItems = computed(() => [
  [
    { label: '个人主页', icon: 'i-carbon-user-avatar', to: `/member/${userinfo.value?.username || ''}` },
    { label: '设置', icon: 'i-carbon-settings', to: '/member/settings' },
  ],
  [
    { label: '登出', icon: 'i-carbon-logout', click: logout },
  ],
])

function toggleMode() {
  if (mode.value === 'dark') {
    mode.value = 'light'
  }
  else {
    mode.value = 'dark'
  }
  themeChanged.emit(mode.value)
}

async function go2Home() {
  await router.replace('/')
  if (route.fullPath === '/') {
    await refreshNuxtData(['hotUsers', 'hotTagLists', 'allTagLists'])
    userCardChanged.emit()
  }
}

const sliderOpen = useState('sliderOpen', () => {
  return false
})
function showSlider() {
  sliderOpen.value = !sliderOpen.value
}
</script>

<template>
  <div class="header w-full bg-white dark:bg-gray-900 shadow sticky top-0 z-10 px-2 md:px-0">
    <div class="max-w-[1080px] mx-auto flex text-[15px] py-1 items-center">
      <div class="cursor-pointer flex gap-1 items-center p-2 hover:text-primary/80 md:hidden" @click="showSlider">
        <UIcon name="i-carbon-bare-metal-server" class="size-5" />
      </div>
      <a href="/" class="cursor-pointer hover:text-primary/80">
        <div class="font-semibold text-xl">
          {{ siteName || "Discussion" }}
        </div>
      </a>
      <div class="flex items-center gap-1 ml-auto ">
        <ClientOnly>
          <UIcon
            v-if="mode === 'light'" dynamic name="i-line-md-moon-rising-loop"
            class="text-yellow-500 cursor-pointer size-6" @click="toggleMode"
          />
          <UIcon
            v-else dynamic name="i-line-md-moon-filled-alt-to-sunny-filled-loop-transition"
            class="text-yellow-500 cursor-pointer size-6" @click="toggleMode"
          />
        </ClientOnly>
        <div class="cursor-pointer hidden md:flex gap-1 items-center p-2 hover:text-primary/80" @click="go2Home">
          <UIcon name="i-carbon-home" class="size-6 md:size-4" />
          <span class="hidden md:block">首页</span>
        </div>
        <NuxtLink class="hidden md:flex gap-1 items-center p-2 hover:text-primary/80" to="/rankings">
          <UIcon name="i-carbon-trophy" class="size-6 md:size-4" />
          <span class="hidden md:block">排行榜</span>
        </NuxtLink>
        <NuxtLink
          v-if="token && userinfo?.role === 'ADMIN'"
          class="hidden md:flex gap-1 items-center p-2 hover:text-primary/80" to="/manage"
        >
          <UIcon name="i-carbon-datastore" class="size-6 md:size-4" />
          <span class="hidden md:block">管理</span>
        </NuxtLink>
        <NuxtLink
          v-if="token && userinfo?.status === 'NORMAL' && userinfo.point > 0"
          class="flex gap-1 items-center p-2 hover:text-primary/80" to="/post/new"
        >
          <UIcon name="i-carbon-add-comment" class="size-6 md:size-4" />
          <span class="hidden md:block">发帖</span>
        </NuxtLink>
        <UBadge v-if="token && userinfo?.status === 'BANNED'">
          被禁言,到{{ dateFormat(userinfo?.bannedEnd) }}
        </UBadge>
        <NuxtLink v-if="!token" class="flex gap-1 items-center p-2 hover:text-primary/80" to="/member/login">
          <UIcon name="i-carbon-login" class="size-6 md:size-4" />
          <span class="hidden md:block">登录</span>
        </NuxtLink>
        <UDropdown v-if="token" :items="userMenuItems" :popper="{ placement: 'bottom-end' }">
          <button
            type="button"
            class="flex items-center gap-1.5 rounded-full p-1 hover:bg-gray-100 md:pr-2 dark:hover:bg-slate-800"
            :title="userinfo?.username"
          >
            <UAvatar :src="getAvatarUrl(userinfo?.avatarUrl || '', userinfo?.headImg)" size="xs" alt="Avatar" />
            <span class="hidden max-w-[120px] truncate text-sm md:block">{{ userinfo?.username }}</span>
            <UIcon name="i-carbon-chevron-down" class="size-3.5 text-gray-400" />
          </button>
        </UDropdown>
      </div>
    </div>
  </div>
</template>
