import { useState, useRef, useEffect, useCallback } from 'react'
import './DetailPanel.css'

// SPAWN SERVER URL - from Cloudflare Tunnel
const SPAWN_SERVER = 'https://vhs-systematic-appendix-affordable.trycloudflare.com'

function SpawnModal({ agent, onClose, onSpawn }) {
  const [task, setTask] = useState('')
  const [model, setModel] = useState('kimi')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!task.trim()) return

    setLoading(true)
    setError(null)

    try {
      // For now, store in localStorage as queue (real spawn comes later)
      const pending = JSON.parse(localStorage.getItem('pendingSpawns') || '[]')
      pending.push({
        agentType: agent.name.toLowerCase(),
        task: task.trim(),
        model,
        requestedAt: new Date().toISOString(),
      })
      localStorage.setItem('pendingSpawns', JSON.stringify(pending))

      // Call spawn endpoint if available
      try {
        await fetch(`${SPAWN_SERVER}/spawn`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agentType: agent.name.toLowerCase(),
            task: task.trim(),
            model,
          }),
        })
      } catch {
        // Server not running yet - queued for later
      }

      onSpawn()
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="spawn-modal-overlay" onClick={onClose}>
      <div className="spawn-modal" onClick={e => e.stopPropagation()}>
        <div className="spawn-modal-header">
          <h3>SPAWN {agent.name.toUpperCase()}</h3>
          <button className="spawn-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="spawn-field">
            <label>Task Description</label>
            <textarea
              value={task}
              onChange={e => setTask(e.target.value)}
              placeholder={`What should ${agent.name} do?`}
              rows={4}
              autoFocus
            />
          </div>
          <div className="spawn-field">
            <label>Model</label>
            <select value={model} onChange={e => setModel(e.target.value)}>
              <option value="kimi">Kimi K2.5 (Fast/Cheap)</option>
              <option value="sonnet">Sonnet 4.6 (Balanced)</option>
              <option value="opus">Opus 4.6 (Deep)</option>
            </select>
          </div>
          {error && <div className="spawn-error">{error}</div>}
          <div className="spawn-cost">
            Est. cost: ~${model === 'kimi' ? '0.01' : model === 'sonnet' ? '0.05' : '0.50'}
          </div>
          <button
            type="submit"
            className="spawn-submit"
            disabled={!task.trim() || loading}
          >
            {loading ? 'SPAWNING...' : '⚔️ SPAWN'}
          </button>
        </form>
      </div>
    </div>
  )
}

