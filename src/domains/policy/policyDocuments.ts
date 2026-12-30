// 이용약관·개인정보처리방침 문서. 에디터에 읽기 전용 마크다운 탭으로 열린다 (와이어프레임 P-17)
// 내용은 노션 「서비스 정책」(공통·회원·개인정보·저작권·신고 제재)을 옮긴 초안이다.
// 정책이 바뀌면 이 파일의 글만 고친다

export type PolicyDocument = {
  // 탭 이름으로 보이는 파일 이름
  fileName: string
  content: string
}

// 탭 id 앞에 붙는 표시. 탐색기 파일 경로와 겹치지 않게 한다 (Welcome 탭의 'welcome://'과 같은 방식)
const POLICY_TAB_PREFIX = 'policy://'

// 문의 받을 이메일. 약관·개인정보처리방침과 문의하기 창(ContactDialog)이 같이 쓴다
export const CONTACT_EMAIL = 'mineboy123@naver.com'

const TERMS_OF_SERVICE: PolicyDocument = {
  fileName: '이용약관.md',
  content: `# 이용약관

> 초안입니다. 실제 내용은 서비스 정책을 확정한 뒤 바꿉니다.

## 1. 서비스
- teum은 VSCode처럼 보이는 화면에서 뉴스·기술 블로그·커뮤니티 글·채용공고를 보는 **비상업 서비스**입니다.
- 광고와 유료 기능이 없습니다.
- VSCode는 마이크로소프트의 상표이며, teum은 **VSCode 공식 서비스가 아닙니다.**

## 2. 회원
- 이메일 또는 구글 계정으로 가입합니다.
- 비밀번호는 8자 이상, 영문·숫자·특수기호를 섞어야 합니다.
- 닉네임은 2~10자이며 다른 회원과 겹칠 수 없고, 일주일에 한 번 바꿀 수 있습니다.
- 로그인을 5번 틀리면 잠시 로그인할 수 없습니다.

## 3. 회원 탈퇴
- 탈퇴하면 2주 뒤에 계정이 삭제되고, 그 안에는 복구할 수 있습니다.
- 같은 이메일로는 2주 뒤에 다시 가입할 수 있습니다.
- 쓴 글·댓글은 "탈퇴한 사용자"로 남았다가 2주 뒤 모두 삭제됩니다.

## 4. 금지 행위와 제재
- 욕설, 음란물, 정치 글, 도배·광고, 사칭, 개인정보 노출, 저작권 침해는 신고 대상입니다.
- 서로 다른 회원 3명이 신고한 글·댓글은 먼저 가리고, 관리자가 확인합니다.
- 신고가 승인되면 처음에는 경고하고, 두 번째는 3일, 세 번째부터는 7일 동안 글과 댓글을 쓸 수 없습니다.
- 제재를 받으면 게시판에 횟수와 기간을 알려 드리며, 억울하면 아래 문의처로 이의를 제기할 수 있습니다.

## 5. 콘텐츠와 저작권
- 기사·글의 **본문은 저장하지도 보여 주지도 않습니다.** 제목, 요약, 출처, 원문 링크만 씁니다.
- 출처를 표시합니다: 언론사 이름과 원문 링크, "Powered by NewsData.io API".
- 회원이 쓴 커뮤니티 글·댓글의 저작권은 작성자에게 있으며, 서비스는 화면에 보여 주는 데만 씁니다.
- 권리자가 요청하면 해당 출처를 끄고 그 출처의 글을 삭제합니다.

## 6. 문의
- 이메일: ${CONTACT_EMAIL}
`,
}

const PRIVACY_POLICY: PolicyDocument = {
  fileName: '개인정보처리방침.md',
  content: `# 개인정보처리방침

> 초안입니다. 실제 내용은 서비스 정책을 확정한 뒤 바꿉니다.

## 1. 받는 정보
- 가입할 때: 이메일, 닉네임, 비밀번호(암호화해서 저장)
- 구글로 가입할 때: 구글 계정 이메일

## 2. 자동으로 저장되는 정보
- 서비스를 이용할 때 접속 IP, 접속 시간, 브라우저 정보
- 로그인 유지를 위한 쿠키

## 3. 보관 기간
- 회원 정보: 탈퇴한 뒤 2주가 지나면 삭제합니다.
- 신고된 글·댓글: 신고할 때의 제목과 내용을 따로 저장합니다. 글을 지워도 남으며, 쓴 회원이 탈퇴한 뒤 2주가 지나면 삭제합니다.
- 접속 기록: 3개월 보관한 뒤 삭제합니다 (통신비밀보호법). 탈퇴해도 이 기간까지는 보관합니다.

## 4. 처리 위탁
- 서버와 데이터는 AWS(Amazon Web Services)에 보관합니다.

## 5. 회원의 권리
- 마이페이지에서 내 정보를 보고 닉네임을 바꿀 수 있습니다.
- 마이페이지에서 언제든 탈퇴할 수 있습니다.

## 6. 개인정보 보호 책임자
- 담당: 김영서
- 이메일: ${CONTACT_EMAIL}
`,
}

const POLICY_DOCUMENTS = [TERMS_OF_SERVICE, PRIVACY_POLICY]

// 에디터 탭 id. 예) 'policy://이용약관.md'
export function toPolicyTabId(document: PolicyDocument): string {
  return POLICY_TAB_PREFIX + document.fileName
}

export const TERMS_OF_SERVICE_TAB_ID = toPolicyTabId(TERMS_OF_SERVICE)
export const PRIVACY_POLICY_TAB_ID = toPolicyTabId(PRIVACY_POLICY)

// 탭 id로 문서를 찾는다. 약관 탭이 아니면 undefined
export function findPolicyDocument(tabId: string): PolicyDocument | undefined {
  return POLICY_DOCUMENTS.find((document) => toPolicyTabId(document) === tabId)
}
