import type { HackerNewsItems, TechFeedSubscribedBlock } from '../api/techFeed'
import {
  toTechBlogFileContent,
  type TechBlogCompany,
} from '../domains/blog/techBlogFile'
import { toNewsFileContent } from '../domains/news/toNewsFileContent'
import {
  toSubscribedNewsFile,
  type SubscribedNews,
} from '../domains/news/subscribedNewsFile'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import { toKeywordFile } from '../domains/news/keywordFile'
import type { Keyword, KeywordGroup } from '../api/news'
import {
  toGeekNewsFileContent,
  toHackerNewsFileContent,
  toTechFeedKeywordsFile,
  toTechFeedSubscribedFile,
  type GeekNews,
} from '../domains/techfeed/techFeedFiles'
import { toNewsCodeStyle } from '../shared/newsCodeStyles'
import type { WorkspaceLayout } from './workspaceLayout'

// 뉴스처럼 보는 파일(카테고리 파일, 구독한 키워드 기사 파일, 기술 블로그 파일, 테크 피드 파일)과 키워드 파일의 내용을 만들 재료
export type NewsFileSources = {
  newsCategories: NewsCategory[]
  subscribedNews: SubscribedNews
  // 키워드 파일(#177)에 보일 카테고리별 키워드
  keywordGroups: KeywordGroup[]
  // 기본 목록에 없던, 내가 직접 추가한 단어 (#349)
  customWords: Keyword[]
  techBlogCompanies: TechBlogCompany[]
  geekNews: GeekNews
  hackerNews: HackerNewsItems
  techFeedSubscription: TechFeedSubscriptionSources
}

// 테크 피드 구독 폴더(키워드 파일·구독한 글 파일)의 재료 (useTechFeedSubscription)
export type TechFeedSubscriptionSources = {
  keywordGroups: KeywordGroup[]
  customWords: Keyword[]
  // 구독한 키워드마다 최신 글 5개와 전체 글 수
  subscribedBlocks: TechFeedSubscribedBlock[]
}

// 뉴스처럼 보는 파일이면 그 뉴스 배열 내용, 아니면 undefined.
// 에디터(Alt+X를 누르는 동안)와 터미널 cat이 같은 내용을 보여 주도록 한 곳에서 만든다.
// layout: 어떤 경로가 어떤 파일인지는 폴더 구조 테마의 배치를 보고 정한다 (#137)
// 배열 모양은 파일 확장자를 따른다: .java면 Java 모양, .py면 Python 모양 (#157)
export function toNewsFileContentByPath(
  path: string,
  sources: NewsFileSources,
  layout: WorkspaceLayout,
): string | undefined {
  const style = toNewsCodeStyle(path)
  const newsCategory = layout.findNewsCategory(sources.newsCategories, path)
  if (newsCategory) {
    return toNewsFileContent(newsCategory, style)
  }
  if (path === layout.subscribedNewsFilePath) {
    return toSubscribedNewsFile(sources.subscribedNews, style).content
  }
  // 키워드 파일은 구독 표시(점) 없이 키워드 목록만 (터미널 cat). 에디터에서 고치는 중인 글은 넣지 않는다
  if (path === layout.keywordFilePath) {
    return toKeywordFile(
      sources.keywordGroups,
      sources.newsCategories,
      sources.customWords,
      style,
    )
  }
  const techBlogCompany = layout.findTechBlogCompany(
    sources.techBlogCompanies,
    path,
  )
  if (techBlogCompany) {
    return toTechBlogFileContent(techBlogCompany, style)
  }
  if (path === layout.geekNewsFilePath) {
    return toGeekNewsFileContent(sources.geekNews, style)
  }
  if (path === layout.hackerNewsFilePath) {
    return toHackerNewsFileContent(sources.hackerNews, style)
  }
  const techFeedSubscription = sources.techFeedSubscription
  // 테크 피드 키워드 파일도 뉴스 키워드 파일처럼 키워드 목록만 (구독 표시는 에디터의 점으로만)
  if (path === layout.techFeedKeywordsFilePath) {
    return toTechFeedKeywordsFile(
      techFeedSubscription.keywordGroups,
      sources.newsCategories,
      techFeedSubscription.customWords,
      style,
    )
  }
  if (path === layout.techFeedSubscribedFilePath) {
    return toTechFeedSubscribedFile(
      techFeedSubscription.subscribedBlocks,
      style,
    ).content
  }
  return undefined
}
