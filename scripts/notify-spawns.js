#!/usr/bin/env node
/**
 * Monitor pending spawns and notify Moogle to spawn them
 * Run by: OpenClaw cron every 30 seconds
 */

import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const WORKSPACE = process.env.OPENCLAW_WORKSPACE || '/Users/moogle/.openclaw/workspace'
const PENDING_SPAWNS_FILE = join(WORKSPACE, 'mission-control', 'pending-spawns.json')
const NOTIFIED_FILE = join(WORKSPACE, 'mission-control', '.notified-spawns')

function loadPendingSpawns() {
  try {
    return JSON.parse(readFileSync(PENDING_SPAWNS_FILE, 'utf-8'))
  } catch {
    return []
  }
}

function loadNotified() {
  try {
    return JSON.parse(readFileSync(NOTIFIED_FILE, 'utf-8'))
  } catch {
    return []
  }
}

function saveNotified(notified) {
  writeFileSync(NOTIFIED_FILE, JSON.stringify(notified, null, 2))
}

async function notifyMoogle(spawn) {
  // Send message via Telegram using OpenClaw's internal messaging
  // This requires the telegram-send tool or similar
  const message = `🚀 **SPAWN REQUEST**

Agent: ${spawn.agentType}
Task: ${spawn.task}
Model: ${spawn.model}
Job ID: ${spawn.jobId}

Reply with "SPAWN ${spawn.jobId}" to execute, or "SKIP ${spawn.jobId}" to cancel.`

  // Write to a notification file that Moogle can check
  const notifyFile = join(WORKSPACE, 'mission-control', '.spawn-notify')
  writeFileSync(notifyFile, JSON.stringify({
    ...spawn,
    notifiedAt: new Date().toISOString(),
    message
  }, null, 2))

  // Also log to console for cron output
  console.log(`\n${message}`)
  console.log(`\nAction required: Run "openclaw agent -m 'SPAWN ${spawn.jobId}'" or spawn manually via tools.`)
}

async function main() {
  const pending = loadPendingSpawns()
  const notified = loadNotified()
  
  const toNotify = pending.filter(p => 
    p.status === 'pending' && 
    !notified.includes(p.jobId)
  )
  
  if (toNotify.length === 0) {
    // Silent success - nothing to do
    return
  }

  console.log(`Found ${toNotify.length} pending spawn(s) requiring action:`)
  
  for (const spawn of toNotify) {
    await notifyMoogle(spawn)
    notified.push(spawn.jobId)
  }

  saveNotified(notified)
  
  console.log(`\nNotified Moogle. Waiting for spawn confirmation...`)
  process.exit(1) // Exit with error to trigger cron notification
}

main().catch(err => {
  console.error('Error:', err)
  process.exit(1)
})
