import styles from './CodexChat.module.css'

// AI agent 창의 Codex 탭 내용 (#256). SecondarySideBar가 Codex 탭이 열려 있을 때만 그린다.
// 익명 전체 채팅이지만 채팅방처럼 보이지 않게 실제 Codex 창의 배치를 따른다
export function CodexChat() {
  return (
    <>
      <div className={styles.conversation}>
        <p className={styles.emptyMessage}>
          Chat anonymously with everyone online.
        </p>
      </div>
      <LockedComposer />
    </>
  )
}

// 입력할 수 없는 입력창. 보내기 API를 아직 연결하지 않아서, 입력을 받으면 보낸 글로 오해할 수 있다
function LockedComposer() {
  return (
    // title: 마우스를 올리면 보이는 안내. 비활성 input에는 안내가 뜨지 않는 브라우저가 있어 바깥 상자에 둔다
    <div className={styles.composer} title="Sending messages is coming soon.">
      {/* [React] disabled: 값을 적지 않으면 true다. 입력과 클릭을 막는다 */}
      <input
        className={styles.input}
        placeholder="Ask for follow-up changes"
        aria-label="Message (read only)"
        disabled
      />
      <div className={styles.composerActions}>
        {/* 실제 Codex 창의 모양만 흉내 낸 아이콘이라 화면 낭독기에서는 숨긴다 */}
        <i className="codicon codicon-add" aria-hidden="true" />
        {/* 실제 Codex 창에서 모델 이름이 보이는 자리 */}
        <span className={styles.accessMode}>Read only</span>
        <button
          type="button"
          className={styles.sendButton}
          aria-label="Send"
          disabled
        >
          <i className="codicon codicon-arrow-up" />
        </button>
      </div>
    </div>
  )
}
