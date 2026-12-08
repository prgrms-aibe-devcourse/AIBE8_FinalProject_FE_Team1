import type { HackerNewsItems } from '../api/techFeed'
import {
  TECH_BLOG_FILE_PATH,
  toTechBlogFileContent,
  type TechBlog,
} from '../domains/blog/techBlogFile'
import { findNewsCategory } from '../domains/news/newsFiles'
import { toNewsFileContent } from '../domains/news/toNewsFileContent'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import {
  GEEKNEWS_FILE_PATH,
  HACKER_NEWS_FILE_PATH,
  toGeekNewsFileContent,
  toHackerNewsFileContent,
  type GeekNews,
} from '../domains/techfeed/techFeedFiles'

// 뉴스처럼 보는 파일(카테고리 파일·기술 블로그 파일·테크 피드 파일)의 내용을 만들 재료
export type NewsFileSources = {
  newsCategories: NewsCategory[]
  techBlog: TechBlog
  geekNews: GeekNews
  hackerNews: HackerNewsItems
}

// 뉴스처럼 보는 파일이면 그 뉴스 배열 내용, 아니면 undefined.
// 에디터(Z를 누르는 동안)와 터미널 cat이 같은 내용을 보여 주도록 한 곳에서 만든다
export function toNewsFileContentByPath(
  path: string,
  sources: NewsFileSources,
): string | undefined {
  const newsCategory = findNewsCategory(sources.newsCategories, path)
  if (newsCategory) {
    return toNewsFileContent(newsCategory)
  }
  if (path === TECH_BLOG_FILE_PATH) {
    return toTechBlogFileContent(sources.techBlog)
  }
  if (path === GEEKNEWS_FILE_PATH) {
    return toGeekNewsFileContent(sources.geekNews)
  }
  if (path === HACKER_NEWS_FILE_PATH) {
    return toHackerNewsFileContent(sources.hackerNews)
  }
  return undefined
}
