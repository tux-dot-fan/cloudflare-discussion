<script lang="ts" setup>
const props = withDefaults(defineProps<{ signature?: string, always?: boolean }>(), {
  signature: '',
  always: false,
})

function convertToHtmlLinks(input: string) {
  const markdownLinkPattern = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g
  return input.replace(markdownLinkPattern, '<a class=\'text-blue-500/70\' href=\'$2\'>$1</a>')
}

const signatureHtml = computed(() => {
  return convertToHtmlLinks(props.signature)
})
</script>

<template>
  <div
    class="signature text-xs text-primary"
    :class="always ? 'line-clamp-2' : 'hidden md:block line-clamp-1'"
    v-html="signatureHtml"
  />
</template>

<style scoped></style>
