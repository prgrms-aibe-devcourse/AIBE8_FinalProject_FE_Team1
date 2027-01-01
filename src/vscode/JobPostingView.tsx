import { useEffect, useRef, useState } from 'react'
import type { JobCategory } from '../api/job'
import {
  isDevelopmentJob,
  JOB_REGIONS,
  toJobCategoryName,
} from '../domains/job/jobFiles'
import {
  filterJobRegions,
  formatDeadline,
  mergeJobRegions,
  toggleValue,
  type JobFilter,
} from '../domains/job/jobPostingFilter'
import { useJobPostingFile } from '../domains/job/useJobPostingFile'
import styles from './JobPostingView.module.css'

// [React] props: 부모(EditorArea)가 넘겨주는 값
type JobPostingViewProps = {
  category: JobCategory
  // 고른 필터. 부모가 들고 있어서 다른 채용공고 파일로 가도 그대로 남는다
  filter: JobFilter
  onFilterChange: (filter: JobFilter) => void
}

// 채용공고 파일(직무마다 하나, 예: backend.md)을 마크다운 미리보기처럼 그린다 (#229).
// 보스 키 없이 파일을 열면 바로 공고 목록이 보이고, 지역을 고르면 맨 위에 '## 서울 · 백엔드' 제목이 붙는다
export function JobPostingView({
  category,
  filter,
  onFilterChange,
}: JobPostingViewProps) {
  const { regions, stacks, errorMessage } = useJobPostingFile(category)
  // 디자인·영업 같은 직무의 공고에는 기술스택이 없다. 개발 파일에서 고른 기술스택이 남아 있어도 여기서는 거르지 않는다
  const hasStacks = isDevelopmentJob(category)
  const appliedFilter = hasStacks ? filter : { ...filter, stacks: [] }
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
    ...appliedFilter.stacks.map((value) => ({ value, onRemove: toggleStack })),
  ]
  const visibleRegions = regions ? filterJobRegions(regions, appliedFilter) : []
  // 지역을 고르기 전에는 제목 없이 한 목록, 고르면 지역마다 제목이 붙은 구역
  const sections =
    filter.regions.length === 0
      ? [{ title: undefined, postings: mergeJobRegions(visibleRegions) }]
      : visibleRegions.map(({ region, postings }) => ({
          title: `${region} · ${toJobCategoryName(category)}`,
          postings,
        }))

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
          {/* [React] 필터 창: 지역 칩이 먼저, 아래로 스크롤하면 기술스택 칩 (개발 직무에서만) */}
          {isFilterOpen && (
            <div className={styles.filterPopover}>
              <div className={styles.groupTitle}>Region</div>
              {renderChoices(JOB_REGIONS, filter.regions, toggleRegion)}
              {/* [React] <>…</>: 화면에 태그를 더하지 않고 두 개를 한 묶음으로 그린다 */}
              {hasStacks && (
                <>
                  <div className={styles.groupTitle}>Tech Stack</div>
                  {renderChoices(stacks, filter.stacks, toggleStack)}
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <div className={styles.scrollArea}>
        <article className={styles.preview}>
          {regions === undefined && (
            <p className={styles.muted}>불러오는 중…</p>
          )}
          {errorMessage && <p className={styles.error}>{errorMessage}</p>}
          {regions !== undefined &&
            !errorMessage &&
            visibleRegions.length === 0 && (
              <p className={styles.muted}>조건에 맞는 공고가 없습니다.</p>
            )}
          {/* [React] 조건 && 화면: 조건이 맞을 때만 그린다. 보이는 공고가 있을 때만 목록 맨 위에 원문 안내를 보여 준다.
              불러오는 중이거나 오류, 결과 없음이면 visibleRegions가 비어 있어 안내도 보이지 않는다 */}
          {visibleRegions.length > 0 && (
            <blockquote className={styles.notice}>
              회사 이름을 누르면 회사 채용 페이지가 새 탭으로 열립니다. 일부
              공고는 영어로 되어 있습니다.
            </blockquote>
          )}
          {/* [React] map: 구역마다 제목(지역을 골랐을 때만)과 공고 목록을 그린다 */}
          {sections.map(({ title, postings }) => (
            <section key={title ?? 'all'}>
              {title && (
                <h2>
                  <span className={styles.headingMark}>##</span> {title}
                </h2>
              )}
              <ul className={styles.postings}>
                {postings.map((posting) => (
                  <li key={posting.id} className={styles.posting}>
                    <div className={styles.postingTitle}>
                      {/* 상세 화면 없이 회사 채용 페이지의 원문을 새 탭으로 연다 */}
                      <a href={posting.link} target="_blank" rel="noreferrer">
                        {posting.company}
                      </a>
                      <span className={styles.separator}>•</span>
                      {posting.title}
                    </div>
                    <div className={styles.postingInfo}>
                      {posting.stacks.map((stack) => (
                        <span key={stack} className={styles.stack}>
                          {stack}
                        </span>
                      ))}
                      <span className={styles.deadline}>
                        Deadline: {formatDeadline(posting.deadline)}
                      </span>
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
