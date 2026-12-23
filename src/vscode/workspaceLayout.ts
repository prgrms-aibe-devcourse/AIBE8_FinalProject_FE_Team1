import { createContext, useContext } from 'react'
import { JOB_FILES, toJobFilePath } from '../domains/job/jobFiles'
import type { NewsCategoryResponse } from '../api/news'
import type { TechBlogCompanyResponse } from '../api/techBlog'
import { DJANGO_THEME } from './folderThemes/django'
import { NEXTJS_THEME } from './folderThemes/nextjs'
import { REACT_THEME } from './folderThemes/react'
import { SPRING_THEME } from './folderThemes/spring'
import type {
  FolderStructureThemeDefinition,
  ProjectFile,
} from './folderThemes/types'
import { VANILLA_THEME } from './folderThemes/vanilla'
import { VUE_THEME } from './folderThemes/vue'

// 탐색기에 보이는 "가짜 프로젝트"의 배치: 어떤 폴더·파일이 어디에 있는지 (#137).
// 경로를 이 파일 한곳에서 정하고, 탐색기·탭·에디터·검색·Command Palette·Welcome·터미널이 모두 이 배치를 따른다.
// 배치는 폴더 구조 테마(#70)마다 하나씩 있다. 테마별 폴더·파일·위장 코드는 folderThemes/ 폴더에 있다

// 폴더 구조 테마 (와이어프레임 P-09b, THEME-02). 설정 모달 Appearance > Folder Structure Theme에서 고른다
export const FOLDER_STRUCTURE_THEMES = [
  'react',
  'nextjs',
  'vue',
  'vanilla',
  'spring',
  'django',
] as const
export type FolderStructureTheme = (typeof FOLDER_STRUCTURE_THEMES)[number]
export const DEFAULT_FOLDER_STRUCTURE_THEME: FolderStructureTheme = 'react'

const THEME_DEFINITIONS: Record<
  FolderStructureTheme,
  FolderStructureThemeDefinition
> = {
  react: REACT_THEME,
  nextjs: NEXTJS_THEME,
  vue: VUE_THEME,
  vanilla: VANILLA_THEME,
  spring: SPRING_THEME,
  django: DJANGO_THEME,
}

// 다른 코드가 쓰는 배치. 테마가 정한 값 + 그 값으로 경로를 계산하는 함수
export type WorkspaceLayout = FolderStructureThemeDefinition & {
  // 카테고리 파일 이름 (예: ai.tsx, Ai.java)
  newsFileName: (category: NewsCategoryResponse) => string
  // 카테고리 파일 경로 (예: src/news/ai.tsx)
  newsFilePath: (category: NewsCategoryResponse) => string
  // 구독한 키워드 기사 파일 경로 (예: src/news/subscription/subscribed.tsx, KEYWORD-05).
  // 뉴스 폴더와 파일 이름 규칙으로 계산해서 테마 파일마다 따로 적지 않는다
  subscribedNewsFilePath: string
  // 키워드 파일 경로 (예: src/news/subscription/keywords.tsx, KEYWORD-04, #177).
  // 구독한 키워드 기사 파일과 같은 폴더에 같은 규칙으로 계산한다
  keywordFilePath: string
  // 경로로 카테고리를 찾는다. 카테고리 파일이 아니면 undefined
  findNewsCategory: <T extends NewsCategoryResponse>(
    categories: T[],
    path: string,
  ) => T | undefined
  // 회사 파일 경로 (예: src/tech-blog/toss.tsx). 이름은 뉴스와 같은 규칙으로 만든다 (#166)
  techBlogFilePath: (company: TechBlogCompanyResponse) => string
  // 경로로 회사를 찾는다. 회사 파일이 아니면 undefined
  findTechBlogCompany: <T extends TechBlogCompanyResponse>(
    companies: T[],
    path: string,
  ) => T | undefined
  // 기술 블로그·테크 피드 파일인지 (위장 코드 + Alt+X로 보는 파일)
  isTechFile: (path: string, companies: TechBlogCompanyResponse[]) => boolean
  // 경로로 프로젝트 파일을 찾는다. 프로젝트 파일이 아니면 undefined
  findProjectFile: (path: string) => ProjectFile | undefined
  // 처음부터 있는 파일(프로젝트·기술 블로그·테크 피드·뉴스 파일)의 경로 → 그 파일의 이름표.
  // 테마를 바꿀 때 열린 탭을 같은 파일의 새 경로로 옮기는 데 쓴다 (#70)
  toFileKeys: (
    categories: NewsCategoryResponse[],
    companies: TechBlogCompanyResponse[],
  ) => Map<string, string>
}

// 서버가 주는 파일 이름에서 확장자를 뗀다 ('ai.tsx' → 'ai'). 확장자는 배치(테마)가 붙인다
export function toNewsBaseName(category: NewsCategoryResponse): string {
  return category.fileName.replace(/\.[^.]+$/, '')
}

