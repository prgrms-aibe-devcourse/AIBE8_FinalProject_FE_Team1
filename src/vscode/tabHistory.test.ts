import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  EMPTY_TAB_HISTORY,
  findHistoryIndex,
  visitTab,
  type TabHistory,
} from './tabHistory.ts'

function visitAll(...tabIds: string[]): TabHistory {
  return tabIds.reduce(visitTab, EMPTY_TAB_HISTORY)
}

test('뒤로 가면 바로 앞에 본 탭, 앞으로 가면 다시 돌아온다', () => {
  const history = visitAll('a', 'b', 'c')
  const open = ['a', 'b', 'c']
  assert.equal(findHistoryIndex(history, open, 'c', -1), 1)
  assert.equal(findHistoryIndex(history, open, 'c', 1), undefined)
  assert.equal(findHistoryIndex({ ...history, index: 1 }, open, 'b', 1), 2)
})

test('닫힌 탭은 건너뛴다', () => {
  const history = visitAll('a', 'b', 'c')
  assert.equal(findHistoryIndex(history, ['a', 'c'], 'c', -1), 0)
  assert.equal(findHistoryIndex(history, ['c'], 'c', -1), undefined)
})

test('뒤로 간 다음 새 탭을 보면 앞으로 갈 기록은 사라진다', () => {
  const history = visitTab({ ...visitAll('a', 'b', 'c'), index: 0 }, 'd')
  assert.deepEqual(history, { tabIds: ['a', 'd'], index: 1 })
})

test('같은 탭을 다시 보면 기록하지 않는다', () => {
  const history = visitAll('a', 'b')
  assert.equal(visitTab(history, 'b'), history)
})
