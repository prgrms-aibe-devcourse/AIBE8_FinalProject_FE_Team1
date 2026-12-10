import { createContext, useContext } from 'react'
import type { NewsCategoryResponse } from '../api/news'
import {
  PROJECT_FILES,
  PROJECT_FOLDER_PATHS,
  type ProjectFile,
} from './workspaceFiles'

// 탐색기에 보이는 "가짜 프로젝트"의 배치: 어떤 폴더·파일이 어디에 있는지 (#137).
// 경로를 이 파일 한곳에서 정하고, 탐색기·탭·에디터·검색·Command Palette·Welcome·터미널이 모두 이 배치를 따른다.
// 폴더 구조 테마(#70)가 생기면 테마마다 배치가 하나씩 생긴다 (React·Next.js·Vue …)

// 배치를 정할 때 적는 값
type WorkspaceLayoutDefinition = {
  // 모양만 있는 프로젝트 파일 (package.json, src/App.tsx …). 열면 내용이 읽기 전용으로 보인다
  projectFiles: ProjectFile[]
  // 안에 아무것도 없어도 보여 줄 폴더 (node_modules, public …). 파일이 들어 있는 폴더는 자동으로 생긴다
  emptyFolderPaths: string[]
  // 화면을 처음 열었을 때 펼쳐 둘 폴더
  initiallyOpenFolderPaths: string[]
  // 뉴스 카테고리 파일이 들어가는 폴더와 확장자 (예: src/news, tsx → src/news/ai.tsx)
  newsFolderPath: string
  newsFileExtension: string
  // 기술 블로그 파일 (BLOG-01), 테크 피드 파일 (FEED-01)
  techBlogFilePath: string
  geekNewsFilePath: string
  hackerNewsFilePath: string
}

// 다른 코드가 쓰는 배치. 정해 둔 값 + 그 값으로 경로를 계산하는 함수
export type WorkspaceLayout = WorkspaceLayoutDefinition & {
  // 카테고리 파일 이름 (예: ai.tsx)
  newsFileName: (category: NewsCategoryResponse) => string
  // 카테고리 파일 경로 (예: src/news/ai.tsx)
  newsFilePath: (category: NewsCategoryResponse) => string
  // 경로로 카테고리를 찾는다. 카테고리 파일이 아니면 undefined
  findNewsCategory: <T extends NewsCategoryResponse>(
    categories: T[],
    path: string,
  ) => T | undefined
  // 기술 블로그·테크 피드 파일인지 (위장 코드 + Z 키로 보는 파일)
  isTechFile: (path: string) => boolean
  // 경로로 프로젝트 파일을 찾는다. 프로젝트 파일이 아니면 undefined
  findProjectFile: (path: string) => ProjectFile | undefined
}

// 서버가 주는 파일 이름에서 확장자를 뗀다 ('ai.tsx' → 'ai'). 확장자는 배치(테마)가 붙인다
export function toNewsBaseName(category: NewsCategoryResponse): string {
  return category.fileName.replace(/\.[^.]+$/, '')
}

function createWorkspaceLayout(
  definition: WorkspaceLayoutDefinition,
): WorkspaceLayout {
  const newsFileName = (category: NewsCategoryResponse) =>
    `${toNewsBaseName(category)}.${definition.newsFileExtension}`
  const newsFilePath = (category: NewsCategoryResponse) =>
    `${definition.newsFolderPath}/${newsFileName(category)}`
  const techFilePaths = [
    definition.techBlogFilePath,
    definition.geekNewsFilePath,
    definition.hackerNewsFilePath,
  ]

  return {
    ...definition,
    newsFileName,
    newsFilePath,
    findNewsCategory: (categories, path) =>
      categories.find((category) => newsFilePath(category) === path),
    isTechFile: (path) => techFilePaths.includes(path),
    findProjectFile: (path) =>
      definition.projectFiles.find((file) => file.path === path),
  }
}

// React(Vite) 프로젝트 모양. 폴더 구조 테마(#70) 전에는 이 배치 하나만 쓴다
export const REACT_LAYOUT = createWorkspaceLayout({
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: PROJECT_FOLDER_PATHS,
  initiallyOpenFolderPaths: ['src', 'src/news'],
  newsFolderPath: 'src/news',
  newsFileExtension: 'tsx',
  techBlogFilePath: 'src/tech-blog/techBlog.tsx',
  geekNewsFilePath: 'src/techfeed/ko/geeknews.ts',
  hackerNewsFilePath: 'src/techfeed/en/hackernews.ts',
})

// [React] Context: 배치는 탐색기·탭·에디터·검색 등 여러 컴포넌트가 쓴다. Workbench가 Provider로 넣고 useWorkspaceLayout()으로 꺼낸다
export const WorkspaceLayoutContext =
  createContext<WorkspaceLayout>(REACT_LAYOUT)

export function useWorkspaceLayout(): WorkspaceLayout {
  return useContext(WorkspaceLayoutContext)
}
