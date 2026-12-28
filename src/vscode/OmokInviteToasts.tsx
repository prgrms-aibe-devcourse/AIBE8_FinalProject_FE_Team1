import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { OmokInvite } from '../api/omokSocket'
import {
  acceptOmokInvite,
  closeOmokInviteNotice,
  getOmokBattleState,
  rejectOmokInvite,
  subscribeOmokBattle,
} from '../domains/game/omokBattleStore'
import { toRemainingSeconds } from '../domains/game/useOmokBattle'
import { NotificationToast } from './NotificationToast'
import { NOTIFICATION_HIDE_MS } from './useNotification'
import toastStyles from './NotificationToast.module.css'
import styles from './OmokInviteToasts.module.css'

// [React] props: 부모(Workbench)가 넘겨주는 값
type OmokInviteToastsProps = {
  // 오목 화면을 연다. 초대를 수락했을 때와, 친구가 내 초대를 수락해 판이 시작됐을 때 부른다
  onOpenOmok: () => void
}

// 오른쪽 아래의 오목 초대 알림들 (#248). 오목 화면을 열지 않아도 보이도록 Workbench가 그린다.
// 받은 초대마다 [수락] [거절]이 있는 알림을, 초대가 사라지면 이유를 보여 준다
export function OmokInviteToasts({ onOpenOmok }: OmokInviteToastsProps) {
  // [React] useSyncExternalStore: React 바깥(omokBattleStore)의 값을 구독한다. 초대가 오거나 사라지면 다시 그린다
  const { game, opponentFriendId, receivedInvites, inviteNotice } =
    useSyncExternalStore(subscribeOmokBattle, getOmokBattleState)
  const friendGameId = opponentFriendId === undefined ? undefined : game?.id
  // [React] useRef: 오목 화면을 이미 열어 준 판. 두는 중에 다른 탭으로 가도 다시 끌려오지 않게 판마다 한 번만 연다
  const openedGameIdRef = useRef<string>(undefined)

  // [React] useEffect: 초대하고 뉴스를 보는 사이 친구가 수락하면 한 수 30초가 바로 흐르므로 오목 화면을 연다
  useEffect(() => {
    if (
      friendGameId !== undefined &&
      friendGameId !== openedGameIdRef.current
    ) {
      openedGameIdRef.current = friendGameId
      onOpenOmok()
    }
  }, [friendGameId, onOpenOmok])

  // [React] useEffect + [inviteNotice]: 초대가 사라진 이유를 몇 초 뒤 내린다. 그 전에 새 알림이 오면 타이머를 다시 건다
  useEffect(() => {
    if (inviteNotice === undefined) {
      return
    }
    const timer = setTimeout(closeOmokInviteNotice, NOTIFICATION_HIDE_MS)
    return () => clearTimeout(timer)
  }, [inviteNotice])

  return (
    <>
      {/* [React] map: 받은 초대마다 알림 하나 */}
      {receivedInvites.map((invite) => (
        <OmokInviteToast
          key={invite.friendId}
          invite={invite}
          onAccept={() => {
            acceptOmokInvite(invite.friendId)
            onOpenOmok()
          }}
        />
      ))}
      {inviteNotice !== undefined && (
        <NotificationToast
          notification={inviteNotice}
          onClose={closeOmokInviteNotice}
        />
      )}
    </>
  )
}

type OmokInviteToastProps = {
  invite: OmokInvite
  onAccept: () => void
}

// 받은 초대 하나. 남은 시간이 1초씩 줄고, 시간이 지나면 서버가 알려 줘서 사라진다
function OmokInviteToast({ invite, onAccept }: OmokInviteToastProps) {
  // [React] useState: 지금 시각. 1초마다 바꿔 남은 시간을 다시 그린다
  const [now, setNow] = useState(() => Date.now())

  // [React] useEffect + []: 알림이 떠 있는 동안만 시계를 돌리고, 사라지면 멈춘다(clearInterval)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    // role="alert": 화면 읽기 프로그램이 뜨자마자 읽어 준다
    <div className={toastStyles.toast} role="alert">
      <i className="codicon codicon-person-add" />
      <span className={toastStyles.message}>
        {invite.friendNickname} 님이 오목 대국에 초대했습니다.
      </span>
      {/* 1초마다 바뀌는 숫자는 읽어 주지 않는다 */}
      <span className={styles.clock} aria-hidden="true">
        {toRemainingSeconds(invite.expiresAt, now)}초
      </span>
      <button type="button" className={styles.accept} onClick={onAccept}>
        수락
      </button>
      <button
        type="button"
        className={styles.reject}
        onClick={() => rejectOmokInvite(invite.friendId)}
      >
        거절
      </button>
    </div>
  )
}
