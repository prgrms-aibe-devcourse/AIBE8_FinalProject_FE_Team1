import { sampleNewsCategories } from '../domains/news/sampleNews'

// 기사 하나. 본문은 저장하지도 보여 주지도 않으므로(서비스 정책) 제목·요약·원문 링크·언론사만 있다
export type NewsArticle = {
  title: string
  summary: string
  // 원문 기사 주소
  url: string
  // 언론사 이름 (예: 이투데이, TechCrunch)
  press: string
}

export type NewsCategory = {
  // 화면에 보이는 카테고리 이름 (예: AI, 개발기술)
  name: string
  // 탐색기에 보이는 파일 이름 (예: ai.tsx)
  fileName: string
  // 실시간_뉴스 블록 기사 (이투데이·TechCrunch, 최신순)
  articles: NewsArticle[]
}

// 백엔드 뉴스 API가 생기면 이 함수 안만 apiClient 호출로 바꾼다
export async function getNewsCategories(): Promise<NewsCategory[]> {
  return sampleNewsCategories
}
