import { useState, type ReactNode } from 'react'
import { toErrorMessage, toErrorResponse } from '../api/client'
import type { Comment } from '../api/community'
import { formatPostTime } from '../domains/community/postTime'
import { useComments } from '../domains/community/useComments'
import { ConfirmDialog } from './ConfirmDialog'
import { IconButton } from './IconButton'
import { ReportDialog } from './ReportDialog'
import { Counter, FieldError } from './PostForm'
import styles from './PostComments.module.css'
import formStyles from './PostForm.module.css'

// 서버(BE CommentRequest)가 받는 글자 수. 검사는 서버가 하고, 화면은 몇 자인지 보여 주기만 한다
const COMMENT_MAX_LENGTH = 500

type PostCommentsProps = {
  postId: number
  // 글의 전체 댓글 수. 아직 받지 않은 댓글까지 센 값이다
  commentCount: number
  reloadCount: number
  memberId: number | undefined
  // 관리자면 다른 회원의 댓글에도 지우기 버튼이 보인다
  isAdmin: boolean
  // 쓰는 칸 위에 보일 제재 안내. 글쓰기가 정지됐으면(isSuspended) 쓰는 칸을 숨긴다
  sanctionMessage: string | undefined
  isSuspended: boolean
  // 댓글을 쓰면 1, 지우면 -1을 넘겨 글의 댓글 수를 맞춘다
  onCountChange: (difference: number) => void
  onSignInRequired: () => void
}

