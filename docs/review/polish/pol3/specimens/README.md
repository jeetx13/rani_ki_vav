# Display specimens

At the actual 390×844 caption size of 33.48 px, the authored caption and scrim were captured over S3, S7 and S11. Each candidate used the same pose, layout and type size. The PNGs are the direct browser captures and `metrics.json` contains the glyph contrast measurements.

| Face | x-height | Lines S3 / S7 / S11 | Minimum contrast S3 / S7 / S11 | Latin WOFF2 sizes |
| --- | ---: | --- | --- | --- |
| Cormorant Garamond 500 | 13 px | 2 / 1 / 2 | 8.67 / 11.62 / 9.25 | 23,310 and 23,400 bytes (500/600) |
| Fraunces 500 | 16 px | 3 / 1 / 3 | 5.73 / 11.76 / 11.51 | 18,000 and 18,096 bytes (500/600) |
| Instrument Serif 400 | 17 px | 2 / 1 / 2 | 8.79 / 11.73 / 9.87 | 21,032 bytes (400) |

All specimen runs met their contrast threshold. Fraunces introduces an extra line in the long captions and reduces S3 contrast. Instrument Serif has a taller x-height and its condensed characters leave less horizontal space within each letter. Its single available upright weight would change the existing display hierarchy. The Cormorant specimens preserve the two-line composition and comfortably exceed WCAG AA on all three frames. The alternate faces do not establish a clear overall legibility gain, so Cormorant remains the bundled display font.

The review subsets are from Fontsource 5.3.2 for Fraunces and 5.3.1 for Instrument Serif. The corresponding SIL OFL 1.1 license files accompany the WOFF2 subsets. The design sources are [Fraunces](https://github.com/google/fonts/tree/main/ofl/fraunces) and [Instrument Serif](https://github.com/google/fonts/tree/main/ofl/instrumentserif). These fonts are review assets only and are excluded from the site's built assets.
