// 탐색기에 보이는 "가짜 React 프로젝트"의 폴더와 파일.
// 남이 화면을 봐도 평범한 React(Vite) 프로젝트를 여는 중으로 보이게 한다 (와이어프레임 P-01 ③)
// 뉴스·기술 블로그·테크 피드 파일의 경로는 workspaceLayout.ts가 정한다

// 워크스페이스(프로젝트 폴더) 이름. 탐색기 맨 위, 타이틀바 검색창, 터미널 프롬프트에 보인다
export const WORKSPACE_NAME = 'readme'

// 모양만 있는 프로젝트 파일. 열면 content가 읽기 전용으로 보인다
export type ProjectFile = {
  path: string
  content: string
}

// 안에 파일이 없어도 보여 줄 폴더. 파일이 들어 있는 폴더(src, src/news, src/tech-blog …)는 탐색기가 경로로 알아서 만든다
// jobs 안의 파일은 채용공고(#61)에서 채운다
export const PROJECT_FOLDER_PATHS = ['node_modules', 'public', 'src/jobs']

export const PROJECT_FILES: ProjectFile[] = [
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
