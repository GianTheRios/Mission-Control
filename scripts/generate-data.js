#!/usr/bin/env node
/**
 * Generate live-data.json from OpenClaw state
 * Pulls real session data for active agents, marks others as STANDBY
 */

import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'fs'
import { join } from 'path'
import { execSync } from 'child_process'

const WORKSPACE = process.env.OPENCLAW_WORKSPACE || '/Users/moogle/.openclaw/workspace'
const OPENCLAW_DIR = process.env.OPENCLAW_DIR || '/Users/moogle/.openclaw'
const OUTPUT = join(WORKSPACE, 'mission-control/public/live-data.json')

function readJsonSafe(path) {
  try { return JSON.parse(readFileSync(path, 'utf-8')) } catch { return null }
}

function readFileSafe(path) {
  try { return readFileSync(path, 'utf-8') } catch { return null }
}

// ── Config ──────────────────────────────────────────────────────────────
function getConfig() {
  const config = readJsonSafe(join(OPENCLAW_DIR, 'openclaw.json'))
  if (!config) return null
  return {
    gateway: `OpenClaw v${config.meta?.lastTouchedVersion || 'unknown'}`,
    channel: config.channels?.telegram?.enabled ? 'Telegram' : 'None',
    mode: config.gateway?.mode || 'unknown',
    primaryModel: config.agents?.defaults?.model?.primary || 'unknown',
    fallbacks: config.agents?.defaults?.model?.fallbacks || [],
    search: config.tools?.web?.search?.provider || 'none',
    maxConcurrent: config.agents?.defaults?.maxConcurrent || 0,
    maxSubagents: config.agents?.defaults?.subagents?.maxConcurrent || 0,
    compaction: config.agents?.defaults?.compaction?.mode || 'unknown',
    heartbeatInterval: config.agents?.defaults?.heartbeat?.intervalMinutes || 0,
  }
}

// ── Session data from OpenClaw's session store ──────────────────────────
function getMainSession() {
  const sessionsFile = join(OPENCLAW_DIR, 'agents/main/sessions/sessions.json')
  const sessions = readJsonSafe(sessionsFile)
  if (!sessions) return null
  return sessions['agent:main:main'] || Object.values(sessions)[0] || null
}

// Try to get live stats from the gateway status endpoint
function getGatewayStatus() {
  try {
    const result = execSync('curl -s --max-time 2 http://localhost:3778/api/status 2>/dev/null', { encoding: 'utf-8' })
    return JSON.parse(result)
  } catch { return null }
}

// ── Memory files ────────────────────────────────────────────────────────
function getMemoryFiles() {
  const memoryDir = join(WORKSPACE, 'memory')
  if (!existsSync(memoryDir)) return []
  return readdirSync(memoryDir)
    .filter(f => f.endsWith('.md'))
    .sort()
    .reverse()
    .slice(0, 5)
    .map(f => {
      const content = readFileSafe(join(memoryDir, f))
      return { name: f, size: content ? content.length : 0, date: f.replace('.md', '') }
    })
}

// ── Active tasks from MEMORY.md ─────────────────────────────────────────
function getTasks() {
  const memory = readFileSafe(join(WORKSPACE, 'MEMORY.md'))
  if (!memory) return []

  const tasks = []
  const lines = memory.split('\n')
  let inActiveProjects = false

  for (const line of lines) {
    if (line.includes('## Active Projects')) inActiveProjects = true
    else if (line.startsWith('## ') && inActiveProjects) inActiveProjects = false

    if (inActiveProjects) {
      const activeMatch = line.match(/- \*\*(.+?)\*\*/)
      if (activeMatch) tasks.push({ name: activeMatch[1].slice(0, 40), status: 'active' })
    }

    const todoMatch = line.match(/^- \[ \] (.+)/)
    if (todoMatch) tasks.push({ name: todoMatch[1].slice(0, 40), status: 'queued' })
  }

  return tasks.slice(0, 8)
}

// ── Active spawned agents ──────────────────────────────────────────────
function getActiveAgents() {
  const agentsFile = join(WORKSPACE, 'mission-control', 'active-agents.json')
  return readJsonSafe(agentsFile) || {}
}

