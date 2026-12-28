import { useRef, type ChangeEvent, type ReactNode } from 'react'
import type { Post, PostImage } from '../api/community'
import { countCharacters } from '../domains/community/textLength'
import { MAX_IMAGE_COUNT, usePostForm } from '../domains/community/usePostForm'
import { PostImages } from './PostImages'
import styles from './PostForm.module.css'

// 서버(BE PostRequest)가 받는 글자 수. 검사는 서버가 하고, 화면은 몇 자인지 보여 주기만 한다
const TITLE_MAX_LENGTH = 100
const CONTENT_MAX_LENGTH = 5000

type PostFormProps = {
  // 고칠 글. undefined면 새 글을 쓴다
  post: Post | undefined
  onSaved: (post: Post) => void
  onCancel: () => void
  onSignInRequired: () => void
}

// 글쓰기·고치기 화면 (#279). 이슈 트래커의 New Issue처럼 보인다: 제목 | 내용 | 출처 링크 | 사진 | 버튼
export function PostForm({
  post,
  onSaved,
  onCancel,
  onSignInRequired,
}: PostFormProps) {
  const {
    values,
    images,
    errors,
    isSaving,
    isUploading,
    changeValue,
    addImages,
    removeImage,
    save,
  } = usePostForm(post, onSaved, onSignInRequired)

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        // 폼을 보내면 브라우저가 페이지를 새로 여는데, 그것을 막는다
        event.preventDefault()
        void save()
      }}
    >
      <Field
        label="Title"
        hint={<Counter text={values.title} max={TITLE_MAX_LENGTH} />}
        errorMessage={errors.title}
      >
        <input
          className={styles.input}
          value={values.title}
          onChange={(event) => changeValue('title', event.target.value)}
        />
      </Field>
      <Field
        label="Description"
        hint={<Counter text={values.content} max={CONTENT_MAX_LENGTH} />}
        errorMessage={errors.content}
      >
        <textarea
          className={styles.textarea}
          value={values.content}
          onChange={(event) => changeValue('content', event.target.value)}
        />
      </Field>
      <Field
        label="Reference URL"
        hint="Optional"
        errorMessage={errors.sourceUrl}
      >
        <input
          className={styles.input}
          value={values.sourceUrl}
          placeholder="https://"
          onChange={(event) => changeValue('sourceUrl', event.target.value)}
        />
      </Field>
      <Attachments
        images={images}
        isUploading={isUploading}
        errorMessage={errors.images}
        onAdd={(files) => void addImages(files)}
        onRemove={removeImage}
      />
      {errors.common && (
        <p className={styles.commonError} role="alert">
          {errors.common}
        </p>
      )}
      <div className={styles.buttons}>
        <button type="button" className={styles.button} onClick={onCancel}>
          Cancel
        </button>
        <button
          type="submit"
          className={styles.primaryButton}
          disabled={isSaving || isUploading}
        >
          {post ? 'Save Changes' : 'Create Issue'}
        </button>
      </div>
    </form>
  )
}

type AttachmentsProps = {
  images: PostImage[]
  isUploading: boolean
  errorMessage: string | undefined
  onAdd: (files: File[]) => void
  onRemove: (imageId: number) => void
}

// 사진 붙이는 칸: 이름과 장수 | 붙인 사진 | Attach files 버튼 | 안내
function Attachments({
  images,
  isUploading,
  errorMessage,
  onAdd,
  onRemove,
}: AttachmentsProps) {
  // [React] useRef: 숨겨 둔 파일 고르기 칸을 가리킨다. 브라우저 기본 모양 대신 우리 버튼으로 연다
  const inputRef = useRef<HTMLInputElement>(null)

  const selectFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])]
    // 비워 두지 않으면 같은 사진을 다시 골랐을 때 브라우저가 알려 주지 않는다
    event.target.value = ''
    if (files.length > 0) {
      onAdd(files)
    }
  }

  return (
    <div className={errorMessage ? styles.invalidField : undefined}>
      <span className={styles.fieldHeader}>
        <span className={styles.fieldLabel}>Attachments</span>
        <span className={styles.fieldHint}>
          {images.length} / {MAX_IMAGE_COUNT}
        </span>
      </span>
      {images.length > 0 && <PostImages images={images} onRemove={onRemove} />}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={selectFiles}
      />
      <button
        type="button"
        className={styles.attachButton}
        disabled={isUploading || images.length >= MAX_IMAGE_COUNT}
        onClick={() => inputRef.current?.click()}
      >
        <i className="codicon codicon-attach" />
        {isUploading ? 'Uploading...' : 'Attach files'}
      </button>
      {errorMessage && <FieldError message={errorMessage} />}
    </div>
  )
}

type FieldProps = {
  label: string
  // 이름 오른쪽에 흐리게 보일 것 (글자 수, Optional)
  hint: ReactNode
  errorMessage: string | undefined
  // [React] children: 태그 사이에 넣은 입력칸
  children: ReactNode
}

// 입력칸 하나: 이름과 힌트 | 입력칸 | 안내. label로 감싸서 이름을 눌러도 입력칸에 커서가 간다
function Field({ label, hint, errorMessage, children }: FieldProps) {
  return (
    <div className={errorMessage ? styles.invalidField : undefined}>
      <label>
        <span className={styles.fieldHeader}>
          <span className={styles.fieldLabel}>{label}</span>
          <span className={styles.fieldHint}>{hint}</span>
        </span>
        {children}
      </label>
      {errorMessage && <FieldError message={errorMessage} />}
    </div>
  )
}

// 입력칸 바로 아래에 붙는 빨간 안내. 댓글 칸(PostComments)도 쓴다
export function FieldError({ message }: { message: string }) {
  return (
    <p className={styles.fieldError} role="alert">
      <i className="codicon codicon-error" />
      {message}
    </p>
  )
}

type CounterProps = {
  text: string
  max: number
}

// 지금 글자 수 / 최대 글자 수. 넘으면 빨갛게 보인다. 댓글 칸(PostComments)도 쓴다
export function Counter({ text, max }: CounterProps) {
  const length = countCharacters(text)
  return (
    <span className={length > max ? styles.overLimit : undefined}>
      {length} / {max}
    </span>
  )
}
