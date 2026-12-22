import {
  toBaseName,
  toPascalCase,
  type FolderStructureThemeDefinition,
  type ProjectFile,
} from './types'

// Next.js(App Router) 프로젝트 모양 (와이어프레임 P-10 ②).
// 바깥 구조(app/, next.config.ts)만 Next.js답게 두고, 카테고리 파일은 React처럼 app/news/ai.tsx로 보인다 (12/10 결정: 위장이 더 중요)

const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'package.json',
    content: `{
  "name": "dashboard",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "15.1.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@types/node": "^22",
    "@types/react": "^19",
    "typescript": "^5"
  }
}
`,
  },
  {
    path: 'next.config.ts',
    content: `import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
}

export default nextConfig
`,
  },
  {
    path: 'tsconfig.json',
    content: `{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "strict": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules"]
}
`,
  },
  {
    path: 'README.md',
    content: `# Dashboard

사내 지표 대시보드 (Next.js).

## 실행

\`\`\`bash
npm install
npm run dev
\`\`\`
`,
  },
  {
    path: 'app/layout.tsx',
    content: `import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Dashboard',
  description: '사내 지표 대시보드',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
`,
  },
  {
    path: 'app/page.tsx',
    content: `import Link from 'next/link'

const SECTIONS = ['ai', 'dev', 'security', 'economy']

export default function Home() {
  return (
    <main className="dashboard">
      {SECTIONS.map((section) => (
        <Link key={section} href={\`/news/\${section}\`}>
          {section}
        </Link>
      ))}
    </main>
  )
}
`,
  },
  {
    path: 'app/globals.css',
    content: `:root {
  font-family: system-ui, sans-serif;
  color: #171717;
  background: #ffffff;
}

.dashboard {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
  padding: 24px;
}
`,
  },
]

// 위장 코드: 서버에서 지표를 받아 그리는 Next.js 서버 컴포넌트. 예) 'ai.tsx' → AiDashboard
function toNextDisguiseCode(filePath: string): string {
  const baseName = toBaseName(filePath)
  const componentName = `${toPascalCase(baseName)}Dashboard`

  return `import { Suspense } from 'react'
import { fetchMetrics, type Metric } from '@/lib/metrics'
import { MetricCard } from '@/components/MetricCard'
import { Spinner } from '@/components/Spinner'

export const revalidate = 30

async function MetricGrid() {
  const metrics: Metric[] = await fetchMetrics('${baseName}')
  const total = metrics.reduce((sum, metric) => sum + metric.value, 0)
  const sortedMetrics = [...metrics].sort((a, b) => b.value - a.value)

  return (
    <div className="dashboard__grid">
      {sortedMetrics.map((metric) => (
        <MetricCard key={metric.id} metric={metric} total={total} />
      ))}
    </div>
  )
}

export default function ${componentName}() {
  return (
    <section className="dashboard">
      <header className="dashboard__header">
        <h2>${toPascalCase(baseName)} overview</h2>
      </header>
      <Suspense fallback={<Spinner />}>
        <MetricGrid />
      </Suspense>
    </section>
  )
}
`
}

export const NEXTJS_THEME: FolderStructureThemeDefinition = {
  label: 'Next.js',
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: ['node_modules', 'public', 'app/jobs'],
  initiallyOpenFolderPaths: ['app', 'app/news'],
  newsFolderPath: 'app/news',
  toNewsFileName: (baseName) => `${baseName}.tsx`,
  techBlogFolderPath: 'app/tech-blog',
  hackerNewsFilePath: 'app/techfeed/hackernews/hackernews.tsx',
  geekNewsFilePath: 'app/techfeed/geeknews/geeknews.tsx',
  techFeedKeywordsFilePath: 'app/techfeed/subscribe/keywords.tsx',
  techFeedSubscribedFilePath: 'app/techfeed/subscribe/subscribed.tsx',
  toDisguiseCode: toNextDisguiseCode,
}
