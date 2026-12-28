import { useState } from 'react'
import { toErrorMessage, toErrorResponse } from '../../api/client'
import {
  createPost,
  updatePost,
  type Post,
  type PostRequest,
} from '../../api/community'

// 입력칸 세 개의 글자. 출처 링크를 비우면 빈 문자열이다
type PostFormValues = {
  title: string
  content: string
  sourceUrl: string
}

// 입력칸 아래에 보일 안내. common은 어느 칸의 문제도 아닌 실패(서버 연결 끊김 등)
type PostFormErrors = {
  title?: string
  content?: string
  sourceUrl?: string
  common?: string
}

// 글쓰기 화면의 입력값과 저장. post를 주면 그 글을 고치고, 안 주면 새 글을 쓴다.
// 글자 수와 욕설은 서버가 검사한다. 저장하면 onSaved, 로그인이 풀렸으면 onSignInRequired를 부른다
export function usePostForm(
  post: Post | undefined,
  onSaved: (post: Post) => void,
  onSignInRequired: () => void,
) {
  // [React] useState: 처음 값은 고칠 글의 내용이거나 빈칸이다
  const [values, setValues] = useState<PostFormValues>({
    title: post?.title ?? '',
    content: post?.content ?? '',
    sourceUrl: post?.sourceUrl ?? '',
  })
  const [errors, setErrors] = useState<PostFormErrors>({})
  // 저장하는 중이면 true. 버튼을 두 번 눌러 같은 글이 두 개 생기는 것을 막는다
  const [isSaving, setIsSaving] = useState(false)

  const changeValue = (name: keyof PostFormValues, value: string) =>
    setValues((current) => ({ ...current, [name]: value }))

  // 실패하면 쓰던 글은 그대로 두고 안내만 보여 준다
  const save = async () => {
    if (isSaving) {
      return
    }
    setIsSaving(true)
    setErrors({})
    const request: PostRequest = {
      title: values.title,
      content: values.content,
      sourceUrl: values.sourceUrl.trim() || null,
    }
    try {
      const saved = post
        ? await updatePost(post.postId, request)
        : await createPost(request)
      onSaved(saved)
    } catch (error) {
      setErrors(toPostFormErrors(error))
      setIsSaving(false)
      if (toErrorResponse(error)?.code === 'UNAUTHORIZED_EXCEPTION') {
        onSignInRequired()
      }
    }
  }

  return { values, errors, isSaving, changeValue, save }
}

// 서버의 실패 응답을 칸별 안내로 나눈다
function toPostFormErrors(error: unknown): PostFormErrors {
  const response = toErrorResponse(error)
  if (response?.code === 'INVALID_INPUT_EXCEPTION' && response.errors) {
    return response.errors
  }
  // 서버는 제목과 내용 중 어디에 욕설이 있는지 알려 주지 않는다. 내용 칸 아래에 보여 준다
  if (response?.code === 'PROFANITY_EXCEPTION') {
    return { content: response.message }
  }
  return { common: toErrorMessage(error) }
}
