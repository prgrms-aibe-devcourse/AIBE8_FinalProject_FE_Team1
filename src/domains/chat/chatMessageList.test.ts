import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ChatMessage } from '../../api/chat'
import { addChatMessage } from './chatMessageList.ts'

function messagesOf(...ids: number[]): ChatMessage[] {
  return ids.map((id) => ({
    id,
    nickname: '졸린 자바',
    content: '안녕하세요',
    createdAt: '2026-12-26T09:00:00',
  }))
}

function idsOf(messages: ChatMessage[]): number[] {
  return messages.map((message) => message.id)
}

test('같은 메시지가 두 번 와도 한 번만 넣는다', () => {
  // given
  const current = messagesOf(1, 2)
  // when
  const result = addChatMessage(current, messagesOf(2)[0])
  // then
  assert.deepEqual(idsOf(result), [1, 2])
})

test('늦게 도착한 앞 메시지는 제자리에 넣는다', () => {
  // given
  const current = messagesOf(1, 3)
  // when
  const result = addChatMessage(current, messagesOf(2)[0])
  // then
  assert.deepEqual(idsOf(result), [1, 2, 3])
})
