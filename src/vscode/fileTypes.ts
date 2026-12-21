// 확장자별로 에디터 언어, 상태바 언어 이름을 정한다.
// languageId는 VSCode 언어 이름과 같게 쓴다. Seti·Material 아이콘 매핑표가 이 이름으로 아이콘을 찾기 때문이다 (#175)
// 파일 아이콘은 Seti 매핑표(setiIcons.ts)나 Material 이름표(materialIcons.ts)가 정한다 (#159)

export type FileType = {
  languageId: string
  languageLabel: string
}

const JAVASCRIPT: FileType = {
  languageId: 'javascript',
  languageLabel: 'JavaScript',
}

const YAML: FileType = {
  languageId: 'yaml',
  languageLabel: 'YAML',
}

const FILE_TYPES: Record<string, FileType> = {
  mjs: JAVASCRIPT,
  js: JAVASCRIPT,
  jsx: {
    languageId: 'javascriptreact',
    languageLabel: 'JavaScript JSX',
  },
  tsx: {
    languageId: 'typescriptreact',
    languageLabel: 'TypeScript JSX',
  },
  java: {
    languageId: 'java',
    languageLabel: 'Java',
  },
  py: {
    languageId: 'python',
    languageLabel: 'Python',
  },
  sql: {
    languageId: 'sql',
    languageLabel: 'SQL',
  },
  yaml: YAML,
  yml: YAML,
  // 폴더 구조 테마(#70)의 Vue 파일. Monaco에는 vue 언어가 없어서 NewsEditor가 등록하고 Shiki가 색을 칠한다
  vue: {
    languageId: 'vue',
    languageLabel: 'Vue',
  },
  // Spring 테마의 build.gradle·settings.gradle
  gradle: {
    languageId: 'groovy',
    languageLabel: 'Groovy',
  },
  ts: {
    languageId: 'typescript',
    languageLabel: 'TypeScript',
  },
  json: {
    languageId: 'json',
    languageLabel: 'JSON',
  },
  md: {
    languageId: 'markdown',
    languageLabel: 'Markdown',
  },
  css: {
    languageId: 'css',
    languageLabel: 'CSS',
  },
  html: {
    languageId: 'html',
    languageLabel: 'HTML',
  },
}

const PLAIN_TEXT: FileType = {
  languageId: 'plaintext',
  languageLabel: 'Plain Text',
}

export function getFileType(fileName: string): FileType {
  const extension = fileName.split('.').pop() ?? ''
  return FILE_TYPES[extension] ?? PLAIN_TEXT
}
