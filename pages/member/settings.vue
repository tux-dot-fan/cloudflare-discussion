<script lang="ts" setup>
import { toast } from 'vue-sonner'
import type { z } from 'zod'
import { useClipboard } from '@vueuse/core'
import XTipModal from '../../components/XTipModal.vue'
import type { FormSubmitEvent } from '#ui/types'
import type { UserDTO } from '~/types'
import { saveSettingsRequestSchema } from '~/types'

const { data } = await useFetch(`/api/member/profile`, { method: 'POST' })
const userinfo = data.value as UserDTO
const currentUser = useState<UserDTO>('userinfo', () => ({} as UserDTO))
const { copy } = useClipboard({})
const config = useRuntimeConfig()
const globalConfig = useGlobalConfig()
const { sysConfig } = globalConfig.value
const canUploadAvatar = computed(() => canUseInternalImageUpload(sysConfig))
useHead({
  title: `${userinfo.username}的个人设置`,
})

type Schema = z.output<typeof saveSettingsRequestSchema>

const state = reactive<{
  headImg?: string
  email: string
  password?: string
  css?: string
  js?: string
  signature?: string
}>({
  headImg: userinfo.headImg || '',
  email: userinfo.email,
  password: undefined,
  css: userinfo.css || '',
  js: userinfo.js || '',
  signature: userinfo.signature || '',
})

// 最近一次「已保存」的值：用来判断是否有未保存修改、以及撤销修改
const saved = reactive({
  headImg: userinfo.headImg || '',
  email: userinfo.email || '',
  css: userinfo.css || '',
  js: userinfo.js || '',
  signature: userinfo.signature || '',
})

const dirty = computed(() => {
  return (state.headImg || '') !== saved.headImg
    || (state.email || '') !== saved.email
    || (state.css || '') !== saved.css
    || (state.js || '') !== saved.js
    || (state.signature || '') !== saved.signature
    || Boolean(state.password)
})

function resetForm() {
  state.headImg = saved.headImg
  state.email = saved.email
  state.password = undefined
  state.css = saved.css
  state.js = saved.js
  state.signature = saved.signature
}

// ---------------- 头像 ----------------
interface SystemAvatar {
  src: string
  kind: 'pixel' | 'cartoon'
}

const PIXEL_AVATARS: SystemAvatar[] = Array.from({ length: PIXEL_AVATAR_COUNT }, (_, i) => ({
  src: `/avatars/avatar-${String(i + 1).padStart(2, '0')}.svg`,
  kind: 'pixel' as const,
}))
const CARTOON_AVATARS: SystemAvatar[] = Array.from({ length: CARTOON_AVATAR_COUNT }, (_, i) => ({
  src: `/avatars/avatar-cartoon-${String(i + 1).padStart(2, '0')}.svg`,
  kind: 'cartoon' as const,
}))
const ALL_AVATARS = [...PIXEL_AVATARS, ...CARTOON_AVATARS]

const avatarTab = ref<'system' | 'custom'>('system')
const avatarKind = ref<'all' | 'pixel' | 'cartoon'>('all')
const filteredAvatars = computed(() => {
  if (avatarKind.value === 'pixel')
    return PIXEL_AVATARS
  if (avatarKind.value === 'cartoon')
    return CARTOON_AVATARS
  return ALL_AVATARS
})
const isSystemAvatar = computed(() => ALL_AVATARS.some(a => a.src === state.headImg))
const avatarNowLabel = computed(() => {
  const v = String(state.headImg || '').trim()
  if (!v)
    return '默认随机头像'
  if (isSystemAvatar.value)
    return '站内系统头像'
  return '自定义头像'
})
const avatarUrl = computed(() => {
  return getAvatarUrl(userinfo.avatarUrl || '', state.headImg)
})
// 未选择时的默认随机头像（按邮箱 hash 分配），用于在网格里标出「默认」
const defaultAvatarSrc = computed(() => getAvatarUrl(userinfo.avatarUrl || '', ''))

const saving = ref(false)
async function onSubmit(event: FormSubmitEvent<Schema>) {
  saving.value = true
  try {
    const res = await $fetch<{ success: boolean, message?: string }>('/api/member/saveSettings', {
      method: 'POST',
      body: JSON.stringify(event.data),
    })
    if (!res.success) {
      toast.error(res.message || '保存失败，请稍后重试')
      return
    }
    Object.assign(saved, {
      headImg: state.headImg || '',
      email: state.email || '',
      css: state.css || '',
      js: state.js || '',
      signature: state.signature || '',
    })
    const passwordChanged = Boolean(event.data.password)
    state.password = undefined
    // 同步全局用户信息，让顶部头像/侧栏立即更新
    if (currentUser.value) {
      currentUser.value.headImg = saved.headImg
      currentUser.value.email = saved.email
      currentUser.value.signature = saved.signature
    }
    if (passwordChanged) {
      toast.success('密码修改成功,请重新登录')
      await refreshCookie(config.public.tokenKey)
      await navigateTo('/member/login')
    }
    else {
      toast.success('修改成功')
    }
  }
  finally {
    saving.value = false
  }
}

