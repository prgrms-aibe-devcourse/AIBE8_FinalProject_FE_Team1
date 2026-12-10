import { createContext, useContext, useEffect, useState } from 'react'
import type { MaterialIcons } from './materialIcons'

// 파일 아이콘 테마 (와이어프레임 P-10b, THEME-03). 설정 모달 Appearance > File Icon Theme에서 고른다
// - seti: VSCode 기본. 파일에만 글자 아이콘, 폴더는 화살표만
// - material: Material Icon Theme. 파일·폴더 모두 그림 아이콘
export const ICON_THEMES = ['seti', 'material'] as const
export type IconTheme = (typeof ICON_THEMES)[number]
export const DEFAULT_ICON_THEME: IconTheme = 'seti'

export const ICON_THEME_LABELS: Record<IconTheme, string> = {
  seti: 'Seti (Visual Studio Code)',
  material: 'Material Icon Theme',
}

// [React] Context: 파일 아이콘을 그리는 곳(탐색기·탭·검색·Command Palette)이 여러 군데라 props 대신 Context로 나눠 준다.
// 값이 undefined면 Seti 아이콘을 그린다 (Seti를 골랐거나, Material 이름표를 받는 중)
export const MaterialIconsContext = createContext<MaterialIcons | undefined>(
  undefined,
)

// 지금 Material 아이콘을 써야 하면 아이콘 찾기 함수, 아니면 undefined
export function useMaterialIcons(): MaterialIcons | undefined {
  // [React] useContext: 가장 가까운 Provider가 넣어 둔 값을 꺼낸다
  return useContext(MaterialIconsContext)
}

// Workbench가 부른다. Material을 고르면 그때 이름표를 받아 아이콘 찾기 함수를 돌려준다
export function useLoadedMaterialIcons(
  iconTheme: IconTheme,
): MaterialIcons | undefined {
  // [React] useState: 받아 둔 아이콘 찾기 함수. 한 번 받으면 Seti로 바꿨다 돌아와도 다시 받지 않는다
  const [materialIcons, setMaterialIcons] = useState<MaterialIcons>()

  // [React] useEffect + [iconTheme]: 아이콘 테마가 바뀔 때마다 실행된다. Material이고 아직 안 받았으면 받는다
  useEffect(() => {
    if (iconTheme !== 'material' || materialIcons !== undefined) {
      return
    }
    // 받는 사이에 화면이 사라졌으면 결과를 버린다
    let isCancelled = false
    // materialIcons.ts 파일째로 나중에 받는다. 아이콘 주소 1,261개도 그 파일에 있어서, Seti만 쓰는 사람은 받지 않는다
    void import('./materialIcons')
      .then(({ loadMaterialIcons }) => loadMaterialIcons())
      .then((icons) => {
        if (!isCancelled) {
          setMaterialIcons(icons)
        }
      })
    return () => {
      isCancelled = true
    }
  }, [iconTheme, materialIcons])

  return iconTheme === 'material' ? materialIcons : undefined
}
