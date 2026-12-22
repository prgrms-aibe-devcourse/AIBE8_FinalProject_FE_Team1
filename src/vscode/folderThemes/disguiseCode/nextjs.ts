import { toDisguiseRole, type DisguiseRole } from '../disguiseRoles'
import { toBaseName, toPascalCase } from '../types'

// Next.js(App Router) 테마의 위장 코드. 서버 컴포넌트·서버 액션·'use client'를 역할에 맞게 섞어 Next.js답게 보이게 한다
// name: 컴포넌트 이름 앞부분 ('ai' → 'Ai'), section: API에 넘기는 원래 이름 ('ai')
type CodeNames = { name: string; section: string }

export function toNextDisguiseCode(filePath: string): string {
  const section = toBaseName(filePath)
  const names = { name: toPascalCase(section), section }
  return NEXT_CODE_BY_ROLE[toDisguiseRole(filePath)](names)
}

const NEXT_CODE_BY_ROLE: Record<DisguiseRole, (names: CodeNames) => string> = {
  // AI 어시스턴트: 브라우저에서 답을 조각조각 받아 이어 붙인다
  assistant: ({ name }) => `'use client'

import { useRef, useState, type FormEvent } from 'react'
import { streamCompletion } from '@/lib/assistant'
import { MarkdownView } from '@/components/MarkdownView'

export default function ${name}Assistant() {
  const [prompt, setPrompt] = useState('')
  const [answer, setAnswer] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    abortRef.current?.abort()
    abortRef.current = new AbortController()
    setAnswer('')
    for await (const chunk of streamCompletion(prompt, abortRef.current.signal)) {
      setAnswer((previous) => previous + chunk)
    }
  }

  return (
    <section className="assistant">
      <form onSubmit={handleSubmit}>
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Ask anything about this workspace"
        />
        <button type="submit" disabled={!prompt.trim()}>
          Send
        </button>
      </form>
      <MarkdownView source={answer} />
    </section>
  )
}
`,

  // 파트너 목록 표: 서버에서 주소의 page·sort를 읽어 그 페이지만 조회한다
  partnerTable: ({ name, section }) => `import Link from 'next/link'
import { getPartners } from '@/lib/partners'

const PAGE_SIZE = 20

type PageProps = {
  searchParams: Promise<{ page?: string; sort?: string }>
}

export default async function ${name}PartnersPage({ searchParams }: PageProps) {
  const { page = '1', sort = 'name' } = await searchParams
  const currentPage = Number(page)
  const { partners, totalCount } = await getPartners({
    section: '${section}',
    sort,
    offset: (currentPage - 1) * PAGE_SIZE,
    limit: PAGE_SIZE,
  })
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <>
      <table className="table">
        <thead>
          <tr>
            <th><Link href="?sort=name">Name</Link></th>
            <th><Link href="?sort=region">Region</Link></th>
            <th><Link href="?sort=monthlyVolume">Monthly volume</Link></th>
          </tr>
        </thead>
        <tbody>
          {partners.map((partner) => (
            <tr key={partner.id}>
              <td>{partner.name}</td>
              <td>{partner.region}</td>
              <td>{partner.monthlyVolume.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <nav className="pagination">
        {currentPage > 1 && <Link href={'?page=' + (currentPage - 1)}>Previous</Link>}
        <span>{currentPage} / {totalPages}</span>
        {currentPage < totalPages && <Link href={'?page=' + (currentPage + 1)}>Next</Link>}
      </nav>
    </>
  )
}
`,

  // API 키 발급 폼: 서버 액션에서 이름을 검사하고 키를 만든다
  apiKeyForm: ({ name }) => `import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createApiKey, getApiKeys } from '@/lib/apiKeys'

const apiKeySchema = z.object({
  name: z.string().regex(/^[a-z0-9-]{3,32}$/, 'Use 3-32 lowercase letters, numbers or dashes.'),
  scope: z.enum(['read', 'write', 'admin']),
})

async function createKeyAction(formData: FormData) {
  'use server'
  const input = apiKeySchema.parse({
    name: formData.get('name'),
    scope: formData.get('scope'),
  })
  await createApiKey(input)
  revalidatePath('/settings/api-keys')
}

export default async function ${name}ApiKeysPage() {
  const apiKeys = await getApiKeys()

  return (
    <section className="api-keys">
      <form action={createKeyAction}>
        <input name="name" placeholder="deploy-bot" required />
        <select name="scope" defaultValue="read">
          <option value="read">read</option>
          <option value="write">write</option>
          <option value="admin">admin</option>
        </select>
        <button type="submit">Create key</button>
      </form>
      <ul>
        {apiKeys.map((apiKey) => (
          <li key={apiKey.id}>
            <code>{apiKey.prefix}…</code> {apiKey.name} · {apiKey.scope}
          </li>
        ))}
      </ul>
    </section>
  )
}
`,

  // 보안 설정: 로그인한 기기 목록을 서버에서 읽고, 서버 액션으로 로그아웃시킨다
  securitySettings: ({ name }) => `import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { getSessions, revokeSession } from '@/lib/security'

async function revokeAction(formData: FormData) {
  'use server'
  await revokeSession(String(formData.get('sessionId')))
  revalidatePath('/settings/security')
}

export default async function ${name}SettingsPage() {
  const { sessionId: currentSessionId } = await auth()
  const sessions = await getSessions()

  return (
    <section className="security">
      <h2>Active sessions</h2>
      <ul>
        {sessions.map((session) => (
          <li key={session.id}>
            <strong>{session.device}</strong>
            <span>{session.ipAddress}</span>
            {session.id === currentSessionId ? (
              <em>This device</em>
            ) : (
              <form action={revokeAction}>
                <input type="hidden" name="sessionId" value={session.id} />
                <button type="submit">Sign out</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
`,

  // 가입 첫 안내: 단계를 넘기고 마지막에 대시보드로 보낸다
  onboarding: ({ name }) => `'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ProfileStep, TeamStep, InviteStep } from '@/components/onboarding'
import { completeOnboarding } from '@/lib/onboarding'

const STEPS = ['profile', 'team', 'invite'] as const

export default function ${name}Onboarding() {
  const router = useRouter()
  const [stepIndex, setStepIndex] = useState(0)
  const [teamName, setTeamName] = useState('')
  const step = STEPS[stepIndex]
  const isLastStep = stepIndex === STEPS.length - 1

  async function handleNext() {
    if (!isLastStep) {
      setStepIndex(stepIndex + 1)
      return
    }
    await completeOnboarding({ teamName })
    router.push('/dashboard')
  }

  return (
    <div className="onboarding">
      {step === 'profile' && <ProfileStep />}
      {step === 'team' && <TeamStep teamName={teamName} onChange={setTeamName} />}
      {step === 'invite' && <InviteStep teamName={teamName} />}
      <footer>
        <button onClick={() => setStepIndex(stepIndex - 1)} disabled={stepIndex === 0}>
          Back
        </button>
        <button onClick={handleNext}>{isLastStep ? 'Finish' : 'Next'}</button>
      </footer>
    </div>
  )
}
`,

  // 알림 설정: 스위치를 누르면 서버 액션으로 저장하고, 저장하는 동안 표시한다
  notificationSettings: ({ name }) => `'use client'

import { useOptimistic, useTransition } from 'react'
import { updateNotificationPref } from '@/app/actions/notifications'
import type { NotificationPrefs } from '@/lib/notifications'
import { Toggle } from '@/components/Toggle'

const CHANNELS = ['email', 'push', 'slack'] as const

export default function ${name}NotificationSettings({ prefs }: { prefs: NotificationPrefs }) {
  const [isPending, startTransition] = useTransition()
  const [optimisticPrefs, setOptimisticPref] = useOptimistic(
    prefs,
    (current, change: { channel: string; isOn: boolean }) => ({
      ...current,
      [change.channel]: change.isOn,
    }),
  )

  function handleChange(channel: (typeof CHANNELS)[number], isOn: boolean) {
    startTransition(async () => {
      setOptimisticPref({ channel, isOn })
      await updateNotificationPref(channel, isOn)
    })
  }

  return (
    <ul className="notification-settings">
      {CHANNELS.map((channel) => (
        <li key={channel}>
          <span>{channel}</span>
          <Toggle
            checked={optimisticPrefs[channel]}
            onChange={(isOn) => handleChange(channel, isOn)}
            disabled={isPending}
          />
        </li>
      ))}
    </ul>
  )
}
`,

  // 피드 목록: 첫 페이지는 서버에서, 다음 페이지는 버튼으로 이어 받는다
  feedList: ({ name, section }) => `import { Suspense } from 'react'
import { getFeedPage } from '@/lib/feed'
import { FeedItem } from '@/components/FeedItem'
import { LoadMoreButton } from '@/components/LoadMoreButton'
import { Spinner } from '@/components/Spinner'

export const revalidate = 300

async function FirstPage() {
  const { items, nextCursor } = await getFeedPage({ source: '${section}' })

  return (
    <>
      <ol className="feed">
        {items.map((item) => (
          <FeedItem key={item.id} item={item} />
        ))}
      </ol>
      {nextCursor && <LoadMoreButton source="${section}" cursor={nextCursor} />}
    </>
  )
}

export default function ${name}Feed() {
  return (
    <section className="feed-page">
      <h2>${name}</h2>
      <Suspense fallback={<Spinner />}>
        <FirstPage />
      </Suspense>
    </section>
  )
}
`,

  // 검색 필터: 조건을 주소(?q=&tag=)에 넣어, 새로고침하거나 링크를 보내도 같은 결과가 나온다
  searchFilter: ({ name }) => `'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

export function use${name}Filter() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const query = searchParams.get('q') ?? ''
  const tags = searchParams.getAll('tag')

  const updateParams = useCallback(
    (update: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams)
      update(params)
      router.replace(pathname + '?' + params.toString(), { scroll: false })
    },
    [pathname, router, searchParams],
  )

  const setQuery = (nextQuery: string) =>
    updateParams((params) => params.set('q', nextQuery))

  const toggleTag = (tag: string) =>
    updateParams((params) => {
      const nextTags = tags.includes(tag)
        ? tags.filter((item) => item !== tag)
        : [...tags, tag]
      params.delete('tag')
      nextTags.forEach((item) => params.append('tag', item))
    })

  return { query, tags, setQuery, toggleTag }
}
`,

  // 지표 대시보드: 서버에서 지표를 받아 카드로 보여 주고, 30초마다 새로 만든다
  metricsDashboard: ({ name, section }) => `import { Suspense } from 'react'
import { fetchMetrics, type Metric } from '@/lib/metrics'
import { MetricCard } from '@/components/MetricCard'
import { Spinner } from '@/components/Spinner'

export const revalidate = 30

async function MetricGrid() {
  const metrics: Metric[] = await fetchMetrics('${section}')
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

export default function ${name}Dashboard() {
  return (
    <section className="dashboard">
      <header className="dashboard__header">
        <h2>${name} overview</h2>
      </header>
      <Suspense fallback={<Spinner />}>
        <MetricGrid />
      </Suspense>
    </section>
  )
}
`,
}
