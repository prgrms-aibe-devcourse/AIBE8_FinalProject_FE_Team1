// 화면을 어느 OS의 VSCode처럼 보여줄지
// - mac: 타이틀바 왼쪽에 신호등 + ☰ 메뉴, 단축키는 ⇧⌘P 모양
// - windows: 타이틀바에 File·Edit… 메뉴바, 오른쪽에 _ □ X, 단축키는 Ctrl+Shift+P 모양
export const PLATFORMS = ['mac', 'windows'] as const
export type Platform = (typeof PLATFORMS)[number]

// 브라우저가 알려주는 OS 이름으로 정한다. Mac(iPad 포함)이 아니면 모두 Windows 모양으로 보여준다
export function detectPlatform(): Platform {
  // userAgentData는 최신 크롬·엣지에만 있다. 없으면 오래된 navigator.platform을 쓴다
  const navigatorWithUserAgentData = navigator as Navigator & {
    userAgentData?: { platform: string }
  }
  const platformName =
    navigatorWithUserAgentData.userAgentData?.platform ?? navigator.platform
  return /mac|iphone|ipad/i.test(platformName) ? 'mac' : 'windows'
}

// Mac VSCode는 보조 키를 기호로, 이 순서대로 붙여 쓴다 (예: ⌃⇧` , ⇧⌘P)
const MAC_KEY_SYMBOLS: Record<string, string> = {
  Ctrl: '⌃',
  Alt: '⌥',
  Shift: '⇧',
  Cmd: '⌘',
}
const MAC_KEY_ORDER = ['Ctrl', 'Alt', 'Shift', 'Cmd']

// Windows VSCode는 Ctrl → Shift → Alt 순서로 +를 넣어 쓴다 (예: Ctrl+Shift+P, Ctrl+Alt+B)
// Mac의 Cmd 키는 Windows에서 Ctrl 키가 맡는다
const WINDOWS_KEY_NAMES: Record<string, string> = {
  Cmd: 'Ctrl',
  Ctrl: 'Ctrl',
  Shift: 'Shift',
  Alt: 'Alt',
}
const WINDOWS_KEY_ORDER = ['Ctrl', 'Shift', 'Alt']

// 코드에는 단축키를 'Cmd+Shift+P'처럼 한 가지 모양으로 적고, 화면에 보일 때 OS에 맞게 바꾼다
// 예) formatShortcut('Cmd+Shift+P', 'mac') → '⇧⌘P'
//     formatShortcut('Cmd+Shift+P', 'windows') → 'Ctrl+Shift+P'
// 여러 번 누르는 단축키는 띄어 쓴다: 'Cmd+K Cmd+T' → '⌘K ⌘T' / 'Ctrl+K Ctrl+T'
export function formatShortcut(shortcut: string, platform: Platform): string {
  return shortcut
    .split(' ')
    .map((chord) => formatChord(chord, platform))
    .join(' ')
}

// 한 번에 같이 누르는 키 묶음 하나(예: 'Cmd+Shift+P')를 바꾼다
function formatChord(chord: string, platform: Platform): string {
  const keys = chord.split('+')
  // 마지막 키(P, B, ` 등)가 실제로 누르는 글자 키, 나머지는 보조 키
  const mainKey = keys[keys.length - 1]
  const modifierKeys = keys.slice(0, -1)

  if (platform === 'mac') {
    const symbols = MAC_KEY_ORDER.filter((key) => modifierKeys.includes(key))
      .map((key) => MAC_KEY_SYMBOLS[key])
      .join('')
    return symbols + mainKey
  }

  // Cmd와 Ctrl은 Windows에서 둘 다 Ctrl이 되므로 같은 이름은 한 번만 쓴다
  const windowsModifierKeys = new Set(
    modifierKeys.map((key) => WINDOWS_KEY_NAMES[key]),
  )
  return [
    ...WINDOWS_KEY_ORDER.filter((key) => windowsModifierKeys.has(key)),
    mainKey,
  ].join('+')
}
