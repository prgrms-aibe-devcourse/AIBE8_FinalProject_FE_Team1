import { useState } from 'react'
import { CONTACT_EMAIL } from '../domains/policy/policyDocuments'
import { Dialog } from './Dialog'

type ContactDialogProps = {
  onClose: () => void
}

// 문의하기 창 (메뉴 Help → 문의하기, UI-11).
// 메일 앱이 없는 PC에서도 문의할 수 있게 주소를 보여 주고 복사 버튼을 둔다
export function ContactDialog({ onClose }: ContactDialogProps) {
  // [React] useState: 복사 결과 문장. undefined면 아직 복사하지 않은 것이라 보이지 않는다
  const [copyMessage, setCopyMessage] = useState<string>()

  // 브라우저가 클립보드를 막으면 실패한다. 그때는 주소를 직접 고르라고 알려 준다
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopyMessage('주소를 복사했습니다.')
    } catch {
      setCopyMessage('복사하지 못했습니다. 주소를 직접 선택해 복사해 주세요.')
    }
  }

  return (
    <Dialog
      icon="info"
      title="문의하기"
      buttons={[
        { label: '주소 복사', onClick: () => void copyEmail() },
        {
          label: '메일 쓰기',
          isPrimary: true,
          // mailto: 주소로 이동하면 페이지는 그대로 있고 컴퓨터의 메일 앱이 열린다
          onClick: () => window.location.assign(`mailto:${CONTACT_EMAIL}`),
        },
        { label: '닫기', onClick: onClose },
      ]}
      onClose={onClose}
    >
      <p>불편한 점이나 궁금한 점을 아래 이메일로 보내 주세요.</p>
      <p>
        <b>{CONTACT_EMAIL}</b>
      </p>
      {/* [React] 조건 && 요소: 복사를 눌렀을 때만 결과 문장을 그린다. role="status"는 화면 낭독기가 읽게 한다 */}
      {copyMessage && <p role="status">{copyMessage}</p>}
    </Dialog>
  )
}
