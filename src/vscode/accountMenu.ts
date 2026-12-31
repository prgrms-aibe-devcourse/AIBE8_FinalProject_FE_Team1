import { startGoogleLogin } from '../domains/member/googleLogin'
import type { ContextMenuItem } from './ContextMenu'
import type { WorkbenchState } from './useWorkbench'

// 계정 메뉴 (와이어프레임 P-08). VSCode 화면의 액티비티 바와 IntelliJ 화면의 계정 버튼이 같이 쓴다.
// - 비로그인(P-08a): Sign in with Email / Google / Sign Up
// - 로그인(P-08b): VSCode Accounts 메뉴의 '계정 (GitHub) >'처럼 닉네임 줄 하나, 마우스를 올리면 하위 메뉴.
//   Subscribed Keywords는 키워드 파일을 연다 (#177). Reports는 관리자의 신고 처리 탭을 연다 (#390)
export function createAccountMenuItems(
  workbench: WorkbenchState,
): ContextMenuItem[] {
  const { accountName, auth, openMyPage, signInFlow, signUpFlow } = workbench
  // 이름이 있으면 로그인한 상태다
  if (accountName !== undefined) {
    return [
      {
        label: accountName,
        submenu: [
          { label: 'My Page', onSelect: () => openMyPage() },
          {
            label: 'Subscribed Keywords',
            onSelect: () =>
              workbench.editorTabs.openTab(
                workbench.workspaceLayout.keywordFilePath,
              ),
          },
          { label: 'Friends', onSelect: () => openMyPage('Friends') },
          // 관리자에게만 보인다
          ...(workbench.isAdmin
            ? [{ label: 'Reports', onSelect: workbench.openReports }]
            : []),
          'separator',
          { label: 'Sign Out', onSelect: () => void auth.signOut() },
        ],
      },
    ]
  }
  return [
    // 'email'을 넘기면 로그인 방법 고르기를 건너뛰고 이메일 단계부터 연다
    { label: 'Sign in with Email', onSelect: () => signInFlow.open('email') },
    { label: 'Sign in with Google', onSelect: startGoogleLogin },
    'separator',
    { label: 'Sign Up', onSelect: signUpFlow.open },
  ]
}
