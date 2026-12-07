import { createContext, useContext } from 'react'
import { formatShortcut, type Platform } from './platform'

// [React] Context: 여러 컴포넌트가 같이 쓰는 값을 props로 한 단계씩 넘기지 않고 바로 꺼내 쓰는 방법.
// Workbench가 <PlatformContext.Provider value={...}>로 화면 전체를 감싸 값을 넣고,
// 그 안의 어떤 컴포넌트든 usePlatform()으로 꺼낸다.
// 나중에 설정 탭(Title Bar Style)에서 OS 모양을 바꾸면 Provider 값만 바꾸면 화면 전체가 따라 바뀐다
// 괄호 안 'mac'은 Provider 밖에서 꺼냈을 때 쓰는 기본값이다
export const PlatformContext = createContext<Platform>('mac')

// 지금 화면이 어느 OS 모양인지
export function usePlatform(): Platform {
  // [React] useContext: 가장 가까운 Provider가 넣어 둔 값을 꺼낸다
  return useContext(PlatformContext)
}

// 단축키를 지금 OS 모양으로 바꿔 주는 함수를 돌려준다
// 사용 예) const shortcut = useShortcutFormatter()
//          <IconButton label={`Toggle Panel (${shortcut('Cmd+J')})`} />
export function useShortcutFormatter() {
  const platform = usePlatform()
  return (keys: string) => formatShortcut(keys, platform)
}
