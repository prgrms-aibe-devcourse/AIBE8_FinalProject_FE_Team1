import setiTheme from './icons/seti/vs-seti-icon-theme.json'

// VSCode 기본 파일 아이콘 테마 Seti를 그대로 그린다 (#159, THEME-03).
// VSCode 저장소의 Seti 폰트(seti.woff)와 매핑표(vs-seti-icon-theme.json)를 바꾸지 않고 가져왔다 (MIT, icons/seti/LICENSE.md).
// 아이콘 하나 = 폰트 글자 하나 + 색. 예: .java → 글자 \E050, 색 #cc3e44 (빨간 J)

// 매핑표 중 여기서 쓰는 칸. 밝은 색 테마용 칸(light)도 모양이 같다
type SetiAssociations = {
  // 파일 이름(소문자) → 아이콘 이름 (예: readme.md → _info)
  fileNames: Record<string, string>
  // 확장자 → 아이콘 이름 (예: java → _java). 'spec.ts'처럼 점이 든 확장자도 있다
  fileExtensions: Record<string, string>
  // 언어 → 아이콘 이름 (확장자로 못 찾았을 때. 예: json → _json)
  languageIds: Record<string, string>
  // 아무것도 못 찾았을 때 쓰는 기본 아이콘
  file: string
}

type SetiTheme = SetiAssociations & {
  // 아이콘 이름 → 폰트 글자('\\E050' 모양 글자)와 색. 색이 없는 아이콘도 있다 (_todo)
  iconDefinitions: Record<string, { fontCharacter: string; fontColor?: string }>
  // 밝은 색 테마에서 먼저 보는 칸. 없는 칸은 위(어두운 테마) 칸을 쓴다
  light: Partial<SetiAssociations>
}

const SETI_THEME = setiTheme as SetiTheme

export type SetiIcon = {
  // 화면에 그릴 폰트 글자 (예: '')
  character: string
  // 어두운 테마 색과 밝은 테마 색. 어느 쪽을 쓸지는 CSS가 <html data-color-theme>를 보고 고른다.
  // 색이 없으면(undefined) VSCode처럼 파일 이름과 같은 글자 색으로 그린다
  color: string | undefined
  lightColor: string | undefined
}

// 파일 이름으로 Seti 아이콘을 찾는다. VSCode와 같은 순서:
// 파일 이름 전체 → 긴 확장자부터(예: 'vite.config.ts'면 config.ts → ts) → 언어 → 기본 파일 아이콘
export function findSetiIcon(fileName: string, languageId: string): SetiIcon {
  const icon = toIconDefinition(findIconName(fileName, languageId, false))
  const lightIcon = toIconDefinition(findIconName(fileName, languageId, true))
  return {
    character: toCharacter(icon.fontCharacter),
    color: icon.fontColor,
    lightColor: lightIcon.fontColor,
  }
}

function findIconName(
  fileName: string,
  languageId: string,
  isLight: boolean,
): string {
  // 밝은 테마면 단계마다 light 칸을 먼저 보고, 없으면 기본 칸을 본다
  const associations = isLight ? [SETI_THEME.light, SETI_THEME] : [SETI_THEME]
  const findIn = (
    pick: (table: Partial<SetiAssociations>) => string | undefined,
  ) =>
    associations
      .map(pick)
      .find((iconName): iconName is string => iconName !== undefined)

  const lowerName = fileName.toLowerCase()
  const byName = findIn((table) => table.fileNames?.[lowerName])
  if (byName !== undefined) {
    return byName
  }
  // 'vite.config.ts' → ['config.ts', 'ts'] 순서로 본다
  const parts = lowerName.split('.').slice(1)
  for (let start = 0; start < parts.length; start++) {
    const extension = parts.slice(start).join('.')
    const byExtension = findIn((table) => table.fileExtensions?.[extension])
    if (byExtension !== undefined) {
      return byExtension
    }
  }
  return (
    findIn((table) => table.languageIds?.[languageId]) ??
    findIn((table) => table.file) ??
    SETI_THEME.file
  )
}

function toIconDefinition(iconName: string) {
  return (
    SETI_THEME.iconDefinitions[iconName] ??
    SETI_THEME.iconDefinitions[SETI_THEME.file]
  )
}

// 매핑표의 '\\E050'(역슬래시 + 16진수 글자)를 실제 글자 ''으로 바꾼다
function toCharacter(fontCharacter: string): string {
  return String.fromCodePoint(parseInt(fontCharacter.slice(1), 16))
}
