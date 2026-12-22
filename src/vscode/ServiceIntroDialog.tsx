import { Dialog } from './Dialog'

type ServiceIntroDialogProps = {
  onClose: () => void
}

// 메뉴 Run을 누르면 뜨는 서비스 소개·후원 창 (와이어프레임 P-16b)
export function ServiceIntroDialog({ onClose }: ServiceIntroDialogProps) {
  return (
    <Dialog
      icon="info"
      title="teum — 회사에서 몰래 보는 뉴스"
      buttons={[
        // 후원 받을 곳(링크)이 아직 정해지지 않아 지금은 창만 닫는다
        { label: '후원하기', isPrimary: true, onClick: onClose },
        { label: '닫기', onClick: onClose },
      ]}
      onClose={onClose}
    >
      <p>
        VSCode처럼 보이는 화면에서 뉴스·기술 블로그·커뮤니티 글·채용공고를 코드
        모양으로 본다.
      </p>
      <p>
        평소엔 위장 코드, <b>Alt+Z(맥은 ⌥Z)를 누르는 동안만</b> 뉴스가 보인다.
      </p>
      <br />
      <p>서비스가 마음에 들면 후원으로 응원해 주세요.</p>
    </Dialog>
  )
}
