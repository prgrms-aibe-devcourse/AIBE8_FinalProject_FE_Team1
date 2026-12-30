import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isDoubleClick } from './doubleClick.ts'

test('이어서 누르면 짝수 번째마다 더블 클릭이다', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(isDoubleClick), [
    false,
    true,
    false,
    true,
    false,
    true,
  ])
})

test('키보드로 누른 것(0)과 음수는 더블 클릭이 아니다', () => {
  assert.equal(isDoubleClick(0), false)
  assert.equal(isDoubleClick(-2), false)
})
