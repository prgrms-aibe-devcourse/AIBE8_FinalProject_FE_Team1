import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  canSend,
  changeDraft,
  getDraft,
  restoreUnsent,
} from './friendDrafts.ts'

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

test('보내기에 실패하면 그 친구에게 쓴 글과 이유가 남는다', () => {
  // given
  const sending = changeDraft({}, 1, { content: '안녕', isSending: true })

  // when
  const failed = changeDraft(sending, 1, {
    isSending: false,
    errorMessage: '친구가 아닙니다.',
  })

  // then
  assert.deepEqual(getDraft(failed, 1), {
    content: '안녕',
    isSending: false,
    errorMessage: '친구가 아닙니다.',
  })
  assert.equal(getDraft(failed, 2).errorMessage, undefined)
})

test('빈 메시지와 보내는 중인 메시지는 보낼 수 없다', () => {
  // given
  const draft = getDraft({}, 1)

  // when, then
  assert.equal(canSend({ ...draft, content: '안녕' }), true)
  assert.equal(canSend({ ...draft, content: '  ' }), false)
  assert.equal(canSend({ ...draft, content: '안녕', isSending: true }), false)
})

test('보내지 못하면 보내려던 글을 그사이 쓴 글 앞에 되돌린다', () => {
  assert.equal(restoreUnsent('첫째 글', '둘째 글'), '첫째 글 둘째 글')
  assert.equal(restoreUnsent('첫째 글', ''), '첫째 글')
})
