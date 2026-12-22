import { toDisguiseRole, type DisguiseRole } from '../disguiseRoles'
import { toBaseName, toPascalCase } from '../types'

// Vue(Vite) 테마의 위장 코드. 카테고리 파일(.vue)은 역할마다 다른 단일 파일 컴포넌트로,
// 테크 피드 파일(.ts)은 컴포저블(use…로 시작하는 함수)로 보인다
// name: 이름 앞부분 ('ai' → 'Ai'), section: API에 넘기는 원래 이름 ('ai')
type CodeNames = { name: string; section: string }

export function toVueDisguiseCode(filePath: string): string {
  const section = toBaseName(filePath)
  const names = { name: toPascalCase(section), section }
  const role = toDisguiseRole(filePath)
  if (filePath.endsWith('.ts')) {
    return toComposableCode(role, names)
  }
  return VUE_COMPONENT_BY_ROLE[role](names)
}

// .ts 위장 파일은 테크 피드 폴더(geeknews·hackernews·subscribed)에만 있어서 역할이 피드·필터 둘뿐이다.
// 혹시 다른 역할이 오면 지표를 받아 오는 컴포저블로 보인다
function toComposableCode(role: DisguiseRole, names: CodeNames): string {
  if (role === 'feedList') {
    return toFeedComposable(names)
  }
  if (role === 'searchFilter') {
    return toFilterComposable(names)
  }
  return toMetricsComposable(names)
}

const VUE_COMPONENT_BY_ROLE: Record<
  DisguiseRole,
  (names: CodeNames) => string
