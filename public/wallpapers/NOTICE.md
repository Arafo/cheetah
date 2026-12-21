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
than from the fandom wiki they were originally taken from - same pictures, but
Apple's files rather than someone's re-upload of them.

`aqua-blue.jpg` and `aqua-graphite.jpg` are Apple's own files, byte for byte. The other two are
re-encoded to a maximum width of 1440 px at JPEG quality 72.

## ipod/

The wallpapers iPhone OS 1.1 shipped with, from the repository owner's own iPod Touch
1G, re-encoded as JPEG at their native 320x480 with a small thumbnail each. Settings
and Photos offer them; the Earth is the default, as it was.

**They appear on the lock screen and behind the home screen's icons.** The second is a
deliberate departure: iPhone OS 1.x had no home-screen wallpaper at all - that arrived in
iOS 4. But the lock screen shows once here, so choosing one seemed to do nothing.

`iphoneos-earth.jpg` is the earlier, carved copy of that Earth. Nothing uses it now.

## Licensing

These are Apple's copyrighted images and are not licensed for redistribution.
Shipping them on a public site redistributes them. Apple has historically not pursued
hobby tribute projects over this, but that is tolerance, not permission.

## Payload

Only the selected wallpaper is ever fetched - a `background-image` that is never
applied is never requested - so the four together do not cost the visitor 400 KB.

## Removing them

`src/ui/wallpapers.ts` also defines two hand-written CSS gradient backgrounds, marked
`drawn: true`. Delete the bitmap entries from that list and remove this directory; the
picker keeps working with the drawn ones and nothing else changes.
