import { toDisguiseRole, type DisguiseRole } from '../disguiseRoles'
import { toBaseName, toPascalCase } from '../types'

// HTML·CSS·JS(프레임워크 없는 웹) 테마의 위장 코드. 역할마다 DOM을 직접 다루는 다른 모듈처럼 보인다
// name: 함수 이름에 붙일 부분 ('ai' → 'Ai'), section: API에 넘기는 원래 이름 ('ai')
type CodeNames = { name: string; section: string }

export function toVanillaDisguiseCode(filePath: string): string {
  const section = toBaseName(filePath)
  const names = { name: toPascalCase(section), section }
  return VANILLA_CODE_BY_ROLE[toDisguiseRole(filePath)](names)
}

const VANILLA_CODE_BY_ROLE: Record<DisguiseRole, (names: CodeNames) => string> =
  {
    // AI 어시스턴트: 답을 스트림으로 읽어 화면에 이어 붙인다
    assistant: ({
      name,
    }) => `import { openCompletionStream } from '../api/assistant.js'

export function mount${name}Assistant(root) {
  const form = root.querySelector('.assistant__form')
  const output = root.querySelector('.assistant__answer')
  let controller

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const prompt = new FormData(form).get('prompt').trim()
    if (!prompt) {
      return
    }
    controller?.abort()
    controller = new AbortController()
    output.textContent = ''

    const reader = (await openCompletionStream(prompt, controller.signal)).getReader()
    const decoder = new TextDecoder()
    while (true) {
      const { done, value } = await reader.read()
      if (done) {
        break
      }
      output.textContent += decoder.decode(value, { stream: true })
    }
  })

  root.querySelector('.assistant__stop').addEventListener('click', () => controller?.abort())
}
`,

    // 파트너 목록 표: 열 제목을 누르면 정렬해서 표를 다시 그린다
    partnerTable: ({
      name,
      section,
    }) => `import { getPartners } from '../api/partners.js'

const COLUMNS = ['name', 'region', 'contractEndsAt', 'monthlyVolume']

function createRow(partner) {
  const row = document.createElement('tr')
  for (const column of COLUMNS) {
    const cell = document.createElement('td')
    cell.textContent = partner[column]
    row.append(cell)
  }
  return row
}

export async function mount${name}PartnerTable(table) {
  const partners = await getPartners('${section}')
  const body = table.querySelector('tbody')
  let sortKey = 'name'
  let isAscending = true

  function render() {
    const sorted = [...partners].sort((a, b) =>
      String(a[sortKey]).localeCompare(String(b[sortKey]), undefined, { numeric: true }),
    )
    if (!isAscending) {
      sorted.reverse()
    }
    body.replaceChildren(...sorted.map(createRow))
  }

  table.querySelectorAll('th[data-key]').forEach((header) => {
    header.addEventListener('click', () => {
      isAscending = header.dataset.key === sortKey ? !isAscending : true
      sortKey = header.dataset.key
      render()
    })
  })

  render()
}
`,

    // API 키 발급 폼: 이름을 검사한 뒤 키를 만들고, 만든 키를 보여 준다
    apiKeyForm: ({ name }) => `import { createApiKey } from '../api/apiKeys.js'

const KEY_NAME_PATTERN = /^[a-z0-9-]{3,32}$/

export function mount${name}ApiKeyForm(form) {
  const error = form.querySelector('.form__error')
  const result = form.querySelector('.api-key-form__result')

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const data = new FormData(form)
    const keyName = data.get('name').trim()

    if (!KEY_NAME_PATTERN.test(keyName)) {
      error.textContent = 'Use 3-32 lowercase letters, numbers or dashes.'
      error.hidden = false
      return
    }
    error.hidden = true

    const { secret } = await createApiKey({ name: keyName, scopes: data.getAll('scope') })
    result.querySelector('code').textContent = secret
    result.hidden = false
  })

  form.querySelector('.api-key-form__copy').addEventListener('click', () => {
    navigator.clipboard.writeText(result.querySelector('code').textContent)
  })
}
`,

    // 보안 설정: 로그인한 기기 목록을 그리고, 버튼으로 로그아웃시킨다
    securitySettings: ({
      name,
    }) => `import { getSessions, revokeSession } from '../api/security.js'

function createSessionItem(session, isCurrent) {
  const item = document.createElement('li')
  item.dataset.sessionId = session.id
  item.innerHTML = '<strong></strong><span></span>'
  item.querySelector('strong').textContent = session.device
  item.querySelector('span').textContent = session.ipAddress

  if (isCurrent) {
    item.append(Object.assign(document.createElement('em'), { textContent: 'This device' }))
  } else {
    const button = document.createElement('button')
    button.textContent = 'Sign out'
    button.className = 'security__revoke'
    item.append(button)
  }
  return item
}

export async function mount${name}Settings(list) {
  async function render() {
    const { sessions, currentSessionId } = await getSessions()
    list.replaceChildren(
      ...sessions.map((session) => createSessionItem(session, session.id === currentSessionId)),
    )
  }

  list.addEventListener('click', async (event) => {
    const button = event.target.closest('.security__revoke')
    if (!button) {
      return
    }
    button.disabled = true
    await revokeSession(button.closest('li').dataset.sessionId)
    await render()
  })

  await render()
}
`,

    // 가입 첫 안내: 단계(section)를 하나씩 보여 주고 마지막에 저장한다
    onboarding: ({
      name,
    }) => `import { completeOnboarding } from '../api/onboarding.js'

export function mount${name}Onboarding(root) {
  const steps = [...root.querySelectorAll('.onboarding__step')]
  const backButton = root.querySelector('.onboarding__back')
  const nextButton = root.querySelector('.onboarding__next')
  let stepIndex = 0

  function render() {
    steps.forEach((step, index) => {
      step.hidden = index !== stepIndex
    })
    backButton.disabled = stepIndex === 0
    nextButton.textContent = stepIndex === steps.length - 1 ? 'Finish' : 'Next'
  }

  backButton.addEventListener('click', () => {
    stepIndex = Math.max(stepIndex - 1, 0)
    render()
  })

  nextButton.addEventListener('click', async () => {
    if (stepIndex < steps.length - 1) {
      stepIndex += 1
      render()
      return
    }
    const teamName = root.querySelector('input[name="teamName"]').value
    await completeOnboarding({ teamName })
    window.location.assign('/dashboard')
  })

  render()
}
`,

    // 알림 설정: 스위치를 바꾸면 그 채널만 서버에 저장한다
    notificationSettings: ({
      name,
    }) => `import { getNotificationPrefs, updateNotificationPref } from '../api/notifications.js'

export async function mount${name}NotificationSettings(root) {
  const prefs = await getNotificationPrefs()
  const status = root.querySelector('.notification-settings__saving')

  root.querySelectorAll('input[type="checkbox"][data-channel]').forEach((toggle) => {
    toggle.checked = prefs[toggle.dataset.channel]

    toggle.addEventListener('change', async () => {
      status.hidden = false
      toggle.disabled = true
      try {
        await updateNotificationPref(toggle.dataset.channel, toggle.checked)
      } catch {
        toggle.checked = !toggle.checked
      } finally {
        toggle.disabled = false
        status.hidden = true
      }
    })
  })
}
`,

    // 피드 목록: 목록 끝이 보이면 다음 페이지를 붙인다
    feedList: ({
      name,
      section,
    }) => `import { getFeedPage } from '../api/feed.js'

function createFeedItem(item) {
  const element = document.createElement('li')
  const link = document.createElement('a')
  link.href = item.url
  link.textContent = item.title
  element.append(link)
  return element
}

export function mount${name}Feed(list, sentinel) {
  let cursor
  let isLoading = false

  async function loadMore() {
    if (isLoading) {
      return
    }
    isLoading = true
    const page = await getFeedPage({ source: '${section}', cursor })
    list.append(...page.items.map(createFeedItem))
    cursor = page.nextCursor
    isLoading = false
    if (!cursor) {
      observer.disconnect()
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      loadMore()
    }
  })
  observer.observe(sentinel)
}
`,

    // 검색 필터: 조건을 주소(?q=&tag=)에 넣고, 바뀔 때마다 결과를 다시 받는다
    searchFilter: ({
      name,
    }) => `import { searchDocuments } from '../api/search.js'

const DEBOUNCE_MS = 250

export function mount${name}Filter(form, onResults) {
  let timer

  function readFilter() {
    const data = new FormData(form)
    return { query: data.get('q').trim(), tags: data.getAll('tag'), sort: data.get('sort') }
  }

  async function search() {
    const filter = readFilter()
    const params = new URLSearchParams({ q: filter.query, sort: filter.sort })
    filter.tags.forEach((tag) => params.append('tag', tag))
    history.replaceState(null, '', '?' + params.toString())
    onResults(await searchDocuments(filter))
  }

  form.addEventListener('input', () => {
    clearTimeout(timer)
    timer = setTimeout(search, DEBOUNCE_MS)
  })

  search()
}
`,

    // 지표 대시보드: 지표를 받아 카드로 그리고 30초마다 다시 그린다
    metricsDashboard: ({
      name,
      section,
    }) => `import { fetchMetrics } from '../api/metrics.js'

const REFRESH_INTERVAL_MS = 30_000

function createMetricCard(metric, total) {
  const card = document.createElement('article')
  card.className = 'metric-card'
  card.innerHTML = '<h3></h3><strong></strong><small></small>'
  card.querySelector('h3').textContent = metric.label
  card.querySelector('strong').textContent = metric.value.toLocaleString()
  card.querySelector('small').textContent = ((metric.value / total) * 100).toFixed(1) + '%'
  return card
}

export async function render${name}Dashboard(root) {
  const metrics = await fetchMetrics('${section}')
  const total = metrics.reduce((sum, metric) => sum + metric.value, 0)
  const sortedMetrics = [...metrics].sort((a, b) => b.value - a.value)

  root.replaceChildren(
    ...sortedMetrics.map((metric) => createMetricCard(metric, total)),
  )
}

export function start${name}Dashboard(root) {
  render${name}Dashboard(root)
  return setInterval(() => render${name}Dashboard(root), REFRESH_INTERVAL_MS)
}
`,
  }
