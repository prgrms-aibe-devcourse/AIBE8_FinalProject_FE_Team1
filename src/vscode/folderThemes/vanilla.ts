import {
  toBaseName,
  toPascalCase,
  type FolderStructureThemeDefinition,
  type ProjectFile,
} from './types'

// HTML·CSS·JS(프레임워크 없는 웹) 프로젝트 모양 (와이어프레임 P-10 ③). 카테고리 파일은 js/news/ai.js

const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'index.html',
    content: `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Dashboard</title>
    <link rel="stylesheet" href="css/style.css" />
  </head>
  <body>
    <main id="dashboard" class="dashboard"></main>
    <script type="module" src="js/main.js"></script>
  </body>
</html>
`,
  },
  {
    path: 'css/style.css',
    content: `:root {
  font-family: system-ui, sans-serif;
  color: #213547;
}

.dashboard {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
  padding: 24px;
}

.metric-card {
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}
`,
  },
  {
    path: 'js/main.js',
    content: `import { renderDashboard } from './dashboard.js'

const REFRESH_INTERVAL_MS = 30_000
const root = document.getElementById('dashboard')

renderDashboard(root)
setInterval(() => renderDashboard(root), REFRESH_INTERVAL_MS)
`,
  },
  {
    path: 'README.md',
    content: `# Dashboard

사내 지표 대시보드 (HTML · CSS · JavaScript).

## 실행

\`index.html\`을 브라우저로 연다.
`,
  },
]

// 위장 코드: 지표를 받아 DOM에 카드를 그리는 모듈
function toVanillaDisguiseCode(filePath: string): string {
  const baseName = toBaseName(filePath)
  const name = toPascalCase(baseName)

  return `import { fetchMetrics } from '../api/metrics.js'

const REFRESH_INTERVAL_MS = 30_000

function createMetricCard(metric, total) {
  const card = document.createElement('article')
  card.className = 'metric-card'
  card.innerHTML = \`
    <h3>\${metric.label}</h3>
    <strong>\${metric.value.toLocaleString()}</strong>
    <small>\${((metric.value / total) * 100).toFixed(1)}%</small>
  \`
  return card
}

export async function render${name}Dashboard(root) {
  const metrics = await fetchMetrics('${baseName}')
  const total = metrics.reduce((sum, metric) => sum + metric.value, 0)
  const sortedMetrics = [...metrics].sort((a, b) => b.value - a.value)

  root.replaceChildren(
    ...sortedMetrics.map((metric) => createMetricCard(metric, total)),
  )
}

export function start${name}Dashboard(root) {
  render${name}Dashboard(root)
  return setInterval(() => render${name}Dashboard(root), REFRESH_INTERVAL_MS)
}
`
}

export const VANILLA_THEME: FolderStructureThemeDefinition = {
  label: 'HTML · CSS · JS',
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: ['images', 'js/jobs'],
  initiallyOpenFolderPaths: ['js', 'js/news'],
  newsFolderPath: 'js/news',
  toNewsFileName: (baseName) => `${baseName}.js`,
  techBlogFolderPath: 'js/tech-blog',
  hackerNewsFilePath: 'js/techfeed/hackernews/hackernews.js',
  geekNewsFilePath: 'js/techfeed/geeknews/geeknews.js',
  techFeedKeywordsFilePath: 'js/techfeed/subscribe/keywords.js',
  techFeedSubscribedFilePath: 'js/techfeed/subscribe/subscribed.js',
  toDisguiseCode: toVanillaDisguiseCode,
}
