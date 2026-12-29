import { useEffect, useState } from 'react'
import { getNotices, type PostSummary } from '../../api/community'

// 자유게시판 공지를 받는다. 새로고침(reloadCount 증가)하면 다시 받는다.
// 받지 못하면 공지만 보이지 않는다. 실패한 이유는 함께 받는 글 목록이 보여 준다
export function useNotices(reloadCount: number): PostSummary[] {
  const [notices, setNotices] = useState<PostSummary[]>([])

  // [React] useEffect + [reloadCount]: 새로고침할 때마다 받는다. 늦게 온 앞 응답이 덮지 않게 isCurrent로 막는다
  useEffect(() => {
    let isCurrent = true
    getNotices()
      .then((received) => {
        if (isCurrent) {
          setNotices(received)
        }
      })
      .catch(() => {
        if (isCurrent) {
          setNotices([])
        }
      })
    return () => {
      isCurrent = false
    }
  }, [reloadCount])

  return notices
}
