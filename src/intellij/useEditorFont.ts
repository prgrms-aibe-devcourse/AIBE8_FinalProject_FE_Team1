import { useEffect, useState } from 'react'
import './ideFonts.css'

export const EDITOR_FONT_FAMILY = '"JetBrains Mono", Menlo, Monaco, monospace'

// 에디터 글꼴 파일을 다 받았는지 알려 준다.
// Monaco는 처음 그릴 때 글자 너비를 재 두기 때문에, 글꼴이 늦게 오면 커서와 선택 위치가 글자와 어긋난다.
// 그래서 글꼴을 받은 뒤에 에디터를 그린다
export function useEditorFont(): boolean {
  const [isFontReady, setIsFontReady] = useState(false)

  // [React] useEffect + []: 화면이 처음 그려진 뒤 한 번 글꼴을 요청하고, 끝나면 state를 바꿔 에디터를 그리게 한다
  useEffect(() => {
    // 받지 못하면 다음 글꼴(Menlo)로 보이면 되므로 성공과 실패 모두 준비된 것으로 본다
    void Promise.allSettled([
      document.fonts.load('16px "JetBrains Mono"'),
      document.fonts.load('italic 16px "JetBrains Mono"'),
      document.fonts.load('bold 16px "JetBrains Mono"'),
    ]).then(() => setIsFontReady(true))
  }, [])

  return isFontReady
}
