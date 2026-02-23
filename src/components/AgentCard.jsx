import StatBar from './StatBar'
import './AgentCard.css'

function AgentCard({ agent, onClick }) {
  const isStandby = agent.status === 'standby'
  const hpPercent = agent.hp.max > 0 ? (agent.hp.current / agent.hp.max) * 100 : 0
  const mpPercent = agent.mp.max > 0 ? (agent.mp.current / agent.mp.max) * 100 : 0

  return (
    <div className={`agent-card clickable ${isStandby ? 'standby' : ''}`} onClick={() => onClick && onClick(agent)}>
      <div className="agent-header">
        <div className={`agent-portrait ${isStandby ? 'portrait-standby' : ''}`}>
          {agent.portrait ? (
            <img src={agent.portrait} alt={agent.name} />
          ) : (
            <span className="agent-emoji">{agent.emoji}</span>
          )}
        </div>
        <div className="agent-info">
          <div className="agent-name-level">
            <span className="agent-name">
              {agent.name}
              {isStandby && <span className="standby-badge">STANDBY</span>}
            </span>
            <span className="agent-level">
              <span className="agent-level-label">LV</span> {agent.level}
            </span>
          </div>
          <div className="agent-role">{agent.role}</div>
        </div>
      </div>
      <div className="agent-stats">
        <StatBar 
          label="HP" 
          current={agent.hp.current} 
          max={agent.hp.max} 
          percentage={hpPercent}
          type="hp"
          disabled={isStandby}
        />
        <StatBar 
          label="MP" 
          current={agent.mp.current} 
          max={agent.mp.max} 
          percentage={mpPercent}
          type="mp"
          disabled={isStandby}
        />
        <StatBar 
          label="LB" 
          current={agent.limit} 
          max={100} 
          percentage={agent.limit}
          type="limit"
          showPercent
          disabled={isStandby}
        />
      </div>
    </div>
  )
}

export default AgentCard
