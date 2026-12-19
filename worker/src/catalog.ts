import type { Env } from './types'
import { all, run } from './db'
import { json, nowIso } from './utils'
import { AGENT_SEEDS, MODEL_SEEDS } from './catalogData'

export type CatalogKind = 'agent' | 'model'

const SEED_ITEMS = [...AGENT_SEEDS, ...MODEL_SEEDS]

const OPENROUTER_RANKINGS_URL = 'https://openrouter.ai/api/frontend/v1/public/stats/rankings/models'
const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models'
const UNGH_REPOS_URL = 'https://ungh.cc/repos/'

const FETCH_HEADERS = {
  'User-Agent': 'omdsh-catalog/1.0',
  'Accept': 'application/json',
}

/**
 * 把编辑内容（简介 / 优缺点 / 标签）从 catalogData.ts 同步进 D1。
 * 只覆盖编辑字段，不动 heat / rank / refreshed_at（那些由定时刷新写入）。
 */
export async function ensureCatalogItems(env: Env) {
  const now = nowIso()
  for (const item of SEED_ITEMS) {
    await run(env, `
      INSERT INTO catalog_items (
        slug, kind, name, vendor, summary, pros, cons, tags, link,
        heat, heat_label, context_length, price_in, price_out, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        kind = excluded.kind,
        name = excluded.name,
        vendor = excluded.vendor,
        summary = excluded.summary,
        pros = excluded.pros,
        cons = excluded.cons,
        tags = excluded.tags,
        link = excluded.link,
        heat_label = excluded.heat_label,
        context_length = excluded.context_length,
        price_in = excluded.price_in,
        price_out = excluded.price_out,
        updated_at = excluded.updated_at
    `, [
      item.slug,
      item.kind,
      item.name,
      item.vendor,
      item.summary,
      JSON.stringify(item.pros),
      JSON.stringify(item.cons),
      JSON.stringify(item.tags),
      item.link,
      Math.round(item.heat || 0),
      item.heatLabel,
      Math.round(item.contextLength || 0),
      Number(item.priceIn || 0),
      Number(item.priceOut || 0),
      now,
      now,
    ])
  }
  return SEED_ITEMS.length
}

async function fetchRepoStars(repo: string): Promise<number | null> {
  if (!repo) return null
  const res = await fetch(`${UNGH_REPOS_URL}${repo}`, { headers: FETCH_HEADERS })
  if (!res.ok) return null
  const payload = await res.json() as { repo?: { stars?: number } }
  const stars = Number(payload?.repo?.stars)
  if (!Number.isFinite(stars) || stars <= 0) return null
  return Math.round(stars)
}

async function refreshAgents(env: Env, now: string) {
  let updated = 0
  const failed: string[] = []
  for (const seed of AGENT_SEEDS) {
    const repo = seed.link.replace('https://github.com/', '')
    try {
      const stars = await fetchRepoStars(repo)
      if (stars === null) {
        failed.push(seed.slug)
        continue
      }
      await run(env, 'UPDATE catalog_items SET heat = ?, refreshed_at = ? WHERE slug = ?', [stars, now, seed.slug])
      updated++
    }
    catch (error) {
      failed.push(seed.slug)
      console.error('catalog: refresh agent failed', seed.slug, error)
    }
  }
  return { updated, failed }
}

interface OpenRouterRankRow {
  date?: string
  model_permaslug?: string
  total_prompt_tokens?: number
  total_completion_tokens?: number
}

/** OpenRouter 的 permaslug 带日期后缀（xxx-20261214）和 :variant，归并到模型家族 */
export function modelFamily(slug: string) {
  return String(slug || '').split(':')[0].replace(/-20\d{6}$/, '')
}

async function fetchModelUsageByFamily(): Promise<Map<string, number>> {
  const res = await fetch(OPENROUTER_RANKINGS_URL, { headers: FETCH_HEADERS })
  if (!res.ok) throw new Error(`openrouter rankings HTTP ${res.status}`)
  const payload = await res.json() as { data?: OpenRouterRankRow[] }
  const rows = Array.isArray(payload?.data) ? payload.data : []
  let latest = ''
  for (const row of rows) {
    if (row.date && row.date > latest) latest = row.date
  }
  const totals = new Map<string, number>()
  for (const row of rows) {
    if (!latest || row.date !== latest || !row.model_permaslug) continue
    const family = modelFamily(row.model_permaslug)
    const tokens = Number(row.total_prompt_tokens || 0) + Number(row.total_completion_tokens || 0)
    totals.set(family, (totals.get(family) || 0) + tokens)
  }
  return totals
}

interface OpenRouterModelMeta {
  id?: string
  context_length?: number
  pricing?: { prompt?: string; completion?: string }
}

async function fetchModelMeta(): Promise<Map<string, OpenRouterModelMeta>> {
  const res = await fetch(OPENROUTER_MODELS_URL, { headers: FETCH_HEADERS })
  if (!res.ok) throw new Error(`openrouter models HTTP ${res.status}`)
  const payload = await res.json() as { data?: OpenRouterModelMeta[] }
  const map = new Map<string, OpenRouterModelMeta>()
  for (const model of payload?.data || []) {
    if (!model?.id || model.id.includes(':')) continue
    map.set(model.id, model)
  }
  return map
}

