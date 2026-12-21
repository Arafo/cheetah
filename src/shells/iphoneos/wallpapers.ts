/**
 * The stock wallpapers, under the file names they have in /Library/Wallpaper. 101
 * is the Earth, which is what a new phone shows. On iPhone OS 1.x it belonged to
 * the lock screen only. Here the home screen has it too, at the owner's request:
 * the lock screen appears once, so choosing a wallpaper seemed to do nothing.
 */
export const IOS_WALLPAPERS = [
  '100', '101', '102', '103', '104', '105', '106', '107',
  '108', '109', '110', '111', '112', '115', '116', '117',
];

const known = (id: string) => (IOS_WALLPAPERS.includes(id) ? id : '101');

export const wallpaperUrl = (id: string) => `wallpapers/ipod/${known(id)}.jpg`;
export const wallpaperThumb = (id: string) => `wallpapers/ipod/${known(id)}.thumb.jpg`;
