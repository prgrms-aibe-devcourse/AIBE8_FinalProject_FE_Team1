import {
  toBaseName,
  toPascalCase,
  type FolderStructureThemeDefinition,
  type ProjectFile,
} from './types'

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

// 위장 코드: .vue는 단일 파일 컴포넌트, .ts(테크 피드)는 지표를 가져오는 컴포저블
function toVueDisguiseCode(filePath: string): string {
  const baseName = toBaseName(filePath)
  if (filePath.endsWith('.ts')) {
    return toComposableCode(baseName)
  }
  return `<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { fetchMetrics, type Metric } from '../api/metrics'
import MetricCard from '../components/MetricCard.vue'
import Spinner from '../components/Spinner.vue'

const REFRESH_INTERVAL_MS = 30_000

const metrics = ref<Metric[]>([])
const isLoading = ref(true)
let timer: ReturnType<typeof setInterval> | undefined

const total = computed(() =>
  metrics.value.reduce((sum, metric) => sum + metric.value, 0),
)
const sortedMetrics = computed(() =>
  [...metrics.value].sort((a, b) => b.value - a.value),
)

async function load() {
  metrics.value = await fetchMetrics('${baseName}')
  isLoading.value = false
}

onMounted(() => {
  load()
  timer = setInterval(load, REFRESH_INTERVAL_MS)
})

onUnmounted(() => clearInterval(timer))
</script>

<template>
  <Spinner v-if="isLoading" />
  <section v-else class="dashboard">
    <header class="dashboard__header">
      <h2>${toPascalCase(baseName)} overview</h2>
      <span class="dashboard__total">{{ total.toLocaleString() }}</span>
    </header>
    <div class="dashboard__grid">
      <MetricCard
        v-for="metric in sortedMetrics"
        :key="metric.id"
        :metric="metric"
        :total="total"
      />
    </div>
  </section>
</template>
`
}

function toComposableCode(baseName: string): string {
  const name = toPascalCase(baseName)
  return `import { onMounted, ref } from 'vue'
import { fetchMetrics, type Metric } from '../../api/metrics'

export function use${name}Metrics() {
  const metrics = ref<Metric[]>([])
  const error = ref<Error>()

  onMounted(async () => {
    try {
      metrics.value = await fetchMetrics('${baseName}')
    } catch (caught) {
      error.value = caught as Error
    }
  })

  return { metrics, error }
}
`
}

export const VUE_THEME: FolderStructureThemeDefinition = {
  label: 'Vue',
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: ['node_modules', 'public', 'src/jobs'],
  initiallyOpenFolderPaths: ['src', 'src/news'],
  newsFolderPath: 'src/news',
  toNewsFileName: (baseName) => `${baseName}.vue`,
  techBlogFolderPath: 'src/tech-blog',
  hackerNewsFilePath: 'src/techfeed/hackernews/hackernews.ts',
  geekNewsFilePath: 'src/techfeed/geeknews/geeknews.ts',
  techFeedKeywordsFilePath: 'src/techfeed/subscribe/keywords.ts',
  techFeedSubscribedFilePath: 'src/techfeed/subscribe/subscribed.ts',
  toDisguiseCode: toVueDisguiseCode,
}
