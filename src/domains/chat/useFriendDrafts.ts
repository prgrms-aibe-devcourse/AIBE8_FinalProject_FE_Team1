import { useState } from 'react'
import { toErrorMessage } from '../../api/client'
import {
  canSend,
  changeDraft,
  getDraft,
  restoreUnsent,
  type FriendDraft,
  type FriendDrafts,
} from './friendDrafts'
import { toSuspendedUntil } from './useChatSanction'

// 친구마다 따로 보관하는 쓰던 글 (#297). Claude Code 탭(ClaudeCodeChat)이 쓴다.
// friendId는 지금 고른 친구다. 고르지 않았으면 undefined다
// onSend는 메시지를 서버에 보내는 함수다. 실패하면 에러를 던져야 한다
// - draft: 고른 친구에게 쓰던 글과 보내는 상태
// - changeContent: 고른 친구에게 쓰는 글을 바꾼다
// - send: 고른 친구에게 쓴 글을 보낸다. 입력창은 바로 비우고, 실패하면 글을 되돌리고 이유를 draft에 넣는다
export function useFriendDrafts(
  friendId: number | undefined,
  onSend: (friendId: number, content: string) => Promise<void>,
) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [drafts, setDrafts] = useState<FriendDrafts>({})

  const draft = getDraft(drafts, friendId)

  // 응답을 기다리는 사이에 다른 친구로 바뀌어도 id로 받은 친구의 값만 바꾼다
  const change = (id: number, changes: Partial<FriendDraft>) =>
    setDrafts((current) => changeDraft(current, id, changes))

  const changeContent = (content: string) => {
    if (friendId !== undefined) {
      change(friendId, { content })
    }
  }

  const send = async () => {
    if (friendId === undefined || !canSend(draft)) {
      return
    }
    const content = draft.content.trim()
    // 보내는 동안에도 이어서 쓸 수 있게 먼저 비운다 (#346)
    change(friendId, { content: '', isSending: true, errorMessage: undefined })
    try {
      await onSend(friendId, content)
      change(friendId, { isSending: false })
    } catch (error) {
      setDrafts((current) =>
        changeDraft(current, friendId, {
          content: restoreUnsent(content, getDraft(current, friendId).content),
          isSending: false,
          // 금지 때문이면 입력창 위에 따로 안내가 보인다
          errorMessage:
            toSuspendedUntil(error) === undefined
              ? toErrorMessage(error)
              : undefined,
        }),
      )
    }
  }

  return { draft, changeContent, send }
}
