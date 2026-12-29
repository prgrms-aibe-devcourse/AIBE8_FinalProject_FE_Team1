import type { IdeIconName } from './ideIcons'

// 파일 트리, 탭, 상태 바에서 아이콘으로 구분하는 파일과 폴더의 종류
export type FileKind =
  | 'folder'
  | 'module'
  | 'sourceFolder'
  | 'resourcesFolder'
  | 'testFolder'
  | 'package'
  | 'class'
  | 'runnableClass'
  | 'groovy'
  | 'config'
  | 'markdown'
  | 'html'
  | 'css'
  | 'json'
  | 'javaScript'
  | 'typeScript'
  | 'vue'
  | 'python'
  | 'sql'
  | 'shell'
  | 'toml'
  | 'gitignore'
  | 'text'
  | 'library'
  | 'scratches'

export const FILE_KIND_ICONS: Record<FileKind, IdeIconName> = {
  folder: 'folder',
  module: 'module',
  sourceFolder: 'sourceRoot',
  resourcesFolder: 'resourcesRoot',
  testFolder: 'testRoot',
  package: 'package',
  class: 'class',
  runnableClass: 'class',
  groovy: 'groovy',
  config: 'yaml',
  markdown: 'markdown',
  html: 'html',
  css: 'css',
  json: 'json',
  javaScript: 'javaScript',
  typeScript: 'typeScript',
  vue: 'vue',
  python: 'python',
  sql: 'sql',
  shell: 'shell',
  toml: 'toml',
  gitignore: 'gitignore',
  text: 'text',
  library: 'libraryFolder',
  scratches: 'scratches',
}