async function refreshModels(env: Env, now: string) {
  const errors: string[] = []
  let usage: Map<string, number> | null = null
  let meta: Map<string, OpenRouterModelMeta> | null = null
  try {
    usage = await fetchModelUsageByFamily()
  }
  catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    errors.push(message)
    console.error('catalog: openrouter rankings failed', message)
  }
  try {
    meta = await fetchModelMeta()
  }
  catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    errors.push(message)
    console.error('catalog: openrouter models failed', message)
  }

  if (!usage) {
    return { updated: 0, failed: MODEL_SEEDS.map(seed => seed.slug), errors }
  }

  let updated = 0
  const failed: string[] = []
  for (const seed of MODEL_SEEDS) {
    const tokens = usage.get(seed.slug)
    if (tokens === undefined) {
      failed.push(seed.slug)
      continue
    }
    const modelMeta = meta?.get(seed.slug)
    const contextLength = modelMeta?.context_length ? Math.round(Number(modelMeta.context_length)) : null
    const promptPrice = modelMeta?.pricing?.prompt ? Math.round(Number(modelMeta.pricing.prompt) * 1e12) / 1e6 : null
    const completionPrice = modelMeta?.pricing?.completion ? Math.round(Number(modelMeta.pricing.completion) * 1e12) / 1e6 : null
    await run(env, `
      UPDATE catalog_items SET
        heat = ?,
        context_length = COALESCE(?, context_length),
        price_in = COALESCE(?, price_in),
        price_out = COALESCE(?, price_out),
        refreshed_at = ?
      WHERE slug = ?
    `, [Math.round(tokens), contextLength, promptPrice, completionPrice, now, seed.slug])
    updated++
  }
  return { updated, failed, errors }
}

async function refreshRanks(env: Env, kind: CatalogKind) {
  const rows = await all(env, 'SELECT slug FROM catalog_items WHERE kind = ? ORDER BY heat DESC, slug ASC', [kind]) as Array<{ slug: string }>
  let rank = 0
  for (const row of rows) {
    rank++
    await run(env, 'UPDATE catalog_items SET rank = ? WHERE slug = ?', [rank, row.slug])
  }
  return rank
}

export interface CatalogRefreshResult {
  agents: { updated: number; failed: string[] }
  models: { updated: number; failed: string[]; errors: string[] }
  refreshedAt: string
}

/** 定时任务入口：同步编辑内容 → 拉取 GitHub Stars / OpenRouter 用量 → 重算排名 */
export async function refreshCatalog(env: Env): Promise<CatalogRefreshResult> {
  const now = nowIso()
  await ensureCatalogItems(env)
  const agents = await refreshAgents(env, now)
  const models = await refreshModels(env, now)
  await refreshRanks(env, 'agent')
  await refreshRanks(env, 'model')
  return { agents, models, refreshedAt: now }
}

interface CatalogRow {
  slug: string
  kind: string
  name: string
  vendor: string
  summary: string
  pros: string
  cons: string
  tags: string
  link: string
  heat: number
  heat_label: string
  rank: number
  context_length: number
  price_in: number
  price_out: number
  refreshed_at: string | null
}

function parseJsonArray(value: unknown): string[] {
  if (typeof value !== 'string' || !value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.map(item => String(item)) : []
  }
  catch {
    return []
  }
}

export async function buildCatalogResponse(env: Env, kind: CatalogKind) {
  const selectRows = () => all(env, `
    SELECT slug, kind, name, vendor, summary, pros, cons, tags, link,
           heat, heat_label, rank, context_length, price_in, price_out, refreshed_at
    FROM catalog_items
    WHERE kind = ?
    ORDER BY CASE WHEN rank > 0 THEN 0 ELSE 1 END, rank ASC, heat DESC, slug ASC
  `, [kind]) as Promise<CatalogRow[]>

  let rows = await selectRows()
  // 首次部署后、定时任务还没跑过时兜底：把编辑内容种入 D1（携带种子热度）
  if (rows.length === 0) {
    await ensureCatalogItems(env)
    rows = await selectRows()
  }

  let refreshedAt: string | null = null
  for (const row of rows) {
    if (row.refreshed_at && (!refreshedAt || row.refreshed_at > refreshedAt)) {
      refreshedAt = row.refreshed_at
    }
  }

  return json({
    success: true,
    kind,
    refreshedAt,
    items: rows.map(row => ({
      slug: row.slug,
      kind: row.kind,
      name: row.name,
      vendor: row.vendor,
      summary: row.summary,
      pros: parseJsonArray(row.pros),
      cons: parseJsonArray(row.cons),
      tags: parseJsonArray(row.tags),
      link: row.link,
      heat: Number(row.heat || 0),
      heatLabel: row.heat_label,
      rank: Number(row.rank || 0),
      contextLength: Number(row.context_length || 0),
      priceIn: Number(row.price_in || 0),
      priceOut: Number(row.price_out || 0),
      refreshedAt: row.refreshed_at || null,
    })),
  })
}
