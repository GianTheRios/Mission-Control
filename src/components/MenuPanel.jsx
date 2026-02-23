import { useState, useRef, useCallback, useEffect } from 'react'
import DetailPanel from './DetailPanel'
import './MenuPanel.css'

function MenuPanel({ options, agents, config, memoryFiles, missions, outputs, chains, activeChains, onShowToast }) {
  const [selectedOption, setSelectedOption] = useState(null)
  const [hoveredOption, setHoveredOption] = useState(null)
  const audioCtx = useRef(null)
  const decodedBuffer = useRef(null)
  const rawBuffer = useRef(null)

  useEffect(() => {
    fetch('/sounds/cursor.mp3')
      .then(res => res.arrayBuffer())
      .then(buf => { rawBuffer.current = buf })
      .catch(() => {})
  }, [])

  const playCursorSound = useCallback(() => {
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

  const handleOptionClick = (optionId) => {
    playCursorSound()
    setSelectedOption(prev => prev === optionId ? null : optionId)
  }

  const handleOptionHover = (optionId) => {
    setHoveredOption(optionId)
  }

  return (
    <div className="menu-panel">
      <div className="menu-options">
        <h2 className="panel-title">MENU</h2>
        <ul className="menu-list">
          {options.map(option => (
            <li 
              key={option.id}
              className={`menu-item ${hoveredOption === option.id ? 'hovered' : ''} ${selectedOption === option.id ? 'selected' : ''}`}
              onClick={() => handleOptionClick(option.id)}
              onMouseEnter={() => handleOptionHover(option.id)}
              onMouseLeave={() => setHoveredOption(null)}
            >
              <span className="menu-cursor">
                {(hoveredOption === option.id || selectedOption === option.id) ? '►' : ''}
              </span>
              <span className="menu-label">{option.label}</span>
            </li>
          ))}
        </ul>
      </div>
      
      <DetailPanel 
        selectedOption={selectedOption} 
        agents={agents}
        config={config}
        memoryFiles={memoryFiles}
        missions={missions}
        outputs={outputs}
        chains={chains}
        activeChains={activeChains}
        onShowToast={onShowToast}
      />
    </div>
  )
}

export default MenuPanel
