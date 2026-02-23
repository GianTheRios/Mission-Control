import { useState, useEffect } from 'react'
import './BottomBar.css'

function BottomBar({ info, isLive, lastUpdated }) {
  const [sessionTime, setSessionTime] = useState('00:00:00')

  useEffect(() => {
    const startTime = Date.now()

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000)
      const h = Math.floor(elapsed / 3600).toString().padStart(2, '0')
      const m = Math.floor((elapsed % 3600) / 60).toString().padStart(2, '0')
      const s = (elapsed % 60).toString().padStart(2, '0')
      setSessionTime(`${h}:${m}:${s}`)
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  const formatCurrency = (amount) => `$${amount.toFixed(2)}`

  return (
    <div className="bottom-bar">
      <div className="location-info">
        <span className="location-icon">📍</span>
        <span className="location-text">{info.location}</span>
      </div>
      <div className="live-indicator">
        <span className={`live-dot ${isLive ? 'live' : 'offline'}`}></span>
        <span className="live-text">{isLive ? 'LIVE' : 'STATIC'}</span>
      </div>
      <div className="budget-info">
        <span className="budget-icon">💰</span>
        <span className="budget-text">
          {formatCurrency(info.budget.current)} / {formatCurrency(info.budget.max)}
        </span>
      </div>
      <div className="session-time">
        <span className="time-icon">⏱</span>
        <span className="time-text">{sessionTime}</span>
      </div>
    </div>
  )
}

export default BottomBar
