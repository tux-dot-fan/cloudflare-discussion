<template>
  <section class="hero-section" aria-label="关于 Oh My DSH">
    <div class="hero-inner">
      <div class="hero-head">
        <h1 class="hero-title">
          <span class="hero-title-main">Oh My DSH</span>
          <span class="hero-title-sub">DeepSeek Harness 中文社区 · 插件搜索 / 技术讨论 / 每日速报</span>
        </h1>
        <span class="hero-badge">🎯 社区驱动 · 持续更新</span>
      </div>

      <div class="hero-entries">
        <div class="hero-entry">
          <div class="hero-entry-head">
            <span class="hero-entry-name">DSH 安装 / 下载</span>
            <a class="hero-entry-link" href="https://github.com/deepseek-ai/deepseek-harness/releases" target="_blank" rel="noopener">Releases ↗</a>
          </div>
          <div class="hero-entry-cmd">
            <code>npx @deepseek-ai/dsh web</code>
            <button type="button" class="hero-copy-btn" :title="copied === 'dsh' ? '已复制' : '复制安装命令'" @click="copy('dsh', 'npx @deepseek-ai/dsh web')">
              {{ copied === 'dsh' ? '✅ 已复制' : '📋 复制' }}
            </button>
          </div>
        </div>

        <div class="hero-entry">
          <div class="hero-entry-head">
            <span class="hero-entry-name">DSH Desktop</span>
            <a class="hero-entry-link" href="https://github.com/anywhere-labs/dsh-desktop/releases" target="_blank" rel="noopener">下载安装包 ↗</a>
          </div>
          <div class="hero-entry-sub">Windows · macOS · Linux 桌面端，装完即用</div>
        </div>

        <div class="hero-entry">
          <div class="hero-entry-head">
            <span class="hero-entry-name">omdsh 安装</span>
            <a class="hero-entry-link" href="https://omdsh.dev" target="_blank" rel="noopener">omdsh.dev ↗</a>
          </div>
          <div class="hero-entry-cmd">
            <code>npm i -g @ohmydsh/runtime</code>
            <button type="button" class="hero-copy-btn" :title="copied === 'omdsh' ? '已复制' : '复制安装命令'" @click="copy('omdsh', 'npm i -g @ohmydsh/runtime')">
              {{ copied === 'omdsh' ? '✅ 已复制' : '📋 复制' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const copied = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

async function copy(key: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = key
    clearTimeout(timer)
    timer = setTimeout(() => { copied.value = '' }, 1800)
  }
  catch {
    // clipboard unavailable
  }
}

onUnmounted(() => clearTimeout(timer))
</script>

<style scoped>
.hero-section {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 1.1rem 1.25rem 1.15rem;
  margin-bottom: 0;
}

.hero-inner {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.hero-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.hero-title {
  display: flex;
  align-items: baseline;
  gap: 0.65rem;
  flex-wrap: wrap;
  margin: 0;
  font-size: inherit;
  font-weight: inherit;
}

.hero-title-main {
  font-size: 1.5rem;
  font-weight: 800;
  color: #ffffff;
  line-height: 1.15;
  letter-spacing: -0.02em;
}

.hero-title-sub {
  font-size: 0.8125rem;
  font-weight: 400;
  color: #94a3b8;
}

.hero-badge {
  display: inline-block;
  background: rgba(79, 209, 197, 0.12);
  color: #4fc9c5;
  font-size: 0.6875rem;
  font-weight: 600;
  padding: 0.2rem 0.65rem;
  border-radius: 9999px;
  border: 1px solid rgba(79, 209, 197, 0.28);
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.hero-entries {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.9fr) minmax(0, 1.15fr);
  gap: 0.55rem;
}

.hero-entry {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.35rem;
  background: rgba(0, 0, 0, 0.22);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 0.6rem;
  padding: 0.55rem 0.7rem 0.6rem;
  min-width: 0;
}

.hero-entry-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
}

.hero-entry-name {
  font-size: 0.75rem;
  font-weight: 600;
  color: #cbd5e1;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.hero-entry-link {
  font-size: 0.7rem;
  color: #4fc9c5;
  text-decoration: none;
  white-space: nowrap;
}

.hero-entry-link:hover {
  text-decoration: underline;
}

.hero-entry-cmd {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  background: rgba(0, 0, 0, 0.32);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.4rem;
  padding: 0.3rem 0.4rem 0.3rem 0.5rem;
  min-width: 0;
}

.hero-entry-cmd code {
  flex: 1;
  min-width: 0;
  font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
  font-size: 0.67rem;
  color: #a5f3fc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hero-copy-btn {
  flex-shrink: 0;
  font-size: 0.65rem;
  color: #94a3b8;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.1rem 0.25rem;
  border-radius: 0.25rem;
  white-space: nowrap;
  transition: color 0.15s;
}

.hero-copy-btn:hover {
  color: #ffffff;
}

.hero-entry-sub {
  font-size: 0.72rem;
  color: #94a3b8;
  line-height: 1.5;
  padding: 0.2rem 0;
}

@media (max-width: 860px) {
  .hero-section {
    padding: 0.85rem 1rem 0.95rem;
  }

  .hero-entries {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }

  .hero-badge {
    display: none;
  }
}

/* light mode adjustments */
@media (prefers-color-scheme: light) {
  .hero-section {
    background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #f0f9ff 100%);
    border-bottom-color: rgba(0, 0, 0, 0.08);
  }
  .hero-title-main { color: #0c4a6e; }
  .hero-title-sub { color: #0369a1; }
  .hero-entry { background: rgba(255, 255, 255, 0.7); border-color: rgba(0, 0, 0, 0.08); }
  .hero-entry-name { color: #1e3a5f; }
  .hero-entry-link { color: #0e7490; }
  .hero-entry-cmd { background: rgba(0, 0, 0, 0.04); border-color: rgba(0, 0, 0, 0.08); }
  .hero-entry-cmd code { color: #0369a1; }
  .hero-copy-btn { color: #64748b; }
  .hero-entry-sub { color: #64748b; }
}
</style>
