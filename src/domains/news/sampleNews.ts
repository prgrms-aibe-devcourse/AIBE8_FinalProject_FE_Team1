import type { NewsArticle, NewsCategory } from '../../api/news'

// 백엔드 뉴스 API를 연결하기 전까지 화면에 보여줄 샘플 데이터.
// 카테고리는 와이어프레임 P-02 a-2의 9개 (AI·개발기술·보안·빅테크산업·스타트업투자·경제·주식·기업인발언·기타).
// 실제 React 프로젝트처럼 보이도록 파일 이름은 영어, 확장자는 .tsx
export const sampleNewsCategories: NewsCategory[] = [
  {
    fileName: 'ai.tsx',
    articles: [
      sampleArticle(
        'ai/1',
        '[샘플] 생성형 AI 기업용 서비스, 올해 도입 기업 두 배로',
        '업무 문서 요약과 코드 작성 보조를 중심으로 도입이 빠르게 늘고 있다.',
      ),
      sampleArticle(
        'ai/2',
        '[샘플] 엔비디아, 차세대 AI 칩 출시 일정 공개',
        '데이터센터용 신제품을 내년 상반기에 내놓을 계획이다.',
      ),
    ],
  },
  {
    fileName: 'dev.tsx',
    articles: [
      sampleArticle(
        'dev/1',
        '[샘플] 자바 새 버전 정식 출시, 가상 스레드 성능 개선',
        '서버 애플리케이션의 동시 처리 성능이 크게 좋아졌다는 평가다.',
      ),
    ],
  },
  {
    fileName: 'security.tsx',
    articles: [
      sampleArticle(
        'security/1',
        '[샘플] 오픈소스 라이브러리 취약점 발견, 긴급 업데이트 권고',
        '널리 쓰이는 로깅 라이브러리에서 원격 코드 실행 취약점이 확인됐다.',
      ),
    ],
  },
  {
    fileName: 'bigtech.tsx',
    articles: [
      sampleArticle(
        'bigtech/1',
        '[샘플] 빅테크 3사, 클라우드 매출 나란히 두 자릿수 성장',
        'AI 서비스 수요가 늘면서 클라우드 전환이 빨라지고 있다.',
      ),
    ],
  },
  {
    fileName: 'startup.tsx',
    articles: [
      sampleArticle(
        'startup/1',
        '[샘플] AI 스타트업, 시리즈 B 300억 원 투자 유치',
        '기업용 문서 검색 서비스로 국내외 고객사를 늘리고 있다.',
      ),
    ],
  },
  {
    fileName: 'economy.tsx',
    articles: [
      sampleArticle(
        'economy/1',
        '[샘플] 원·달러 환율 소폭 하락 출발',
        '미국 금리 동결 기대감이 커지면서 환율이 하락세로 출발했다.',
      ),
    ],
  },
  {
    fileName: 'stock.tsx',
    articles: [
      sampleArticle(
        'stock/1',
        '[샘플] 코스피 장 초반 강보합, 반도체 대형주 상승',
        '외국인 매수세가 이어지며 지수가 이틀 연속 반등을 시도하고 있다.',
      ),
    ],
  },
  {
    fileName: 'ceo.tsx',
    articles: [
      sampleArticle(
        'ceo/1',
        '[샘플] "AI는 모든 소프트웨어를 다시 쓰게 만들 것"',
        '한 빅테크 CEO가 개발자 행사 기조연설에서 이렇게 말했다.',
      ),
    ],
  },
  {
    fileName: 'etc.tsx',
    articles: [
      sampleArticle(
        'etc/1',
        '[샘플] 개발자 커뮤니티 연말 행사 참가 신청 시작',
        '올해는 온라인과 오프라인을 함께 진행한다.',
      ),
    ],
  },
]

// 샘플 기사 하나. 링크와 출처는 모두 예시 값이다
function sampleArticle(
  id: string,
  title: string,
  content: string,
): NewsArticle {
  return {
    title,
    content,
    link: `https://example.com/news/${id}`,
    source: '샘플뉴스',
  }
}
