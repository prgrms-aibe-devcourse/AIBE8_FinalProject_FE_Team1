import { useEffect, useState, type FormEvent } from 'react'
import { toErrorMessage, toErrorResponse } from '../api/client'
import {
  createLike,
  deleteLike,
  deletePost,
  deletePostByAdmin,
  pinPost,
  unpinPost,
  type Post,
  type PostSummary,
} from '../api/community'
import { formatPostTime } from '../domains/community/postTime'
import { toSanctionMessage } from '../domains/community/reportText'
import { useMySanction } from '../domains/community/useMySanction'
import { useNotices } from '../domains/community/useNotices'
import { usePost } from '../domains/community/usePost'
import { usePosts } from '../domains/community/usePosts'
import { AddressBar } from './AddressBar'
import { ConfirmDialog } from './ConfirmDialog'
import { IconButton } from './IconButton'
import { PostComments } from './PostComments'
import { PostForm } from './PostForm'
import { PostImages } from './PostImages'
import { ReportDialog } from './ReportDialog'
import { ReportList } from './ReportList'
import styles from './CommunityView.module.css'

// 게시판 탭에 지금 보이는 화면: 글 목록 | 글 | 새 글 쓰기 | 글 고치기 | 신고 목록(관리자)
type Page =
  | { kind: 'list' }
  | { kind: 'post'; postId: number }
  | { kind: 'new' }
  | { kind: 'edit'; post: Post }
  | { kind: 'reports' }

// [React] props: 부모(Workbench)가 넘겨주는 값
type CommunityViewProps = {
  // 로그인한 회원 번호. 로그인하지 않았으면 undefined
  memberId: number | undefined
  // 관리자면 공지 고정과 다른 회원의 글·댓글 지우기, 신고 목록 버튼이 보인다
  isAdmin: boolean
  // Containers의 community를 누른 횟수. 늘어나면 보던 글을 닫고 글 목록을 보여 준다
  listRequestCount: number
  // 로그인해야 하는 버튼을 누르면 로그인 선택창을 연다
  onSignInRequired: () => void
  // 실패한 이유를 오른쪽 아래 알림 창에 띄운다
  onError: (message: string) => void
}

