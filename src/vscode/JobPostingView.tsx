import { useEffect, useRef, useState } from 'react'
import {
  JOB_REGIONS,
  toJobFileTitle,
  type JobFile,
} from '../domains/job/jobFiles'
import {
  filterJobRegions,
  formatDeadline,
  toggleValue,
  type JobFilter,
} from '../domains/job/jobPostingFilter'
import { useJobPostingFile } from '../domains/job/useJobPostingFile'
import styles from './JobPostingView.module.css'

// [React] props: 부모(EditorArea)가 넘겨주는 값
type JobPostingViewProps = {
  file: JobFile
  // 고른 필터. 부모가 들고 있어서 다른 채용공고 파일로 가도 그대로 남는다
  filter: JobFilter
  onFilterChange: (filter: JobFilter) => void
}

// 채용공고 파일(junior.md · senior.md)을 마크다운 미리보기처럼 그린다 (#229).
// 보스 키 없이 파일을 열면 바로 지역별 공고가 보인다
export function JobPostingView({
  file,
  filter,
  onFilterChange,
}: JobPostingViewProps) {
  const { regions, stacks, errorMessage } = useJobPostingFile(file)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const filterAreaRef = useRef<HTMLDivElement>(null)

  // [React] useEffect + [isFilterOpen]: 필터 창이 열려 있는 동안만, 창 밖을 누르거나 Esc를 누르면 닫는다
  useEffect(() => {
    if (!isFilterOpen) {
      return
    }
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!filterAreaRef.current?.contains(event.target as Node)) {
        setIsFilterOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFilterOpen(false)
      }
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isFilterOpen])

  const toggleRegion = (region: string) =>
    onFilterChange({ ...filter, regions: toggleValue(filter.regions, region) })
  const toggleStack = (stack: string) =>
    onFilterChange({ ...filter, stacks: toggleValue(filter.stacks, stack) })
  // 도구줄에 보이는 고른 칩. 지역 먼저, 그다음 기술스택
  const selectedChips = [
    ...filter.regions.map((value) => ({ value, onRemove: toggleRegion })),
    ...filter.stacks.map((value) => ({ value, onRemove: toggleStack })),
  ]
  const visibleRegions = regions ? filterJobRegions(regions, filter) : []

  const renderChoices = (
    values: string[],
    selected: string[],
    onToggle: (value: string) => void,
  ) => (
    <div className={styles.choices}>
      {values.map((value) => (
        <button
          key={value}
          type="button"
          className={`${styles.choice} ${selected.includes(value) ? styles.choiceSelected : ''}`}
          aria-pressed={selected.includes(value)}
          onClick={() => onToggle(value)}
        >
          {value}
        </button>
      ))}
    </div>
  )

  return (
    <div className={styles.jobView}>
      <div className={styles.toolbar}>
        <i className={`codicon codicon-filter ${styles.filterIcon}`} />
        {/* [React] map: 고른 칩마다 이름과 × 버튼을 그린다. ×를 누르면 그 칩을 필터에서 뺀다 */}
        {selectedChips.map(({ value, onRemove }) => (
          <span key={value} className={styles.selectedChip}>
            {value}
            <button
              type="button"
              className={styles.removeButton}
              aria-label={`${value} 필터 빼기`}
              onClick={() => onRemove(value)}
            >
              <i className="codicon codicon-close" />
            </button>
          </span>
        ))}
        <div ref={filterAreaRef} className={styles.filterArea}>
          <button
            type="button"
            className={styles.addFilterButton}
            aria-expanded={isFilterOpen}
            onClick={() => setIsFilterOpen((isOpen) => !isOpen)}
          >
            <i className="codicon codicon-add" />
            Filter
          </button>
          {/* [React] 필터 창: 지역 칩이 먼저, 아래로 스크롤하면 기술스택 칩 */}
          {isFilterOpen && (
            <div className={styles.filterPopover}>
              <div className={styles.groupTitle}>Region</div>
              {renderChoices(JOB_REGIONS, filter.regions, toggleRegion)}
              <div className={styles.groupTitle}>Tech Stack</div>
              {renderChoices(stacks, filter.stacks, toggleStack)}
            </div>
          )}
        </div>
      </div>
      <div className={styles.scrollArea}>
        <article className={styles.preview}>
          <h1>{toJobFileTitle(file)}</h1>
          {regions === undefined && (
            <p className={styles.muted}>불러오는 중…</p>
          )}
          {errorMessage && <p className={styles.error}>{errorMessage}</p>}
          {regions !== undefined &&
            !errorMessage &&
            visibleRegions.length === 0 && (
              <p className={styles.muted}>조건에 맞는 공고가 없습니다.</p>
            )}
          {/* [React] map: 지역 구역마다 제목(## 서울)과 공고 목록을 그린다 */}
          {visibleRegions.map((section) => (
            <section key={section.region}>
              <h2>{section.region}</h2>
              <ul className={styles.postings}>
                {section.postings.map((posting) => (
                  <li key={posting.id} className={styles.posting}>
                    <div>
                      {/* 상세 화면 없이 사람인 원문을 새 탭으로 연다 */}
                      <a href={posting.link} target="_blank" rel="noreferrer">
                        {posting.company}
                      </a>
                      <span className={styles.separator}> · </span>
                      {posting.title}
                    </div>
                    <div className={styles.stacks}>
                      {posting.stacks.map((stack) => (
                        <code key={stack}>{stack}</code>
                      ))}
                    </div>
                    <div className={styles.deadline}>
                      Deadline: {formatDeadline(posting.deadline)}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </article>
      </div>
    </div>
  )
}
