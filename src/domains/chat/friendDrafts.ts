import { isTooLong } from './messageLength.ts'

// 친구 한 명에게 쓰고 있는 메시지
export type FriendDraft = {
  content: string
  // 서버의 응답을 기다리는 동안 true
  isSending: boolean
  // 보내지 못한 이유. 실패하지 않았으면 undefined
  errorMessage: string | undefined
}

// 친구의 회원 번호로 찾는다. 아직 쓴 글이 없는 친구는 들어 있지 않다
export type FriendDrafts = Record<number, FriendDraft>

const EMPTY_DRAFT: FriendDraft = {
  content: '',
  isSending: false,
  errorMessage: undefined,
}

export function getDraft(
  drafts: FriendDrafts,
  friendId: number | undefined,
): FriendDraft {
  return (friendId !== undefined && drafts[friendId]) || EMPTY_DRAFT
}

// 빈 메시지는 보내지 않고, 보내는 중에는 같은 메시지를 다시 보내지 않는다
export function canSend(draft: FriendDraft): boolean {
  return (
    draft.content.trim() !== '' && !isTooLong(draft.content) && !draft.isSending
  )
}

// 보내지 못한 글(sent)을 입력창에 되돌린다. 보내는 동안 쓴 글(typed)이 있으면 그 앞에 붙인다. CodexChat도 쓴다 (#346)
export function restoreUnsent(sent: string, typed: string): string {
  return typed === '' ? sent : `${sent} ${typed}`
}

// 한 친구의 값 가운데 changes에 적은 것만 바꾼다. 다른 친구에게 쓰던 글은 그대로 둔다
export function changeDraft(
  drafts: FriendDrafts,
  friendId: number,
  changes: Partial<FriendDraft>,
): FriendDrafts {
  return {
    ...drafts,
    [friendId]: { ...getDraft(drafts, friendId), ...changes },
  }
}
