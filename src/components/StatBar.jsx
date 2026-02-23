import './StatBar.css'

function StatBar({ label, current, max, percentage, type, showPercent = false, disabled = false }) {
  const getBarColor = () => {
    switch (type) {
      case 'hp':
        return '#00cc00'
      case 'mp':
        return '#00cccc'
      case 'limit':
        return '#ccaa00'
      default:
        return '#ffffff'
    }
  }

  const displayValue = disabled ? '—' : showPercent ? `${current}%` : `${current}/${max}`
  const barColor = disabled ? '#444444' : getBarColor()

  return (
    <div className={`stat-bar stat-bar--${type} ${disabled ? 'stat-bar--disabled' : ''}`}>
      <span className="stat-label">{label}</span>
      <div className="stat-bar-container">
        <div 
          className="stat-bar-fill"
          style={{ 
            width: disabled ? '0%' : `${percentage}%`,
            backgroundColor: barColor
          }}
        />
      </div>
      <span className="stat-value" style={{ color: barColor }}>
        {displayValue}
      </span>
    </div>
  )
}

export default StatBar
