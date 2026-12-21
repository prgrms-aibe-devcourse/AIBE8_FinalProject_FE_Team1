import {
  toBaseName,
  toPascalCase,
  type FolderStructureThemeDefinition,
  type ProjectFile,
} from './types'

// React(Vite) 프로젝트 모양 (기본 테마, 와이어프레임 P-10 ①). 카테고리 파일은 src/news/ai.tsx
// 남이 화면을 봐도 평범한 React 대시보드를 고치는 중으로 보이게 한다

const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'index.html',
    content: `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Dashboard</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
  },
  {
    path: 'package.json',
    content: `{
  "name": "dashboard",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^5.0.0",
    "typescript": "~5.9.0",
    "vite": "^7.0.0"
  }
}
`,
  },
  {
    path: 'README.md',
    content: `# Dashboard

사내 지표 대시보드.

## 실행

\`\`\`bash
npm install
npm run dev
\`\`\`
`,
  },
  {
    path: 'tsconfig.json',
    content: `{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
`,
  },
  {
    path: 'vite.config.ts',
    content: `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
`,
  },
  {
    path: 'src/App.tsx',
    content: `import { useEffect, useState } from 'react'
import { fetchMetrics, type Metric } from './api/metrics'
import { MetricCard } from './components/MetricCard'

const REFRESH_INTERVAL_MS = 30_000

export default function App() {
  const [metrics, setMetrics] = useState<Metric[]>([])

  useEffect(() => {
    const load = () => fetchMetrics().then(setMetrics)
    load()
    const timer = setInterval(load, REFRESH_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <main className="dashboard">
      {metrics.map((metric) => (
        <MetricCard key={metric.id} metric={metric} />
      ))}
    </main>
  )
}
`,
  },
  {
    path: 'src/index.css',
    content: `:root {
  font-family: system-ui, sans-serif;
  color: #213547;
  background-color: #ffffff;
}

.dashboard {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
  padding: 24px;
}
`,
  },
  {
    path: 'src/main.tsx',
    content: `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`,
  },
]

// 뉴스 파일을 열었을 때 처음 보이는 위장 코드: React 대시보드 컴포넌트. 예) 'ai.tsx' → AiDashboard
function toReactDisguiseCode(filePath: string): string {
  const baseName = toBaseName(filePath)
  const componentName = `${toPascalCase(baseName)}Dashboard`

  return `import { useEffect, useState } from 'react'
import { fetchMetrics, type Metric } from '../api/metrics'
import { MetricCard } from '../components/MetricCard'
import { Spinner } from '../components/Spinner'

const REFRESH_INTERVAL_MS = 30_000

export default function ${componentName}() {
  const [metrics, setMetrics] = useState<Metric[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const load = () =>
      fetchMetrics('${baseName}')
        .then(setMetrics)
        .finally(() => setIsLoading(false))

    load()
    const timer = setInterval(load, REFRESH_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  if (isLoading) {
    return <Spinner />
  }

  const total = metrics.reduce((sum, metric) => sum + metric.value, 0)
  const sortedMetrics = [...metrics].sort((a, b) => b.value - a.value)

  return (
    <section className="dashboard">
      <header className="dashboard__header">
        <h2>${toPascalCase(baseName)} overview</h2>
        <span className="dashboard__total">{total.toLocaleString()}</span>
      </header>
      <div className="dashboard__grid">
        {sortedMetrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} total={total} />
        ))}
      </div>
    </section>
  )
}
`
}

export const REACT_THEME: FolderStructureThemeDefinition = {
  label: 'React',
  projectFiles: PROJECT_FILES,
  // jobs 안의 파일은 채용공고(#61)에서 채운다
  emptyFolderPaths: ['node_modules', 'public', 'src/jobs'],
  initiallyOpenFolderPaths: ['src', 'src/news'],
  newsFolderPath: 'src/news',
  toNewsFileName: (baseName) => `${baseName}.tsx`,
  techBlogFolderPath: 'src/tech-blog',
  hackerNewsFilePath: 'src/techfeed/hackernews/hackernews.tsx',
  geekNewsFilePath: 'src/techfeed/geeknews/geeknews.tsx',
  techFeedKeywordsFilePath: 'src/techfeed/subscribe/keywords.tsx',
  techFeedSubscribedFilePath: 'src/techfeed/subscribe/subscribed.tsx',
  toDisguiseCode: toReactDisguiseCode,
}
