import { describe, it, expect } from 'vitest';
import { createPlayer, allTracks } from './player';

const setup = () => {
  let t = 0;
  const player = createPlayer(() => t);
  return { player, pass: (s: number) => { t += s * 1000; } };
};

describe('player', () => {
  it('keeps time only while playing', () => {
    const { player, pass } = setup();
    player.queue(allTracks, 0);
    pass(10);
    player.toggle();
    pass(100);
    expect(player.position()).toBe(10);
    expect(player.playing).toBe(false);
  });

  it('rolls into the next song with nobody watching', () => {
    const { player, pass } = setup();
    player.queue(allTracks, 0);
    pass(allTracks[0]!.seconds + 5);
    expect(player.track).toBe(allTracks[1]);
    expect(player.position()).toBe(5);
  });

  it('stops at the end, unless it is repeating', () => {
    const { player, pass } = setup();
    const last = allTracks.length - 1;
    player.queue(allTracks, last);
    pass(allTracks[last]!.seconds);
    expect(player.playing).toBe(false);
    player.queue(allTracks, last);
    player.repeat = 'all';
    pass(allTracks[last]!.seconds);
    expect(player.track).toBe(allTracks[0]);
    expect(player.playing).toBe(true);
  });

  it('goes back to the start of the song first, then to the one before', () => {
    const { player, pass } = setup();
    player.queue(allTracks, 2);
    pass(10);
    player.skip(-1);
    expect(player.index).toBe(2);
    player.skip(-1);
    expect(player.index).toBe(1);
  });
});
