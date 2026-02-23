import { useState, useRef, useCallback, useEffect } from 'react'
import AgentCard from './AgentCard'
import AgentDetail from './AgentDetail'
import './AgentPanel.css'

function AgentPanel({ agents }) {
  const [selectedAgent, setSelectedAgent] = useState(null)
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

  const handleAgentClick = useCallback((agent) => {
    playSound()
    setSelectedAgent(agent)
  }, [playSound])

  return (
    <div className="agent-panel">
      <h2 className="panel-title">PARTY</h2>
      <div className="agent-list">
        {agents.map(agent => (
          <AgentCard key={agent.id} agent={agent} onClick={handleAgentClick} />
        ))}
      </div>
      {selectedAgent && (
        <AgentDetail agent={selectedAgent} onClose={() => setSelectedAgent(null)} />
      )}
    </div>
  )
}

export default AgentPanel
