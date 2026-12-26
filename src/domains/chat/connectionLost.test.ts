import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isConnectionLost } from './connectionLost.ts'

test('연결이 끊긴 뒤 다시 연결하기에 3번 연속 실패해야 연결 끊김으로 본다', () => {
  // given: 처음 끊긴 것도 실패로 센다
  const failedCountAfterSecondRetry = 1 + 2
  const failedCountAfterThirdRetry = 1 + 3
  // when, then
  assert.equal(isConnectionLost(failedCountAfterSecondRetry), false)
  assert.equal(isConnectionLost(failedCountAfterThirdRetry), true)
})
