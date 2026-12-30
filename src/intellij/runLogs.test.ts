import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FolderStructureTheme } from '../vscode/workspaceLayout.ts'
import { createRunLog } from './runLogs.ts'

const THEMES: FolderStructureTheme[] = [
  'react',
  'nextjs',
  'vue',
  'vanilla',
  'spring',
  'django',
]
const START = { startedAt: new Date(2026, 11, 28, 9, 5, 7, 40), pid: 48213 }

const toTexts = (theme: FolderStructureTheme) =>
  createRunLog(theme, START).map(({ line }) =>
    line.map(({ text }) => text).join(''),
  )

test('모든 테마의 로그는 순서대로 나오고 2~3초 안에 끝난다', () => {
  for (const theme of THEMES) {
    const delays = createRunLog(theme, START).map(({ delayMs }) => delayMs)
    assert.deepEqual(
      delays,
      delays.toSorted((a, b) => a - b),
      theme,
    )
    const last = delays[delays.length - 1]
    assert.ok(last >= 2000 && last <= 3000, `${theme}: ${last}ms`)
  }
})

test('Spring 로그는 누른 시각부터 시작해 Tomcat, Hikari, Flyway, JPA, 시작 완료 순서로 나온다', () => {
  const texts = toTexts('spring')
  const positions = [
    'Tomcat initialized',
    'HikariPool-1 - Starting',
    'FlywayExecutor',
    'HHH000204',
    'Tomcat started on port 8080',
    'Started DashboardApplication in',
  ].map((message) => texts.findIndex((text) => text.includes(message)))

  assert.ok(!positions.includes(-1))
  assert.deepEqual(
    positions,
    positions.toSorted((a, b) => a - b),
  )
  assert.match(
    texts.find((text) => text.includes('Starting DashboardApplication')) ?? '',
    /^2026-12-28T09:05:07\.600(Z|[+-]\d\d:\d\d) {2}INFO 48213 --- .*with PID 48213/,
  )
})

test('Spring 로그의 클래스 이름은 40칸을 넘지 않아 메시지 시작 위치가 같다', () => {
  const columns = toTexts('spring')
    .filter((text) => text.includes(' INFO '))
    .map((text) => text.indexOf(' : '))
  assert.equal(new Set(columns).size, 1)
})
