import { toDisguiseRole, type DisguiseRole } from '../disguiseRoles'
import { toBaseName, toPascalCase } from '../types'

// React(Vite) 테마의 위장 코드. 역할마다 다른 컴포넌트처럼 보인다 (역할은 disguiseRoles.ts)
// name: 컴포넌트 이름 앞부분 ('ai' → 'Ai'), section: API에 넘기는 원래 이름 ('ai')
type CodeNames = { name: string; section: string }

export function toReactDisguiseCode(filePath: string): string {
  const section = toBaseName(filePath)
  const names = { name: toPascalCase(section), section }
  return REACT_CODE_BY_ROLE[toDisguiseRole(filePath)](names)
}

const REACT_CODE_BY_ROLE: Record<DisguiseRole, (names: CodeNames) => string> = {
  // AI 어시스턴트: 질문을 보내고 답을 조각조각 받아 이어 붙인다
  assistant: ({
    name,
  }) => `import { useRef, useState, type FormEvent } from 'react'
import { streamCompletion } from '../api/assistant'
import { MarkdownView } from '../components/MarkdownView'

export default function ${name}Assistant() {
  const [prompt, setPrompt] = useState('')
  const [answer, setAnswer] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    abortRef.current?.abort()
    abortRef.current = new AbortController()
    setAnswer('')
    setIsStreaming(true)
    try {
      for await (const chunk of streamCompletion(prompt, abortRef.current.signal)) {
        setAnswer((previous) => previous + chunk)
      }
    } finally {
      setIsStreaming(false)
    }
  }

  const handleStop = () => abortRef.current?.abort()

  return (
    <section className="assistant">
      <form className="assistant__form" onSubmit={handleSubmit}>
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ask anything about this workspace"
          rows={3}
        />
        {isStreaming ? (
          <button type="button" onClick={handleStop}>Stop</button>
        ) : (
          <button type="submit" disabled={!prompt.trim()}>Send</button>
        )}
      </form>
      <MarkdownView source={answer} />
    </section>
  )
}
`,

  // 파트너 목록 표: 열 제목을 누르면 정렬하고, 20개씩 나눠 보여 준다
  partnerTable: ({
    name,
    section,
  }) => `import { useMemo, useState } from 'react'
import { usePartners, type Partner } from '../hooks/usePartners'
import { Pagination } from '../components/Pagination'

const PAGE_SIZE = 20
const COLUMNS: { key: keyof Partner; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'region', label: 'Region' },
  { key: 'contractEndsAt', label: 'Contract ends' },
  { key: 'monthlyVolume', label: 'Monthly volume' },
]

export default function ${name}PartnerTable() {
  const { partners, isLoading } = usePartners('${section}')
  const [sortKey, setSortKey] = useState<keyof Partner>('name')
  const [isAscending, setIsAscending] = useState(true)
  const [page, setPage] = useState(1)

  const sortedPartners = useMemo(() => {
    const sorted = [...partners].sort((a, b) =>
      String(a[sortKey]).localeCompare(String(b[sortKey]), undefined, { numeric: true }),
    )
    return isAscending ? sorted : sorted.reverse()
  }, [partners, sortKey, isAscending])

  const visiblePartners = sortedPartners.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleSort = (key: keyof Partner) => {
    setIsAscending(key === sortKey ? !isAscending : true)
    setSortKey(key)
    setPage(1)
  }

  if (isLoading) {
    return <p className="table__empty">Loading partners…</p>
  }

  return (
    <>
      <table className="table">
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column.key} onClick={() => handleSort(column.key)}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visiblePartners.map((partner) => (
            <tr key={partner.id}>
              {COLUMNS.map((column) => (
                <td key={column.key}>{partner[column.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination
        page={page}
        totalPages={Math.ceil(partners.length / PAGE_SIZE)}
        onChange={setPage}
      />
    </>
  )
}
`,

  // API 키 발급 폼: 이름을 검사한 뒤 키를 만들고, 만든 키를 한 번만 보여 준다
  apiKeyForm: ({ name }) => `import { useState, type FormEvent } from 'react'
import { createApiKey, type ApiKeyScope } from '../api/apiKeys'
import { CopyButton } from '../components/CopyButton'

const KEY_NAME_PATTERN = /^[a-z0-9-]{3,32}$/
const SCOPES: ApiKeyScope[] = ['read', 'write', 'admin']

export default function ${name}ApiKeyForm() {
  const [keyName, setKeyName] = useState('')
  const [scopes, setScopes] = useState<ApiKeyScope[]>(['read'])
  const [error, setError] = useState<string>()
  const [createdKey, setCreatedKey] = useState<string>()

  const toggleScope = (scope: ApiKeyScope) => {
    setScopes((current) =>
      current.includes(scope)
        ? current.filter((item) => item !== scope)
        : [...current, scope],
    )
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!KEY_NAME_PATTERN.test(keyName)) {
      setError('Use 3-32 lowercase letters, numbers or dashes.')
      return
    }
    setError(undefined)
    const { secret } = await createApiKey({ name: keyName, scopes })
    setCreatedKey(secret)
  }

  return (
    <form className="api-key-form" onSubmit={handleSubmit}>
      <label>
        Key name
        <input value={keyName} onChange={(event) => setKeyName(event.target.value)} />
      </label>
      <fieldset>
        <legend>Scopes</legend>
        {SCOPES.map((scope) => (
          <label key={scope}>
            <input
              type="checkbox"
              checked={scopes.includes(scope)}
              onChange={() => toggleScope(scope)}
            />
            {scope}
          </label>
        ))}
      </fieldset>
      {error && <p className="form__error">{error}</p>}
      <button type="submit">Create key</button>
      {createdKey && (
        <div className="api-key-form__result">
          <code>{createdKey}</code>
          <CopyButton value={createdKey} />
        </div>
      )}
    </form>
  )
}
`,

  // 보안 설정: 2단계 인증을 켜고 끄고, 로그인한 기기를 로그아웃시킨다
  securitySettings: ({ name }) => `import { useState } from 'react'
import { useSessions } from '../hooks/useSessions'
import { revokeSession, updateTwoFactor } from '../api/security'
import { Toggle } from '../components/Toggle'
import { formatRelativeTime } from '../utils/date'

export default function ${name}Settings() {
  const { sessions, currentSessionId, reload } = useSessions()
  const [isTwoFactorOn, setIsTwoFactorOn] = useState(false)
  const [revokingId, setRevokingId] = useState<string>()

  const handleTwoFactorChange = async (isOn: boolean) => {
    await updateTwoFactor(isOn)
    setIsTwoFactorOn(isOn)
  }

  const handleRevoke = async (sessionId: string) => {
    setRevokingId(sessionId)
    try {
      await revokeSession(sessionId)
      await reload()
    } finally {
      setRevokingId(undefined)
    }
  }

  return (
    <section className="security">
      <h2>Two-factor authentication</h2>
      <Toggle checked={isTwoFactorOn} onChange={handleTwoFactorChange} />

      <h2>Active sessions</h2>
      <ul className="security__sessions">
        {sessions.map((session) => (
          <li key={session.id}>
            <strong>{session.device}</strong>
            <span>{session.ipAddress}</span>
            <span>{formatRelativeTime(session.lastSeenAt)}</span>
            {session.id === currentSessionId ? (
              <em>This device</em>
            ) : (
              <button
                onClick={() => handleRevoke(session.id)}
                disabled={revokingId === session.id}
              >
                Sign out
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
`,

  // 가입 첫 안내: 프로필 → 팀 → 초대 단계를 앞뒤로 넘긴다
  onboarding: ({ name }) => `import { useState } from 'react'
import { ProfileStep, TeamStep, InviteStep } from '../components/onboarding'
import { completeOnboarding } from '../api/onboarding'
import { StepIndicator } from '../components/StepIndicator'

const STEPS = ['profile', 'team', 'invite'] as const
type Step = (typeof STEPS)[number]

export default function ${name}Onboarding() {
  const [step, setStep] = useState<Step>('profile')
  const [teamName, setTeamName] = useState('')
  const stepIndex = STEPS.indexOf(step)
  const isLastStep = stepIndex === STEPS.length - 1

  const goBack = () => setStep(STEPS[Math.max(stepIndex - 1, 0)])

  const goNext = async () => {
    if (isLastStep) {
      await completeOnboarding({ teamName })
      return
    }
    setStep(STEPS[stepIndex + 1])
  }

  return (
    <div className="onboarding">
      <StepIndicator steps={STEPS} current={step} />
      {step === 'profile' && <ProfileStep />}
      {step === 'team' && <TeamStep teamName={teamName} onChange={setTeamName} />}
      {step === 'invite' && <InviteStep teamName={teamName} />}
      <footer className="onboarding__actions">
        <button onClick={goBack} disabled={stepIndex === 0}>
          Back
        </button>
        <button onClick={goNext}>{isLastStep ? 'Finish' : 'Next'}</button>
      </footer>
    </div>
  )
}
`,

  // 알림 설정: 채널(Email, Push, Slack)마다 켜고 끈다
  notificationSettings: ({
    name,
  }) => `import { useNotificationPrefs } from '../hooks/useNotificationPrefs'
import { Toggle } from '../components/Toggle'

const CHANNELS = [
  { key: 'email', label: 'Email', description: 'Weekly digest and account alerts' },
  { key: 'push', label: 'Push', description: 'Mentions and direct messages' },
  { key: 'slack', label: 'Slack', description: 'Deploy and incident updates' },
] as const

export default function ${name}NotificationSettings() {
  const { prefs, updatePref, isSaving } = useNotificationPrefs()

  return (
    <section className="notification-settings">
      <header>
        <h2>Notifications</h2>
        {isSaving && <span className="notification-settings__saving">Saving…</span>}
      </header>
      <ul>
        {CHANNELS.map((channel) => (
          <li key={channel.key}>
            <div>
              <strong>{channel.label}</strong>
              <p>{channel.description}</p>
            </div>
            <Toggle
              checked={prefs[channel.key]}
              onChange={(isOn) => updatePref(channel.key, isOn)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
`,

  // 피드 목록: 끝까지 내리면 다음 글을 더 불러온다
  feedList: ({ name, section }) => `import { useEffect, useRef } from 'react'
import { useInfiniteFeed } from '../hooks/useInfiniteFeed'
import { FeedItem } from '../components/FeedItem'

export default function ${name}Feed() {
  const { items, loadMore, hasMore, isLoading } = useInfiniteFeed('${section}')
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasMore) {
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !isLoading) {
        loadMore()
      }
    })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, isLoading, loadMore])

  return (
    <ol className="feed">
      {items.map((item) => (
        <FeedItem key={item.id} item={item} />
      ))}
      <div ref={sentinelRef} className="feed__sentinel" />
      {isLoading && <li className="feed__loading">Loading…</li>}
    </ol>
  )
}
`,

  // 검색 필터: 조건을 한곳(useReducer)에서 바꾸고 결과를 다시 받는다
  searchFilter: ({
    name,
  }) => `import { useEffect, useReducer, useState } from 'react'
import { searchDocuments, type SearchResult } from '../api/search'

type FilterState = {
  query: string
  tags: string[]
  sort: 'recent' | 'relevance'
}

type FilterAction =
  | { type: 'setQuery'; query: string }
  | { type: 'toggleTag'; tag: string }
  | { type: 'setSort'; sort: FilterState['sort'] }
  | { type: 'reset' }

const INITIAL_FILTER: FilterState = { query: '', tags: [], sort: 'recent' }

function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case 'setQuery':
      return { ...state, query: action.query }
    case 'toggleTag':
      return {
        ...state,
        tags: state.tags.includes(action.tag)
          ? state.tags.filter((tag) => tag !== action.tag)
          : [...state.tags, action.tag],
      }
    case 'setSort':
      return { ...state, sort: action.sort }
    case 'reset':
      return INITIAL_FILTER
  }
}

export function use${name}Filter() {
  const [filter, dispatch] = useReducer(filterReducer, INITIAL_FILTER)
  const [results, setResults] = useState<SearchResult[]>([])

  useEffect(() => {
    const controller = new AbortController()
    searchDocuments(filter, controller.signal).then(setResults)
    return () => controller.abort()
  }, [filter])

  return { filter, dispatch, results }
}
`,

  // 지표 대시보드: 30초마다 지표를 다시 받아 카드로 보여 준다
  metricsDashboard: ({
    name,
    section,
  }) => `import { useEffect, useState } from 'react'
import { fetchMetrics, type Metric } from '../api/metrics'
import { MetricCard } from '../components/MetricCard'
import { Spinner } from '../components/Spinner'

const REFRESH_INTERVAL_MS = 30_000

export default function ${name}Dashboard() {
  const [metrics, setMetrics] = useState<Metric[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const load = () =>
      fetchMetrics('${section}')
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
        <h2>${name} overview</h2>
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
`,
}
