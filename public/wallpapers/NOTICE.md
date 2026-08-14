# Wallpapers

The JPEG files here are the desktop pictures Mac OS X 10.0 shipped with, retrieved at
the repository owner's direction from:

    https://wallpapers.fandom.com/wiki/Mac_OS_X_10.0_"Cheetah"_Wallpapers

| File | Original | Notes |
| --- | --- | --- |
| `aqua-blue.jpg` | Aqua Blue | Cheetah's default desktop |
| `aqua-graphite.jpg` | Aqua Graphite | The graphite variant |
| `flow.jpg` | Flow 1 | |
| `water.jpg` | Water | |

These now come from `/Library/Desktop Pictures/` on the installed system rather
than from the fandom wiki they were originally taken from — same pictures, but
Apple's files rather than someone's re-upload of them.

Re-encoded to a maximum width of 1440 px at JPEG quality 72.

## iphoneos-earth.jpg

Not from the same source as the others, and not a desktop wallpaper. This is the
iPhone OS 1.x lock screen — the Blue Marble — recovered from the repository owner's
own iPod Touch 1G NAND dump by `reference/carve-nand.ts`, which also produced the
Springboard icons. See `../icons/ipod/NOTICE.md` for how that works.

Native 320x480, re-encoded to JPEG at quality 90: it is a photograph, and PNG cost
177 KB against 40 KB for the same picture with no visible blocking in the black.

**It is on the lock screen only, deliberately.** iPhone OS 1.x had no home-screen
wallpaper at all — that arrived in iOS 4 — so the Springboard behind the icons is
plain black. Putting the Earth behind the icons would look better to a modern eye
and would be wrong.

## Licensing

These are Apple's copyrighted images and are not licensed for redistribution.
Shipping them on a public site redistributes them. Apple has historically not pursued
hobby tribute projects over this, but that is tolerance, not permission.

## Payload

Only the selected wallpaper is ever fetched — a `background-image` that is never
applied is never requested — so the four together do not cost the visitor 400 KB.

## Removing them

`src/ui/wallpapers.ts` also defines two hand-written CSS gradient backgrounds, marked
`drawn: true`. Delete the bitmap entries from that list and remove this directory; the
picker keeps working with the drawn ones and nothing else changes.
