import { useState, type FormEvent } from 'react'
import type { PostSummary } from '../api/community'
import { formatPostTime } from '../domains/community/postTime'
import { usePost } from '../domains/community/usePost'
import { usePosts } from '../domains/community/usePosts'
import { AddressBar } from './AddressBar'
import { IconButton } from './IconButton'
import styles from './CommunityView.module.css'

// [React] props: 부모(Workbench)가 넘겨주는 값
type CommunityViewProps = {
  // 보고 있는 글 번호. undefined면 글 목록을 보여 준다.
  // 다른 탭에 다녀와도 보던 글이 그대로 열리게 Workbench가 들고 있다
  postId: number | undefined
  // 글을 열거나(번호) 목록으로 돌아간다(undefined)
  onSelectPost: (postId: number | undefined) => void
}

// 자유게시판 탭 (#278). 컨테이너로 띄운 이슈 트래커를 에디터 안에서 연 것처럼 보인다:
// 위쪽 주소 줄 | 아래 글 목록(이슈 목록) 또는 글(이슈)
export function CommunityView({ postId, onSelectPost }: CommunityViewProps) {
  // [React] useState: 새로고침을 누른 횟수. 늘어나면 목록이나 글을 다시 받는다
  const [listReloadCount, setListReloadCount] = useState(0)
  const [postReloadCount, setPostReloadCount] = useState(0)
  const isPostOpen = postId !== undefined

  // 지금 보이는 것(글 또는 목록)만 다시 받는다
  const reload = () => {
    if (isPostOpen) {
      setPostReloadCount((count) => count + 1)
    } else {
      setListReloadCount((count) => count + 1)
    }
  }

  return (
    <div className={styles.communityView}>
      <AddressBar
        path={isPostOpen ? `community/${postId}` : 'community'}
        leftButtons={
          <>
            <IconButton
              icon="arrow-left"
              label="Back"
              onClick={() => onSelectPost(undefined)}
            />
            <IconButton icon="refresh" label="Reload" onClick={reload} />
          </>
        }
      />
      {/* 글을 보는 동안에도 목록을 지우지 않고 숨긴다(hidden). 돌아왔을 때 검색어와 더 불러온 글, 스크롤이 남는다 */}
      <div className={styles.page} hidden={isPostOpen}>
        <PostList reloadCount={listReloadCount} onSelectPost={onSelectPost} />
      </div>
      {/* [React] 글을 골랐을 때만 그린다. key가 바뀌면 화면을 새로 만들어서 앞에 본 글이 잠깐 보이지 않는다 */}
      {isPostOpen && (
        <div className={styles.page} key={postId}>
          <PostDetail
            postId={postId}
            reloadCount={postReloadCount}
            onBack={() => onSelectPost(undefined)}
          />
        </div>
      )}
    </div>
  )
}

type PostListProps = {
  reloadCount: number
  onSelectPost: (postId: number) => void
}

// 글 목록: 제목 | 검색창 | 글 줄들 | Load more
function PostList({ reloadCount, onSelectPost }: PostListProps) {
  // 입력 중인 글자(input)와 실제로 검색한 말(keyword). Enter를 눌러야 검색한다
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const { posts, hasNext, errorMessage, receivedAt, isLoadingMore, loadMore } =
    usePosts(keyword, reloadCount)

  const search = (event: FormEvent) => {
    // 폼을 보내면 브라우저가 페이지를 새로 여는데, 그것을 막는다
    event.preventDefault()
    setKeyword(input.trim())
  }

  return (
    <div className={styles.content}>
      <h1 className={styles.listTitle}>Issues</h1>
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
      {posts === undefined && <p className={styles.message}>Loading...</p>}
      {posts?.length === 0 && errorMessage === undefined && (
        <p className={styles.message}>표시할 이슈가 없습니다.</p>
      )}
      {posts !== undefined && posts.length > 0 && receivedAt && (
        <ul className={styles.list}>
          {/* [React] map: 글마다 한 줄씩 그린다 */}
          {posts.map((post) => (
            <li key={post.postId} className={styles.listItem}>
              <PostRow
                post={post}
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
        <button
          type="button"
          className={styles.loadMoreButton}
          disabled={isLoadingMore}
          onClick={() => void loadMore()}
        >
          {isLoadingMore ? 'Loading...' : 'Load more'}
        </button>
      )}
    </div>
  )
}

type PostRowProps = {
  post: PostSummary
  // 'opened 12m ago'를 계산하는 기준 시각
  now: Date
  onSelect: () => void
}

// 글 한 줄: 이슈 아이콘 | 제목과 글쓴이 | 좋아요 · 댓글 · 조회수
function PostRow({ post, now, onSelect }: PostRowProps) {
  return (
    <button type="button" className={styles.row} onClick={onSelect}>
      <i className={`codicon codicon-issues ${styles.openIcon}`} />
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
  onBack: () => void
}

// 글 하나: 목록으로 가는 줄 | 제목 | 글쓴이와 숫자 | 본문 | 출처 링크
function PostDetail({ postId, reloadCount, onBack }: PostDetailProps) {
  const { post, errorMessage, receivedAt } = usePost(postId, reloadCount)

  return (
    <div className={styles.content}>
      <div className={styles.breadcrumb}>
        <button type="button" className={styles.linkButton} onClick={onBack}>
          Issues
        </button>
        <span>/ #{postId}</span>
      </div>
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
              <Stat icon="thumbsup" label="Likes" count={post.likeCount} />
              <Stat icon="comment" label="Comments" count={post.commentCount} />
              <Stat icon="eye" label="Views" count={post.viewCount} />
            </span>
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
        </article>
      )}
    </div>
  )
}
