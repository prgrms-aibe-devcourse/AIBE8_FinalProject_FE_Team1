import { useState } from 'react'
import { changeDraft, getDraft, type FriendDrafts } from './friendDrafts'

// 친구마다 따로 보관하는 쓰던 글 (#297). Claude Code 탭(ClaudeCodeChat)이 쓴다.
// friendId는 지금 고른 친구다. 고르지 않았으면 undefined다
// - draft: 고른 친구에게 쓰던 글
// - changeContent: 고른 친구에게 쓰는 글을 바꾼다
export function useFriendDrafts(friendId: number | undefined) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [drafts, setDrafts] = useState<FriendDrafts>({})

  const changeContent = (content: string) => {
    if (friendId !== undefined) {
      setDrafts((current) => changeDraft(current, friendId, { content }))
    }
  }

  return { draft: getDraft(drafts, friendId), changeContent }
}
