import express from 'express'
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const app = express()
app.use(express.json())

const WORKSPACE = process.env.OPENCLAW_WORKSPACE || '/Users/moogle/.openclaw/workspace'
const AGENTS_FILE = join(WORKSPACE, 'mission-control', 'active-agents.json')
const PENDING_SPAWNS_FILE = join(WORKSPACE, 'mission-control', 'pending-spawns.json')
const OUTPUTS_DIR = join(WORKSPACE, 'mission-control', 'outputs')

// Ensure outputs dir exists
if (!existsSync(OUTPUTS_DIR)) {
  import('fs').then(fs => fs.mkdirSync(OUTPUTS_DIR, { recursive: true }))
}

// Track spawned agents
function loadActiveAgents() {
  try {
    return JSON.parse(readFileSync(AGENTS_FILE, 'utf-8'))
  } catch {
    return {}
  }
}

function saveActiveAgents(agents) {
  writeFileSync(AGENTS_FILE, JSON.stringify(agents, null, 2))
}

function loadPendingSpawns() {
  try {
    return JSON.parse(readFileSync(PENDING_SPAWNS_FILE, 'utf-8'))
  } catch {
    return []
  }
}

function savePendingSpawns(spawns) {
  writeFileSync(PENDING_SPAWNS_FILE, JSON.stringify(spawns, null, 2))
}

// CORS for Vercel frontend
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.header('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.sendStatus(200)
  next()
})

// Spawn endpoint - queues a spawn request for OpenClaw to pick up
app.post('/spawn', async (req, res) => {
  const { agentType, task, model = 'kimi' } = req.body

  if (!agentType || !task) {
    return res.status(400).json({ error: 'Missing agentType or task' })
  }

  const jobId = `${agentType}-${Date.now()}`
  const startedAt = new Date().toISOString()

  // Add to pending spawns (OpenClaw will pick this up and actually spawn)
  const pending = loadPendingSpawns()
  pending.push({
    jobId,
    agentType,
    task: task.slice(0, 500),
    model,
    requestedAt: startedAt,
    status: 'pending'
  })
  savePendingSpawns(pending)

  // Also mark as active in agents file
  const agents = loadActiveAgents()
  agents[jobId] = {
    type: agentType,
    task: task.slice(0, 200),
    status: 'running',
    model,
    startedAt,
    outputFile: `${jobId}.md`
  }
  saveActiveAgents(agents)

  res.json({
    success: true,
    jobId,
    message: `${agentType} queued for spawn`,
    status: 'pending'
  })
})

// Get outputs
app.get('/outputs', (req, res) => {
  try {
    const files = readdirSync(OUTPUTS_DIR).filter(f => f.endsWith('.md'))
    const outputs = files.map(f => {
      const content = readFileSync(join(OUTPUTS_DIR, f), 'utf-8')
      return {
        jobId: f.replace('.md', ''),
        preview: content.slice(0, 200),
        hasMore: content.length > 200,
        timestamp: existsSync(join(OUTPUTS_DIR, f)) 
          ? readFileSync(join(OUTPUTS_DIR, f), 'utf-8').slice(0, 50)
          : null
      }
    })
    res.json({ outputs, count: outputs.length })
  } catch {
    res.json({ outputs: [], count: 0 })
  }
})

// Get specific output
app.get('/outputs/:jobId', (req, res) => {
  try {
    const file = join(OUTPUTS_DIR, `${req.params.jobId}.md`)
    const content = readFileSync(file, 'utf-8')
    res.json({ jobId: req.params.jobId, content, found: true })
  } catch {
    res.status(404).json({ error: 'Output not found' })
  }
})

// Status endpoint
app.get('/status', (req, res) => {
  const agents = loadActiveAgents()
  const pending = loadPendingSpawns()
  res.json({ 
    agents, 
    pending: pending.filter(p => p.status === 'pending'),
    count: Object.keys(agents).length 
  })
})

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

const PORT = process.env.PORT || 3779
app.listen(PORT, () => {
  console.log(`🎮 Mission Control Spawn Server on port ${PORT}`)
  console.log(`   Agents file: ${AGENTS_FILE}`)
  console.log(`   Pending: ${PENDING_SPAWNS_FILE}`)
  console.log(`   Outputs: ${OUTPUTS_DIR}`)
  console.log(`   Endpoints: POST /spawn, GET /status, GET /outputs`)
})
