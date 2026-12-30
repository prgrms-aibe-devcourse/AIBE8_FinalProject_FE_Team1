import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isValidPassword } from './passwordRule.ts'

test('8~64자이고 영문·숫자·특수기호가 모두 있어야 쓸 수 있다', () => {
  assert.equal(isValidPassword('abcd123!'), true)
  assert.equal(isValidPassword('abc123!'), false)
  assert.equal(isValidPassword('a1!'.padEnd(64, 'a')), true)
  assert.equal(isValidPassword('a1!'.padEnd(65, 'a')), false)
  assert.equal(isValidPassword('12345678!'), false)
  assert.equal(isValidPassword('abcdefgh!'), false)
  assert.equal(isValidPassword('abcd1234'), false)
})

test('빈칸은 특수기호로 세지 않는다', () => {
  assert.equal(isValidPassword('abcd 1234'), false)
})
