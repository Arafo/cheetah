import { describe, it, expect } from 'vitest';
import { chooseShell } from './chooseShell';

describe('chooseShell', () => {
  it('picks Aqua on a wide viewport with a fine pointer', () => {
    expect(chooseShell({ width: 1280, coarsePointer: false })).toBe('aqua');
  });

  it('picks iPhone OS below the breakpoint', () => {
    expect(chooseShell({ width: 375, coarsePointer: true })).toBe('iphoneos');
  });

  it('treats exactly 768 as wide enough for Aqua', () => {
    expect(chooseShell({ width: 768, coarsePointer: false })).toBe('aqua');
  });

  it('picks iPhone OS at 767', () => {
    expect(chooseShell({ width: 767, coarsePointer: false })).toBe('iphoneos');
  });

  it('picks iPhone OS on a wide coarse-pointer device', () => {
    expect(chooseShell({ width: 1024, coarsePointer: true })).toBe('iphoneos');
  });

  it('honours an explicit aqua override on a phone', () => {
    expect(chooseShell({ width: 375, coarsePointer: true, override: 'aqua' })).toBe('aqua');
  });

  it('honours an explicit iphoneos override on a desktop', () => {
    expect(chooseShell({ width: 1440, coarsePointer: false, override: 'iphoneos' })).toBe('iphoneos');
  });

  it('ignores an override of auto', () => {
    expect(chooseShell({ width: 1440, coarsePointer: false, override: 'auto' })).toBe('aqua');
  });
});
