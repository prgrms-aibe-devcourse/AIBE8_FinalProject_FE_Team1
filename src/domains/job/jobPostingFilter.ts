import type { JobPosting, JobRegionSection } from '../../api/job'

// 고른 필터. 비어 있으면 그 종류는 거르지 않는다
export type JobFilter = {
  regions: string[]
  stacks: string[]
}

export const EMPTY_JOB_FILTER: JobFilter = { regions: [], stacks: [] }

// 같은 종류 안에서는 하나라도 맞으면(OR), 지역과 기술스택은 둘 다 맞아야(AND) 남긴다.
// 공고가 하나도 안 남은 지역 구역은 뺀다
export function filterJobRegions(
  sections: JobRegionSection[],
  filter: JobFilter,
): JobRegionSection[] {
  return sections
    .filter(
      (section) =>
        filter.regions.length === 0 || filter.regions.includes(section.region),
    )
    .map((section) => ({
      ...section,
      postings: section.postings.filter(
        (posting) =>
          filter.stacks.length === 0 ||
          posting.stacks.some((stack) => filter.stacks.includes(stack)),
      ),
    }))
    .filter((section) => section.postings.length > 0)
}

// 지역을 고르지 않았을 때 보여 줄 목록: 모든 지역의 공고를 한 목록으로 합친다.
// 여러 지역에 올라온 공고는 한 번만 보이고, 순서는 백엔드와 같다 (마감일이 가까운 순, 상시채용은 맨 뒤)
export function mergeJobRegions(sections: JobRegionSection[]): JobPosting[] {
  const postingsById = new Map(
    sections
      .flatMap((section) => section.postings)
      .map((posting) => [posting.id, posting]),
  )
  return [...postingsById.values()].sort((a, b) => {
    if (a.deadline === b.deadline) return 0
    if (a.deadline === null) return 1
    if (b.deadline === null) return -1
    return a.deadline.localeCompare(b.deadline)
  })
}

// 칩 하나를 넣거나 뺀다
export function toggleValue(values: string[], value: string): string[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value]
}

// '2027-01-15' → '~2027.01.15', null → '상시채용'
export function formatDeadline(deadline: string | null): string {
  return deadline === null ? '상시채용' : `~${deadline.replaceAll('-', '.')}`
}
