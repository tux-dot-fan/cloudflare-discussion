<script lang="ts" setup>
import { MdEditor, type ToolbarNames } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import { useColorMode } from '@vueuse/core'
import { toast } from 'vue-sonner'
import type { PostDTO, SysConfigDTO } from '~/types'
import { getLength } from '~/utils'

const global = useGlobalConfig()
const sysconfig = global.value?.sysConfig as SysConfigDTO
const route = useRoute()
const mode = useColorMode()

const toolbars: ToolbarNames[] = [
  0,
  1,
  'bold',
  'underline',
  'strikeThrough',
  'quote',
  'unorderedList',
  'orderedList',
  'codeRow',
  'code',
  'link',
  'image',
  'table',
  'pageFullscreen',
  'preview',
]

const key = 'new-post'
const composeText = ref('')
const pending = ref(false)
const turnstileRef = ref<{ execute: () => Promise<string> } | null>(null)

const tagRes = await useFetch('/api/go/list', {
  method: 'GET',
  key: 'allTagLists',
})
const tags = computed(() => {
  return (tagRes.data.value?.tags || []).map(item => ({ id: item.id, name: item.name, enName: item.enName }))
})
const defaultTagId = computed(() => {
  const general = tags.value.find(t => t.enName === 'general')
  return general?.id ?? tags.value[0]?.id ?? 0
})

// 默认公开；只有点开旁边的小下拉才会看到「私有」
const readRoleOptions = [
  { id: 0, label: '公开' },
  { id: 999, label: '私有' },
]

const state = reactive({
  pid: '',
  tagId: 0,
  readRole: 0,
  hide: false,
  hideContent: '',
  payPoint: 0,
})

function restoreDraft() {
  if (!import.meta.client)
    return
  const draft = localStorage.getItem(key)
  if (draft)
    composeText.value = draft
}

async function loadPost() {
  const pid = String(route.query.pid || '')
  if (!pid) {
    state.pid = ''
    state.tagId = defaultTagId.value
    state.readRole = 0
    state.hide = false
    state.hideContent = ''
    state.payPoint = 0
    restoreDraft()
    // 支持 ?tag=<enName> 预选节点、?title=... 预填标题（从讨论节点/话题引导进入时用）
    const qTag = String(route.query.tag || '')
    if (qTag) {
      const picked = tags.value.find(t => t.enName === qTag)
      if (picked)
        state.tagId = picked.id
    }
    if (route.query.title)
      composeText.value = String(route.query.title)
    return
  }
  const res = (await $fetch(`/api/post/${pid}`, {
    method: 'POST',
    body: JSON.stringify({}),
  })) as any as { post: PostDTO }
  const post = res.post as any
  state.pid = post.pid
  state.tagId = post.tagId
  state.readRole = post.readRole ?? 0
  state.hide = !!post.hide
  state.hideContent = post.hideContent || ''
  state.payPoint = post.payPoint ?? 0
  composeText.value = `${post.title}\n${post.content}`
}

await loadPost()
watch(() => route.fullPath, loadPost)

const { pause } = useIntervalFn(() => {
  if (!state.pid && composeText.value)
    localStorage.setItem(key, composeText.value)
}, 10000)
onUnmounted(() => pause())

function splitCompose(text: string) {
  const normalized = text.replace(/\r\n/g, '\n').trim()
  const idx = normalized.indexOf('\n')
  const title = (idx === -1 ? normalized : normalized.slice(0, idx)).trim()
  const content = idx === -1 ? '' : normalized.slice(idx + 1).trim()
  // 只写了一行（或没写正文）时，正文默认与标题相同，可直接发布
  return { title, content: content || title }
}

function validateCompose(): string | null {
  const { title, content } = splitCompose(composeText.value)
  if (!title)
    return '第一行请填写标题'
  if (getLength(title) < 6)
    return '标题最少6个字符,中文一个算2个字符'
  if (title.length > 120)
    return '标题不能超过120个字符'
  if (getLength(content) < 6)
    return '正文最少6个字符,中文一个算2个字符'
  return null
}

async function submit() {
  const error = validateCompose()
  if (error) {
    toast.error(error)
    return
  }
  if (!state.tagId) {
    toast.error('请选择板块')
    return
  }
  pending.value = true
  try {
    const { title, content } = splitCompose(composeText.value)
    const token = sysconfig?.turnstile?.enable ? await turnstileRef.value?.execute() || '' : ''
    const result = await $fetch('/api/post/new', {
      method: 'POST',
      body: JSON.stringify({ ...state, title, content, token }),
    }) as any
    if (result.success && result.pid) {
      localStorage.removeItem(key)
      userCardChanged.emit()
      toast.success('发送成功,自动跳转中...')
      setTimeout(() => {
        navigateTo(`/post/${result.pid}`)
      }, 200)
    }
    else {
      toast.error(`发送失败,${result.message || '请稍后再试'}`)
    }
  }
  catch (error) {
    toast.error(error instanceof Error ? error.message : '发送失败')
  }
  finally {
    pending.value = false
  }
}

function handleKeyDown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault()
    void submit()
  }
}
onMounted(() => window.addEventListener('keydown', handleKeyDown))
onUnmounted(() => window.removeEventListener('keydown', handleKeyDown))

useHead({
  title: '发表帖子',
})
</script>

<template>
  <UCard class="w-full mt-2">
    <template #header>
      <div class="text-center text-sm">
        {{ state.pid ? '编辑帖子' : '发表新帖子' }}
      </div>
    </template>
    <div class="flex flex-col gap-3">
      <p class="text-xs text-gray-400">
        第一行写标题，换行后写正文内容（只写一行时正文默认与标题相同）；支持 Markdown，可通过工具条上传图片、插入表情/视频、代码块、表格
      </p>
      <ClientOnly>
        <MdEditor
          v-model="composeText"
          style="height: 380px;"
          :preview="false"
          :theme="mode as any"
          :toolbars="toolbars"
          editor-id="newPostCompose"
          placeholder="第一行写标题，换行后写正文内容（支持 Markdown）"
          @on-upload-img="onUploadImg"
        >
          <template #defToolbars>
            <XEmoji />
            <XYoutubeDialog />
          </template>
        </MdEditor>
      </ClientOnly>
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <span class="text-xs text-gray-400">Ctrl + Enter 快速发送</span>
        <div class="flex items-center gap-1.5">
          <USelect
            v-model="state.tagId"
            :options="tags"
            option-attribute="name"
            value-attribute="id"
            size="xs"
            color="gray"
            variant="none"
            aria-label="板块"
          />
          <USelect
            v-model="state.readRole"
            :options="readRoleOptions"
            option-attribute="label"
            value-attribute="id"
            size="xs"
            color="gray"
            variant="none"
            aria-label="可见范围"
          />
          <UButton :loading="pending" :disabled="pending" @click="submit">
            发送
          </UButton>
        </div>
      </div>
      <XTurnstile
        v-if="sysconfig?.turnstile?.enable"
        ref="turnstileRef"
        :site-key="sysconfig.turnstile.siteKey"
        action="newPost"
      />
    </div>
  </UCard>
</template>

<style scoped></style>
