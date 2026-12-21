import type { UIEvent } from 'react'
import type { TechFeedSubscribedArticle } from '../api/techFeed'
import { useKeywordArticles } from '../domains/techfeed/useKeywordArticles'
import styles from './KeywordArticlesPopover.module.css'
import {
  POPOVER_HEIGHT,
  POPOVER_WIDTH,
  type KeywordPopoverState,
} from './useKeywordPopover'

// 창 안에서 끝까지 이만큼 남으면 다음 20개를 미리 불러온다
const SCROLL_END_THRESHOLD_PX = 80

type KeywordArticlesPopoverProps = {
  popover: KeywordPopoverState
  onMouseEnter: () => void
  onMouseLeave: () => void
}

// VSCode hover 모양의 창. 한 키워드의 글 전체를 코드 모양으로 보여 주고, 끝까지 스크롤하면 20개씩 더 불러온다.
// X 버튼, 바깥 클릭, 배경 어둡게 하기는 없다. 마우스가 나가면(또는 Esc) 닫힌다
export function KeywordArticlesPopover({
  popover,
  onMouseEnter,
  onMouseLeave,
}: KeywordArticlesPopoverProps) {
  const { articles, hasMore, hasLoadError, loadMore } = useKeywordArticles(
    popover.keywordId,
  )

  // 창 안을 끝까지 스크롤하면 다음 20개
  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const list = event.currentTarget
    if (
      list.scrollTop + list.clientHeight >=
      list.scrollHeight - SCROLL_END_THRESHOLD_PX
    ) {
      void loadMore()
    }
  }

  return (
    <div
      className={styles.popover}
      style={{
        left: popover.x,
        top: popover.y,
        width: POPOVER_WIDTH,
        height: POPOVER_HEIGHT,
      }}
      role="dialog"
      aria-label={`${popover.word} 글 전체`}
      onMouseEnter={onMouseEnter}
      // 창 안에서 움직일 때도 "창 위에 있음"을 다시 알린다 (들어옴 알림을 놓쳐도 닫히지 않게)
      onMouseMove={onMouseEnter}
      onMouseLeave={onMouseLeave}
      // 창 안의 휠은 창 안에서만 쓴다 (뒤 에디터가 같이 스크롤되지 않게)
      onWheel={(event) => event.stopPropagation()}
    >
      <div className={styles.header}>
        <span className={styles.keyword}>const</span>{' '}
        <span className={styles.variable}>{popover.word}</span>:{' '}
        <span className={styles.type}>Article</span>[]{' '}
        <span className={styles.count}>({popover.totalCount})</span>
      </div>
      <div className={styles.list} onScroll={handleScroll}>
        {/* [React] map: 받은 글마다 객체 하나를 코드 모양으로 그린다 */}
        {articles.map((article) => (
          <ArticleObject
            key={`${article.source}-${article.id}`}
            article={article}
          />
        ))}
        {hasLoadError && (
          <div className={styles.comment}>{'// 글을 불러오지 못했습니다'}</div>
        )}
        {!hasMore && articles.length > 0 && (
          <div className={styles.comment}>{'// 모두 불러왔습니다'}</div>
        )}
      </div>
    </div>
  )
}

// 글 하나를 { title, link, discussion?, content?, source, date } 객체 모양으로. 링크는 눌러서 새 탭으로 연다
function ArticleObject({ article }: { article: TechFeedSubscribedArticle }) {
  return (
    <div className={styles.object}>
      <span className={styles.brace}>{'{'}</span>
      <div className={styles.fields}>
        <Field name="title" value={article.title} />
        <Field name="link" value={article.link} href={article.link} />
        {/* [React] 조건부 렌더링: HN 글만 토론 링크, GeekNews 글만 요약이 있다 */}
        {article.discussionLink !== null && (
          <Field
            name="discussion"
            value={article.discussionLink}
            href={article.discussionLink}
          />
        )}
        {article.content !== null && (
          <Field name="content" value={article.content} />
        )}
        <Field name="source" value={article.source} />
        <Field name="date" value={article.date} isLast />
      </div>
      <span className={styles.brace}>{'}'}</span>,
    </div>
  )
}

type FieldProps = {
  name: string
  value: string
  // 있으면 값을 링크로 그린다
  href?: string
  // 마지막 필드는 뒤에 쉼표가 없다
  isLast?: boolean
}

function Field({ name, value, href, isLast = false }: FieldProps) {
  return (
    <div>
      <span className={styles.property}>{name}</span>:{' '}
      {href === undefined ? (
        <span className={styles.string}>"{value}"</span>
      ) : (
        <a className={styles.link} href={href} target="_blank" rel="noreferrer">
          "{value}"
        </a>
      )}
      {isLast ? '' : ','}
    </div>
  )
}