// ---------------- 邀请码 / 高级设置 ----------------
const showAdvanced = ref(false)
const hasCustomCode = computed(() => Boolean(state.css || state.js))
const openInviteCodeList = ref(false)
function toggleInviteCodelist() {
  openInviteCodeList.value = !openInviteCodeList.value
}
const inviteCode = ref<string>('')
const modal = useModal()
async function createInviteCode() {
  modal.open(XTipModal, {
    message: `生成邀请码将会扣除${sysConfig.createInviteCodePoint}积分，是否继续`,
    async onSuccess() {
      const result = await $fetch<{ success: boolean, message: string, data: string }>('/api/member/createInviteCode', {
        method: 'POST',
      })
      inviteCode.value = result.data
      modal.close()
      openInviteCodeList.value = true
    },
    onCancel() {
      modal.close()
    },
  })
}
async function copyCode() {
  copy(inviteCode.value)
  toast.success('复制成功')
}

async function uploadAvatar(event: Event) {
  const input = event.target as HTMLInputElement
  const files = input.files
  if (!files || files.length > 1) {
    return
  }
  const formData = new FormData()
  formData.append('file', files[0])
  const { success, filename, message } = await $fetch('/api/imgs/upload', {
    method: 'POST',
    body: formData,
  })
  input.value = ''
  if (success) {
    toast.success(message)
    state.headImg = filename
  }
  else {
    toast.error(message)
  }
}

const signatureDisabled = computed(() => userinfo.level < 2 && userinfo.role === 'USER')
const signatureLength = computed(() => (state.signature || '').length)
</script>

