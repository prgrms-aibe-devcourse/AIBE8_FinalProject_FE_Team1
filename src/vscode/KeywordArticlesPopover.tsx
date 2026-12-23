import type { UIEvent } from 'react'
import type { ArticleField } from '../shared/newsCodeStyles'
import {
  useKeywordArticles,
  type LoadKeywordArticlesPage,
} from '../shared/useKeywordArticles'
import styles from './KeywordArticlesPopover.module.css'
import {
  POPOVER_HEIGHT,
  POPOVER_WIDTH,
  type KeywordPopoverState,
} from './useKeywordPopover'

// 창 안에서 끝까지 이만큼 남으면 다음 20개를 미리 불러온다
const SCROLL_END_THRESHOLD_PX = 80

// 값을 눌러 새 탭으로 열 수 있는 필드 이름 (원문 링크, HN 토론 링크)
const LINK_FIELD_NAMES = ['link', 'discussion']

// 창에 보일 글 하나. 출처와 id로 목록에서 구분한다 (id는 출처마다 따로 매겨진다)
type PopoverArticle = {
  source: string
  id: number
}

// [React] props: 부모(EditorArea)가 넘겨주는 값.
// Article은 글 타입이다. 테크 피드는 테크 피드 글을 넘긴다. 창은 글 타입을 몰라도 아래 함수들로 그린다
type KeywordArticlesPopoverProps<Article extends PopoverArticle> = {
  // 떠 있는 창: 어느 키워드의 창인지와 화면 위치 (useKeywordPopover)
  popover: KeywordPopoverState
  // 마우스가 창 안에 들어오거나 창 안에서 움직일 때, 창 밖으로 나갈 때 (useKeywordPopover가 닫기 예약을 다룬다)
  onMouseEnter: () => void
  onMouseLeave: () => void
  // 한 키워드의 글을 20개씩 받는 함수 (api 파일의 함수)
  loadPage: LoadKeywordArticlesPage<Article>
  // 글 하나를 객체 모양의 필드 목록으로 바꾸는 함수. 필드 순서도 이 함수가 정한다
  toFields: (article: Article) => ArticleField[]
  // 제목 줄의 타입 이름 (const LLM: Article[] (6)의 Article)
  typeName: string
  // 제목 줄 아래에 주석으로 보일 출처 표시. 뉴스 구독한 기사 창만 NewsData.io 출처를 넘긴다 (테크 피드 창은 없음)
  attribution?: string
}

// VSCode hover 모양의 창. 한 키워드의 글 전체를 코드 모양으로 보여 주고, 끝까지 스크롤하면 20개씩 더 불러온다.
// X 버튼, 바깥 클릭, 배경 어둡게 하기는 없다. 마우스가 나가면(또는 Esc) 닫힌다
export function KeywordArticlesPopover<Article extends PopoverArticle>({
  popover,
  onMouseEnter,
  onMouseLeave,
  loadPage,
  toFields,
  typeName,
  attribution,
}: KeywordArticlesPopoverProps<Article>) {
  const { articles, hasMore, hasLoadError, loadMore } = useKeywordArticles(
    popover.keywordId,
    loadPage,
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
        <span className={styles.type}>{typeName}</span>[]{' '}
        <span className={styles.count}>({popover.totalCount})</span>
        {/* [React] &&: 출처 표시를 넘긴 창(뉴스 구독한 기사 창)에서만 제목 줄 아래에 한 줄 더 그린다 */}
        {attribution !== undefined && (
          <div className={styles.comment}>{`// ${attribution}`}</div>
        )}
      </div>
      <div className={styles.list} onScroll={handleScroll}>
        {/* [React] map: 받은 글마다 객체 하나를 코드 모양으로 그린다 */}
        {articles.map((article) => (
          <ArticleObject
            key={`${article.source}-${article.id}`}
            fields={toFields(article)}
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

// 글 하나를 { title: "...", link: "...", ... } 객체 모양으로. 링크 필드는 눌러서 새 탭으로 연다
function ArticleObject({ fields }: { fields: ArticleField[] }) {
  return (
    <div className={styles.object}>
      <span className={styles.brace}>{'{'}</span>
      <div className={styles.fields}>
        {/* [React] map: 필드마다 한 줄. 링크 필드는 값을 링크로 그리고, 마지막 필드는 뒤에 쉼표가 없다 */}
        {fields.map((field, index) => (
          <Field
            key={field.name}
            name={field.name}
            value={field.value}
            href={
              LINK_FIELD_NAMES.includes(field.name) ? field.value : undefined
            }
            isLast={index === fields.length - 1}
          />
        ))}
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