> = {
  // AI 어시스턴트: 질문을 보내고 답을 조각조각 받아 이어 붙인다
  assistant: () => `<script setup lang="ts">
import { ref } from 'vue'
import { streamCompletion } from '../api/assistant'
import MarkdownView from '../components/MarkdownView.vue'

const prompt = ref('')
const answer = ref('')
const isStreaming = ref(false)
let controller: AbortController | undefined

async function submit() {
  controller?.abort()
  controller = new AbortController()
  answer.value = ''
  isStreaming.value = true
  try {
    for await (const chunk of streamCompletion(prompt.value, controller.signal)) {
      answer.value += chunk
    }
  } finally {
    isStreaming.value = false
  }
}
</script>

<template>
  <section class="assistant">
    <form @submit.prevent="submit">
      <textarea v-model="prompt" rows="3" placeholder="Ask anything about this workspace" />
      <button v-if="isStreaming" type="button" @click="controller?.abort()">Stop</button>
      <button v-else type="submit" :disabled="!prompt.trim()">Send</button>
    </form>
    <MarkdownView :source="answer" />
  </section>
</template>
`,

  // 파트너 목록 표: 열 제목을 누르면 정렬하고, 20개씩 나눠 보여 준다
  partnerTable: ({ section }) => `<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePartners, type Partner } from '../composables/usePartners'
import Pagination from '../components/Pagination.vue'

const PAGE_SIZE = 20
const COLUMNS: { key: keyof Partner; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'region', label: 'Region' },
  { key: 'monthlyVolume', label: 'Monthly volume' },
]

const { partners } = usePartners('${section}')
const sortKey = ref<keyof Partner>('name')
const page = ref(1)

const sortedPartners = computed(() =>
  [...partners.value].sort((a, b) =>
    String(a[sortKey.value]).localeCompare(String(b[sortKey.value]), undefined, { numeric: true }),
  ),
)
const visiblePartners = computed(() =>
  sortedPartners.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

function sortBy(key: keyof Partner) {
  sortKey.value = key
  page.value = 1
}
</script>

<template>
  <table class="table">
    <thead>
      <tr>
        <th v-for="column in COLUMNS" :key="column.key" @click="sortBy(column.key)">
          {{ column.label }}
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="partner in visiblePartners" :key="partner.id">
        <td v-for="column in COLUMNS" :key="column.key">{{ partner[column.key] }}</td>
      </tr>
    </tbody>
  </table>
  <Pagination v-model:page="page" :total-pages="Math.ceil(partners.length / PAGE_SIZE)" />
</template>
`,

  // API 키 발급 폼: 이름을 검사한 뒤 키를 만들고, 만든 키를 한 번만 보여 준다
  apiKeyForm: () => `<script setup lang="ts">
import { ref } from 'vue'
import { createApiKey, type ApiKeyScope } from '../api/apiKeys'
import CopyButton from '../components/CopyButton.vue'

const KEY_NAME_PATTERN = /^[a-z0-9-]{3,32}$/
const SCOPES: ApiKeyScope[] = ['read', 'write', 'admin']

const keyName = ref('')
const scopes = ref<ApiKeyScope[]>(['read'])
const error = ref<string>()
const createdKey = ref<string>()

async function submit() {
  if (!KEY_NAME_PATTERN.test(keyName.value)) {
    error.value = 'Use 3-32 lowercase letters, numbers or dashes.'
    return
  }
  error.value = undefined
  const { secret } = await createApiKey({ name: keyName.value, scopes: scopes.value })
  createdKey.value = secret
}
</script>

<template>
  <form class="api-key-form" @submit.prevent="submit">
    <label>
      Key name
      <input v-model.trim="keyName" />
    </label>
    <fieldset>
      <legend>Scopes</legend>
      <label v-for="scope in SCOPES" :key="scope">
        <input v-model="scopes" type="checkbox" :value="scope" />
        {{ scope }}
      </label>
    </fieldset>
    <p v-if="error" class="form__error">{{ error }}</p>
    <button type="submit">Create key</button>
    <div v-if="createdKey" class="api-key-form__result">
      <code>{{ createdKey }}</code>
      <CopyButton :value="createdKey" />
    </div>
  </form>
</template>
`,

  // 보안 설정: 2단계 인증을 켜고 끄고, 로그인한 기기를 로그아웃시킨다
  securitySettings: () => `<script setup lang="ts">
import { ref } from 'vue'
import { useSessions } from '../composables/useSessions'
import { revokeSession, updateTwoFactor } from '../api/security'
import Toggle from '../components/Toggle.vue'

const { sessions, currentSessionId, reload } = useSessions()
const isTwoFactorOn = ref(false)
const revokingId = ref<string>()

async function changeTwoFactor(isOn: boolean) {
  await updateTwoFactor(isOn)
  isTwoFactorOn.value = isOn
}

async function revoke(sessionId: string) {
  revokingId.value = sessionId
  try {
    await revokeSession(sessionId)
    await reload()
  } finally {
    revokingId.value = undefined
  }
}
</script>

<template>
  <section class="security">
    <h2>Two-factor authentication</h2>
    <Toggle :model-value="isTwoFactorOn" @update:model-value="changeTwoFactor" />

    <h2>Active sessions</h2>
    <ul class="security__sessions">
      <li v-for="session in sessions" :key="session.id">
        <strong>{{ session.device }}</strong>
        <span>{{ session.ipAddress }}</span>
        <em v-if="session.id === currentSessionId">This device</em>
        <button v-else :disabled="revokingId === session.id" @click="revoke(session.id)">
          Sign out
        </button>
      </li>
    </ul>
  </section>
</template>
`,

  // 가입 첫 안내: 프로필 → 팀 → 초대 단계를 앞뒤로 넘긴다
  onboarding: () => `<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import ProfileStep from '../components/onboarding/ProfileStep.vue'
import TeamStep from '../components/onboarding/TeamStep.vue'
import InviteStep from '../components/onboarding/InviteStep.vue'
import { completeOnboarding } from '../api/onboarding'

const STEPS = [ProfileStep, TeamStep, InviteStep]

const router = useRouter()
const stepIndex = ref(0)
const teamName = ref('')
const isLastStep = computed(() => stepIndex.value === STEPS.length - 1)

async function next() {
  if (!isLastStep.value) {
    stepIndex.value += 1
    return
  }
  await completeOnboarding({ teamName: teamName.value })
  router.push({ name: 'dashboard' })
}
</script>

<template>
  <div class="onboarding">
    <component :is="STEPS[stepIndex]" v-model:team-name="teamName" />
    <footer class="onboarding__actions">
      <button :disabled="stepIndex === 0" @click="stepIndex -= 1">Back</button>
      <button @click="next">{{ isLastStep ? 'Finish' : 'Next' }}</button>
    </footer>
  </div>
</template>
`,

  // 알림 설정: 채널(Email, Push, Slack)마다 켜고 끈다
  notificationSettings: () => `<script setup lang="ts">
import { useNotificationPrefs } from '../composables/useNotificationPrefs'
import Toggle from '../components/Toggle.vue'

const CHANNELS = [
  { key: 'email', label: 'Email', description: 'Weekly digest and account alerts' },
  { key: 'push', label: 'Push', description: 'Mentions and direct messages' },
  { key: 'slack', label: 'Slack', description: 'Deploy and incident updates' },
] as const

const { prefs, updatePref, isSaving } = useNotificationPrefs()
</script>

<template>
  <section class="notification-settings">
    <header>
      <h2>Notifications</h2>
      <span v-if="isSaving" class="notification-settings__saving">Saving…</span>
    </header>
    <ul>
      <li v-for="channel in CHANNELS" :key="channel.key">
        <div>
          <strong>{{ channel.label }}</strong>
          <p>{{ channel.description }}</p>
        </div>
        <Toggle
          :model-value="prefs[channel.key]"
          @update:model-value="(isOn: boolean) => updatePref(channel.key, isOn)"
        />
      </li>
    </ul>
  </section>
</template>
`,

  // 피드 목록: 끝까지 내리면 다음 글을 더 불러온다
  feedList: ({ section }) => `<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useInfiniteFeed } from '../composables/useInfiniteFeed'
import FeedItem from '../components/FeedItem.vue'

const { items, loadMore, hasMore, isLoading } = useInfiniteFeed('${section}')
const sentinel = ref<HTMLElement>()
let observer: IntersectionObserver | undefined

onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && hasMore.value && !isLoading.value) {
      loadMore()
    }
  })
  if (sentinel.value) {
    observer.observe(sentinel.value)
  }
})

onUnmounted(() => observer?.disconnect())
</script>

<template>
  <ol class="feed">
    <FeedItem v-for="item in items" :key="item.id" :item="item" />
    <li v-if="isLoading" class="feed__loading">Loading…</li>
  </ol>
  <div ref="sentinel" class="feed__sentinel" />
</template>
`,

  // 검색 필터: 조건이 바뀌면 결과를 다시 받는다
  searchFilter: () => `<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { searchDocuments, type SearchResult } from '../api/search'
import TagChip from '../components/TagChip.vue'

const TAGS = ['frontend', 'backend', 'infra', 'design']

const filter = reactive({ query: '', tags: [] as string[], sort: 'recent' })
const results = ref<SearchResult[]>([])

function toggleTag(tag: string) {
  const index = filter.tags.indexOf(tag)
  if (index === -1) {
    filter.tags.push(tag)
  } else {
    filter.tags.splice(index, 1)
  }
}

watch(
  filter,
  async (current, _previous, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    results.value = await searchDocuments({ ...current }, controller.signal)
  },
  { deep: true, immediate: true },
)
</script>

<template>
  <div class="search-filter">
    <input v-model.trim="filter.query" placeholder="Search" />
    <TagChip
      v-for="tag in TAGS"
      :key="tag"
      :label="tag"
      :selected="filter.tags.includes(tag)"
      @click="toggleTag(tag)"
    />
    <select v-model="filter.sort">
      <option value="recent">Recent</option>
      <option value="relevance">Relevance</option>
    </select>
  </div>
  <p class="search-filter__count">{{ results.length }} results</p>
</template>
`,

  // 지표 대시보드: 30초마다 지표를 다시 받아 카드로 보여 준다
  metricsDashboard: ({ name, section }) => `<script setup lang="ts">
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
  metrics.value = await fetchMetrics('${section}')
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
      <h2>${name} overview</h2>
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
`,
}

