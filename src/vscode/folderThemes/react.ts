import { toReactDisguiseCode } from './disguiseCode/react'
import { type FolderStructureThemeDefinition, type ProjectFile } from './types'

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

export const REACT_THEME: FolderStructureThemeDefinition = {
  label: 'React',
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: ['node_modules', 'public'],
  initiallyOpenFolderPaths: ['src', 'src/news'],
  newsFolderPath: 'src/news',
  toNewsFileName: (baseName) => `${baseName}.tsx`,
  techBlogFolderPath: 'src/tech-blog',
  // 채용공고 폴더 (#229). 안에 직군 폴더와 신입(junior.md)·경력(senior.md) 파일이 있다
  jobsFolderPath: 'src/jobs',
  hackerNewsFilePath: 'src/techfeed/hackernews/hackernews.tsx',
  geekNewsFilePath: 'src/techfeed/geeknews/geeknews.tsx',
  techFeedKeywordsFilePath: 'src/techfeed/subscription/keywords.tsx',
  techFeedSubscribedFilePath: 'src/techfeed/subscription/subscribed.tsx',
  toDisguiseCode: toReactDisguiseCode,
}
