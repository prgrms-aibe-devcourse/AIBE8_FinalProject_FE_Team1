import type { HackerNewsItems } from '../api/techFeed'
import {
  toTechBlogFileContent,
  type TechBlog,
} from '../domains/blog/techBlogFile'
import { toNewsFileContent } from '../domains/news/toNewsFileContent'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import {
  toGeekNewsFileContent,
  toHackerNewsFileContent,
  type GeekNews,
} from '../domains/techfeed/techFeedFiles'
import type { WorkspaceLayout } from './workspaceLayout'

// 뉴스처럼 보는 파일(카테고리 파일·기술 블로그 파일·테크 피드 파일)의 내용을 만들 재료
export type NewsFileSources = {
  newsCategories: NewsCategory[]
  techBlog: TechBlog
  geekNews: GeekNews
  hackerNews: HackerNewsItems
}

// 뉴스처럼 보는 파일이면 그 뉴스 배열 내용, 아니면 undefined.
// 에디터(Z를 누르는 동안)와 터미널 cat이 같은 내용을 보여 주도록 한 곳에서 만든다.
// layout: 어떤 경로가 어떤 파일인지는 폴더 구조 테마의 배치를 보고 정한다 (#137)
export function toNewsFileContentByPath(
  path: string,
  sources: NewsFileSources,
  layout: WorkspaceLayout,
): string | undefined {
  const newsCategory = layout.findNewsCategory(sources.newsCategories, path)
  if (newsCategory) {
    return toNewsFileContent(newsCategory)
  }
  if (path === layout.techBlogFilePath) {
    return toTechBlogFileContent(sources.techBlog)
  }
  if (path === layout.geekNewsFilePath) {
    return toGeekNewsFileContent(sources.geekNews)
  }
  if (path === layout.hackerNewsFilePath) {
    return toHackerNewsFileContent(sources.hackerNews)
  }
  return undefined
}
