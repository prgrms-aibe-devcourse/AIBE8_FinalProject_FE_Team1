import type { MaterialIcons } from '../vscode/materialIcons'
import { FILE_KIND_ICONS } from './fileKinds'
import { toIdeIconUrl } from './ideIcons'
import { toFileKind } from './projectTree'

// 같이 쓰는 부품(검색 결과, 도움말의 파일 표 등)이 파일 아이콘을 그릴 때 쓰는 그림 목록.
// VSCode 화면의 Material 아이콘 테마와 같은 모양이라, 부품은 어느 화면인지 몰라도 된다
export const IDE_FILE_ICONS: MaterialIcons = {
  fileIconUrl: (fileName) =>
    toIdeIconUrl(FILE_KIND_ICONS[toFileKind(fileName)]),
  folderIconUrl: () => toIdeIconUrl('folder'),
}
