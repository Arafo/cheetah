import { describe, expect, it } from 'vitest';
import type { IOSContact } from '../../system/prefs';
import { addressText, byName, dateText, fullName, isoDate, letter, linkFor, listName, withValue } from './people';

const person = (fields: Record<string, string>): IOSContact =>
  Object.entries(fields).reduce((c, [kind, value]) => withValue(c, kind, value), { id: '1', items: [] } as IOSContact);

describe('contacts', () => {
  it('puts a name together from what there is', () => {
    expect(fullName(person({ last: 'Lovelace', first: 'Ada', prefix: 'Lady' }))).toBe('Lady Ada Lovelace');
    expect(fullName(person({ company: 'Apple' }))).toBe('Apple');
    expect(listName(person({}))).toEqual({ plain: '', bold: 'No Name' });
  });

  it('drops a field that is emptied', () => {
    expect(withValue(person({ first: 'Ada' }), 'first', '  ').items).toEqual([]);
  });

  it('files by last name, accents and all', () => {
    const people = [person({ first: 'Zoe', last: 'Ávila' }), person({ first: 'Ann', last: 'Zed' }), person({ company: 'Bell' })];
    expect(people.sort(byName).map(letter)).toEqual(['A', 'B', 'Z']);
    expect(letter(person({ company: '3M' }))).toBe('#');
  });

  it('writes an address without the empty lines', () => {
    expect(addressText('1 Infinite Loop\n\nCupertino\nCA\n95014\nUSA')).toBe('1 Infinite Loop\nCupertino CA 95014\nUSA');
  });

  it('keeps dates in the calendar', () => {
    expect(isoDate(2026, 1, 31)).toBe('2026-02-28');
    expect(dateText('2026-12-21')).toBe('December 21, 2026');
  });

  it('only ever links to a phone, mail, map or web address', () => {
    expect(linkFor({ kind: 'phone', value: '+1 (555) 010-0000' })).toBe('tel:+15550100000');
    expect(linkFor({ kind: 'email', value: 'a@b.co?bcc=x' })).toBe('mailto:a@b.co%3Fbcc%3Dx');
    expect(linkFor({ kind: 'url', value: 'javascript:alert(1)' })).toBe('https://javascript:alert(1)');
    expect(linkFor({ kind: 'note', value: 'hi' })).toBeUndefined();
  });
});