function createWorkspaceLayout(
  definition: FolderStructureThemeDefinition,
): WorkspaceLayout {
  const newsFileName = (category: NewsCategoryResponse) =>
    definition.toNewsFileName(toNewsBaseName(category))
  const newsFilePath = (category: NewsCategoryResponse) =>
    `${definition.newsFolderPath}/${newsFileName(category)}`
  const subscribedNewsFilePath = `${definition.newsFolderPath}/subscription/${definition.toNewsFileName('subscribed')}`
  const keywordFilePath = `${definition.newsFolderPath}/subscription/${definition.toNewsFileName('keywords')}`
  const techBlogFilePath = (company: TechBlogCompanyResponse) =>
    `${definition.techBlogFolderPath}/${definition.toNewsFileName(company.fileName)}`
  const findTechBlogCompany = <T extends TechBlogCompanyResponse>(
    companies: T[],
    path: string,
  ) => companies.find((company) => techBlogFilePath(company) === path)
  // 위장 코드 + Alt+X로 보는 테크 피드 파일. 구독 키워드 목록 파일은 키워드만 있어 위장하지 않으므로 빠진다
  const techFeedFilePaths = [
    definition.hackerNewsFilePath,
    definition.geekNewsFilePath,
    definition.techFeedSubscribedFilePath,
  ]

  return {
    ...definition,
    newsFileName,
    newsFilePath,
    subscribedNewsFilePath,
    keywordFilePath,
    findNewsCategory: (categories, path) =>
      categories.find((category) => newsFilePath(category) === path),
    techBlogFilePath,
    findTechBlogCompany,
    isTechFile: (path, companies) =>
      findTechBlogCompany(companies, path) !== undefined ||
      techFeedFilePaths.includes(path),
    findProjectFile: (path) =>
      definition.projectFiles.find((file) => file.path === path),
    // 이름표: 뉴스는 'news:AI', 구독한 키워드 기사는 'subscribedNews', 키워드 파일은 'keywords', 기술 블로그는 'techBlog:913', 테크 피드는 'geekNews' 등. 프로젝트 파일은 테마마다 달라서 이름표가 없다
    toFileKeys: (categories, companies) =>
      new Map([
        ...categories.map((category): [string, string] => [
          newsFilePath(category),
          `news:${category.category}`,
        ]),
        ...companies.map((company): [string, string] => [
          techBlogFilePath(company),
          `techBlog:${company.sourceId}`,
        ]),
        [subscribedNewsFilePath, 'subscribedNews'],
        [keywordFilePath, 'keywords'],
        [definition.hackerNewsFilePath, 'hackerNews'],
        [definition.geekNewsFilePath, 'geekNews'],
        [definition.techFeedKeywordsFilePath, 'techFeedKeywords'],
        [definition.techFeedSubscribedFilePath, 'techFeedSubscribed'],
        // 채용공고 파일 (#229). 예: 'job:BACKEND:NEW'
        ...JOB_FILES.map((file): [string, string] => [
          toJobFilePath(definition.jobsFolderPath, file),
          `job:${file.category}:${file.career}`,
        ]),
      ]),
  }
}

// 테마마다 배치를 한 번만 만들어 둔다
export const WORKSPACE_LAYOUTS = Object.fromEntries(
  FOLDER_STRUCTURE_THEMES.map((theme) => [
    theme,
    createWorkspaceLayout(THEME_DEFINITIONS[theme]),
  ]),
) as Record<FolderStructureTheme, WorkspaceLayout>

// 테마를 바꿀 때 열린 탭을 옮길 새 경로를 알려 주는 함수를 만든다.
// 앞 테마에서 이름표가 있던 파일(뉴스·기술 블로그·테크 피드)은 새 테마의 같은 파일 경로로, 아니면 undefined
export function createPathMover(
  from: WorkspaceLayout,
  to: WorkspaceLayout,
  categories: NewsCategoryResponse[],
  companies: TechBlogCompanyResponse[],
): (path: string) => string | undefined {
  const keysByOldPath = from.toFileKeys(categories, companies)
  const newPathsByKey = new Map(
    [...to.toFileKeys(categories, companies)].map(([path, key]) => [key, path]),
  )
  return (path) => {
    const key = keysByOldPath.get(path)
    return key === undefined ? undefined : newPathsByKey.get(key)
  }
}

// [React] Context: 배치는 탐색기·탭·에디터·검색 등 여러 컴포넌트가 쓴다. Workbench가 Provider로 넣고 useWorkspaceLayout()으로 꺼낸다
export const WorkspaceLayoutContext = createContext<WorkspaceLayout>(
  WORKSPACE_LAYOUTS[DEFAULT_FOLDER_STRUCTURE_THEME],
)

export function useWorkspaceLayout(): WorkspaceLayout {
  return useContext(WorkspaceLayoutContext)
}
