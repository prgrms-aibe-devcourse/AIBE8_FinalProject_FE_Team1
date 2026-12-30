import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { keepSocketConnected } from './keepSocketConnected.ts'

// 진짜 서버 대신 연결됨과 끊김을 테스트에서 직접 일으키는 연결
class FakeSocket {
  onopen: (() => void) | null = null
  onclose: (() => void) | null = null
  isClosed = false

  close() {
    this.isClosed = true
    this.onclose?.()
  }
}

// 기다리던 Promise의 then까지 실행되게 한다
async function flush() {
  for (let i = 0; i < 5; i += 1) {
    await Promise.resolve()
  }
}

function start(
  context: TestContext,
  {
    beforeOpen = async () => undefined,
    onConnected = async () => undefined,
  }: {
    beforeOpen?: () => Promise<void>
    onConnected?: () => Promise<void>
  } = {},
) {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  const sockets: FakeSocket[] = []
  const connection = keepSocketConnected({
    openSocket: async () => {
      await beforeOpen()
      const socket = new FakeSocket()
      sockets.push(socket)
      return socket as unknown as WebSocket
    },
    onConnected,
    onMessage: () => undefined,
  })
  const wait = async (ms: number) => {
    context.mock.timers.tick(ms)
    await flush()
  }
  return { connection, sockets, wait }
}

test('끊기면 1초 뒤에 새 연결을 만들고 놓친 메시지를 채운다', async (context) => {
  // given
  let filledCount = 0
  const { sockets, wait } = start(context, {
    onConnected: async () => {
      filledCount += 1
    },
  })
  await flush()
  sockets[0].onopen?.()

  // when
  sockets[0].close()
  await wait(1000)
  sockets[1].onopen?.()

  // then
  assert.equal(sockets.length, 2)
  assert.equal(filledCount, 2)
})

test('토큰을 받지 못해 연결을 만들지 못해도 다시 시도한다', async (context) => {
  // given
  let tryCount = 0
  const { sockets, wait } = start(context, {
    beforeOpen: async () => {
      tryCount += 1
      if (tryCount === 1) {
        throw new Error('토큰 재발급 실패')
      }
    },
  })
  await flush()

  // when
  await wait(1000)

  // then
  assert.equal(sockets.length, 1)
})

test('멈추면 연결을 닫고 다시 연결하지 않는다', async (context) => {
  // given
  const { connection, sockets, wait } = start(context)
  await flush()

  // when
  connection.disconnect()
  await wait(60_000)

  // then
  assert.equal(sockets.length, 1)
  assert.equal(sockets[0].isClosed, true)
})

test('연결을 만드는 사이에 멈추면 만들어진 연결을 닫는다', async (context) => {
  // given
  let finishToken: () => void = () => undefined
  const { connection, sockets } = start(context, {
    beforeOpen: () =>
      new Promise((resolve) => {
        finishToken = resolve
      }),
  })

  // when
  connection.disconnect()
  finishToken()
  await flush()

  // then
  assert.equal(sockets[0].isClosed, true)
})

test('다음 차례를 기다리는 중에 바로 다시 연결해도 연결은 하나만 생긴다', async (context) => {
  // given
  const { connection, sockets, wait } = start(context)
  await flush()
  sockets[0].close()

  // when
  connection.reconnect()
  connection.reconnect()
  await wait(60_000)

  // then
  assert.equal(sockets.length, 2)
})
