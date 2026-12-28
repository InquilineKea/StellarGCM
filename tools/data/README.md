# Opacity source tables

`tools/make_opacity.js` reads the original tables from this folder and writes
`web/opacity-data.js`. The originals are not committed (neither source states a licence).

| Put here | Content | Reference | Where it was retrieved |
|---|---|---|---|
| `GN93hz` | OPAL Rosseland mean opacities, type 1, 126 (X, Z) tables, Grevesse and Noels (1993) mixture | C. A. Iglesias and F. J. Rogers, ApJ 464, 943 (1996) | `https://www.cita.utoronto.ca/~boothroy/data/kappa/GN93hz.gz` (A. I. Boothroyd's mirror) |
| `ferguson2005_gn93/*.tron` | Low-temperature Rosseland mean opacities with molecules and grains, 155 (X, Z) files, same mixture | J. W. Ferguson et al., ApJ 623, 585 (2005) | `http://webs.wichita.edu/physics/opacity/Data/f05.g93.tar.gz` (Internet Archive copy of 2016-07-29) |
