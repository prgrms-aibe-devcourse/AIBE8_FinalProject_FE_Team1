import type { NewsArticle, NewsCategory } from '../../api/news'

// id·발행 시각을 붙이기 전의 샘플 기사와 카테고리
type SampleArticle = Omit<NewsArticle, 'id' | 'date'>
type SampleCategory = Omit<NewsCategory, 'articles'> & {
  articles: SampleArticle[]
}

// 백엔드 뉴스 API를 연결하기 전까지 화면에 보여줄 샘플 데이터.
// 카테고리는 와이어프레임 P-02 a-2의 9개. category·name은 API 명세서 NEWS-01을 따랐다
// (경제·주식·기업인발언은 API 명세서에 아직 없다). 파일 이름은 영어, 확장자는 .tsx
// 실시간 블록의 출처는 이투데이·TechCrunch다 (서비스 정책). 링크는 모두 예시 주소
export const sampleNewsCategories: NewsCategory[] = numberArticles([
  {
    category: 'AI',
    name: 'AI',
    fileName: 'ai.tsx',
    articles: [
      sampleArticle(
        'ai/1',
        '[샘플] 엔비디아, 차세대 AI 칩 공개… 추론 속도 2배',
        '데이터센터용 새 GPU가 공개되며 국내 클라우드 업계도 도입을 검토하고 있다.',
        '이투데이',
      ),
      sampleArticle(
        'ai/2',
        '[샘플] 오픈AI, 기업용 에이전트 기능 정식 출시',
        '사내 문서와 업무 도구를 연결해 반복 업무를 자동으로 처리하는 기능이다.',
        'TechCrunch',
      ),
      sampleArticle(
        'ai/3',
        '[샘플] 국내 AI 스타트업, 한국어 LLM 벤치마크 1위',
        '공개 평가에서 한국어 이해 점수가 해외 모델을 앞섰다.',
        '이투데이',
      ),
    ],
  },
  {
    category: 'DEV',
    name: '개발/기술',
    fileName: 'dev.tsx',
    articles: [
      sampleArticle(
        'dev/1',
        '[샘플] 자바 새 버전 정식 출시, 가상 스레드 성능 개선',
        '서버 애플리케이션의 동시 처리 성능이 크게 좋아졌다는 평가다.',
        'TechCrunch',
      ),
    ],
  },
  {
    category: 'SECURITY',
    name: '보안',
    fileName: 'security.tsx',
    articles: [
      sampleArticle(
        'security/1',
        '[샘플] 오픈소스 라이브러리 취약점 발견, 긴급 업데이트 권고',
        '널리 쓰이는 로깅 라이브러리에서 원격 코드 실행 취약점이 확인됐다.',
        '이투데이',
      ),
    ],
  },
  {
    category: 'BIGTECH',
    name: '빅테크/산업',
    fileName: 'bigtech.tsx',
    articles: [
      sampleArticle(
        'bigtech/1',
        '[샘플] 빅테크 3사, 클라우드 매출 나란히 두 자릿수 성장',
        'AI 서비스 수요가 늘면서 클라우드 전환이 빨라지고 있다.',
        'TechCrunch',
      ),
    ],
  },
  {
    category: 'STARTUP',
    name: '스타트업/투자',
    fileName: 'startup.tsx',
    articles: [
      sampleArticle(
        'startup/1',
        '[샘플] AI 스타트업, 시리즈 B 300억 원 투자 유치',
        '기업용 문서 검색 서비스로 국내외 고객사를 늘리고 있다.',
        '이투데이',
      ),
    ],
  },
  {
    category: 'ECONOMY',
    name: '경제',
    fileName: 'economy.tsx',
    articles: [
      sampleArticle(
        'economy/1',
        '[샘플] 원·달러 환율 소폭 하락 출발',
        '미국 금리 동결 기대감이 커지면서 환율이 하락세로 출발했다.',
        '이투데이',
      ),
    ],
  },
  {
    category: 'STOCK',
    name: '주식',
    fileName: 'stock.tsx',
    articles: [
      sampleArticle(
        'stock/1',
        '[샘플] 코스피 장 초반 강보합, 반도체 대형주 상승',
        '외국인 매수세가 이어지며 지수가 이틀 연속 반등을 시도하고 있다.',
        '이투데이',
      ),
    ],
  },
  {
    category: 'CEO',
    name: '기업인발언',
    fileName: 'ceo.tsx',
    articles: [
      sampleArticle(
        'ceo/1',
        '[샘플] "AI는 모든 소프트웨어를 다시 쓰게 만들 것"',
        '한 빅테크 CEO가 개발자 행사 기조연설에서 이렇게 말했다.',
        'TechCrunch',
      ),
    ],
  },
  {
    category: 'ETC',
    name: '기타',
    fileName: 'etc.tsx',
    articles: [
      sampleArticle(
        'etc/1',
        '[샘플] 개발자 커뮤니티 연말 행사 참가 신청 시작',
        '올해는 온라인과 오프라인을 함께 진행한다.',
        '이투데이',
      ),
    ],
  },
])

// 샘플 기사 하나 만들기. link는 예시 주소, id와 발행 시각은 아래 numberArticles가 붙인다
function sampleArticle(
  path: string,
  title: string,
  content: string,
  source: string,
): SampleArticle {
  return { title, content, link: `https://example.com/news/${path}`, source }
}

// 모든 샘플 기사에 1부터 id를 붙이고, 앞에 있는 기사일수록 최신이 되게 발행 시각을 붙인다
function numberArticles(categories: SampleCategory[]): NewsCategory[] {
  let articleCount = 0
  return categories.map((category) => ({
    ...category,
    articles: category.articles.map((article) => {
      articleCount += 1
      const minute = String(60 - articleCount).padStart(2, '0')
      return {
        ...article,
        id: articleCount,
        date: `2026-12-08T09:${minute}:00`,
      }
    }),
  }))
}
