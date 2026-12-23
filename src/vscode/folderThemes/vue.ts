import { toVueDisguiseCode } from './disguiseCode/vue'
import { type FolderStructureThemeDefinition, type ProjectFile } from './types'

// Vue(Vite) 프로젝트 모양. 카테고리 파일은 src/news/ai.vue, 테크 피드는 .ts

const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'package.json',
    content: `{
  "name": "dashboard",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "vue": "^3.5.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.2.0",
    "typescript": "~5.9.0",
    "vite": "^7.0.0",
    "vue-tsc": "^2.2.0"
  }
}
`,
  },
  {
    path: 'vite.config.ts',
    content: `import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
})
`,
  },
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
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
  },
  {
    path: 'README.md',
    content: `# Dashboard

사내 지표 대시보드 (Vue 3 + Vite).

## 실행

\`\`\`bash
npm install
npm run dev
\`\`\`
`,
  },
  {
    path: 'src/main.ts',
    content: `import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

createApp(App).mount('#app')
`,
  },
  {
    path: 'src/App.vue',
    content: `<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchMetrics, type Metric } from './api/metrics'
import MetricCard from './components/MetricCard.vue'

const metrics = ref<Metric[]>([])

onMounted(async () => {
  metrics.value = await fetchMetrics()
})
</script>

<template>
  <main class="dashboard">
    <MetricCard v-for="metric in metrics" :key="metric.id" :metric="metric" />
  </main>
</template>
`,
  },
  {
    path: 'src/style.css',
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
`,
  },
]

export const VUE_THEME: FolderStructureThemeDefinition = {
  label: 'Vue',
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: ['node_modules', 'public'],
  initiallyOpenFolderPaths: ['src', 'src/news'],
  newsFolderPath: 'src/news',
  toNewsFileName: (baseName) => `${baseName}.vue`,
  techBlogFolderPath: 'src/tech-blog',
  // 채용공고 폴더 (#229). 안에 직군 폴더와 신입(junior.md)·경력(senior.md) 파일이 있다
  jobsFolderPath: 'src/jobs',
  hackerNewsFilePath: 'src/techfeed/hackernews/hackernews.ts',
  geekNewsFilePath: 'src/techfeed/geeknews/geeknews.ts',
  techFeedKeywordsFilePath: 'src/techfeed/subscription/keywords.ts',
  techFeedSubscribedFilePath: 'src/techfeed/subscription/subscribed.ts',
  toDisguiseCode: toVueDisguiseCode,
}
