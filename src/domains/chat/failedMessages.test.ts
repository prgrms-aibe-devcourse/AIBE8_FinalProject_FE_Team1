import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ChatMessage } from '../../api/chat'
import { toUndelivered, type FailedMessage } from './failedMessages.ts'

const MY_NICKNAME = '배고픈 자바'

// 10번 메시지까지 보고 있을 때 보내다가 실패한 메시지
const failed: FailedMessage = {
  key: 'a',
  content: '안녕하세요',
  reason: '전송 실패',
  lastMessageId: 10,
}

function messageOf(id: number, nickname: string): ChatMessage {
  return {
    id,
    nickname,
    content: '안녕하세요',
    hidden: false,
    mine: false,
    createdAt: '2026-12-27T09:00:00',
  }
}

test('응답만 끊기고 서버에는 저장된 메시지는 실패로 보지 않는다', () => {
  // given: 실패한 뒤에 같은 메시지가 11번으로 목록에 들어왔다
  const messages = [messageOf(11, MY_NICKNAME)]
  // when
  const result = toUndelivered([failed], messages, MY_NICKNAME)
  // then
  assert.deepEqual(result, [])
})

test('전에 보낸 같은 글이나 다른 사람의 같은 글로는 실패 표시를 지우지 않는다', () => {
  // given: 9번은 실패하기 전에 내가 보낸 글이고 11번은 다른 사람의 글이다
  const messages = [messageOf(9, MY_NICKNAME), messageOf(11, '졸린 자바')]
  // when
  const result = toUndelivered([failed], messages, MY_NICKNAME)
  // then
  assert.deepEqual(result, [failed])
})