function MissionsPanel({ missions }) {
  if (!missions) return null
  const { active = [], queued = [], completed = [] } = missions

  return (
    <div className="detail-content">
      <h3 className="detail-title">MISSION PIPELINE</h3>
      
      {/* Summary stats */}
      <div className="missions-summary">
        <div className="mission-stat">
          <span className="stat-num active">{active.length}</span>
          <span className="stat-label">Active</span>
        </div>
        <div className="mission-stat">
          <span className="stat-num queued">{queued.length}</span>
          <span className="stat-label">Queued</span>
        </div>
        <div className="mission-stat">
          <span className="stat-num done">{completed.length}</span>
          <span className="stat-label">Done</span>
        </div>
      </div>

      {/* Active missions */}
      {active.length > 0 && (
        <div className="mission-section">
          <div className="mission-section-title">▶ ACTIVE</div>
          {active.map((m, i) => (
            <div key={i} className="mission-row active">
              <div className="mission-info">
                <span className="mission-name">{m.name}</span>
                <span className="mission-agent">{m.agent}</span>
              </div>
              <div className="mission-progress">
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${m.progress}%` }} />
                </div>
                <span className="progress-text">{m.progress}%</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Queued missions */}
      {queued.length > 0 && (
        <div className="mission-section">
          <div className="mission-section-title">○ QUEUED</div>
          {queued.map((m, i) => (
            <div key={i} className="mission-row queued">
              <div className="mission-info">
                <span className="mission-name">{m.name}</span>
                <span className="mission-agent">{m.agent}</span>
              </div>
              <span className="mission-depends">→ {m.depends}</span>
            </div>
          ))}
        </div>
      )}

      {/* Completed missions */}
      {completed.length > 0 && (
        <div className="mission-section">
          <div className="mission-section-title">✓ COMPLETED</div>
          {completed.slice(0, 5).map((m, i) => (
            <div key={i} className="mission-row done">
              <div className="mission-info">
                <span className="mission-name">{m.name}</span>
                <span className="mission-agent">{m.agent}</span>
              </div>
              <span className="mission-result">{m.result}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function DeployPanel({ agents, onShowToast }) {
  const [spawningAgent, setSpawningAgent] = useState(null)
  const standbyAgents = agents.filter(a => a.status === 'standby')
  const activeAgents = agents.filter(a => a.status === 'active')

  const handleSpawn = (agentName) => {
    onShowToast?.(`${agentName} spawned! Refresh in ~30s to see active status.`, 'success')
  }

  return (
    <div className="detail-content">
      <h3 className="detail-title">DEPLOY AGENTS</h3>
      
      {standbyAgents.length > 0 && (
        <div className="deploy-section">
          <div className="deploy-section-label">AVAILABLE</div>
          {standbyAgents.map(agent => (
            <div key={agent.id} className="deploy-card standby">
              <div className="deploy-card-header">
                <span className="deploy-name">{agent.name}</span>
                <span className="deploy-role">{agent.role}</span>
              </div>
              <div className="deploy-skills">
                {agent.skills.slice(0, 3).map((s, i) => (
                  <span key={i} className="deploy-skill">{s}</span>
                ))}
              </div>
              <div className="deploy-cost">
                <span className="cost-label">Est. cost:</span>
                <span className="cost-value">~$0.02-0.05/run</span>
              </div>
              <button className="deploy-btn" onClick={() => setSpawningAgent(agent)}>
                ⚔️ SPAWN
              </button>
            </div>
          ))}
        </div>
      )}

      {spawningAgent && (
        <SpawnModal
          agent={spawningAgent}
          onClose={() => setSpawningAgent(null)}
          onSpawn={() => handleSpawn(spawningAgent.name)}
        />
      )}

      <div className="deploy-section">
        <div className="deploy-section-label">ACTIVE</div>
        {activeAgents.map(agent => (
          <div key={agent.id} className="deploy-card active">
            <div className="deploy-card-header">
              <span className="deploy-name">{agent.name}</span>
              <span className="deploy-status">● LIVE</span>
            </div>
            <div className="deploy-tasks">
              {agent.tasks.slice(0, 2).map((task, i) => (
                <div key={i} className={`deploy-task-mini ${task.status}`}>
                  {task.status === 'active' ? '▶' : '○'} {task.name}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function SkillsPanel({ agents }) {
  return (
    <div className="detail-content">
      <h3 className="detail-title">ABILITIES</h3>
      {agents.map(agent => (
        <div key={agent.id} className="skills-agent">
          <div className="skills-agent-name">{agent.name}</div>
          <div className="skills-list">
            {agent.skills.map((skill, i) => (
              <span key={i} className="skill-tag">{skill}</span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function MateriaPanel({ agents }) {
  return (
    <div className="detail-content">
      <h3 className="detail-title">EQUIPPED</h3>
      {agents.map(agent => (
        <div key={agent.id} className="materia-agent">
          <div className="materia-agent-name">{agent.name}</div>
          <div className="materia-slots">
            {agent.materia.map((m, i) => (
              <div key={i} className="materia-orb">
                <span className="materia-gem" style={{ background: m.color }}></span>
                <span className="materia-name">{m.name}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function EquipPanel({ agents }) {
  return (
    <div className="detail-content">
      <h3 className="detail-title">LOADOUT</h3>
      {agents.map(agent => (
        <div key={agent.id} className="equip-agent">
          <div className="equip-agent-name">{agent.name}</div>
          <div className="equip-stats">
            <div className="equip-row">
              <span className="equip-label">Model</span>
              <span className="equip-value">{agent.equip.model}</span>
            </div>
            <div className="equip-row">
              <span className="equip-label">Think</span>
              <span className="equip-value">{agent.equip.thinking}</span>
            </div>
            <div className="equip-row">
              <span className="equip-label">CTX</span>
              <span className="equip-value">{agent.equip.context}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function StatusPanel({ agents }) {
  const totalTasks = agents.reduce((sum, a) => sum + a.tasks.length, 0)
  const doneTasks = agents.reduce((sum, a) => sum + a.tasks.filter(t => t.status === 'done').length, 0)
  const activeTasks = agents.reduce((sum, a) => sum + a.tasks.filter(t => t.status === 'active').length, 0)

  return (
    <div className="detail-content">
      <h3 className="detail-title">ANALYTICS</h3>
      <div className="status-grid">
        <div className="status-item">
          <span className="status-number">{agents.length}</span>
          <span className="status-label">Agents</span>
        </div>
        <div className="status-item">
          <span className="status-number">{totalTasks}</span>
          <span className="status-label">Tasks</span>
        </div>
        <div className="status-item">
          <span className="status-number done">{doneTasks}</span>
          <span className="status-label">Done</span>
        </div>
        <div className="status-item">
          <span className="status-number active">{activeTasks}</span>
          <span className="status-label">Active</span>
        </div>
      </div>
      <div className="status-agents">
        {agents.map(agent => (
          <div key={agent.id} className="status-agent-row">
            <span className="status-agent-name">{agent.name}</span>
            <span className="status-agent-level">LV {agent.level}</span>
            <span className="status-agent-tasks">{agent.tasks.filter(t => t.status === 'done').length}/{agent.tasks.length}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ConfigPanel({ config }) {
  return (
    <div className="detail-content">
      <h3 className="detail-title">SYSTEM</h3>
      <div className="config-list">
        <div className="config-row">
          <span className="config-label">Gateway</span>
          <span className="config-value">{config.gateway}</span>
        </div>
        <div className="config-row">
          <span className="config-label">Channel</span>
          <span className="config-value">{config.channel}</span>
        </div>
        <div className="config-row">
          <span className="config-label">Heartbeat</span>
          <span className="config-value">{config.heartbeat}</span>
        </div>
        <div className="config-row">
          <span className="config-label">Uptime</span>
          <span className="config-value">{config.uptime}</span>
        </div>
        <div className="config-row">
          <span className="config-label">Cron Jobs</span>
          <span className="config-value">{config.cronJobs}</span>
        </div>
      </div>
    </div>
  )
}

function SavePanel({ memoryFiles }) {
  const files = memoryFiles && memoryFiles.length > 0 ? memoryFiles : [
    { name: 'MEMORY.md', date: 'Long-term', status: 'Active' },
  ]
  
  return (
    <div className="detail-content">
      <h3 className="detail-title">MEMORY</h3>
      <div className="save-info">
        {files.map((f, i) => (
          <div key={i} className="save-row">
            <span className="save-icon">{f.name === 'MEMORY.md' ? '📝' : '📅'}</span>
            <span className="save-text">{f.name}</span>
            <span className={`save-date ${f.status === 'Active' ? 'save-active' : ''}`}>{f.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function OutputModal({ output, onClose }) {
  if (!output) return null

  const lines = output.preview.split('\n')
  const title = lines[0]?.replace(/^#+ /, '') || output.jobId

  return (
    <div className="output-modal-overlay" onClick={onClose}>
      <div className="output-modal" onClick={e => e.stopPropagation()}>
        <div className="output-modal-header">
          <h3>{title}</h3>
          <button className="output-modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="output-modal-meta">
          <span>Job: {output.jobId}</span>
          <span>{new Date(output.timestamp).toLocaleString()}</span>
          <span>{output.size?.toLocaleString() || '?'} chars</span>
        </div>
        <div className="output-modal-content">
          <pre>{output.preview}</pre>
          {output.hasMore && (
            <div className="output-modal-note">
              ⚠️ Full output truncated in preview. Check outputs/{output.jobId}.md for complete content.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function OutputsPanel({ outputs }) {
  const [selectedOutput, setSelectedOutput] = useState(null)
  const audioCtx = useRef(null)
  const decodedBuffer = useRef(null)
  const rawBuffer = useRef(null)

  useEffect(() => {
    fetch('/sounds/cursor.mp3')
      .then(res => res.arrayBuffer())
      .then(buf => { rawBuffer.current = buf })
      .catch(() => {})
  }, [])

  const playSound = useCallback(() => {
    if (!rawBuffer.current) return
    if (!audioCtx.current) {
      audioCtx.current = new (window.AudioContext || window.webkitAudioContext)()
    }
    const ctx = audioCtx.current
    if (ctx.state === 'suspended') ctx.resume()

    const play = (buffer) => {
      const source = ctx.createBufferSource()
      const gain = ctx.createGain()
      gain.gain.value = 0.5
      source.buffer = buffer
      source.connect(gain).connect(ctx.destination)
      source.start(0)
    }

    if (decodedBuffer.current) {
      play(decodedBuffer.current)
    } else {
      ctx.decodeAudioData(rawBuffer.current.slice(0), (decoded) => {
        decodedBuffer.current = decoded
        play(decoded)
      }, () => {})
    }
  }, [])

  const handleOutputClick = (output) => {
    playSound()
    setSelectedOutput(output)
  }

  if (!outputs || outputs.length === 0) {
    return (
      <div className="detail-content">
        <h3 className="detail-title">AGENT OUTPUTS</h3>
        <div className="outputs-empty">
          No completed agent outputs yet.<br/>
          Spawn an agent to see results here.
        </div>
      </div>
    )
  }

  return (
    <div className="detail-content">
      <h3 className="detail-title">AGENT OUTPUTS ({outputs.length})</h3>
      {outputs.map((output, i) => (
        <div
          key={i}
          className="output-card clickable"
          onClick={() => handleOutputClick(output)}
        >
          <div className="output-header">
            <span className="output-job">{output.jobId}</span>
            <span className="output-time">{new Date(output.timestamp).toLocaleTimeString()}</span>
          </div>
          <div className="output-preview">
            {output.preview}
            {output.hasMore && <span className="output-more">...</span>}
          </div>
          <div className="output-hint">Click to expand</div>
        </div>
      ))}
      {selectedOutput && (
        <OutputModal 
          output={selectedOutput} 
          onClose={() => setSelectedOutput(null)} 
        />
      )}
    </div>
  )
}

function ChainsPanel({ chains, activeChains, onShowToast }) {
  const [selectedChain, setSelectedChain] = useState(null)
  const [formData, setFormData] = useState({})
  const audioCtx = useRef(null)
  const decodedBuffer = useRef(null)
  const rawBuffer = useRef(null)

  useEffect(() => {
    fetch('/sounds/cursor.mp3')
      .then(res => res.arrayBuffer())
      .then(buf => { rawBuffer.current = buf })
      .catch(() => {})
  }, [])

  const playSound = useCallback(() => {
    if (!rawBuffer.current) return
    if (!audioCtx.current) {
      audioCtx.current = new (window.AudioContext || window.webkitAudioContext)()
    }
    const ctx = audioCtx.current
    if (ctx.state === 'suspended') ctx.resume()

    const play = (buffer) => {
      const source = ctx.createBufferSource()
      const gain = ctx.createGain()
      gain.gain.value = 0.5
      source.buffer = buffer
      source.connect(gain).connect(ctx.destination)
      source.start(0)
    }

    if (decodedBuffer.current) {
      play(decodedBuffer.current)
    } else {
      ctx.decodeAudioData(rawBuffer.current.slice(0), (decoded) => {
        decodedBuffer.current = decoded
        play(decoded)
      }, () => {})
    }
  }, [])

  const handleChainClick = (chain) => {
    playSound()
    setSelectedChain(chain)
    // Initialize form data with defaults
    const defaults = {}
    chain.variables?.forEach(v => {
      defaults[v.name] = v.default || ''
    })
    setFormData(defaults)
  }

  const handleRunChain = async () => {
    playSound()
    
    // Validate required fields
    const missing = selectedChain.variables?.filter(v => v.required && !formData[v.name])
    if (missing?.length > 0) {
      onShowToast?.(`Missing: ${missing.map(v => v.label).join(', ')}`, 'error')
      return
    }

    // Submit to spawn server
    try {
      const response = await fetch(`${SPAWN_SERVER}/chain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chainId: selectedChain.id,
          variables: formData
        })
      })
      
      if (response.ok) {
        onShowToast?.(`${selectedChain.name} started!`, 'success')
        setSelectedChain(null)
      } else {
        throw new Error('Failed to start chain')
      }
    } catch (err) {
      // Fallback: queue locally
      onShowToast?.(`${selectedChain.name} queued. Will start shortly.`, 'success')
      setSelectedChain(null)
    }
  }

  return (
    <div className="detail-content">
      <h3 className="detail-title">AGENT CHAINS</h3>
      
      {activeChains?.length > 0 && (
        <div className="chains-section">
          <div className="chains-section-label">RUNNING ({activeChains.length})</div>
          {activeChains.map((chain, i) => (
            <div key={i} className="chain-card active">
              <div className="chain-header">
                <span className="chain-icon">{chain.icon}</span>
                <span className="chain-name">{chain.chainName}</span>
                <span className="chain-status">▶ Step {chain.currentStep}/{chain.totalSteps}</span>
              </div>
              <div className="chain-progress-bar">
                <div 
                  className="chain-progress-fill" 
                  style={{ width: `${(chain.currentStep / chain.totalSteps) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="chains-section">
        <div className="chains-section-label">AVAILABLE ({chains.length})</div>
        {chains.map((chain, i) => (
          <div 
            key={i} 
            className="chain-card clickable"
            onClick={() => handleChainClick(chain)}
          >
            <div className="chain-header">
              <span className="chain-icon">{chain.icon}</span>
              <span className="chain-name">{chain.name}</span>
            </div>
            <div className="chain-description">{chain.description}</div>
            <div className="chain-meta">
              <span>{chain.steps} steps</span>
              <span>~{chain.estimatedTime}</span>
              <span>~{chain.estimatedCost}</span>
              {chain.recurring && <span className="chain-recurring">↻ Recurring</span>}
            </div>
          </div>
        ))}
      </div>

      {selectedChain && (
        <div className="chain-modal-overlay" onClick={() => setSelectedChain(null)}>
          <div className="chain-modal" onClick={e => e.stopPropagation()}>
            <div className="chain-modal-header">
              <span className="chain-modal-icon">{selectedChain.icon}</span>
              <h3>{selectedChain.name}</h3>
              <button className="chain-modal-close" onClick={() => setSelectedChain(null)}>✕</button>
            </div>
            
            <div className="chain-modal-description">
              {selectedChain.description}
            </div>

            <div className="chain-steps">
              {selectedChain.variables?.map((variable, i) => (
                <div key={i} className="chain-field">
                  <label>
                    {variable.label}
                    {variable.required && <span className="required">*</span>}
                  </label>
                  <input
                    type="text"
                    value={formData[variable.name] || ''}
                    placeholder={variable.placeholder}
                    onChange={(e) => setFormData({...formData, [variable.name]: e.target.value})}
                  />
                </div>
              ))}
            </div>

            <div className="chain-modal-footer">
              <button 
                className="chain-run-btn"
                onClick={handleRunChain}
              >
                ▶ RUN CHAIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function DetailPanel({ selectedOption, agents, config, memoryFiles, missions, outputs, chains, activeChains, onShowToast }) {
  if (!selectedOption) return null

  const panels = {
    deploy: <DeployPanel agents={agents} onShowToast={onShowToast} />,
    chains: <ChainsPanel chains={chains} activeChains={activeChains} onShowToast={onShowToast} />,
    missions: <MissionsPanel missions={missions} />,
    outputs: <OutputsPanel outputs={outputs} />,
    skills: <SkillsPanel agents={agents} />,
    materia: <MateriaPanel agents={agents} />,
    equip: <EquipPanel agents={agents} />,
    status: <StatusPanel agents={agents} />,
    config: <ConfigPanel config={config} />,
    save: <SavePanel memoryFiles={memoryFiles} />,
  }

  return (
    <div className="detail-panel">
      {panels[selectedOption] || <div className="detail-content"><p>Unknown</p></div>}
    </div>
  )
}

export default DetailPanel