// 피드 컴포저블: 커서로 다음 페이지를 이어 받는다
function toFeedComposable({ name, section }: CodeNames): string {
  return `import { ref } from 'vue'
import { getFeedPage, type FeedItem } from '../../api/feed'

export function use${name}Feed() {
  const items = ref<FeedItem[]>([])
  const cursor = ref<string>()
  const hasMore = ref(true)
  const isLoading = ref(false)

  async function loadMore() {
    if (isLoading.value || !hasMore.value) {
      return
    }
    isLoading.value = true
    try {
      const page = await getFeedPage({ source: '${section}', cursor: cursor.value })
      items.value.push(...page.items)
      cursor.value = page.nextCursor
      hasMore.value = page.nextCursor !== undefined
    } finally {
      isLoading.value = false
    }
  }

  return { items, hasMore, isLoading, loadMore }
}
`
}

// 필터 컴포저블: 조건을 바꾸면 결과를 다시 받는다
function toFilterComposable({ name }: CodeNames): string {
  return `import { reactive, ref, watch } from 'vue'
import { searchDocuments, type SearchResult } from '../../api/search'

export function use${name}Filter() {
  const filter = reactive({ query: '', tags: [] as string[] })
  const results = ref<SearchResult[]>([])

  function toggleTag(tag: string) {
    filter.tags = filter.tags.includes(tag)
      ? filter.tags.filter((item) => item !== tag)
      : [...filter.tags, tag]
  }

  watch(
    filter,
    async (current, _previous, onCleanup) => {
      const controller = new AbortController()
      onCleanup(() => controller.abort())
      results.value = await searchDocuments({ ...current }, controller.signal)
    },
    { deep: true, immediate: true },
  )

  return { filter, results, toggleTag }
}
`
}

// 지표 컴포저블: 처음 화면이 열릴 때 지표를 받는다
function toMetricsComposable({ name, section }: CodeNames): string {
  return `import { onMounted, ref } from 'vue'
import { fetchMetrics, type Metric } from '../../api/metrics'

export function use${name}Metrics() {
  const metrics = ref<Metric[]>([])
  const error = ref<Error>()

  onMounted(async () => {
    try {
      metrics.value = await fetchMetrics('${section}')
    } catch (caught) {
      error.value = caught as Error
    }
  })

  return { metrics, error }
}
`
}
