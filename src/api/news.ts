import { sampleNewsCategories } from '../domains/news/sampleNews'

// 기사 하나. 노션 API 명세서의 NewsResponse, 서비스 정책 NEWS-P06과 같은 모양이다.
// 본문은 저장하지도 보여 주지도 않으므로(서비스 정책) 요약·원문 링크·언론사만 있다
export type NewsArticle = {
  // 글 ID. 화면에는 보이지 않고 목록 key로 쓴다
  id: number
  title: string
  // 요약
  content: string
  // 원문 기사 주소
  link: string
  // 언론사 이름 (예: 이투데이, TechCrunch)
  source: string
  // 발행 시각 (한국 시간, 예: 2026-12-08T09:00:00)
  date: string
}

// 카테고리 하나. 앞의 세 필드는 API 명세서 NEWS-01(카테고리 파일 목록) 응답과 같다
export type NewsCategory = {
  // 서버에 보내는 카테고리 값 (예: AI, DEV)
  category: string
  // 화면에 보이는 카테고리 이름 (예: AI, 개발/기술)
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
