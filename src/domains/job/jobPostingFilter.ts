import type { JobRegionSection } from '../../api/job'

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
