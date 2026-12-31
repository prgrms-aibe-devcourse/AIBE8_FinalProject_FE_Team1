import { useEffect, useState } from 'react'
import { toErrorMessage } from '../api/client'
import type { SalarySetting, WorkRecord } from '../api/salary'
import {
  isDayOff,
  parseDate,
  toDateText,
  toEarnedThisMonth,
  toEarnedToday,
  toOvertime,
} from '../domains/salary/earnedToday'
import { Dialog } from './Dialog'
import styles from './OvertimeDialog.module.css'
import { SalaryCalendar } from './SalaryCalendar'
import { toDayLabel } from './toDayLabel'

const MINUTE_MS = 60_000

type OvertimeDialogProps = {
  setting: SalarySetting
  records: WorkRecord[]
  onLoadMonth: (month: string) => Promise<void>
  onSave: (record: WorkRecord) => Promise<void>
  onRemove: (workDate: string) => Promise<void>
  onEditSalary: () => void
  onClose: () => void
}

// 오늘과 이번 달에 찬 월급을 보고 (#373, #379), 오늘 야근을 켜고 끄고, 달력에서 날짜를 골라 야근이나 무급휴가를 적는 창 (#362, #383, #385)
export function OvertimeDialog({
  setting,
  records,
  onLoadMonth,
  onSave,
  onRemove,
  onEditSalary,
  onClose,
}: OvertimeDialogProps) {
  const now = useNow()
  const today = toDateText(now)
  const todayRecord = records.find((record) => record.workDate === today)
  const isWorking = todayRecord?.endTime === null && !todayRecord.unpaidLeave
  const thisMonthOvertime = records
    .filter((record) => record.workDate.startsWith(today.slice(0, 7)))
    .reduce((sum, record) => sum + toOvertime(setting, record, now).amount, 0)
  const todayOvertime = todayRecord && toOvertime(setting, todayRecord, now)
  // [React] useState: 목록에 보일 달, 고른 날짜, 입력 칸에서 고친 시각, 요청 중인지, 실패 문구
  const [month, setMonth] = useState(today.slice(0, 7))
  const [workDate, setWorkDate] = useState(today)
  const [edited, setEdited] = useState<{
    startTime?: string
    endTime?: string
  }>({})
  const [isRequesting, setIsRequesting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  // 고치기 전에는 적어 둔 기록을, 기록이 없으면 근무 시간을 입력 칸에 보여 준다
  const selectedRecord = records.find((record) => record.workDate === workDate)
  const startTime =
    edited.startTime ?? selectedRecord?.startTime ?? setting.workStartTime
  const endTime =
    edited.endTime ?? selectedRecord?.endTime ?? setting.workEndTime

  // [React] useEffect + [month]: 창이 열릴 때와 달을 바꿀 때 그 달의 기록을 받는다
  useEffect(() => {
    let isCurrent = true
    onLoadMonth(month).catch((error: unknown) => {
      if (isCurrent) {
        setErrorMessage(toErrorMessage(error))
      }
    })
    return () => {
      isCurrent = false
    }
  }, [month, onLoadMonth])

  // 요청 중에 또 누르면 무시한다
  const request = async (send: () => Promise<void>) => {
    if (isRequesting) {
      return
    }
    setIsRequesting(true)
    setErrorMessage(undefined)
    try {
      await send()
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
    }
    setIsRequesting(false)
  }

  const toggleWorking = () =>
    void request(async () => {
      await onSave({
        workDate: today,
        startTime: todayRecord?.startTime ?? setting.workStartTime,
        endTime: isWorking ? toNextMinuteText(now) : null,
      })
      if (workDate === today) {
        setEdited({})
      }
    })

  const submit = () => {
    const record = { workDate, startTime, endTime }
    const message = toRecordError(setting, record)
    if (message) {
      setErrorMessage(message)
      return
    }
    void request(async () => {
      await onSave(record)
      setEdited({})
    })
  }

  const saveUnpaidLeave = () => {
    if (isDayOff(parseDate(workDate))) {
      setErrorMessage('주말과 공휴일에는 무급휴가를 표시할 수 없습니다.')
      return
    }
    void request(async () => {
      await onSave({
        workDate,
        startTime: null,
        endTime: null,
        unpaidLeave: true,
      })
      setEdited({})
    })
  }

  const remove = () =>
    void request(async () => {
      await onRemove(workDate)
      setEdited({})
    })

  const select = (selected: string) => {
    setWorkDate(selected)
    setEdited({})
    setErrorMessage(undefined)
  }

  const moveMonth = (offset: number) => {
    const [year, monthNumber] = month.split('-').map(Number)
    setErrorMessage(undefined)
    setMonth(
      toDateText(new Date(year, monthNumber - 1 + offset, 1)).slice(0, 7),
    )
  }

  const overtimes = records
    .filter((record) => record.workDate.startsWith(month))
    .map((record) => toOvertime(setting, record, now))
  const totalMs = overtimes.reduce((sum, { ms }) => sum + ms, 0)
  const totalAmount = overtimes.reduce((sum, { amount }) => sum + amount, 0)

  return (
    <Dialog
      icon="info"
      title="월급 현황"
      buttons={[
        { label: '닫기', onClick: onClose },
        { label: '연봉 수정', onClick: onEditSalary },
      ]}
      onClose={onClose}
    >
      {/* 연봉에서 나온 금액과 야근 금액은 더하지 않고 나눠서 보여 준다 */}
      <p className={styles.earned}>
        오늘 ₩{toEarnedToday(setting, now, records).toLocaleString('ko-KR')}
        {todayOvertime && todayOvertime.ms > 0 && (
          <> · 야근 ₩{todayOvertime.amount.toLocaleString('ko-KR')}</>
        )}
        <br />
        이번 달 ₩
        {toEarnedThisMonth(setting, now, records).toLocaleString('ko-KR')}
        {thisMonthOvertime > 0 && (
          <> · 야근 ₩{thisMonthOvertime.toLocaleString('ko-KR')}</>
        )}
      </p>
      <div className={styles.today}>
        {todayRecord?.unpaidLeave
          ? '오늘은 무급휴가입니다.'
          : toTodayText(setting, now, isWorking)}
        <button
          type="button"
          className={styles.button}
          disabled={
            todayRecord?.unpaidLeave ||
            (!isWorking && !canStartOvertime(setting, now))
          }
          onClick={toggleWorking}
        >
          {isWorking ? '퇴근' : '오늘 야근 중'}
        </button>
      </div>
      <div className={styles.month}>
        <button
          type="button"
          className={styles.linkButton}
          aria-label="이전 달"
          onClick={() => moveMonth(-1)}
        >
          <i className="codicon codicon-chevron-left" />
        </button>
        {month.replace('-', '년 ')}월
        <button
          type="button"
          className={styles.linkButton}
          aria-label="다음 달"
          disabled={month >= today.slice(0, 7)}
          onClick={() => moveMonth(1)}
        >
          <i className="codicon codicon-chevron-right" />
        </button>
      </div>
      <SalaryCalendar
        setting={setting}
        records={records}
        month={month}
        now={now}
        selected={workDate}
        onSelect={select}
      />
      {totalMs > 0 && (
        <div className={styles.total}>
          야근 합계 {toDurationText(totalMs)} ₩
          {totalAmount.toLocaleString('ko-KR')}
        </div>
      )}
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <strong className={styles.selectedDay}>{toDayLabel(workDate)}</strong>
        {selectedRecord?.unpaidLeave ? (
          <span>무급휴가라서 이날 금액을 뺐습니다.</span>
        ) : (
          <>
            <label>
              실제 출근
              <input
                type="time"
                value={startTime}
                onChange={(event) =>
                  setEdited({ ...edited, startTime: event.target.value })
                }
              />
            </label>
            <label>
              실제 퇴근
              <input
                type="time"
                value={endTime}
                onChange={(event) =>
                  setEdited({ ...edited, endTime: event.target.value })
                }
              />
            </label>
            <button type="submit" className={styles.button}>
              기록
            </button>
          </>
        )}
        {/* 야근 기록이 있으면 지운 뒤에 무급휴가를 표시할 수 있다 */}
        {selectedRecord ? (
          <button type="button" className={styles.button} onClick={remove}>
            {selectedRecord.unpaidLeave ? '무급휴가 취소' : '지우기'}
          </button>
        ) : (
          <button
            type="button"
            className={styles.button}
            onClick={saveUnpaidLeave}
          >
            무급휴가
          </button>
        )}
      </form>
      {errorMessage && (
        <p className={styles.errorText} role="alert">
          {errorMessage}
        </p>
      )}
    </Dialog>
  )
}

function canStartOvertime(setting: SalarySetting, now: Date): boolean {
  return !isDayOff(now) && toTimeText(now) >= setting.workEndTime
}

// 지금 시각. 창이 열려 있는 동안 1초마다 바뀐다
function useNow(): Date {
  const [now, setNow] = useState(() => new Date())

  // [React] useEffect + []: 창이 열릴 때 타이머를 켜고 닫힐 때 끈다
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return now
}

function toTodayText(
  setting: SalarySetting,
  now: Date,
  isWorking: boolean,
): string {
  if (isWorking) {
    return `${setting.workEndTime}부터 1.5배로 계산하고 있습니다.`
  }
  if (isDayOff(now)) {
    return '주말과 공휴일 근무는 계산하지 않습니다.'
  }
  return canStartOvertime(setting, now)
    ? `누르면 ${setting.workEndTime}부터 계산합니다.`
    : `야근은 ${setting.workEndTime}이 지나면 켤 수 있습니다.`
}

// 적은 기록이 틀렸으면 알려 줄 문구를 돌려준다. 맞으면 undefined
function toRecordError(
  setting: SalarySetting,
  record: { workDate: string; startTime: string; endTime: string },
): string | undefined {
  if (!record.startTime || !record.endTime) {
    return '출근 시각과 퇴근 시각을 입력해 주세요.'
  }
  if (isDayOff(parseDate(record.workDate))) {
    return '주말과 공휴일 근무는 계산하지 않습니다.'
  }
  if (record.endTime <= record.startTime) {
    return '퇴근 시각은 출근 시각보다 늦어야 합니다.'
  }
  if (
    record.startTime >= setting.workStartTime &&
    record.endTime <= setting.workEndTime
  ) {
    return `근무 시간(${setting.workStartTime}~${setting.workEndTime}) 안이라서 야근이 없습니다.`
  }
  return undefined
}

function toTimeText(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0')
  return `${hours}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 퇴근을 누른 시각. 분까지만 저장하므로 올려서 금액이 줄어들지 않게 한다. 자정을 넘기면 23:59로 적는다
function toNextMinuteText(now: Date): string {
  const next = new Date(now.getTime() + MINUTE_MS)
  return next.getDate() === now.getDate() ? toTimeText(next) : '23:59'
}

function toDurationText(ms: number): string {
  const minutes = Math.floor(ms / MINUTE_MS)
  return `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`
}
