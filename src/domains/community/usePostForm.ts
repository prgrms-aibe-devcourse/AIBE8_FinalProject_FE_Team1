import { useState } from 'react'
import { toErrorMessage, toErrorResponse } from '../../api/client'
import {
  createPost,
  updatePost,
  uploadPostImage,
  type Post,
  type PostImage,
  type PostRequest,
} from '../../api/community'
import { shrinkImage } from './shrinkImage'

// 글 하나에 붙일 수 있는 사진 수 (BE PostRequest)
export const MAX_IMAGE_COUNT = 5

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
  images?: string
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

  // 붙인 사진. 고르자마자 서버에 올리고, 글을 저장할 때는 번호만 보낸다
  const [images, setImages] = useState<PostImage[]>(post?.images ?? [])
  const [isUploading, setIsUploading] = useState(false)

  // 고른 사진을 한 장씩 차례로 올린다. 한 장이 실패하면 거기서 멈추고, 이미 올린 사진은 남긴다
  const addImages = async (files: File[]) => {
    if (images.length + files.length > MAX_IMAGE_COUNT) {
      showImageError(`사진은 ${MAX_IMAGE_COUNT}장까지 붙일 수 있습니다.`)
      return
    }
    setIsUploading(true)
    showImageError(undefined)
    try {
      for (const file of files) {
        const shrunk = await shrinkImage(file).catch(() => undefined)
        if (shrunk === undefined) {
          showImageError(`${file.name}: 열 수 없는 사진입니다.`)
          return
        }
        const image = await uploadPostImage(shrunk)
        setImages((current) => [...current, image])
      }
    } catch (error) {
      showImageError(toErrorMessage(error))
      if (toErrorResponse(error)?.code === 'UNAUTHORIZED_EXCEPTION') {
        onSignInRequired()
      }
    } finally {
      setIsUploading(false)
    }
  }

  const removeImage = (imageId: number) =>
    setImages((current) => current.filter((image) => image.imageId !== imageId))

  const showImageError = (message: string | undefined) =>
    setErrors((current) => ({ ...current, images: message }))

  const changeValue = (name: keyof PostFormValues, value: string) =>
    setValues((current) => ({ ...current, [name]: value }))

  // 실패하면 쓰던 글은 그대로 두고 안내만 보여 준다
  const save = async () => {
    if (isSaving || isUploading) {
      return
    }
    setIsSaving(true)
    setErrors({})
    const request: PostRequest = {
      title: values.title,
      content: values.content,
      sourceUrl: values.sourceUrl.trim() || null,
      imageIds: images.map((image) => image.imageId),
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

  return {
    values,
    images,
    errors,
    isSaving,
    isUploading,
    changeValue,
    addImages,
    removeImage,
    save,
  }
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
  if (response?.code === 'POST_IMAGE_NOT_FOUND_EXCEPTION') {
    return { images: response.message }
  }
  return { common: toErrorMessage(error) }
}