<template>
  <div class="mt-2 flex flex-col gap-3 text-sm">
    <!-- 顶部概览 -->
    <UCard :ui="{ body: { padding: 'p-4 sm:p-5' } }">
      <div class="flex items-center gap-3">
        <img :src="avatarUrl" class="size-12 shrink-0 rounded-full bg-gray-100 object-cover ring-1 ring-gray-200 dark:ring-slate-700" alt="Avatar">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span class="text-base font-semibold">{{ userinfo.username }}</span>
            <UBadge color="primary" variant="solid" size="xs">
              {{ userinfo.role === 'ADMIN' ? '管理员' : '普通用户' }} (lv{{ userinfo.level }})
            </UBadge>
            <NuxtLink class="text-xs text-blue-500 hover:underline" :to="`/member/${userinfo.username}`">
              查看主页 → 
            </NuxtLink>
          </div>
          <div class="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {{ userinfo.level }} 级 · {{ userinfo.point }} 积分（<NuxtLink class="text-blue-500" :to="`/member/${userinfo.username}/point`">积分明细</NuxtLink>）
          </div>
        </div>
        <div class="ml-auto hidden text-right text-xs text-gray-400 sm:block">
          <div>个人设置</div>
          <div>修改后记得点底部「保存设置」</div>
        </div>
      </div>
    </UCard>

    <UForm id="settings-form" :schema="saveSettingsRequestSchema" :state="state" class="flex flex-col gap-3" @submit="onSubmit">
      <!-- 头像 -->
      <UCard :ui="{ header: { padding: 'px-4 py-2.5 sm:px-5' }, body: { padding: 'p-4 sm:p-5' } }">
        <template #header>
          <div class="flex items-center gap-1.5">
            <UIcon name="i-carbon-user-avatar" class="size-4 text-gray-500" />
            <span class="font-semibold">头像</span>
            <span class="ml-auto text-xs text-gray-400">当前：{{ avatarNowLabel }}</span>
          </div>
        </template>

        <div class="flex flex-col gap-4 sm:flex-row">
          <!-- 预览 -->
          <div class="flex shrink-0 flex-col items-center gap-1.5">
            <img :src="avatarUrl" class="size-20 rounded-full bg-gray-100 object-cover ring-2 ring-primary/40 sm:size-24" alt="当前头像">
            <span class="text-[11px] text-gray-400">当前生效头像</span>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <div class="inline-flex rounded-lg bg-gray-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  class="rounded-md px-3 py-1 text-xs font-medium transition"
                  :class="avatarTab === 'system' ? 'bg-white text-gray-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'"
                  @click="avatarTab = 'system'"
                >
                  系统头像
                </button>
                <button
                  type="button"
                  class="rounded-md px-3 py-1 text-xs font-medium transition"
                  :class="avatarTab === 'custom' ? 'bg-white text-gray-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'"
                  @click="avatarTab = 'custom'"
                >
                  自定义图片
                </button>
              </div>
              <UButton
                type="button"
                size="xs"
                color="gray"
                variant="ghost"
                icon="i-carbon-reset"
                :disabled="!state.headImg"
                @click="state.headImg = ''"
              >
                恢复默认
              </UButton>
            </div>

            <!-- 系统头像 -->
            <div v-if="avatarTab === 'system'" class="mt-3">
              <div class="mb-2 flex items-center gap-1">
                <button
                  v-for="k in ([{ key: 'all', label: '全部 40' }, { key: 'pixel', label: '像素风 20' }, { key: 'cartoon', label: '卡通 20' }] as const)"
                  :key="k.key"
                  type="button"
                  class="rounded-full px-2.5 py-0.5 text-xs transition"
                  :class="avatarKind === k.key ? 'bg-primary/10 font-medium text-primary' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700'"
                  @click="avatarKind = k.key"
                >
                  {{ k.label }}
                </button>
              </div>
              <div class="grid max-h-[272px] grid-cols-8 gap-2 overflow-y-auto pr-1 sm:grid-cols-10">
                <button
                  v-for="(a, idx) in filteredAvatars"
                  :key="a.src"
                  type="button"
                  class="relative aspect-square overflow-hidden rounded-lg border-2 transition"
                  :class="state.headImg === a.src ? 'border-primary ring-2 ring-primary/30' : (!state.headImg && a.src === defaultAvatarSrc) ? 'border-dashed border-gray-400' : 'border-transparent hover:border-gray-300 dark:hover:border-slate-500'"
                  :title="`${a.kind === 'pixel' ? '像素头像' : '卡通头像'} #${idx + 1}`"
                  :aria-label="`${a.kind === 'pixel' ? '像素风头像' : '卡通头像'} ${idx + 1}`"
                  @click="state.headImg = a.src"
                >
                  <img :src="a.src" class="size-full bg-gray-50 object-cover" loading="lazy" alt="">
                  <span v-if="state.headImg === a.src" class="absolute inset-0 flex items-center justify-center bg-primary/20">
                    <UIcon name="i-carbon-checkmark-filled" class="size-5 text-primary" />
                  </span>
                  <span v-else-if="!state.headImg && a.src === defaultAvatarSrc" class="absolute inset-x-0 bottom-0 bg-gray-900/60 py-0.5 text-center text-[10px] leading-none text-white">
                    默认
                  </span>
                </button>
              </div>
              <p class="mt-2 text-xs text-gray-400">
                共 {{ ALL_AVATARS.length }} 张站内头像（{{ PIXEL_AVATAR_COUNT }} 张像素风 + {{ CARTOON_AVATAR_COUNT }} 张卡通）。恢复默认后按邮箱自动分配。
              </p>
            </div>

            <!-- 自定义图片 -->
            <div v-else class="mt-3 space-y-3">
              <div v-if="canUploadAvatar" class="flex flex-wrap items-center gap-2">
                <UButton type="button" size="xs" icon="i-carbon-upload" color="gray" variant="soft">
                  <label for="uploadAvatar" class="cursor-pointer">上传头像</label>
                </UButton>
                <input id="uploadAvatar" name="uploadAvatar" type="file" accept="image/*" class="hidden" @change="uploadAvatar">
                <span class="text-xs text-gray-400">上传后自动填入下方地址</span>
              </div>
              <p v-else class="text-xs text-gray-400">
                当前站点未开启图片上传，请直接填写图片地址。
              </p>
              <UFormGroup label="头像图片地址" name="headImg" hint="填写图片 URL（https://…），或上传后的站内地址；留空则使用默认随机头像">
                <UInput v-model="state.headImg" type="text" placeholder="https://example.com/avatar.png" />
              </UFormGroup>
            </div>
          </div>
        </div>
      </UCard>

      <!-- 账号与安全 -->
      <UCard :ui="{ header: { padding: 'px-4 py-2.5 sm:px-5' }, body: { padding: 'p-4 sm:p-5' } }">
        <template #header>
          <div class="flex items-center gap-1.5">
            <UIcon name="i-carbon-settings" class="size-4 text-gray-500" />
            <span class="font-semibold">账号与安全</span>
          </div>
        </template>
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormGroup label="用户名" hint="不可修改">
            <UInput :model-value="userinfo.username" disabled />
          </UFormGroup>
          <UFormGroup label="邮箱" name="email" hint="用于通知，也会用于生成默认头像">
            <UInput v-model="state.email" type="text" placeholder="you@example.com" />
          </UFormGroup>
          <UFormGroup label="修改密码" name="password" hint="留空则不修改；修改后需要重新登录" class="sm:col-span-2">
            <UInput v-model="state.password" type="password" placeholder="输入新密码（至少 6 位）" />
          </UFormGroup>
        </div>
      </UCard>

      <!-- 个性签名 -->
      <UCard :ui="{ header: { padding: 'px-4 py-2.5 sm:px-5' }, body: { padding: 'p-4 sm:p-5' } }">
        <template #header>
          <div class="flex items-center gap-1.5">
            <UIcon name="i-carbon-edit" class="size-4 text-gray-500" />
            <span class="font-semibold">个性签名</span>
            <span class="ml-auto text-xs text-gray-400">显示在帖子 / 评论的用户名旁边</span>
          </div>
        </template>

        <UFormGroup id="signature" name="signature">
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <span class="text-xs text-gray-500 dark:text-gray-400">
              {{ signatureDisabled ? '2 级以上用户可以设置签名' : '支持 markdown 链接写法（如 [主页](https://example.com)），不支持图片等其它格式' }}
            </span>
            <span class="shrink-0 text-xs" :class="signatureLength > 300 ? 'text-red-500' : 'text-gray-400'">{{ signatureLength }}/300</span>
          </div>
          <UTextarea
            v-model="state.signature"
            :rows="2"
            placeholder="[主页](https://example.com) 或一句话介绍自己"
            :disabled="signatureDisabled"
          />
        </UFormGroup>

        <div class="mt-3 flex flex-wrap items-center gap-1.5 rounded-md bg-gray-50 px-3 py-2 text-xs dark:bg-slate-800/60">
          <span class="text-gray-400">效果预览：</span>
          <span class="font-medium text-gray-700 dark:text-gray-200">@{{ userinfo.username }}</span>
          <XUserSig v-if="state.signature" :signature="state.signature" always />
          <span v-else class="text-gray-400">（未填写，将不显示签名）</span>
        </div>
      </UCard>

      <!-- 高级设置 -->
      <UCard :ui="{ body: { padding: 'p-4 sm:p-5' } }">
        <button type="button" class="flex w-full items-center gap-1.5 text-left" @click="showAdvanced = !showAdvanced">
          <UIcon name="i-carbon-code" class="size-4 text-gray-500" />
          <span class="font-semibold">高级设置</span>
          <span class="text-xs text-gray-400">自定义 CSS / JS{{ sysConfig.invite ? '、邀请码' : '' }}</span>
          <UBadge v-if="hasCustomCode" size="xs" color="gray" variant="soft">已配置</UBadge>
          <UIcon name="i-carbon-chevron-down" class="ml-auto size-4 text-gray-400 transition" :class="{ 'rotate-180': showAdvanced }" />
        </button>

        <div v-show="showAdvanced" class="mt-4 space-y-4">
          <UFormGroup v-if="sysConfig.invite" label="邀请码" hint="24 小时内单次有效">
            <div class="flex flex-wrap items-center gap-2">
              <UButton type="button" size="sm" @click="createInviteCode">
                生成邀请码
              </UButton>
              <UInput v-model="inviteCode" disabled class="w-40" />
              <UButton type="button" size="sm" icon="i-carbon-copy" color="gray" @click="copyCode" />
              <UButton type="button" size="sm" color="gray" variant="soft" @click="toggleInviteCodelist">
                {{ openInviteCodeList ? '收起' : '历史邀请码列表' }}
              </UButton>
            </div>
          </UFormGroup>
          <XInviteCodeList v-if="openInviteCodeList" />

          <UFormGroup label="自定义 CSS" name="css" hint="修改后需要刷新页面查看效果">
            <UTextarea v-model="state.css" :rows="6" placeholder="/* 只影响你自己的页面 */" />
          </UFormGroup>
          <UFormGroup label="自定义 JS" name="js" hint="修改后需要刷新页面查看效果">
            <UTextarea v-model="state.js" :rows="6" placeholder="// 谨慎填写，写错可能影响页面显示" />
          </UFormGroup>
        </div>
      </UCard>

      <!-- 底部保存栏 -->
      <div class="sticky bottom-2 z-10 flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 sm:px-4">
        <span class="flex items-center gap-1 text-xs" :class="dirty ? 'text-amber-600 dark:text-amber-400' : 'text-green-600 dark:text-green-400'">
          <UIcon :name="dirty ? 'i-carbon-warning-alt' : 'i-carbon-checkmark-filled'" class="size-3.5" />
          {{ dirty ? '有未保存的修改' : '所有修改已保存' }}
        </span>
        <div class="flex items-center gap-2">
          <UButton v-if="dirty" type="button" size="sm" color="gray" variant="ghost" icon="i-carbon-undo" @click="resetForm">
            撤销修改
          </UButton>
          <UButton type="submit" size="sm" icon="i-carbon-save" :loading="saving" :disabled="!dirty">
            保存设置
          </UButton>
        </div>
      </div>
    </UForm>
  </div>
</template>

<style scoped></style>