// 자유게시판 탭 (#278, #279, #280). 컨테이너로 띄운 이슈 트래커를 에디터 안에서 연 것처럼 보인다:
// 위쪽 주소 줄 | 아래 글 목록(이슈 목록), 글(이슈), 글쓰기(New Issue) 중 하나
export function CommunityView({
  memberId,
  isAdmin,
  listRequestCount,
  onSignInRequired,
  onError,
}: CommunityViewProps) {
  // [React] useState: 지금 보이는 화면. 처음에는 글 목록이다
  const [page, setPage] = useState<Page>({ kind: 'list' })
  // 새로고침을 누른 횟수. 늘어나면 목록이나 글을 다시 받는다
  const [listReloadCount, setListReloadCount] = useState(0)
  const [postReloadCount, setPostReloadCount] = useState(0)
  const [reportReloadCount, setReportReloadCount] = useState(0)
  // 열어 본 글의 최신 내용 (글 번호 → 글). 목록으로 돌아왔을 때 목록을 다시 받지 않고도 바뀐 제목과 숫자를 보여 준다
  const [viewedPosts, setViewedPosts] = useState<Record<number, Post>>({})

  // 앞서 처리한 listRequestCount. 값이 달라졌으면 community를 새로 누른 것이다
  const [previousListRequestCount, setPreviousListRequestCount] =
    useState(listRequestCount)
  // 내 제재 상태. 다른 화면으로 갈 때마다 다시 받아서, 그사이 받은 제재나 풀린 정지를 반영한다
  const sanction = useMySanction(memberId, `${toPath(page)}/${postReloadCount}`)
  const sanctionMessage = sanction && toSanctionMessage(sanction)
  const isSuspended = sanction !== undefined && sanction.suspendedUntil !== null

  const openList = () => setPage({ kind: 'list' })
  const openPost = (postId: number) => setPage({ kind: 'post', postId })
  const reloadList = () => {
    setViewedPosts({})
    setListReloadCount((count) => count + 1)
  }

  // 글을 쓰거나 고치는 중에는 쓰던 글이 지워지지 않게 그대로 둔다
  if (previousListRequestCount !== listRequestCount) {
    setPreviousListRequestCount(listRequestCount)
    if (page.kind === 'post' || page.kind === 'reports') {
      openList()
    }
  }

  // 고치던 중이면 그 글로, 아니면 목록으로 돌아간다
  const goBack = () => {
    if (page.kind === 'edit') {
      openPost(page.post.postId)
    } else {
      openList()
    }
  }

  // 지금 보이는 것(글 또는 목록)만 다시 받는다. 글을 쓰는 중에는 쓰던 글이 지워지지 않게 아무것도 하지 않는다
  const reload = () => {
    if (page.kind === 'post') {
      setPostReloadCount((count) => count + 1)
    } else if (page.kind === 'reports') {
      setReportReloadCount((count) => count + 1)
    } else if (page.kind === 'list') {
      reloadList()
    }
  }

  const writePost = () => {
    if (memberId === undefined) {
      onSignInRequired()
      return
    }
    setPage({ kind: 'new' })
  }

  // 저장한 글을 바로 보여 준다. 새 글이면 목록에도 보이게 목록을 다시 받는다
  const showSavedPost = (post: Post) => {
    if (page.kind === 'new') {
      reloadList()
    }
    openPost(post.postId)
  }

  return (
    <div className={styles.communityView}>
      <AddressBar
        path={toPath(page)}
        leftButtons={
          <>
            <IconButton icon="arrow-left" label="Back" onClick={goBack} />
            <IconButton icon="refresh" label="Reload" onClick={reload} />
          </>
        }
      />
      {/* 다른 화면을 보는 동안에도 목록을 지우지 않고 숨긴다(hidden). 돌아왔을 때 검색어와 더 불러온 글, 스크롤이 남는다 */}
      <div className={styles.page} hidden={page.kind !== 'list'}>
        <PostList
          reloadCount={listReloadCount}
          memberId={memberId}
          onSelectPost={openPost}
          onWritePost={writePost}
          onOpenReports={
            isAdmin ? () => setPage({ kind: 'reports' }) : undefined
          }
          viewedPosts={viewedPosts}
        />
      </div>
      {/* [React] 글을 골랐을 때만 그린다. key가 바뀌면 화면을 새로 만들어서 앞에 본 글이 잠깐 보이지 않는다 */}
      {page.kind === 'post' && (
        <div className={styles.page} key={page.postId}>
          <PostDetail
            postId={page.postId}
            reloadCount={postReloadCount}
            memberId={memberId}
            isAdmin={isAdmin}
            sanctionMessage={sanctionMessage}
            isSuspended={isSuspended}
            onBack={openList}
            onSignInRequired={onSignInRequired}
            onError={onError}
            onPostChange={setViewedPosts}
            onEdit={(post) => setPage({ kind: 'edit', post })}
            onNoticeChange={reloadList}
            onDeleted={() => {
              reloadList()
              openList()
            }}
          />
        </div>
      )}
      {(page.kind === 'new' || page.kind === 'edit') && (
        <div className={styles.page}>
          <div className={styles.formContent}>
            <Breadcrumb
              current={page.kind === 'new' ? 'New' : `#${page.post.postId}`}
              onBack={openList}
            />
            <h1 className={styles.formTitle}>
              {page.kind === 'new' ? 'New Issue' : 'Edit Issue'}
            </h1>
            {sanctionMessage && (
              <p className={styles.message} role="status">
                {sanctionMessage}
              </p>
            )}
            {/* 정지 중이면 쓰는 칸을 보여 주지 않는다 */}
            {!isSuspended && (
              <PostForm
                post={page.kind === 'edit' ? page.post : undefined}
                onSaved={showSavedPost}
                onCancel={goBack}
                onSignInRequired={onSignInRequired}
              />
            )}
          </div>
        </div>
      )}
      {page.kind === 'reports' && isAdmin && (
        <div className={styles.page}>
          <div className={styles.content}>
            <Breadcrumb current="Reports" onBack={openList} />
            <ReportList
              reloadCount={reportReloadCount}
              onHandled={() => {
                // 같은 사람이 다음에 받을 제재가 달라지므로 신고 목록도 다시 받는다
                setReportReloadCount((count) => count + 1)
                reloadList()
              }}
              onError={onError}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// 주소 줄에 보일 주소. 실제 브라우저 주소는 바뀌지 않는다
function toPath(page: Page): string {
  switch (page.kind) {
    case 'list':
      return 'community'
    case 'post':
      return `community/${page.postId}`
    case 'new':
      return 'community/new'
    case 'edit':
      return `community/${page.post.postId}/edit`
    case 'reports':
      return 'community/reports'
  }
}

type BreadcrumbProps = {
  // 지금 화면 이름 (#213, New)
  current: string
  onBack: () => void
}

// 제목 위의 'Issues / #213' 줄. Issues를 누르면 목록으로 간다
function Breadcrumb({ current, onBack }: BreadcrumbProps) {
  return (
    <div className={styles.breadcrumb}>
      <button type="button" className={styles.linkButton} onClick={onBack}>
        Issues
      </button>
      <span>/ {current}</span>
    </div>
  )
}

type PostListProps = {
  reloadCount: number
  memberId: number | undefined
  viewedPosts: Record<number, Post>
  onSelectPost: (postId: number) => void
  onWritePost: () => void
  // 신고 목록을 연다. 관리자가 아니면 undefined라서 버튼이 보이지 않는다
  onOpenReports: (() => void) | undefined
}

// 글 목록: 제목과 New Issue 버튼 | 검색창 | 고정한 공지 | 글 줄들 | Load more
function PostList({
  reloadCount,
  memberId,
  viewedPosts,
  onSelectPost,
  onWritePost,
  onOpenReports,
}: PostListProps) {
  // 입력 중인 글자(input)와 실제로 검색한 말(keyword). Enter를 눌러야 검색한다
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const {
    items: posts,
    hasNext,
    errorMessage,
    receivedAt,
    isLoadingMore,
    loadMore,
  } = usePosts(keyword, reloadCount, memberId)
  const allNotices = useNotices(reloadCount)
  // 검색 중에는 찾은 글만 보이게 공지를 숨긴다
  const notices = keyword === '' ? allNotices : []
  // 위에 고정한 공지는 아래 목록에서 뺀다
  const unpinnedPosts = posts?.filter(
    (post) => !notices.some((notice) => notice.postId === post.postId),
  )

  const search = (event: FormEvent) => {
    // 폼을 보내면 브라우저가 페이지를 새로 여는데, 그것을 막는다
    event.preventDefault()
    setKeyword(input.trim())
  }

  return (
    <div className={styles.content}>
      <div className={styles.listHeader}>
        <h1 className={styles.listTitle}>Issues</h1>
        <span className={styles.postButtons}>
          {onOpenReports && (
            <button
              type="button"
              className={styles.button}
              onClick={onOpenReports}
            >
              Reports
            </button>
          )}
          <button
            type="button"
            className={styles.primaryButton}
            onClick={onWritePost}
          >
            New Issue
          </button>
        </span>
      </div>
      <form className={styles.searchBox} onSubmit={search}>
        <i className="codicon codicon-search" />
        <input
          className={styles.searchInput}
          value={input}
          placeholder="Search by title or content"
          aria-label="Search by title or content"
          onChange={(event) => setInput(event.target.value)}
        />
      </form>
      {receivedAt && notices.length > 0 && (
        <ul className={`${styles.list} ${styles.notices}`}>
          {notices.map((notice) => (
            <li key={notice.postId} className={styles.listItem}>
              <PostRow
                post={viewedPosts[notice.postId] ?? notice}
                now={receivedAt}
                isPinned
                onSelect={() => onSelectPost(notice.postId)}
              />
            </li>
          ))}
        </ul>
      )}
      {posts === undefined && <p className={styles.message}>Loading...</p>}
      {unpinnedPosts?.length === 0 && errorMessage === undefined && (
        <p className={styles.message}>표시할 이슈가 없습니다.</p>
      )}
      {unpinnedPosts !== undefined &&
        unpinnedPosts.length > 0 &&
        receivedAt && (
          <ul className={styles.list}>
            {/* [React] map: 글마다 한 줄씩 그린다 */}
            {unpinnedPosts.map((post) => (
              <li key={post.postId} className={styles.listItem}>
                <PostRow
                  post={viewedPosts[post.postId] ?? post}
                  now={receivedAt}
                  onSelect={() => onSelectPost(post.postId)}
                />
              </li>
            ))}
          </ul>
        )}
      {errorMessage && (
        <p className={styles.message} role="alert">
          {errorMessage}
        </p>
      )}
      {hasNext && (
        <div className={styles.loadMore}>
          <button
            type="button"
            className={styles.button}
            disabled={isLoadingMore}
            onClick={() => void loadMore()}
          >
            {isLoadingMore ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  )
}

type PostRowProps = {
  post: PostSummary
  // 'opened 12m ago'를 계산하는 기준 시각
  now: Date
  // 맨 위에 고정한 줄이면 이슈 아이콘 대신 핀을 보여 준다
  isPinned?: boolean
  onSelect: () => void
}

// 글 한 줄: 이슈 아이콘 | 제목과 글쓴이 | 좋아요 · 댓글 · 조회수
function PostRow({ post, now, isPinned = false, onSelect }: PostRowProps) {
  return (
    <button type="button" className={styles.row} onClick={onSelect}>
      <i
        className={`codicon codicon-${isPinned ? 'pinned' : 'issues'} ${styles.openIcon}`}
        aria-label={isPinned ? 'Pinned' : undefined}
      />
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>{post.title}</span>
        <span className={styles.rowMeta}>
          #{post.postId} opened {formatPostTime(post.createdAt, now)} by{' '}
          {post.author.nickname}
        </span>
      </span>
      <span className={styles.stats}>
        <Stat icon="thumbsup" label="Likes" count={post.likeCount} />
        <Stat icon="comment" label="Comments" count={post.commentCount} />
        <Stat icon="eye" label="Views" count={post.viewCount} />
      </span>
    </button>
  )
}

type StatProps = {
  // Codicon 이름
  icon: string
  label: string
  count: number
}

// 아이콘과 숫자 하나. 마우스를 올리면 무슨 숫자인지 보인다
function Stat({ icon, label, count }: StatProps) {
  return (
    <span
      className={styles.stat}
      title={label}
      aria-label={`${label} ${count}`}
    >
      <i className={`codicon codicon-${icon}`} />
      {count}
    </span>
  )
}

type PostDetailProps = {
  postId: number
  reloadCount: number
  memberId: number | undefined
  isAdmin: boolean
  // 댓글 쓰는 칸 위에 보일 제재 안내와, 글쓰기가 정지됐는지
  sanctionMessage: string | undefined
  isSuspended: boolean
  onBack: () => void
  onSignInRequired: () => void
  onError: (message: string) => void
  onPostChange: (
    change: (posts: Record<number, Post>) => Record<number, Post>,
  ) => void
  onEdit: (post: Post) => void
  // 공지를 고정하거나 풀었을 때. 목록의 공지를 다시 받는다
  onNoticeChange: () => void
  onDeleted: () => void
}

// 글 하나: 목록으로 가는 줄 | 제목 | 글쓴이와 숫자, 내 글이면 Edit·Delete, 관리자면 Pin·Delete, 남의 글이면 Report | 본문 | 출처 링크 | 사진 | 좋아요 | 댓글
function PostDetail({
  postId,
  reloadCount,
  memberId,
  isAdmin,
  sanctionMessage,
  isSuspended,
  onBack,
  onSignInRequired,
  onError,
  onPostChange,
  onEdit,
  onNoticeChange,
  onDeleted,
}: PostDetailProps) {
  const { post, errorMessage, receivedAt, changePost } = usePost(
    postId,
    reloadCount,
    memberId,
  )
  // 지우기 전에 한 번 더 묻는 창이 열려 있는지
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false)
  // 좋아요 요청을 보내는 중인지. 빨리 두 번 눌러 응답이 뒤바뀌는 것을 막는다
  const [isLiking, setIsLiking] = useState(false)

  // [React] useEffect + [post]: 글을 받거나 좋아요·댓글 수가 바뀔 때마다 목록 쪽에도 알린다
  useEffect(() => {
    if (post) {
      onPostChange((posts) => ({ ...posts, [post.postId]: post }))
    }
  }, [post, onPostChange])

  // 공지로 고정하거나 푼다. 여러 번 눌러도 결과가 같아서 누르는 중인지 따로 막지 않는다
  const toggleNotice = async (isNotice: boolean) => {
    try {
      await (isNotice ? unpinPost(postId) : pinPost(postId))
      changePost((current) => ({ ...current, isNotice: !isNotice }))
      onNoticeChange()
    } catch (error) {
      onError(toErrorMessage(error))
    }
  }

  // 좋아요를 누르거나 취소한다. 화면의 수는 서버가 돌려준 값으로 바꾼다
  const toggleLike = async (isLiked: boolean) => {
    if (memberId === undefined) {
      onSignInRequired()
      return
    }
    if (isLiking) {
      return
    }
    setIsLiking(true)
    try {
      const like = await (isLiked ? deleteLike(postId) : createLike(postId))
      changePost((current) => ({ ...current, ...like }))
    } catch (error) {
      if (toErrorResponse(error)?.code === 'UNAUTHORIZED_EXCEPTION') {
        onSignInRequired()
      } else {
        onError(toErrorMessage(error))
      }
    } finally {
      setIsLiking(false)
    }
  }

  return (
    <div className={styles.content}>
      <Breadcrumb current={`#${postId}`} onBack={onBack} />
      {errorMessage && (
        <p className={styles.message} role="alert">
          {errorMessage}
        </p>
      )}
      {post === undefined && errorMessage === undefined && (
        <p className={styles.message}>Loading...</p>
      )}
      {/* [React] 글을 받은 뒤에만 그린다 */}
      {post && receivedAt && (
        <article>
          <h1 className={styles.postTitle}>{post.title}</h1>
          <div className={styles.postMeta}>
            <span className={styles.openBadge}>
              <i className="codicon codicon-issues" />
              Open
            </span>
            <span>
              {post.author.nickname} opened{' '}
              {formatPostTime(post.createdAt, receivedAt)}
            </span>
            <span className={styles.stats}>
              <Stat icon="eye" label="Views" count={post.viewCount} />
            </span>
            {(post.isMine || isAdmin || !post.isNotice) && (
              <span className={styles.postButtons}>
                {isAdmin && (
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() => void toggleNotice(post.isNotice)}
                  >
                    {post.isNotice ? 'Unpin' : 'Pin'}
                  </button>
                )}
                {post.isMine && (
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() => onEdit(post)}
                  >
                    Edit
                  </button>
                )}
                {(post.isMine || isAdmin) && (
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() => setIsDeleteDialogOpen(true)}
                  >
                    Delete
                  </button>
                )}
                {/* 내 글과 공지는 신고할 수 없다 */}
                {!post.isMine && !post.isNotice && (
                  <button
                    type="button"
                    className={styles.button}
                    onClick={
                      memberId === undefined
                        ? onSignInRequired
                        : () => setIsReportDialogOpen(true)
                    }
                  >
                    Report
                  </button>
                )}
              </span>
            )}
          </div>
          <p className={styles.postContent}>{post.content}</p>
          {post.sourceUrl && (
            <a
              className={styles.sourceLink}
              href={post.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {post.sourceUrl}
            </a>
          )}
          {post.images.length > 0 && (
            <div className={styles.attachments}>
              <PostImages images={post.images} />
            </div>
          )}
          <button
            type="button"
            className={post.isLiked ? styles.likedButton : styles.likeButton}
            aria-label={`Like ${post.likeCount}`}
            aria-pressed={post.isLiked}
            onClick={() => void toggleLike(post.isLiked)}
          >
            <i
              className={`codicon codicon-${post.isLiked ? 'thumbsup-filled' : 'thumbsup'}`}
            />
            {post.likeCount}
          </button>
          <PostComments
            postId={postId}
            commentCount={post.commentCount}
            reloadCount={reloadCount}
            memberId={memberId}
            isAdmin={isAdmin}
            sanctionMessage={sanctionMessage}
            isSuspended={isSuspended}
            onCountChange={(difference) =>
              changePost((current) => ({
                ...current,
                commentCount: current.commentCount + difference,
              }))
            }
            onSignInRequired={onSignInRequired}
          />
        </article>
      )}
      {isReportDialogOpen && (
        <ReportDialog
          target={{ targetType: 'POST', targetId: postId }}
          onClose={() => setIsReportDialogOpen(false)}
        />
      )}
      {isDeleteDialogOpen && (
        <ConfirmDialog
          title="이 이슈를 삭제할까요?"
          confirmLabel="삭제"
          onConfirm={async () => {
            await (post?.isMine
              ? deletePost(postId)
              : deletePostByAdmin(postId))
            onDeleted()
          }}
          onClose={() => setIsDeleteDialogOpen(false)}
        >
          <p>댓글도 함께 삭제되고, 되돌릴 수 없습니다.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
