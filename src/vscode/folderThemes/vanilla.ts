import { toVanillaDisguiseCode } from './disguiseCode/vanilla'
import { type FolderStructureThemeDefinition, type ProjectFile } from './types'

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

export const VANILLA_THEME: FolderStructureThemeDefinition = {
  label: 'HTML · CSS · JS',
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: ['images'],
  initiallyOpenFolderPaths: ['js', 'js/news'],
  newsFolderPath: 'js/news',
  toNewsFileName: (baseName) => `${baseName}.js`,
  techBlogFolderPath: 'js/tech-blog',
  // 채용공고 폴더 (#229). 안에 직군 폴더와 신입(junior.md)·경력(senior.md) 파일이 있다
  jobsFolderPath: 'js/jobs',
  hackerNewsFilePath: 'js/techfeed/hackernews/hackernews.js',
  geekNewsFilePath: 'js/techfeed/geeknews/geeknews.js',
  techFeedKeywordsFilePath: 'js/techfeed/subscription/keywords.js',
  techFeedSubscribedFilePath: 'js/techfeed/subscription/subscribed.js',
  toDisguiseCode: toVanillaDisguiseCode,
}