// 글 아래 댓글 (#280). 이슈 코멘트처럼 보인다: 댓글 수 | 댓글 상자들 | Load more | 댓글 쓰는 칸
export function PostComments({
  postId,
  commentCount,
  reloadCount,
  memberId,
  isAdmin,
  sanctionMessage,
  isSuspended,
  onCountChange,
  onSignInRequired,
}: PostCommentsProps) {
  const {
    comments,
    hasNext,
    errorMessage,
    receivedAt,
    isLoadingMore,
    loadMore,
    addComment,
    editComment,
    removeComment,
  } = useComments(postId, reloadCount, memberId)
  // [React] useState: 고치는 중인 댓글 번호, 지울지 묻고 있는 댓글, 신고하는 중인 댓글 번호. 없으면 undefined
  const [editingId, setEditingId] = useState<number>()
  const [deleting, setDeleting] = useState<Comment>()
  const [reportingId, setReportingId] = useState<number>()

  return (
    <section className={styles.comments}>
      <h2 className={styles.title}>
        {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
      </h2>
      {comments?.map((comment) => (
        <CommentBox
          key={comment.commentId}
          comment={comment}
          now={receivedAt}
          canDelete={comment.isMine || isAdmin}
          onEdit={() => setEditingId(comment.commentId)}
          onDelete={() => setDeleting(comment)}
          onReport={
            memberId === undefined
              ? onSignInRequired
              : () => setReportingId(comment.commentId)
          }
        >
          {comment.commentId === editingId ? (
            <CommentForm
              label="Edit comment"
              initialContent={comment.content}
              submitLabel="Save"
              onSubmit={async (content) => {
                await editComment(comment.commentId, content)
                setEditingId(undefined)
              }}
              onCancel={() => setEditingId(undefined)}
              onSignInRequired={onSignInRequired}
            />
          ) : (
            <p className={styles.commentContent}>{comment.content}</p>
          )}
        </CommentBox>
      ))}
      {errorMessage && (
        <p className={styles.message} role="alert">
          {errorMessage}
        </p>
      )}
      {hasNext && (
        <div className={styles.loadMore}>
          <button
            type="button"
            className={formStyles.button}
            disabled={isLoadingMore}
            onClick={() => void loadMore()}
          >
            {isLoadingMore ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
      {sanctionMessage && (
        <p className={styles.message} role="status">
          {sanctionMessage}
        </p>
      )}
      {!isSuspended && (
        <CommentForm
          label="Leave a comment"
          initialContent=""
          submitLabel="Comment"
          onSubmit={async (content) => {
            await addComment(content)
            onCountChange(1)
          }}
          isSignInRequired={memberId === undefined}
          onSignInRequired={onSignInRequired}
        />
      )}
      {reportingId !== undefined && (
        <ReportDialog
          target={{ targetType: 'COMMENT', targetId: reportingId }}
          onClose={() => setReportingId(undefined)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="이 코멘트를 삭제할까요?"
          confirmLabel="삭제"
          onConfirm={async () => {
            await removeComment(deleting)
            onCountChange(-1)
            setDeleting(undefined)
          }}
          onClose={() => setDeleting(undefined)}
        >
          <p>삭제하면 되돌릴 수 없습니다.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}

type CommentBoxProps = {
  comment: Comment
  // '12m ago'를 계산하는 기준 시각. 댓글을 받지 못했으면 undefined
  now: Date | undefined
  canDelete: boolean
  onEdit: () => void
  onDelete: () => void
  onReport: () => void
  // [React] children: 태그 사이에 넣은 것. 댓글 내용이거나 고치는 칸이다
  children: ReactNode
}

// 댓글 상자 하나: 쓴 사람과 시각, 내 댓글이면 고치기·지우기, 남의 댓글이면 신고 버튼 | 내용
function CommentBox({
  comment,
  now,
  canDelete,
  onEdit,
  onDelete,
  onReport,
  children,
}: CommentBoxProps) {
  return (
    <article className={styles.comment}>
      <header className={styles.commentHeader}>
        <span className={styles.author}>{comment.author.nickname}</span>
        <span className={styles.time}>
          commented {now && formatPostTime(comment.createdAt, now)}
        </span>
        <span className={styles.commentButtons}>
          {comment.isMine ? (
            <IconButton icon="edit" label="Edit comment" onClick={onEdit} />
          ) : (
            <IconButton
              icon="report"
              label="Report comment"
              onClick={onReport}
            />
          )}
          {canDelete && (
            <IconButton
              icon="trash"
              label="Delete comment"
              onClick={onDelete}
            />
          )}
        </span>
      </header>
      {children}
    </article>
  )
}

type CommentFormProps = {
  // 입력칸 이름. 비어 있을 때 흐리게도 보인다
  label: string
  initialContent: string
  submitLabel: string
  // 저장한다. 실패하면 에러를 던진다
  onSubmit: (content: string) => Promise<void>
  // 주면 Cancel 버튼이 보인다 (댓글을 고칠 때)
  onCancel?: () => void
  // true면 보내지 않고 로그인으로 안내한다. 쓰던 글자는 남는다
  isSignInRequired?: boolean
  onSignInRequired: () => void
}

// 댓글 쓰는 칸: 입력칸 | 안내 | 글자 수와 버튼. 새로 쓸 때와 고칠 때 같이 쓴다
function CommentForm({
  label,
  initialContent,
  submitLabel,
  onSubmit,
  onCancel,
  isSignInRequired = false,
  onSignInRequired,
}: CommentFormProps) {
  // [React] useState: 입력한 글자, 저장 중인지, 실패 문구
  const [content, setContent] = useState(initialContent)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  // 저장하면 칸을 비운다. 실패하면 쓰던 글자를 그대로 둔다
  const submit = async () => {
    if (isSaving) {
      return
    }
    if (isSignInRequired) {
      onSignInRequired()
      return
    }
    setIsSaving(true)
    setErrorMessage(undefined)
    try {
      await onSubmit(content)
      setContent('')
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
      if (toErrorResponse(error)?.code === 'UNAUTHORIZED_EXCEPTION') {
        onSignInRequired()
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form
      className={styles.commentForm}
      onSubmit={(event) => {
        // 폼을 보내면 브라우저가 페이지를 새로 여는데, 그것을 막는다
        event.preventDefault()
        void submit()
      }}
    >
      <div className={errorMessage ? formStyles.invalidField : undefined}>
        <textarea
          className={`${formStyles.textarea} ${styles.commentInput}`}
          value={content}
          placeholder={label}
          aria-label={label}
          onChange={(event) => setContent(event.target.value)}
        />
        {errorMessage && <FieldError message={errorMessage} />}
      </div>
      <div className={formStyles.buttons}>
        <span className={styles.counter}>
          <Counter text={content} max={COMMENT_MAX_LENGTH} />
        </span>
        {onCancel && (
          <button
            type="button"
            className={formStyles.button}
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className={formStyles.primaryButton}
          disabled={isSaving}
        >
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
