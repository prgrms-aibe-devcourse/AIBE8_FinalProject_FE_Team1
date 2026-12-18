// Material Icon Theme(npm material-icon-theme, MIT) 아이콘을 파일·폴더 이름으로 고른다 (#71, THEME-03).
// 아이콘 1,261개와 이름표(material-icons.json, 450KB)는 무거워서, Material을 고른 사람만 받도록 나눠 둔다.
// - 이름표: loadMaterialIcons()를 부를 때 한 번만 받는다 (동적 import)
// - 아이콘: SVG 파일 주소만 미리 알고 있고, 화면에 그 아이콘이 나올 때 브라우저가 그 파일 하나만 받는다

// 패키지의 이름표(VSCode 아이콘 테마 파일) 중 여기서 쓰는 칸만
type MaterialIconManifest = {
  // 아이콘 이름 → SVG 파일 경로 (예: react_ts → ./../icons/react_ts.svg)
  iconDefinitions: Record<string, { iconPath: string }>
  // 파일 이름(소문자) → 아이콘 이름 (예: package.json → nodejs)
  fileNames: Record<string, string>
  // 확장자 → 아이콘 이름 (예: tsx → react_ts). 'test.ts'처럼 점이 든 확장자도 있다
  fileExtensions: Record<string, string>
  // 언어 → 아이콘 이름 (확장자로 못 찾았을 때. 예: markdown → markdown)
  languageIds: Record<string, string>
  // 폴더 이름 → 닫힌/열린 폴더 아이콘 이름 (예: src → folder-src / folder-src-open)
  folderNames: Record<string, string>
  folderNamesExpanded: Record<string, string>
  // 아무것도 못 찾았을 때 쓰는 기본 아이콘
  file: string
  folder: string
  folderExpanded: string
}

// 아이콘 이름 → 빌드된 SVG 파일 주소. 주소(글자)만 들어 있어 가볍다.
// ?no-inline: 작은 SVG를 자바스크립트 안에 글자로 넣지 않고 파일로 둔다 (넣으면 1,261개가 모두 처음에 받아진다)
const ICON_URLS = import.meta.glob<string>(
  '/node_modules/material-icon-theme/icons/*.svg',
  { eager: true, query: '?url&no-inline', import: 'default' },
)

function toIconUrl(manifest: MaterialIconManifest, iconName: string) {
  const fileName = manifest.iconDefinitions[iconName]?.iconPath.split('/').pop()
  return ICON_URLS[`/node_modules/material-icon-theme/icons/${fileName}`]
}

// 파일 이름으로 아이콘 주소를 찾는 함수. VSCode와 같은 순서로 찾는다:
// 파일 이름 전체 → 긴 확장자부터(예: 'vite.config.ts'면 config.ts → ts) → 언어 → 기본 파일 아이콘
export type MaterialIcons = {
  fileIconUrl: (fileName: string, languageId: string) => string | undefined
  folderIconUrl: (folderName: string, isOpen: boolean) => string | undefined
}

// 이름표를 받아 아이콘 찾기 함수를 만든다. 처음 한 번만 받고 그 뒤로는 같은 결과를 쓴다
let materialIconsPromise: Promise<MaterialIcons> | undefined

export function loadMaterialIcons(): Promise<MaterialIcons> {
  materialIconsPromise ??=
    import('material-icon-theme/dist/material-icons.json').then(
      ({ default: manifest }: { default: MaterialIconManifest }) =>
        toMaterialIcons(manifest),
    )
  return materialIconsPromise
}

function toMaterialIcons(manifest: MaterialIconManifest): MaterialIcons {
  const findFileIcon = (fileName: string, languageId: string) => {
    const lowerName = fileName.toLowerCase()
    const byName = manifest.fileNames[lowerName]
    if (byName !== undefined) {
      return byName
    }
    // 'vite.config.ts' → ['config.ts', 'ts'] 순서로 본다
    const parts = lowerName.split('.').slice(1)
    for (let start = 0; start < parts.length; start++) {
      const byExtension = manifest.fileExtensions[parts.slice(start).join('.')]
      if (byExtension !== undefined) {
        return byExtension
      }
    }
    return manifest.languageIds[languageId] ?? manifest.file
  }

  return {
    fileIconUrl: (fileName, languageId) =>
      toIconUrl(manifest, findFileIcon(fileName, languageId)),
    // 이름에 맞는 폴더 아이콘이 없으면(한글 폴더 등) 기본 폴더 아이콘
    folderIconUrl: (folderName, isOpen) => {
      const lowerName = folderName.toLowerCase()
      const iconName = isOpen
        ? (manifest.folderNamesExpanded[lowerName] ?? manifest.folderExpanded)
        : (manifest.folderNames[lowerName] ?? manifest.folder)
      return toIconUrl(manifest, iconName)
    },
  }
}
