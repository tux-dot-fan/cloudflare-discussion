import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime.js'

import zhCn from 'dayjs/locale/zh-cn.js'
import { toast } from 'vue-sonner'
import type { SysConfigDTO } from '~/types'

dayjs.extend(relativeTime).locale(zhCn)

export const PIXEL_AVATAR_COUNT = 20
export const CARTOON_AVATAR_COUNT = 20

export function getAvatarUrl(hash: string, url: string | undefined | null) {
  // 自定义头像优先
  if (url)
    return url
  // 站内随机头像：按用户头像标识稳定分配到 20 张像素头像 + 20 张二次元卡通头像，不再依赖外部 CDN
  const key = String(hash || '').trim()
  let seed = 0
  for (let i = 0; i < key.length; i++)
    seed = (Math.imul(seed, 31) + key.charCodeAt(i)) >>> 0
  const index = seed % (PIXEL_AVATAR_COUNT + CARTOON_AVATAR_COUNT)
  if (index < PIXEL_AVATAR_COUNT)
    return `/avatars/avatar-${String(index + 1).padStart(2, '0')}.svg`
  return `/avatars/avatar-cartoon-${String(index - PIXEL_AVATAR_COUNT + 1).padStart(2, '0')}.svg`
}

export function dateFormat(date: Date | number | string, pattern: string = 'YYYY-MM-DD HH:mm:ss') {
  return dayjs(date).format(pattern)
}

export function dateFormatAgo(date: Date | number | string) {
  return dayjs(date).fromNow()
}

export function canUseInternalImageUpload(_sysconfig?: Partial<SysConfigDTO> | null) {
  return true
}

interface UploadImageResponse {
  success?: boolean
  filename?: string | null
  url?: string | null
  message?: string | null
}

function getUploadedImageUrl(result: UploadImageResponse) {
  const url = result.filename || result.url
  return typeof url === 'string' ? url.trim() : ''
}

export async function onUploadImg(files: File[], callback: any) {
  const global = useGlobalConfig()
  const sysconfig = global.value?.sysConfig as SysConfigDTO

  let upload = async () => {
    throw new Error('当前未配置 R2 图片上传，或注入自定义 uploadImg')
  }
  if ('uploadImg' in window) {
    // @ts-expect-error 自定义上传图片函数
    upload = window.uploadImg
  }

  if (canUseInternalImageUpload(sysconfig)) {
    upload = async () => {
      const res = await Promise.all(
        files.map(async (f) => {
          const form = new FormData()
          form.append('file', f)
          return (await $fetch('/api/imgs/upload', {
            method: 'POST',
            body: form,
          })) as UploadImageResponse
        }),
      )
      const failed = res.find(r => !r.success)
      if (failed) {
        throw new Error(failed.message || '上传失败')
      }

      const urls = res.map(getUploadedImageUrl).filter(url => url.length > 0)
      if (urls.length !== res.length) {
        throw new Error('上传成功但未返回图片地址')
      }

      callback(urls)
    }
  }

  toast.promise(upload, {
    loading: '上传中...请耐心等待..',
    success: () => {
      return '上传成功'
    },
    error: (error) => {
      return error instanceof Error ? error.message : '上传失败'
    },
  })
}

export const getLength = function (str: string) {
  /// <summary>获得字符串实际长度，中文2，英文1</summary>
  /// <param name="str">要获得长度的字符串</param>
  let realLength = 0
  const len = str.length
  let charCode = -1
  for (let i = 0; i < len; i++) {
    charCode = str.charCodeAt(i)
    if (charCode >= 0 && charCode <= 128)
      realLength += 1
    else realLength += 2
  }
  return realLength
}
