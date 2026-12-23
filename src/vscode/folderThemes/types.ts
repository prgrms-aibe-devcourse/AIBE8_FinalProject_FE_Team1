// 폴더 구조 테마 하나가 정하는 것 (#70, 와이어프레임 P-09b·P-10, THEME-02).
// 테마마다 탐색기 폴더 구조, 파일 이름·확장자, 위장 코드 모양이 다르다.
// 바뀌지 않는 것: 뉴스 내용(Alt+X를 누르면 보이는 배열), 검색 경로 news/ai

// 모양만 있는 프로젝트 파일. 열면 content가 읽기 전용으로 보인다
export type ProjectFile = {
  path: string
  content: string
}

export type FolderStructureThemeDefinition = {
  // 설정 모달 Folder Structure Theme에 보이는 이름
  label: string
  // 모양만 있는 프로젝트 파일 (package.json, src/App.tsx …)
  projectFiles: ProjectFile[]
  // 안에 아무것도 없어도 보여 줄 폴더 (node_modules, public …). 파일이 들어 있는 폴더는 탐색기가 경로로 알아서 만든다
  emptyFolderPaths: string[]
  // 화면을 처음 열었을 때(또는 테마를 바꿨을 때) 펼쳐 둘 폴더
  initiallyOpenFolderPaths: string[]
  // 뉴스 카테고리 파일이 들어가는 폴더 (예: src/news)
  newsFolderPath: string
  // 카테고리 이름('ai')으로 파일 이름을 만든다 (예: ai.tsx, Ai.java)
  toNewsFileName: (baseName: string) => string
  // 기술 블로그 회사 파일이 들어가는 폴더 (BLOG-01, #166). 회사 파일 이름은 뉴스와 같은 규칙(toNewsFileName)으로 만든다
  techBlogFolderPath: string
  // 채용공고 폴더 (예: src/jobs, #229). 안에 직군 폴더(backend …)와 경력 파일(junior.md · senior.md)이 있다
  jobsFolderPath: string
  // 테크 피드 파일 (FEED-01). techfeed 폴더 안에 출처별 폴더(hackernews·geeknews)와 구독 폴더(subscription)가 있다
  hackerNewsFilePath: string
  geekNewsFilePath: string
  // 테크 피드 구독 키워드 목록. 줄 번호 옆을 눌러 브레이크포인트를 찍으면 그 키워드를 구독한다 (뉴스 구독과 따로 센다)
  techFeedKeywordsFilePath: string
  // 구독한 키워드가 들어간 테크 피드 글 (GeekNews·HN, 최신순)
  techFeedSubscribedFilePath: string
  // 뉴스처럼 보는 파일을 열었을 때 처음 보이는 위장 코드 (UI-14). 파일 경로를 받아 그 언어의 평범한 코드를 만든다
  toDisguiseCode: (filePath: string) => string
}

// 'src/news/ai.tsx' → 'ai', 'com/dashboard/news/Ai.java' → 'Ai'
export function toBaseName(filePath: string): string {
  return filePath.slice(filePath.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '')
}

// 'bigtech' → 'Bigtech', 'tech-blog' → 'TechBlog', 'tech_blog' → 'TechBlog'
export function toPascalCase(name: string): string {
  return name
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
}

// 'techBlog' → 'tech_blog' (Python 이름 규칙)
export function toSnakeCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/-/g, '_')
    .toLowerCase()
}
