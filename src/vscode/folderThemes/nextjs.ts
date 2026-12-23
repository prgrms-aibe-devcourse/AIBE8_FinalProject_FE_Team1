import { toNextDisguiseCode } from './disguiseCode/nextjs'
import { type FolderStructureThemeDefinition, type ProjectFile } from './types'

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

export const NEXTJS_THEME: FolderStructureThemeDefinition = {
  label: 'Next.js',
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: ['node_modules', 'public'],
  initiallyOpenFolderPaths: ['app', 'app/news'],
  newsFolderPath: 'app/news',
  toNewsFileName: (baseName) => `${baseName}.tsx`,
  techBlogFolderPath: 'app/tech-blog',
  // 채용공고 폴더 (#229). 안에 직군 폴더와 신입(junior.md)·경력(senior.md) 파일이 있다
  jobsFolderPath: 'app/jobs',
  hackerNewsFilePath: 'app/techfeed/hackernews/hackernews.tsx',
  geekNewsFilePath: 'app/techfeed/geeknews/geeknews.tsx',
  techFeedKeywordsFilePath: 'app/techfeed/subscription/keywords.tsx',
  techFeedSubscribedFilePath: 'app/techfeed/subscription/subscribed.tsx',
  toDisguiseCode: toNextDisguiseCode,
}
