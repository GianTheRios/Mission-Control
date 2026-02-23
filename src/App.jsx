import { useLiveData } from './hooks/useLiveData'
import { useToast, Toast } from './components/Toast'
import AgentPanel from './components/AgentPanel'
import MenuPanel from './components/MenuPanel'
import BottomBar from './components/BottomBar'
import './App.css'

function App() {
  const { agents, menuOptions, projectInfo, systemConfig, memoryFiles, missions, outputs, chains, activeChains, isLive, lastUpdated } = useLiveData()
  const { toast, showToast } = useToast()

  return (
    <div className="mission-control">
      <Toast toast={toast} />
      <div className="main-content">
        <AgentPanel agents={agents} />
        <MenuPanel 
          options={menuOptions} 
          agents={agents} 
          config={systemConfig}
          memoryFiles={memoryFiles}
          missions={missions}
          outputs={outputs}
          chains={chains}
          activeChains={activeChains}
          onShowToast={showToast}
        />
      </div>
      <BottomBar info={projectInfo} isLive={isLive} lastUpdated={lastUpdated} />
    </div>
  )
}

export default App
