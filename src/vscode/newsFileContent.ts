import type { HackerNewsItems } from '../api/techFeed'
import {
  toTechBlogFileContent,
  type TechBlogCompany,
} from '../domains/blog/techBlogFile'
import { toNewsFileContent } from '../domains/news/toNewsFileContent'
import {
  toSubscribedNewsFileContent,
  type SubscribedNews,
} from '../domains/news/subscribedNewsFile'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import { toKeywordFile } from '../domains/news/keywordFile'
import type { KeywordGroup } from '../api/news'
import {
  toGeekNewsFileContent,
  toHackerNewsFileContent,
  toTechFeedKeywordsFile,
  toTechFeedSubscribedFileContent,
  type GeekNews,
  type TechFeedSubscribed,
} from '../domains/techfeed/techFeedFiles'
import { toNewsCodeStyle } from '../shared/newsCodeStyles'
import type { WorkspaceLayout } from './workspaceLayout'

// 뉴스처럼 보는 파일(카테고리 파일, 구독한 키워드 기사 파일, 기술 블로그 파일, 테크 피드 파일)과 키워드 파일의 내용을 만들 재료
export type NewsFileSources = {
  newsCategories: NewsCategory[]
  subscribedNews: SubscribedNews
  // 키워드 파일(#177)에 보일 카테고리별 키워드
  keywordGroups: KeywordGroup[]
  techBlogCompanies: TechBlogCompany[]
  geekNews: GeekNews
  hackerNews: HackerNewsItems
  techFeedSubscription: TechFeedSubscriptionSources
}

// 테크 피드 구독 폴더(키워드 파일·구독한 글 파일)의 재료 (useTechFeedSubscription)
export type TechFeedSubscriptionSources = {
  keywordGroups: KeywordGroup[]
  subscribedKeywordIds: Set<number>
  subscribed: TechFeedSubscribed
}

// 뉴스처럼 보는 파일이면 그 뉴스 배열 내용, 아니면 undefined.
// 에디터(Z를 누르는 동안)와 터미널 cat이 같은 내용을 보여 주도록 한 곳에서 만든다.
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
    return toSubscribedNewsFileContent(sources.subscribedNews, style)
  }
  // 키워드 파일은 구독 표시(점) 없이 키워드 목록만 (터미널 cat). 에디터는 같은 함수로 줄 번호도 받아 점을 찍는다
  if (path === layout.keywordFilePath) {
    return toKeywordFile(sources.keywordGroups, sources.newsCategories, style)
      .content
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
      style,
    ).content
  }
  if (path === layout.techFeedSubscribedFilePath) {
    return toTechFeedSubscribedFileContent(
      techFeedSubscription.subscribed,
      toSubscribedWords(techFeedSubscription),
      style,
    )
  }
  return undefined
}

// 구독한 키워드 글자 (키워드 목록 순서대로). 구독한 글 파일 맨 위 주석에 보여 준다
function toSubscribedWords(sources: TechFeedSubscriptionSources): string[] {
  return sources.keywordGroups
    .flatMap((group) => group.keywords)
    .filter((keyword) => sources.subscribedKeywordIds.has(keyword.keywordId))
    .map((keyword) => keyword.word)
}
