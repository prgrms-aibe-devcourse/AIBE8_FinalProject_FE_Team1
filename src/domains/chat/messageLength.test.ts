import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countMessageLength, isTooLong } from './messageLength.ts'

test('이모지는 한 글자로 세고 앞뒤 공백은 세지 않는다', () => {
  // when
  const length = countMessageLength(' 안녕\n😀 ')

  // then
  assert.equal(length, 4)
})

test('300자까지 보낼 수 있고 301자는 너무 길다', () => {
  // when & then
  assert.equal(isTooLong('😀'.repeat(300)), false)
  assert.equal(isTooLong('가'.repeat(301)), true)
})
