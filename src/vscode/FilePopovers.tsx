import { getSubscribedKeywordNews } from '../api/news'
import { getTechFeedKeywordArticles } from '../api/techFeed'
import {
  NEWS_DATA_ATTRIBUTION,
  SUBSCRIBED_NEWS_ARTICLE_TYPE_NAME,
} from '../domains/news/subscribedNewsFile'
import { toArticleFields } from '../domains/news/toNewsFileContent'
import {
  TECH_FEED_ARTICLE_TYPE_NAME,
  toKeywordPopoverFields,
} from '../domains/techfeed/techFeedFiles'
import { KeywordArticlesPopover } from './KeywordArticlesPopover'
import type { FileEditorState } from './useFileEditor'

type FilePopoversProps = {
  // useFileEditor의 결과. 떠 있어야 하는 창이 없으면 두 값 모두 undefined다
  fileEditor: Pick<FileEditorState, 'techFeedPopover' | 'subscribedNewsPopover'>
}

// 구독한 글, 구독한 기사 파일의 변수 이름에 마우스를 올리면 뜨는 창. 두 화면(VS Code, IntelliJ)의 에디터가 같이 쓴다
export function FilePopovers({ fileEditor }: FilePopoversProps) {
  const { techFeedPopover, subscribedNewsPopover } = fileEditor
  return (
    <>
      {/* [React] 창이 열려 있고 글을 보여 주는 동안에만 그린다 */}
      {techFeedPopover?.popover && (
        <KeywordArticlesPopover
          popover={techFeedPopover.popover}
          onMouseEnter={techFeedPopover.enterPopover}
          onMouseLeave={techFeedPopover.leavePopover}
          // 테크 피드 글을 20개씩 받고, 창 안에서는 { title, link, discussion?, content?, source, date } 모양으로 보인다
          loadPage={getTechFeedKeywordArticles}
          toFields={toKeywordPopoverFields}
          typeName={TECH_FEED_ARTICLE_TYPE_NAME}
        />
      )}
      {/* [React] 구독한 기사 창이 열려 있고 구독한 기사 파일에서 기사를 보여 주는 동안에만 그린다.
          기사는 카테고리 파일과 같은 { title, content, link, source, date } 모양이고, 제목 줄 아래에 NewsData 출처가 보인다 */}
      {subscribedNewsPopover?.popover && (
        <KeywordArticlesPopover
          popover={subscribedNewsPopover.popover}
          onMouseEnter={subscribedNewsPopover.enterPopover}
          onMouseLeave={subscribedNewsPopover.leavePopover}
          loadPage={getSubscribedKeywordNews}
          toFields={toArticleFields}
          typeName={SUBSCRIBED_NEWS_ARTICLE_TYPE_NAME}
          attribution={NEWS_DATA_ATTRIBUTION}
        />
      )}
    </>
  )
}
