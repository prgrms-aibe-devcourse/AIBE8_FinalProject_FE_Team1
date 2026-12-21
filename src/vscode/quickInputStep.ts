// 선택창(QuickInput) 한 단계의 모양. 로그인·회원가입 흐름(domains/member)이 이 모양으로 단계를 만들어 넘기고,
// vscode/QuickInput.tsx가 그린다. 도메인이 vscode/에서 가져다 쓸 수 있는 '부품 모양' 파일이다 (CONVENTION.md)

// 고르기 단계의 항목 한 줄
// - description: 이름 오른쪽에 흐리게 보이는 설명
// - onSelect: 눌렀을 때(또는 Enter) 할 일
export type QuickPickItem = {
  label: string
  icon?: string
  description?: string
  onSelect: () => void
}

// 체크 단계의 항목 한 줄 (예: 이용약관 동의)
// - isRequired: 꼭 체크해야 OK를 누를 수 있다
// - action: 줄 오른쪽 글자 버튼 (예: '열어 보기' → 약관 탭)
export type QuickCheckItem = {
  id: string
  label: string
  isRequired?: boolean
  action?: { label: string; onClick: () => void }
}

// 선택창 한 단계. 모든 단계가 위쪽 제목 줄(← 뒤로, 제목, 1/2)을 같이 쓴다
// - pick: 항목 고르기 (입력창에 글자를 치면 항목이 걸러진다)
// - input: 글자 입력. Enter를 누르면 onAccept에 입력값을 넘긴다
// - check: 체크박스 여러 개 + OK 버튼 (VSCode Quick Pick의 여러 개 고르기 모양)
type QuickInputStepBase = {
  // 단계마다 다른 이름. 이름이 바뀌면 입력창을 비운다 (아래 key 설명)
  id: string
  title: string
  // 단계 표시. { current: 1, total: 2 } → 제목 오른쪽에 '1/2'
  stepNumber?: { current: number; total: number }
  // 있으면 제목 왼쪽에 ← 버튼이 생긴다
  onBack?: () => void
  // 입력칸 아래 빨간 상자에 보일 오류 메시지
  errorMessage?: string
}

export type QuickInputStep = QuickInputStepBase &
  (
    | { kind: 'pick'; placeholder?: string; items: QuickPickItem[] }
    | {
        kind: 'input'
        placeholder?: string
        // 입력칸 아래 안내 문구 (오류가 없을 때만 보인다)
        prompt?: string
        // 비밀번호처럼 글자를 가려서 보여 줄지
        isPassword?: boolean
        // 처음 입력칸에 넣어 둘 값 (← 뒤로 왔을 때 앞에서 쓴 값)
        initialValue?: string
        onAccept: (value: string) => void
      }
    | {
        kind: 'check'
        items: QuickCheckItem[]
        // OK를 누르면 체크한 항목 id 목록을 넘긴다
        onAccept: (checkedIds: string[]) => void
      }
  )
