// 친구 한 명에게 쓰고 있는 메시지
export type FriendDraft = {
  content: string
}

// 친구의 회원 번호로 찾는다. 아직 쓴 글이 없는 친구는 들어 있지 않다
export type FriendDrafts = Record<number, FriendDraft>

const EMPTY_DRAFT: FriendDraft = { content: '' }

export function getDraft(
  drafts: FriendDrafts,
  friendId: number | undefined,
): FriendDraft {
  return (friendId !== undefined && drafts[friendId]) || EMPTY_DRAFT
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
