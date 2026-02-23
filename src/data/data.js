export const agents = [
  {
    id: 1,
    name: 'Moogle',
    portrait: '/portraits/moogle.png',
    level: 12,
    role: 'Content Strategist',
    hp: { current: 847, max: 1000 },
    mp: { current: 63, max: 100 },
    limit: 60,
    skills: ['Web Search', 'Browser Control', 'TTS', 'Memory', 'Cron Jobs'],
    materia: [
      { name: 'Claude Opus 4', type: 'model', color: '#ff4444' },
      { name: 'Brave Search', type: 'tool', color: '#44ff44' },
      { name: '1M Context', type: 'support', color: '#4444ff' },
    ],
    equip: { model: 'Claude Opus 4', thinking: 'Low', context: '1M tokens' },
    tasks: [
      { name: 'TikTok strategy draft', status: 'done' },
      { name: 'App Store checklist', status: 'done' },
      { name: 'GitHub security audit', status: 'active' },
    ],
  },
  {
    id: 2,
    name: 'Scout',
    portrait: '/portraits/scout.png',
    level: 3,
    role: 'Trend Hunter',
    hp: { current: 200, max: 300 },
    mp: { current: 12, max: 50 },
    limit: 20,
    skills: ['Web Search', 'Web Fetch', 'Trend Analysis'],
    materia: [
      { name: 'Kimi K2.5', type: 'model', color: '#ff4444' },
      { name: 'Brave Search', type: 'tool', color: '#44ff44' },
    ],
    equip: { model: 'Kimi K2.5', thinking: 'Off', context: '128K tokens' },
    tasks: [
      { name: 'Monitor TikTok trends', status: 'active' },
      { name: 'Competitor price watch', status: 'queued' },
    ],
  },
  {
    id: 3,
    name: 'Copysmith',
    portrait: '/portraits/copysmith.png',
    level: 1,
    role: 'Draft Generator',
    hp: { current: 100, max: 200 },
    mp: { current: 8, max: 30 },
    limit: 0,
    skills: ['Content Writing', 'Script Generation'],
    materia: [
      { name: 'Sonnet 4.5', type: 'model', color: '#ff4444' },
    ],
    equip: { model: 'Sonnet 4.5', thinking: 'Off', context: '200K tokens' },
    tasks: [
      { name: 'Generate TikTok scripts', status: 'queued' },
    ],
  },
]

export const menuOptions = [
  { id: 'deploy', label: 'Deploy', icon: '⚔️' },
  { id: 'skills', label: 'Skills', icon: '✨' },
  { id: 'materia', label: 'Materia', icon: '🔮' },
  { id: 'equip', label: 'Equip', icon: '🛡️' },
  { id: 'status', label: 'Status', icon: '📊' },
  { id: 'config', label: 'Config', icon: '⚙️' },
  { id: 'save', label: 'Save', icon: '💾' },
]

export const systemConfig = {
  heartbeat: '30 min',
  channel: 'Telegram',
  gateway: 'OpenClaw v2026.2.17',
  uptime: '48h 23m',
  cronJobs: 3,
}

export const projectInfo = {
  location: 'Meal AI — Pre-Launch',
  budget: { current: 4.32, max: 50.0 },
}
