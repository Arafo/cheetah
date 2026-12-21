import type { IOSContact } from '../../system/prefs';

/** Whole-name fields in the order the name page lists them. */
export const NAME_FIELDS: Record<string, string> = {
  prefix: 'Prefix',
  first: 'First',
  phoneticFirst: 'Phonetic First Name',
  middle: 'Middle',
  last: 'Last',
  phoneticLast: 'Phonetic Last Name',
  suffix: 'Suffix',
  nickname: 'Nickname',
  jobTitle: 'Job Title',
  department: 'Department',
  company: 'Company',
};

/** What a contact can have several of, each with a label from its own list. */
export const LABELS: Record<string, string[]> = {
  phone: ['mobile', 'home', 'work', 'main', 'home fax', 'work fax', 'pager', 'other'],
  email: ['home', 'work', 'other'],
  url: ['home page', 'home', 'work', 'other'],
  address: ['home', 'work', 'other'],
  date: ['anniversary', 'other'],
};

export const KIND_NAMES: Record<string, string> = {
  phone: 'Phone', email: 'Email', url: 'URL', address: 'Address', birthday: 'Birthday', date: 'Date', note: 'Note',
};

/** The Add Field list, in the system's order. */
export const EXTRA_FIELDS = [
  'prefix', 'middle', 'suffix', 'phoneticFirst', 'phoneticLast', 'nickname', 'jobTitle', 'department', 'birthday', 'date', 'note',
];

export const fieldName = (kind: string): string => NAME_FIELDS[kind] ?? KIND_NAMES[kind] ?? kind;

export type Item = IOSContact['items'][number];

export const valueOf = (c: IOSContact, kind: string): string => c.items.find((i) => i.kind === kind)?.value ?? '';

/** Sets a field there is only one of; an empty value removes it. */
export function withValue(c: IOSContact, kind: string, value: string): IOSContact {
  const items = c.items.filter((i) => i.kind !== kind);
  return { ...c, items: value.trim() ? [...items, { kind, value: value.trim() }] : items };
}

const joined = (c: IOSContact, kinds: string[]) => kinds.map((k) => valueOf(c, k)).filter(Boolean).join(' ');

export function fullName(c: IOSContact): string {
  return joined(c, ['prefix', 'first', 'middle', 'last', 'suffix']) || valueOf(c, 'company') || valueOf(c, 'nickname');
}

/** The part in front of the bold last name in the list. */
export function listName(c: IOSContact): { plain: string; bold: string } {
  const last = valueOf(c, 'last');
  if (!last) return { plain: '', bold: fullName(c) || 'No Name' };
  return { plain: valueOf(c, 'first'), bold: last };
}

export function byName(a: IOSContact, b: IOSContact): number {
  const key = (c: IOSContact) => `${listName(c).bold} ${listName(c).plain}`;
  return key(a).localeCompare(key(b), 'en', { sensitivity: 'base' });
}

/** The letter it is filed under; whatever is not a letter goes under #. */
export function letter(c: IOSContact): string {
  const first = listName(c).bold.normalize('NFD').charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : '#';
}

/** Six lines: two of street, city, state, ZIP and country. */
export function addressText(value: string): string {
  const [street = '', street2 = '', city = '', state = '', zip = '', country = ''] = value.split('\n');
  return [street, street2, [city, state, zip].filter(Boolean).join(' '), country].filter(Boolean).join('\n');
}

export function dateText(iso: string): string {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number);
  const date = new Date(2000, m - 1, d);
  date.setFullYear(y);
  return date.toLocaleDateString('en-US', { dateStyle: 'long' });
}

/** The 31st of a short month becomes its last day, as the wheels had it. */
export function isoDate(year: number, month: number, day: number): string {
  const last = new Date(year, month + 1, 0).getDate();
  return [year, String(month + 1).padStart(2, '0'), String(Math.min(day, last)).padStart(2, '0')].join('-');
}

/** Where tapping it goes. Only ever tel, mailto, a map or a web address. */
export function linkFor({ kind, value }: Item): string | undefined {
  if (kind === 'phone') return `tel:${value.replace(/[^\d+*#,]/g, '')}`;
  if (kind === 'email') return `mailto:${encodeURIComponent(value).replace('%40', '@')}`;
  if (kind === 'url') return /^https?:\/\//i.test(value) ? value : `https://${value}`;
  if (kind === 'address') return `https://maps.apple.com/?q=${encodeURIComponent(addressText(value).replace(/\n/g, ', '))}`;
  return undefined;
}
