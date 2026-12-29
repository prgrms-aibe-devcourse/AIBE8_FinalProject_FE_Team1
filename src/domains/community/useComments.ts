import { useCallback, useState } from 'react'
import {
  createComment,
  deleteComment,
  deleteCommentByAdmin,
  getComments,
  updateComment,
  type Comment,
} from '../../api/community'
import { useCursorList } from './useCursorList'

// 글 하나의 댓글을 받고, 쓰고, 고치고, 지운다. 오래된 댓글부터 보인다.
// 새로고침(reloadCount 증가)하거나 로그인한 회원(memberId)이 바뀌면 다시 받는다
export function useComments(
  postId: number,
  reloadCount: number,
  memberId: number | undefined,
) {
  const reloadKey = `${reloadCount}/${memberId}`
  // [React] useCallback: 같은 글이면 같은 함수를 계속 쓴다. 매번 새 함수를 주면 댓글을 끝없이 다시 받는다
  const loadPage = useCallback(
    (cursor?: string) => getComments(postId, cursor),
    [postId],
  )
  const { items, changeItems, ...list } = useCursorList(loadPage, reloadKey)
  // 방금 내가 쓴 댓글. 새 댓글은 마지막 페이지에 있어서, 뒤 페이지를 아직 안 받았어도 보이게 따로 들고 있다.
  // 댓글을 다시 받으면(reloadKey가 바뀌면) 버린다
  const [created, setCreated] = useState<{
    reloadKey: string
    comments: Comment[]
  }>({ reloadKey, comments: [] })
  const createdComments =
    created.reloadKey === reloadKey ? created.comments : []

  // 받은 댓글과 방금 쓴 댓글을 함께 고친다
  const changeComments = (change: (comments: Comment[]) => Comment[]) => {
    changeItems(change)
    setCreated((current) => ({
      ...current,
      comments: change(current.comments),
    }))
  }

  // 아래 세 함수는 실패하면 에러를 던진다. 부른 화면이 안내 문장을 보여 준다
  const addComment = async (content: string) => {
    const comment = await createComment(postId, content)
    setCreated((current) => ({
      reloadKey,
      comments:
        current.reloadKey === reloadKey
          ? [...current.comments, comment]
          : [comment],
    }))
  }

  const editComment = async (commentId: number, content: string) => {
    const edited = await updateComment(commentId, content)
    changeComments((comments) =>
      comments.map((comment) =>
        comment.commentId === commentId ? edited : comment,
      ),
    )
  }

  // 관리자는 다른 회원의 댓글도 지운다
  const removeComment = async ({ commentId, isMine }: Comment) => {
    await (isMine ? deleteComment(commentId) : deleteCommentByAdmin(commentId))
    changeComments((comments) =>
      comments.filter((comment) => comment.commentId !== commentId),
    )
  }

  return {
    ...list,
    comments: items && mergeComments(items, createdComments),
    addComment,
    editComment,
    removeComment,
  }
}

// 받은 댓글 뒤에 방금 쓴 댓글을 붙인다. Load more로 같은 댓글을 받았으면 한 번만 보인다
function mergeComments(received: Comment[], created: Comment[]): Comment[] {
  const receivedIds = new Set(received.map((comment) => comment.commentId))
  return [
    ...received,
    ...created.filter((comment) => !receivedIds.has(comment.commentId)),
  ]
}
