const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface DateRange {
  start?: string;
  end?: string | 'present';
}

export interface EmailParts {
  user: string;
  domain: string;
}

/** "2021-06" -> "Jun 2021"; "2021" -> "2021". */
function label(value: string): string {
  const [year, month] = value.split('-');
  if (!month) return year ?? '';
  const name = MONTHS[Number(month) - 1];
  return name ? `${name} ${year}` : (year ?? '');
}

/**
 * Renders a role's date range, or nothing at all when the start is unknown.
 * Roles with no dates still render — the caller omits the line rather than
 * printing a placeholder.
 */
export function formatDateRange(range: DateRange): string {
  if (!range.start) return '';
  const end =
    range.end && range.end !== 'present' ? label(range.end) : 'Present';
  return `${label(range.start)} – ${end}`;
}

/** Assembled at runtime so the bundle never contains a literal address. */
export function revealEmail(parts: EmailParts): string {
  return `${parts.user}@${parts.domain}`;
}
