import { useState, useEffect } from 'react'
import { agents as defaultAgents, menuOptions as defaultMenu, projectInfo as defaultProject, systemConfig as defaultConfig } from '../data/data.js'

const POLL_INTERVAL = 30000 // 30 seconds

export function useLiveData() {
  const [data, setData] = useState({
    agents: defaultAgents,
    menuOptions: defaultMenu,
    projectInfo: defaultProject,
    systemConfig: defaultConfig,
    memoryFiles: [],
    missions: null,
    outputs: [],
    chains: [],
    activeChains: [],
    isLive: false,
    lastUpdated: null,
  })

  useEffect(() => {
    let mounted = true

    async function fetchData() {
      try {
        const res = await fetch('/live-data.json?t=' + Date.now())
        if (!res.ok) throw new Error('Not found')
        const live = await res.json()
        
        if (mounted) {
          setData({
            agents: live.agents || defaultAgents,
            menuOptions: live.menuOptions || defaultMenu,
            projectInfo: live.projectInfo || defaultProject,
            systemConfig: live.systemConfig || defaultConfig,
            memoryFiles: live.memoryFiles || [],
            missions: live.missions || null,
            outputs: live.outputs || [],
            chains: live.chains || [],
            activeChains: live.activeChains || [],
            isLive: true,
            lastUpdated: live.generatedAt,
          })
        }
      } catch {
        // Fall back to static data silently
        if (mounted) {
          setData(prev => ({ ...prev, isLive: false }))
        }
      }
    }

    fetchData()
    const interval = setInterval(fetchData, POLL_INTERVAL)

    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [])

  return data
}
