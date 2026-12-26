import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ChatMessage } from '../../api/chat'
import { addChatMessage, applyLatestMessages } from './chatMessageList.ts'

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

test('다시 받은 최신 메시지로 끊긴 동안의 빈 곳을 채운다', () => {
  // given: 2번까지 보다가 끊겼고, 다시 연결되자마자 5번이 먼저 왔다
  const current = messagesOf(1, 2, 5)
  // when
  const result = applyLatestMessages(current, messagesOf(1, 2, 3, 4))
  // then
  assert.deepEqual(idsOf(result), [1, 2, 3, 4, 5])
})

test('최신 메시지와 이어지지 않는 옛 메시지는 버린다', () => {
  // given: 끊긴 동안 많이 쌓여서 3~9번은 받을 수 없다
  const current = messagesOf(1, 2)
  // when
  const result = applyLatestMessages(current, messagesOf(10, 11))
  // then
  assert.deepEqual(idsOf(result), [10, 11])
})
