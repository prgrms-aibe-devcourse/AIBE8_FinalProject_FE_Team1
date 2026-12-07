import type { NewsCategory } from './useNewsCategories'

// 뉴스 카테고리 파일은 탐색기의 src/news 폴더 안에 있다 (예: src/news/ai.tsx).
// 폴더·파일 이름이 영어인 이유: 실제 프로젝트처럼 보이고, 터미널·검색에서 한영 전환 없이 칠 수 있다
export const NEWS_FOLDER_PATH = 'src/news'

export function toNewsFilePath(category: NewsCategory): string {
  return `${NEWS_FOLDER_PATH}/${category.fileName}`
}

export function findNewsCategory(
  categories: NewsCategory[],
  path: string,
): NewsCategory | undefined {
  return categories.find((category) => toNewsFilePath(category) === path)
}
