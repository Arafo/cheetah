import type { ShellId } from '../apps/types';

export const SHELL_BREAKPOINT = 768;

export type ShellOverride = ShellId | 'auto';

export interface ShellConditions {
  width: number;
  coarsePointer: boolean;
  override?: ShellOverride;
}

/**
 * A coarse pointer wins regardless of width: a tablet has the room for floating
 * windows but not the precision to drag their title bars comfortably.
 */
export function chooseShell(conditions: ShellConditions): ShellId {
  if (conditions.override && conditions.override !== 'auto') return conditions.override;
  if (conditions.coarsePointer) return 'iphoneos';
  return conditions.width >= SHELL_BREAKPOINT ? 'aqua' : 'iphoneos';
}

export function currentConditions(override?: ShellOverride): ShellConditions {
  return {
    width: window.innerWidth,
    coarsePointer:
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches,
    override,
  };
}
