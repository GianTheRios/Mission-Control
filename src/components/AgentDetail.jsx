import StatBar from './StatBar'
import './AgentDetail.css'

function AgentDetail({ agent, onClose }) {
  if (!agent) return null

  const hpPercent = (agent.hp.current / agent.hp.max) * 100
  const mpPercent = (agent.mp.current / agent.mp.max) * 100

  return (
    <div className="agent-detail-overlay" onClick={onClose}>
      <div className="agent-detail" onClick={e => e.stopPropagation()}>
        <div className="detail-header">
          <h2 className="detail-title">STATUS</h2>
          <button className="detail-close" onClick={onClose}>✕</button>
        </div>

        <div className="detail-body">
          {/* Left column: portrait + basic info */}
          <div className="detail-left">
            <div className="detail-portrait">
              {agent.portrait ? (
                <img src={agent.portrait} alt={agent.name} />
              ) : (
                <span className="detail-emoji">{agent.emoji}</span>
              )}
            </div>
            <div className="detail-name">{agent.name}</div>
            <div className="detail-role">
              {agent.role}
              {agent.status === 'standby' && <span className="detail-standby-tag"> — STANDBY</span>}
            </div>
            <div className="detail-level">
              <span className="level-label">LV</span>
              <span className="level-value">{agent.level}</span>
            </div>
          </div>

          {/* Right column: stats + equipment */}
          <div className="detail-right">
            {/* Stats section */}
            <div className="detail-section">
              <div className="section-label">— STATS —</div>
              <div className="detail-bars">
                <StatBar label="HP" current={agent.hp.current} max={agent.hp.max} percentage={hpPercent} type="hp" />
                <StatBar label="MP" current={agent.mp.current} max={agent.mp.max} percentage={mpPercent} type="mp" />
                <StatBar label="LB" current={agent.limit} max={100} percentage={agent.limit} type="limit" showPercent />
              </div>
            </div>

            {/* Equipment section */}
            <div className="detail-section">
              <div className="section-label">— EQUIP —</div>
              <div className="equip-grid">
                {agent.equip && Object.entries(agent.equip).map(([key, value]) => (
                  <div key={key} className="equip-row">
                    <span className="equip-key">{key}</span>
                    <span className="equip-value">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Materia section */}
            <div className="detail-section">
              <div className="section-label">— MATERIA —</div>
              <div className="materia-slots">
                {agent.materia && agent.materia.map((m, i) => (
                  <div key={i} className="materia-item">
                    <span className="materia-orb" style={{ background: `radial-gradient(circle at 35% 35%, ${m.color}cc, ${m.color}44)` }} />
                    <span className="materia-name">{m.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Skills section */}
            <div className="detail-section">
              <div className="section-label">— SKILLS —</div>
              <div className="skills-list">
                {agent.skills && agent.skills.map((skill, i) => (
                  <span key={i} className="skill-tag">{skill}</span>
                ))}
              </div>
            </div>

            {/* Active tasks */}
            {agent.tasks && agent.tasks.length > 0 && (
              <div className="detail-section">
                <div className="section-label">— MISSIONS —</div>
                <div className="tasks-list">
                  {agent.tasks.map((task, i) => (
                    <div key={i} className="task-row">
                      <span className={`task-status ${task.status}`}>
                        {task.status === 'active' ? '▶' : task.status === 'queued' ? '◆' : '✓'}
                      </span>
                      <span className="task-name">{task.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AgentDetail
