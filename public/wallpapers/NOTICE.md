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

Re-encoded to a maximum width of 1440 px at JPEG quality 72.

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
