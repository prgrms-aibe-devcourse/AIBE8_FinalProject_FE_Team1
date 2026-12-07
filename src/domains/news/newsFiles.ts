import type { NewsCategory } from '../../api/news'

// 뉴스 카테고리 파일은 탐색기의 src/뉴스 폴더 안에 있다 (예: src/뉴스/AI.tsx)
export const NEWS_FOLDER_PATH = 'src/뉴스'

export function toNewsFilePath(category: NewsCategory): string {
  return `${NEWS_FOLDER_PATH}/${category.fileName}`
}

export function findNewsCategory(
  categories: NewsCategory[],
  path: string,
): NewsCategory | undefined {
  return categories.find((category) => toNewsFilePath(category) === path)
}