// ── Agent outputs ──────────────────────────────────────────────────────
function getOutputs() {
  const outputsDir = join(WORKSPACE, 'mission-control', 'outputs')
  if (!existsSync(outputsDir)) return []

  const files = readdirSync(outputsDir).filter(f => f.endsWith('.md'))
  return files.map(f => {
    const content = readFileSafe(join(outputsDir, f)) || ''
    const stats = statSync(join(outputsDir, f))
    const MAX_PREVIEW = 3000 // Show up to ~3KB of content
    return {
      jobId: f.replace('.md', ''),
      preview: content.slice(0, MAX_PREVIEW),
      hasMore: content.length > MAX_PREVIEW,
      fullSize: content.length,
      timestamp: stats.mtime.toISOString(),
      size: content.length
    }
  }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
}

// ── Available chains ────────────────────────────────────────────────────
function getChains() {
  const chainsDir = join(WORKSPACE, 'mission-control', 'chains')
  if (!existsSync(chainsDir)) return []

  const files = readdirSync(chainsDir).filter(f => f.endsWith('.json'))
  return files.map(f => {
    const chain = readJsonSafe(join(chainsDir, f))
    if (!chain) return null
    return {
      id: chain.id,
      name: chain.name,
      description: chain.description,
      icon: chain.icon || '⛓️',
      estimatedTime: chain.estimatedTime,
      estimatedCost: chain.estimatedCost,
      variables: chain.variables || [],
      steps: chain.steps?.length || 0,
      recurring: chain.recurring?.enabled || false
    }
  }).filter(Boolean)
}

// ── Active chain runs ───────────────────────────────────────────────────
function getActiveChains() {
  const chainsFile = join(WORKSPACE, 'mission-control', 'active-chains.json')
  return readJsonSafe(chainsFile) || []
}

// ── Build mission pipeline from work history ────────────────────────────
function getMissions() {
  // Hardcoded based on actual work done + pipeline
  // In the future, this could read from a missions.json or similar
  return {
    active: [
      { name: 'Mission Control Dashboard', agent: 'Moogle', started: '2026-02-19', progress: 85 },
      { name: 'Meal AI App Store Prep', agent: 'Moogle', started: '2026-02-16', progress: 85 },
    ],
    queued: [
      { name: 'TikTok Content Calendar Execution', agent: 'Scout', depends: 'Meal AI launch' },
      { name: 'Auto-Post Scripts for TikTok', agent: 'Copysmith', depends: 'Content strategy' },
      { name: 'GitHub Security Audit', agent: 'Moogle', depends: 'Free time' },
    ],
    completed: [
      { name: 'Fun.xyz Take-home Assignment', agent: 'Moogle', completed: '2026-02-16', result: 'Submitted' },
      { name: 'Mission Control Deploy', agent: 'Moogle', completed: '2026-02-19', result: 'Live at moogle-ai.vercel.app' },
      { name: 'Agent Automation System', agent: 'Moogle', completed: '2026-02-19', result: 'Routing rules active' },
    ]
  }
}

// ── Estimate costs from transcript files ────────────────────────────────
function estimateCosts() {
  // Look for transcript .jsonl files
  const sessionsDir = join(OPENCLAW_DIR, 'agents/main/sessions')
  if (!existsSync(sessionsDir)) return 0
  const files = readdirSync(sessionsDir).filter(f => f.endsWith('.jsonl'))
  let totalCost = 0

  for (const f of files) {
    try {
      const content = readFileSafe(join(sessionsDir, f))
      if (!content) continue
      const lines = content.trim().split('\n')
      for (const line of lines) {
        try {
          const entry = JSON.parse(line)
          if (entry.usage?.cost?.total) totalCost += entry.usage.cost.total
        } catch {}
      }
    } catch {}
  }

  return Math.round(totalCost * 100) / 100
}

// ── MEMORY.md stats for "level" calculation ─────────────────────────────
function calculateLevel() {
  const memoryDir = join(WORKSPACE, 'memory')
  if (!existsSync(memoryDir)) return 1

  // Level = number of days with activity logs
  const days = readdirSync(memoryDir).filter(f => /^\d{4}-\d{2}-\d{2}\.md$/.test(f)).length
  return Math.max(1, Math.min(99, days + 1))
}

// ── Build ───────────────────────────────────────────────────────────────
const config = getConfig()
const memoryFiles = getMemoryFiles()
const tasks = getTasks()
const totalCost = estimateCosts()
const level = calculateLevel()
const session = getMainSession()
const now = new Date()

// Real context data from session store
const contextMax = session?.contextTokens || 200000
const contextUsed = session?.totalTokens || 0
const compactions = session?.compactions || 0
const activeModel = session?.model || config?.primaryModel || 'unknown'

// HP = context remaining (how much runway before compaction)
const hpMax = 1000
const hpCurrent = Math.round((1 - contextUsed / contextMax) * hpMax)

// MP = budget remaining (out of estimated $50/mo)
const budgetMax = 50
const mpMax = 100
const mpCurrent = Math.round(Math.max(0, (1 - totalCost / budgetMax)) * mpMax)

// LB = limit break fills as context gets fuller (approaching compaction)
const limitBreak = Math.min(100, Math.round((contextUsed / contextMax) * 100))

const missions = getMissions()
const activeAgents = getActiveAgents()
const outputs = getOutputs()
const chains = getChains()
const activeChains = getActiveChains()

const liveData = {
  generatedAt: now.toISOString(),
  missions,
  outputs,
  chains,
  activeChains,

  agents: [
    // ── MOOGLE (real, active) ───────────────────────────────────────
    {
      id: 1,
      name: 'Moogle',
      portrait: '/portraits/moogle.png',
      level,
      role: 'Lead Agent',
      status: 'active',
      hp: { current: hpCurrent, max: hpMax },
      mp: { current: mpCurrent, max: mpMax },
      limit: limitBreak,
      skills: ['Web Search', 'Browser Control', 'TTS', 'Memory', 'Cron Jobs', 'Sub-agents', 'Image Analysis'],
      materia: [
        { name: config?.primaryModel || 'Unknown', type: 'model', color: '#ff4444' },
        ...(config?.fallbacks || []).map(f => ({ name: f.split('/')[1] || f, type: 'model', color: '#ff8844' })),
        { name: config?.search || 'None', type: 'tool', color: '#44ff44' },
      ],
      equip: {
        model: activeModel,
        thinking: 'Low',
        context: `${Math.round(contextUsed / 1000)}K / ${contextMax / 1000}K tokens`,
        compaction: config?.compaction || 'unknown',
      },
      tasks: tasks.length > 0 ? tasks : [{ name: 'Awaiting orders', status: 'queued' }],
      stats: {
        contextUsed,
        contextMax,
        totalCost,
        budgetMax,
      },
    },
    // ── SCOUT (dynamic status) ─────────────────────────────────────
    (() => {
      const scoutJobs = Object.entries(activeAgents).filter(([_, a]) => a.type === 'scout')
      const isActive = scoutJobs.length > 0 && scoutJobs.some(([_, a]) => a.status === 'active')
      const activeJob = scoutJobs.find(([_, a]) => a.status === 'active')
      return {
        id: 2,
        name: 'Scout',
        portrait: '/portraits/scout.png',
        level: isActive ? 1 : 0,
        role: 'Trend Hunter',
        status: isActive ? 'active' : 'standby',
        hp: isActive ? { current: 300, max: 300 } : { current: 0, max: 300 },
        mp: isActive ? { current: 45, max: 50 } : { current: 0, max: 50 },
        limit: isActive ? 15 : 0,
        skills: ['Web Search', 'Web Fetch', 'Trend Analysis'],
        materia: [
          { name: 'Kimi K2.5', type: 'model', color: isActive ? '#ff4444' : '#666666' },
          { name: 'Brave Search', type: 'tool', color: isActive ? '#44ff44' : '#666666' },
        ],
        equip: isActive 
          ? { model: activeJob?.[1]?.model || 'Kimi K2.5', thinking: 'Off', context: '200K tokens', compaction: 'safeguard' }
          : { model: 'Unassigned', thinking: 'Off', context: '—', compaction: '—' },
        tasks: isActive && activeJob 
          ? [{ name: activeJob[1].task.slice(0, 30), status: 'active' }]
          : [{ name: 'Monitor TikTok trends', status: 'queued' }, { name: 'Competitor price watch', status: 'queued' }],
      }
    })(),
    // ── COPYSMITH (dynamic status) ───────────────────────────────────
    (() => {
      const copyJobs = Object.entries(activeAgents).filter(([_, a]) => a.type === 'copysmith')
      const isActive = copyJobs.length > 0 && copyJobs.some(([_, a]) => a.status === 'active')
      const activeJob = copyJobs.find(([_, a]) => a.status === 'active')
      return {
        id: 3,
        name: 'Copysmith',
        portrait: '/portraits/copysmith.png',
        level: isActive ? 1 : 0,
        role: 'Draft Generator',
        status: isActive ? 'active' : 'standby',
        hp: isActive ? { current: 200, max: 200 } : { current: 0, max: 200 },
        mp: isActive ? { current: 25, max: 30 } : { current: 0, max: 30 },
        limit: isActive ? 10 : 0,
        skills: ['Content Writing', 'Script Generation'],
        materia: [
          { name: 'Sonnet 4.6', type: 'model', color: isActive ? '#ff4444' : '#666666' },
        ],
        equip: isActive
          ? { model: activeJob?.[1]?.model || 'Sonnet 4.6', thinking: 'Low', context: '200K tokens', compaction: 'safeguard' }
          : { model: 'Unassigned', thinking: 'Off', context: '—', compaction: '—' },
        tasks: isActive && activeJob
          ? [{ name: activeJob[1].task.slice(0, 30), status: 'active' }]
          : [{ name: 'Generate TikTok scripts', status: 'queued' }],
      }
    })(),
  ],

  menuOptions: [
    { id: 'deploy', label: 'Deploy', icon: '⚔️' },
    { id: 'chains', label: 'Chains', icon: '⛓️' },
    { id: 'missions', label: 'Missions', icon: '📋' },
    { id: 'outputs', label: 'Outputs', icon: '📄' },
    { id: 'skills', label: 'Skills', icon: '✨' },
    { id: 'materia', label: 'Materia', icon: '🔮' },
    { id: 'equip', label: 'Equip', icon: '🛡️' },
    { id: 'status', label: 'Status', icon: '📊' },
    { id: 'save', label: 'Save', icon: '💾' },
  ],

  systemConfig: {
    gateway: config?.gateway || 'Unknown',
    channel: config?.channel || 'None',
    mode: config?.mode || 'unknown',
    heartbeat: config?.heartbeatInterval ? `${config.heartbeatInterval} min` : 'Off',
    maxConcurrent: config?.maxConcurrent || 0,
    maxSubagents: config?.maxSubagents || 0,
  },

  projectInfo: {
    location: 'Mission Control',
    budget: { current: totalCost, max: budgetMax },
  },

  memoryFiles: [
    { name: 'MEMORY.md', date: 'Long-term', status: 'Active' },
    ...memoryFiles.map(f => ({
      name: f.name,
      date: f.date,
      status: f.date === now.toISOString().split('T')[0] ? 'Active' : 'Archived',
    })),
  ],
}

writeFileSync(OUTPUT, JSON.stringify(liveData, null, 2))
console.log(`✅ Generated ${OUTPUT}`)
console.log(`   Moogle: LV${level} | HP ${hpCurrent}/${hpMax} | MP ${mpCurrent}/${mpMax} | LB ${limitBreak}%`)
console.log(`   Context: ${Math.round(contextUsed/1000)}K/${contextMax/1000}K tokens`)
console.log(`   Cost: $${totalCost} / $${budgetMax}`)
console.log(`   Tasks: ${tasks.length} | Memory files: ${memoryFiles.length + 1}`)
console.log(`   Standby agents: Scout, Copysmith`)
