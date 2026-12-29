import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changeDraft, getDraft } from './friendDrafts.ts'

test('한 친구에게 쓴 글은 다른 친구의 입력창에 보이지 않는다', () => {
  // given
  const drafts = changeDraft({}, 1, { content: '친구 1에게' })

  // when
  const result = changeDraft(drafts, 2, { content: '친구 2에게' })

  // then
  assert.equal(getDraft(result, 1).content, '친구 1에게')
  assert.equal(getDraft(result, 2).content, '친구 2에게')
  assert.equal(getDraft(result, 3).content, '')
  assert.equal(getDraft(result, undefined).content, '')
})
