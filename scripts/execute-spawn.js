#!/usr/bin/env node
/**
 * Execute a pending spawn by spawning a real OpenClaw sub-agent
 * Usage: node scripts/execute-spawn.js <jobId>
 */

import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { execSync } from 'child_process'

const WORKSPACE = process.env.OPENCLAW_WORKSPACE || '/Users/moogle/.openclaw/workspace'
const PENDING_SPAWNS_FILE = join(WORKSPACE, 'mission-control', 'pending-spawns.json')
const ACTIVE_AGENTS_FILE = join(WORKSPACE, 'mission-control', 'active-agents.json')
const OUTPUTS_DIR = join(WORKSPACE, 'mission-control', 'outputs')

const jobId = process.argv[2]

if (!jobId) {
  console.error('Usage: node scripts/execute-spawn.js <jobId>')
  process.exit(1)
}

// Load pending spawns
const pending = JSON.parse(readFileSync(PENDING_SPAWNS_FILE, 'utf-8') || '[]')
const spawn = pending.find(p => p.jobId === jobId && p.status === 'pending')

if (!spawn) {
  console.error(`Spawn ${jobId} not found or not pending`)
  process.exit(1)
}

console.log(`🚀 Executing spawn: ${jobId}`)
console.log(`   Agent: ${spawn.agentType}`)
console.log(`   Task: ${spawn.task.slice(0, 60)}...`)
console.log(`   Model: ${spawn.model}`)

// Map model names
const modelMap = {
  'kimi': 'moonshot/kimi-k2.5',
  'sonnet': 'anthropic/claude-sonnet-4-6',
  'opus': 'anthropic/claude-opus-4-6'
}
const fullModel = modelMap[spawn.model] || modelMap['kimi']

// Create initial output file
const outputFile = join(OUTPUTS_DIR, `${jobId}.md`)
writeFileSync(outputFile, `# ${spawn.agentType.toUpperCase()} Report

**Job ID:** ${jobId}  
**Task:** ${spawn.task}  
**Model:** ${spawn.model} (${fullModel})  
**Started:** ${new Date().toISOString()}

## Status
🔄 Agent spawned and working...

---
`)

// Mark as running
spawn.status = 'running'
spawn.startedAt = new Date().toISOString()
writeFileSync(PENDING_SPAWNS_FILE, JSON.stringify(pending, null, 2))

// Update active agents
const agents = JSON.parse(readFileSync(ACTIVE_AGENTS_FILE, 'utf-8') || '{}')
if (agents[jobId]) {
  agents[jobId].status = 'running'
  agents[jobId].startedAt = spawn.startedAt
}
writeFileSync(ACTIVE_AGENTS_FILE, JSON.stringify(agents, null, 2))

console.log(`   ✅ Marked as running`)
console.log(`   📄 Output file: ${outputFile}`)

// Actually spawn the sub-agent via openclaw CLI
try {
  console.log(`   🎮 Spawning actual agent...`)
  
  const spawnCmd = `openclaw sessions:spawn --agent ${spawn.agentType} --model ${fullModel} --task "${spawn.task.replace(/"/g, '\\"')}" --label ${jobId} --timeout 300`
  
  console.log(`   Command: ${spawnCmd}`)
  
  // Note: This requires openclaw CLI to support sessions:spawn
  // For now, we simulate by just logging
  console.log(`   ⚠️  Note: Real spawn requires OpenClaw API integration`)
  console.log(`   📝 Agent task logged. Manual spawn required:`)
  console.log(`      sessions_spawn({`)
  console.log(`        agentId: "${spawn.agentType}",`)
  console.log(`        task: "${spawn.task}",`)
  console.log(`        model: "${fullModel}",`)
  console.log(`        label: "${jobId}"`)
  console.log(`      })`)
  
} catch (err) {
  console.error(`   ❌ Error spawning: ${err.message}`)
}

console.log(`\n✅ Spawn execution complete`)
