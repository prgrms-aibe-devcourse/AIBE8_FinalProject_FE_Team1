import { useEffect, useState } from 'react'
import { toErrorMessage } from '../../api/client'
import { getPost, type Post } from '../../api/community'

type PostState = {
  // 글 내용. 받기 전이거나 받지 못했으면 undefined
  post: Post | undefined
  errorMessage: string | undefined
  // 글을 받은 시각. '12m ago'를 계산하는 기준이다
  receivedAt: Date | undefined
}

// 글 하나를 받는다. 다른 글을 열거나 새로고침(reloadCount 증가)하면 다시 받는다.
// 내 글인지(isMine)가 달라지므로 로그인한 회원(memberId)이 바뀌어도 다시 받는다
export function usePost(
  postId: number,
  reloadCount: number,
  memberId: number | undefined,
) {
  const [state, setState] = useState<PostState>({
    post: undefined,
    errorMessage: undefined,
    receivedAt: undefined,
  })

  // [React] useEffect + [postId, reloadCount, memberId]: 셋 중 하나가 바뀔 때마다 글을 받는다.
  // 늦게 온 앞 글의 응답이 지금 글을 덮지 않게 isCurrent로 막는다
  useEffect(() => {
    let isCurrent = true
    getPost(postId)
      .then((post) => {
        if (isCurrent) {
          setState({ post, errorMessage: undefined, receivedAt: new Date() })
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setState({
            post: undefined,
            errorMessage: toErrorMessage(error),
            receivedAt: undefined,
          })
        }
      })
    return () => {
      isCurrent = false
    }
  }, [postId, reloadCount, memberId])

  // 서버에 다시 묻지 않고 받은 글만 고친다 (좋아요 수, 댓글 수). 다시 받으면 조회수가 늘어나기 때문이다
  const changePost = (change: (post: Post) => Post) =>
    setState((current) => ({
      ...current,
      post: current.post && change(current.post),
    }))

  return { ...state, changePost }
}
