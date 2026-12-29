# Stellar Lab

A browser simulator of stellar interiors: a 1D structure model from centre to surface, a rotating
flow and magnetic-field model with multilayer tachoclines, and a 3D star you can turn, zoom and
cut open. It is an educational model. It is not a replacement for research codes such as MESA,
ESTER, GENEC or CESAM, or for 3D radiation-hydrodynamic simulations.

## Run it

Live page: https://inquilinekea.github.io/StellarGCM/

No build step to run it locally. Serve the `web` folder and open it:

```
cd web && python3 -m http.server 8137      # then open http://localhost:8137
node tools/test.js                         # regression checks on all presets
node tools/seismo.js sun                   # oscillation frequencies against the measured solar ones
```

It needs WebGL and Web Workers. `?star=agb&field=B` in the address picks a preset and a cut-face
field.

## Stars

| Preset | Kind | How it is built |
|---|---|---|
| Sun | G dwarf, radiative interior under a convective envelope | full model |
| Metal-rich dwarf, metal-poor subdwarf | low-mass dwarfs at high and low metallicity | full model |
| Procyon A | F subgiant-like star, small convective core, thin envelope convection | full model |
| Sirius A, Vega, Altair | A stars, convective core under a radiative envelope; Vega and Altair spin fast | full model |
| Achernar | B star near break-up rotation | full model |
| O star | massive star with strong radiation pressure and a wind | full model |
| Subgiant | hydrogen-exhausted core, deepening envelope | full model |
| KIC 11026764 | Kepler subgiant with measured radius and oscillations | full model |
| RR Lyrae star | helium-burning core, metal-poor, in the instability strip | full model |
| Wolf-Rayet star | stripped helium star with a dense wind | full model |
| Red giant (low on the branch, and luminous), AGB star | huge convective envelope | envelope on an inert core, brightness given |

"Full model" means the four structure equations are solved from centre to surface with the
composition profile you set. Nothing is evolved in time from birth: age is represented by the
sliders for core hydrogen left and burnt-core mass. Red giants and AGB stars are an envelope
integrated inward from the surface at a chosen brightness; their burning shells are not solved.

## What is computed

**Structure** (`web/physics.js`, `web/structure.js`, `web/models.js`)
- Hydrostatic balance, mass continuity, energy generation and energy transport, solved by
  shooting from the centre and the surface to a fitting point with an adaptive Runge-Kutta
  integrator.
- Equation of state: ideal gas with radiation pressure, hydrogen and helium ionisation (Saha, with a
  density switch for pressure ionisation), and degenerate electrons joined to the ideal limit.
- Opacity: OPAL tables above 10,000 K and Ferguson et al. tables below about 5,600 K, blended in
  between, with an approximate conductive opacity.
- Nuclear burning: pp chain, CNO cycle and triple-alpha, as fitted rate formulas.
- Convection: Schwarzschild criterion and mixing-length theory. Each layer is labelled radiative
  or convective, with its cause (core burning, opacity, ionisation zones).
- Rotation: Roche-model flattening and von Zeipel-type gravity darkening on the surface; a
  spherical-average centrifugal term in the structure.

**Flow model, the dynamical core** (`web/dynamics.js`)
- Axisymmetric fields on a radius-latitude grid (60 x 40 by default), refined around each
  convective-radiative boundary: rotation rate, toroidal magnetic field, poloidal field
  potential and a meridional circulation.
- Angular momentum is moved by turbulent viscosity, the lambda effect of rotating convection,
  the meridional flow and a fossil-field coupling in radiative zones.
- Magnetic field follows a mean-field alpha-omega induction equation with quenching and magnetic
  buoyancy loss. The alpha effect is confined to low latitudes (cos θ sin¹² θ), which gives field
  bands that drift toward the equator and reverse.
- The field acts back on the rotation through the Maxwell stress (angular-momentum flux
  −s B_φ B_p) and by weakening the lambda effect, so the rotation gradient in the tachocline
  changes over the magnetic cycle.
- The page lists rotation periods and speeds at the surface (equator to pole), on both sides of
  the tachocline and in the deepest layer, and the largest shear stresses in real units:
  turbulent friction across the tachocline and between latitudes, and the Maxwell stress.
- Time is in turbulent-diffusion times; the page converts to years with a rough estimate.

**Surface activity** (`web/activity.js`): rules driven by the flow model, not a simulation of the
corona.
- Sunspots: pairs emerge where the toroidal field at the base of the outer convection zone is
  strong, weighted toward low latitudes. The leading spot takes that field's sign and sits nearer
  the equator, so the hemispheres are opposite and polarities flip with the cycle.
- Loops: an arch joins each pair. Surface shear and footpoint motion store energy in it.
- Flares: the chance of a flare rises as the cube of the stored energy. Energy scale
  B²/8π × L³ × 0.01, with B from gas-pressure balance at the top of the model and L the pair's
  separation.
- Reconnection: when opposite-polarity spots of two pairs come within 0.3 radians, a new arch
  joins them, both pairs lose flux and a flare is released.
- Prominences: long-lived, twisted pairs fill their arch with cool material; a large flare
  throws it off.
- Only stars with a deep outer convection zone get any of this.

**Tachoclines**: every boundary between a convective and a radiative zone gets four layers.
- Penetration layer: plumes keep the gradient nearly adiabatic.
- Overshoot layer: plumes still mix but the layer is stable.
- Shear layer: where the rotation changes between the two zones, measured in the flow model.
- Magnetic storage layer: stable enough to hold strong toroidal field against buoyancy.

**Asteroseismology** (`web/seismo.js`)
- Linear adiabatic oscillation modes of the model: radial modes from the exact second-order
  equations, and modes of degree 1 to 3 from the full fourth-order equations (no Cowling
  approximation), by shooting from the centre and the surface. The structure is re-integrated on
  a finer mesh (about 3,000 points) for this.
- Listed: large frequency separation (from the modes and from the mean-density scaling), frequency
  of maximum power (scaling relation), small separation, acoustic cut-off, gravity-mode period
  spacing and the radial fundamental period. Shown: an échelle diagram, a simulated power
  spectrum and the sound speed against the reference solar model "Model S".
- Rotational splitting of modes near the frequency of maximum power, from the flow model's
  rotation in radius and latitude and each mode's kernel, next to the value for uniform rotation.
- Fit a star: enter a measured large separation, frequency of maximum power and surface
  temperature; mass and radius come from the scaling relations and the core hydrogen is changed
  until the model has that radius. `tools/fit.js` fits two parameters to chosen targets from the
  command line.
- Any computed mode can be shown on the 3D star: pick degree, overtone and order. The surface
  bulges and changes colour with the pattern (exaggerated), the cut faces show the motion with
  depth as node shells, and a chart plots the displacement against radius. Orders with the
  rotation and against it run in opposite directions.
- The Procyon preset is fitted: mass 1.478 Suns (the astrometric mass, quoted from memory), metals
  0.016 and surface hydrogen 0.70 chosen by hand, and core hydrogen from
  `node tools/fit.js procyon Xc R=2.048 M=1.478,Xs=0.70,Z=0.016` so that the radius matches the
  interferometric 2.048 Suns (Kervella et al. 2004). Brightness (6.89 Suns) and surface
  temperature (6,534 K) then come out close to the measured values without being fitted. The
  model's large separation is 54.5 µHz against about 55 µHz measured (Bedding et al. 2010).
- The KIC 11026764 preset (a Kepler subgiant, Metcalfe et al. 2010) has its mass (1.27 Suns) chosen
  so that the radius is the measured 2.05 Suns, with metals 0.015; its temperature is then
  5,749 K (measured about 5,680 K). Its large separation is 52.8 µHz against 50.8 ± 0.3 measured,
  so the model is about 8% too dense and too massive: a static model with an isothermal core
  cannot reach this radius at a lower mass. Its dipole modes are mixed, as observed.
- "Share this run" in the header copies a link that holds the model's parameters and solution,
  the flow settings and the view; opening it restores that run.
- The Sun preset is calibrated (`node tools/fit.js sun alpha,Xc R=1,L=1`). Against the measured
  solar frequencies of Broomhall et al. 2009 (BiSON, `web/seismo-data.js`), 81 modes of degree 0
  to 3 match with differences from −5 µHz at low frequency to +7 µHz at high frequency (root
  mean square 3.5 µHz). Without the grey atmosphere that the mode calculation adds above the
  photosphere the high frequencies were up to 31 µHz too high.
- Red giants: where gravity waves in the core give at most 40 dipole mixed modes per radial order,
  the mesh is refined in the core and the mixed modes are computed in a window of about five
  large separations around the frequency of maximum power. The "Red giant, low on the branch"
  preset (1.3 Suns, 5.6 radii, 14 Suns bright) has about 8 per order, with a period spacing of
  69 s; the measured spacing in comparable Kepler giants is around 80 s (from memory). Degree 2
  there (14 per order) is computed too, in a window half as wide. Degree 3
  there, and all non-radial degrees in the luminous red giant (about 600 dipole mixed
  modes per order), are computed as envelope modes only: the core is left out behind a wall at
  the top of the gravity-wave cavity. The AGB preset has radial modes only. The cores of these
  envelope models are inert and isothermal, so core-sensitive numbers are indicative.

- Mixed modes one by one: for the low red giant the page charts the period difference between
  each pair of neighbouring mixed modes against frequency, with the spacing expected from the
  pair's core share of the mode energy, and a period échelle diagram. The coupling between core
  and envelope is read from the most envelope-like mode of each radial order (core share
  1 / (1 + 1 / (q N)), N mixed modes per order): about 0.14 for degree 1, an upper estimate, and
  0.012 for degree 2 from two modes only. The spacings zigzag by about 15% with a period of
  about three modes. This is the same at mesh steps of 0.012 and 0.006 (and shifted by one mode
  at 0.003), so it comes from the model, whose composition changes in sharp steps (a buoyancy
  glitch); it scatters the period échelle. Subgiants have fewer than one mixed mode per order,
  so they get no spacing chart.

**Evolution on the main sequence** (`evolve` in `web/models.js`, `tools/evolve.js`, `tools/suncal.js`)

- Starts from a star of uniform composition, burns hydrogen at each mass shell at the rate the
  model's pp chain and CNO cycle release energy, keeps every convective zone mixed, and solves
  the structure again after each step (steps of at most 0.025 in hydrogen fraction). Age is the
  sum of the steps. In the page: "Evolve from birth", "Continue from this model" and "Run until
  core hydrogen runs out", with a chart of the track.
- Not included: settling of helium and metals, mass loss, mixing beyond convective boundaries,
  rotational mixing, the pre-main-sequence, and anything after core hydrogen runs out.
- "Sun, evolved from birth" preset: starting hydrogen 0.709 (helium 0.273) and mixing length 2.03
  were calibrated so that 1 solar mass has radius 1.000 and brightness 1.000 at 4.57 billion
  years. It then has core hydrogen 0.364, centre 15.5 million K and 151 g/cm3, convection zone
  base at 0.731 of the radius (measured 0.713; models without helium settling are known to come
  out too shallow), and oscillation frequencies 3.7 microhertz RMS from the 81 BiSON modes. Its
  core hydrogen runs out at 8.9 billion years.
- One run each from the command line: 2 solar masses reaches core hydrogen 0.02 at 0.90 billion
  years and 10 solar masses reaches 0.017 at 20 million years, where the structure solver stops
  converging. The original "Sun" preset (a fitted hydrogen profile, no age) is kept.

**Pulsation and winds**
- RR Lyrae: period from the van Albada and Baker relation when the model lies in an approximate
  instability strip. Mira-type period for AGB stars from a period-mass-radius relation. The
  model's own radial fundamental mode gives 0.499 days for the RR Lyrae preset (formula 0.505)
  and 370 days for the AGB preset (formula 355); the page lists both. The
  light curves and the swelling in the 3D view are illustrations, not a pulsation calculation.
- Winds: fitted mass-loss formulas (Reimers 1975 for cool giants, a period-based relation for
  Mira-type stars, a simplified line-driven scaling for hot stars, Nugis and Lamers 2000 for
  stripped helium stars).

**3D view** (`web/view3d.js`): a ray-marched WebGL star, flattened by its rotation, with
gravity-darkened surface, convection cells, a wind glow and a cut-away octant showing the chosen
field.

## How close the presets are

From `node tools/test.js` (model values; real values from memory of standard references, not
re-checked here):

| Preset | Radius (Suns) | Brightness (Suns) | Surface temperature (K) | Real star, roughly |
|---|---|---|---|---|
| Sun | 1.00 | 1.00 | 5,772 | calibrated to 1, 1; convection zone base 0.722 of the radius (real 0.713) |
| Procyon A | 2.05 | 6.9 | 6,534 | 2.05, 6.9, 6,530; fitted, see below |
| Sirius A | 1.84 | 20 | 8,996 | 1.71, 25, 9,940 |
| Altair | 1.78 | 10.8 | 7,825 | 1.6 to 2.0, 10.6, 6,900 to 8,500 |
| Vega | 2.06 | 33 | 9,602 | 2.4 to 2.8, 40 to 47, 8,900 to 10,100 |
| Achernar | 5.3 | 1,950 | 16,620 | 6.8 to 9.2, about 3,000, 12,700 to 17,100 |
| RR Lyrae star | 4.97 | 38 | 6,433 | period 0.505 days (RR Lyrae itself: 0.567) |
| Wolf-Rayet star | 1.13 | 216,000 | 116,900 | typical of a 12 solar-mass helium star |
| AGB star | 272 | 4,620 | 2,885 | Mira-like |

Presets of named stars added later. Mass and metals are the measured ones; the evolved ones are run
from birth until the model has the measured radius, so radius is matched and the rest is a result.
Measured values are the ones listed on each star's Wikipedia page (December 2026), not traced to
the papers.

| Preset | Model: radius, brightness, temperature, age | Measured | Large separation, model (µHz) |
|---|---|---|---|
| Alpha Centauri A | 1.223, 1.52, 5,796 K, 4.6 Gyr | 1.223, 1.51, 5,748 K, about 6.2 Gyr | 104.7 |
| 16 Cygni A | 1.218, 1.56, 5,844 K, 6.8 Gyr | 1.216, 1.55, 5,830 K, 6.8 ± 0.4 Gyr (Metcalfe et al. 2012) | 104.4 |
| Upsilon Andromedae A | 1.553, 3.06, 6,126 K, 4.2 Gyr (core hydrogen gone; radius not reached) | 1.58, 3.34, 6,208 K (Wikipedia) | 77.2 |
| Delta Pavonis | 1.198, 1.32, 5,656 K, 7.4 Gyr | 1.197, 1.24, about 5,600 K | 107.6 (frequency of maximum power 2,330) |
| Tau Ceti | 0.800, 0.54, 5,536 K, 8.8 Gyr | 0.80, 0.48, 5,382 K, 8 to 10 Gyr | 168.6 |
| Proxima Centauri | 0.184, 0.00070, 2,188 K | 0.162, 0.00157, 2,833 K | 652 |
| Delta Scuti (slow) | 3.69, 32.9, 7,194 K | 4.1 to 4.3, 36 to 39, about 7,000 K | 24 |
| Cepheid (Delta Cephei) | 43, 1,949 (both imposed), 5,849 K | 41 to 45, 1,949, 5,500 to 6,600 K over the cycle | fundamental period 5.07 d (measured 5.37) |

Alpha Centauri A is the exception to "mass and metals are the measured ones". With the measured
metals ([Fe/H] +0.26) and the Sun's mixing length the model only reaches the measured radius at
6.9 Gyr with the core hydrogen gone (0.005). The preset instead uses metals at the low end of the
measured range (0.027, [Fe/H] about +0.2), starting helium 0.303 and mixing length 1.7, all chosen
by hand. It then has the measured radius at 4.6 Gyr with core hydrogen 0.14, 14% of its energy
from the CNO cycle, a centre at 18.3 million K and no convective core.

Delta Pavonis reaches its measured radius with core hydrogen at 0.002: the very end of the main
sequence, still compact. Its model frequency of maximum power, 2,330 µHz, is five times that
measured for the subgiant Beta Aquilae (430 µHz, Kjeldsen et al. 2025, arXiv:2506.00493).
Proxima needed molecular hydrogen and pressure ionisation in the gas physics to solve at all, and
is still 13% too large and 650 K too cool. The Cepheid has its radius imposed and an inert core
whose radius does not join the envelope's; only its envelope and pulsation period mean anything.

The presets are not fitted to these stars. Sirius and Vega come out too faint, and Achernar too
small.

## Where convection and burning change (0.9 to 1.6 Suns)

`tools/grid.js` evolves one non-rotating star along the main sequence and prints, at every step, the
base and mass of the outer convection zone, the turnover time there, the mass of the convective core,
the centre temperature and the CNO share of the energy. `tools/gridbuild.py` collects 45 such tracks
(15 masses, metals 0.010, 0.018, 0.030, helium rising with metals) plus 30 extra starting models into
`web/grid-data.js`, which the page charts with the current star marked.

Starting models (uniform composition):

| Metals | Tachocline moves outward fastest from | Outer zone below 0.001 of the mass | Convective core appears |
|---|---|---|---|
| 0.010 | about 1.03 Suns (6,000 K) | 1.13 Suns, 6,280 K | 1.07 Suns |
| 0.018 | about 1.15 Suns (6,070 K) | 1.23 Suns, 6,270 K | 1.15 Suns |
| 0.030 | about 1.2 Suns (6,000 K) | 1.32 Suns, 6,300 K | 1.17 Suns |

- **Tachocline against mass.** At the Sun's metals its base moves outward by 0.25 of the radius per
  solar mass near 0.93 Suns and by 0.6 to 0.7 from about 1.15 Suns upward, then at a steady rate until
  the zone is gone (1.4 to 1.45 Suns). The speed-up is spread over 0.95 to 1.15 Suns, not a kink.
- **Kraft break.** The mass in the outer zone falls ever faster: a factor of 2,000 per solar mass at
  the Sun, 10^11 per solar mass at 1.25 Suns. It crosses a thousandth of the star's mass at a surface
  temperature of 6,270 to 6,300 K whatever the metals, with a turnover time of 2 to 3 days at the
  base. So in this model the break is a temperature, and its mass shifts with metals.
- **pp to CNO.** The CNO share rises smoothly; there is no sharp cutoff. In a starting model it is
  below a quarter up to 1.6 Suns. With half the core hydrogen left it reaches a half at 1.51 Suns
  (metals 0.018) and 1.46 Suns (0.030), at a centre temperature of 20 to 21 million K. At a fixed mass
  more metals make the centre cooler (by 0.1 to 0.2 million K from 0.018 to 0.030) and still raise
  the CNO share: the extra catalyst outweighs the cooling from higher opacity.

Limits: the convective-core mass is resolved only to the mesh in mass (steps of about 0.005 to 0.01),
so its onset is good to about 0.05 Suns; small cores in starting models at 1.1 to 1.2 Suns disappear
by mid-life. Tracks with a convective core take small steps and stop after 400, so the later stages
have gaps above 1.25 Suns. No mixing beyond convective boundaries, no helium settling, no rotation.

## Grid cells on the star

"Show the flow model's grid" draws the flow model's cells on the cut faces (60 in depth, 40 in
latitude, finer near the tachoclines) and its latitude bands on the surface. "Highlight a grid
cell" then lets a click on the surface or a cut face mark the cell there and lists its radius
range, thickness, latitude range, temperature, density, whether it convects, and the flow model's
rotation rate and field in it, updated as the model runs. Below the flow model's inner edge the
click marks a shell of the structure model. The flow model has no longitude: each cell is a ring
around the axis, so the ring shows on both vertical cut faces and all round the equatorial one,
and the sector marked on the surface, like the longitude lines of the grid, is only a marker.
A click is cast as the same ray the picture is drawn with; the bulge of a displayed oscillation
mode is ignored.

The picture also has: shading where the cut faces meet, a fine line where convective and radiative
layers meet, a bright photosphere edge on the cut, a glow that follows the flattened shape of fast
rotators, round background stars with a faint band, and a soft roll-off of the brightest light.
These are drawing choices and carry no physics.

## What drives or damps the pulsation

The page tests the five lowest radial modes for growth (`node tools/drive.js all` prints the same).
The motion is taken from the adiabatic mode. The heat equation is then solved for the entropy
change that motion forces through the star, with the opacity's slopes from the tables, a
black-body photosphere and the convective heat flow held fixed. The work this does on the mode
gives the amplitude's growth per cycle, split into the deep layers, the helium ionisation zone
(25,000 to 70,000 K) and the hydrogen zone above it.

| Preset | Fundamental, per cycle | Result | Expected |
|---|---|---|---|
| RR Lyrae | +0.77% (deep −0.83%, helium +1.0%, hydrogen +0.59%) | fundamental and two overtones grow | pulsates |
| Cepheid (Delta Cephei) | +0.75% (deep −1.2%, helium +0.66%, hydrogen +1.3%) | fundamental and two overtones grow | pulsates in the fundamental |
| Delta Scuti (slow) | +0.00002% | all tested modes grow, slowly | pulsates |
| Altair | −0.00003% | fundamental and first overtone die away, second overtone grows | low-amplitude Delta Scuti star |
| Sirius, Vega, Achernar | −0.0002%, −0.001%, −0.02% | all die away | stable |
| Sun and other stars with deep surface convection | | undecided | damped, rung by convection |

Limits. The entropy change does not act back on the motion, so periods are unchanged and strongly
non-adiabatic stars (the AGB star) are out of reach. Convection is held fixed, so the cool edge of
the instability strip cannot be found, and wherever convection carries most of the heat in the
layer that matters the page says "undecided" and does not quote the rate as a result. It
cannot say which mode wins or how large the pulsation gets; the animation's amplitude and the
strip edges in the stats panel still come from the fitted rules. Growth rates of one percent per
cycle are the right order for RR Lyrae stars and Cepheids, from memory; they were not checked
against published values.

## Internal rotation against the measured Sun

With a Sun preset loaded, the note under "Rotation rate through the star" compares the flow model
with helioseismology (`node tools/rotcheck.js sun` prints the same numbers). Measured values are
as quoted in Howe 2009 (Living Reviews in Solar Physics 6, 1): surface plasma rate
452 - 49 s² - 84 s⁴ nHz with s the sine of latitude, a shear layer centred at 0.693 of the radius
and 0.039 thick, and an interior near 435 nHz.

| Quantity | Flow model | Measured |
|---|---|---|
| Surface, equator | 440 to 443 nHz | 452 nHz |
| Surface, 60° latitude | 417 to 437 nHz (still drifting when read) | 368 nHz |
| Equator minus 60° | 7 to 24 nHz | 84 nHz |
| Radiative interior | 457 to 459 nHz, uniform | about 435 nHz, uniform |
| Equator, surface minus base of the convection zone | -23 to -25 nHz | about 0 |
| Fastest rotation at the equator | at 0.715 of the radius | near 0.95 |

The outline is right: a faster equator, a uniformly rotating interior, and the change between
them in a thin layer at the base of the convection zone. The amounts are not. The contrast in
latitude is a quarter of the Sun's or less, the rate falls outward through the convection zone
where the Sun's stays nearly constant, the interior turns faster than the surface instead of at
the rate of the mid latitudes, and there is no near-surface shear layer. Raising the model's
turbulent angular-momentum transport sixfold gives the right contrast in latitude (about 120 nHz)
but makes the fall with depth four times worse, so it was left alone.

## Rossby and inertial waves

Slow waves restored by the Coriolis force, with periods of months. The left panel draws one on the
star and the right panel charts frequency against order m, in the frame turning with the equator.

| Family | Frequency | Pattern on the star |
|---|---|---|
| Equatorial Rossby, m = 3 to 15 | computed: −2Ω/(m+1) with the flow model's equatorial rotation | sectoral (degree = order), exact for a uniformly rotating thin shell |
| High-latitude, m = 1 to 3 | the Sun's measured values (−86.3, −151.1, −224.7 nHz in the Carrington frame), scaled with rotation | drawn spiral around each pole |
| Critical-latitude, m = 1, 2 | the Sun's measured values (−37, −61 nHz), scaled with rotation | drawn at the model's own critical latitude |
| High-frequency retrograde, m = 8 to 14 | three times the Rossby formula, a rough figure | degree m + 1, opposite in the two hemispheres, drawn |
| Thermal Rossby (prograde columns) | none | drawn; drift on screen is illustrative |

Measured values: Löptien et al. 2018 (equatorial modes m = 4 to 15, frame at 453.1 nHz; white
dots in the chart for the Sun presets) and Gizon et al. 2021, table A.1 (high-latitude and
critical-latitude modes, flow speeds). The high-frequency retrograde family is from Hanson et
al. 2022 as described in Hanson et al. 2025 (arXiv:2503.14995). The Sun preset's flow model
turns at about 441 nHz at the equator against the real 453.1, and its formula frequencies differ
from the 12 measured ones by 10 nHz on average. Only the equatorial family is computed. The
others need an eigenvalue solver for a differentially rotating convection zone; no radial
motion, depth dependence, damping or solar-cycle change is modelled. White rings mark the
critical latitudes, where the surface turns as fast as the pattern drifts; the flow model's
surface rotation falls off less toward the poles than the Sun's, so low orders have none.

## Limits

- Time evolution on the main sequence only; no mass transfer, no thermal pulses, no helium flash.
- Rotation changes the structure only through a spherical average; the 2D shape is drawn from
  the Roche model, not solved.
- The flow model is a mean-field model with tuned coefficients. Its rotation patterns and
  magnetic cycles are qualitative. Its rotation is compared with the Sun's above and is too weak
  in latitude; the cycles have not been compared with published dynamo benchmarks. In fast rotators with thin surface convection zones it shows almost no field.
- Stars with a deep outer convection zone (the Sun, the dwarfs, subgiants and giants) run as a
  flux-transport dynamo: the poloidal field is made near the surface from the toroidal field stored
  at the base of the zone, the magnetic diffusivity in the bulk of the zone is 4% of the convective
  value, and a one-cell flow carries the field, poleward at the top and toward the equator at the
  base. The flow speed, the source strength and sign and the diffusivity ratio were chosen by hand
  on the Sun preset so that it cycles. With them the Sun's flow is about 11 m/s at the surface and
  1.6 m/s at the base, each hemisphere holds one polarity at a time, the field belts at the base sit
  near 25° to 30° and drift toward the equator, 89% of spot pairs emerge below 35°
  (`node tools/spotlat.js sun 3`), and the full magnetic cycle is about 18 years from the command
  line (`node tools/cycle.js sun 6`) and about 15 in a shorter browser run (real: 22). A slower flow
  lengthens the cycle, but at three quarters of the chosen speed the field stops reversing. A
  high-latitude branch of field remains, the cycle length has not been checked on any other star,
  and the rotation equation still uses the older, gentler flow.
- The surface drawing is a picture, not a simulation: granules are drawn at a size scaled from the
  Sun's with the surface pressure scale height but no finer than 170 per radius (about 4 times too
  large on the Sun), the colour of cool stars is deepened, and the red rim and corona are drawn only
  on stars with a deep outer convection zone, with shapes from noise, not from the model's field.
- Spots, loops, prominences, flares and reconnection are rules with chosen rates. Spot and loop
  sizes are drawn several times too large, and spots live seconds on screen while the flow model
  runs through a cycle in under a minute. There is no resolved 3D MHD.
- The four tachocline layer thicknesses are scaling estimates, except the shear layer.
- The oscillations are adiabatic: frequencies, but not which modes are excited or how strongly.
  The surface condition is zero pressure change at the top of a grey atmosphere (optical depth
  0.001); there is no turbulent pressure, and no empirical surface correction is applied.
- Wind and pulsation numbers are fitted relations applied to the model's mass, radius and
  brightness.

## Opacity data

Solar reference data in `web/seismo-data.js`: measured frequencies from A.-M. Broomhall et al.,
MNRAS 396, L100 (2009); sound speed of Model S from J. Christensen-Dalsgaard et al., Science 272,
1286 (1996).

`web/opacity-data.js` is a packed, reduced table built by `tools/make_opacity.js` from:

- C. A. Iglesias and F. J. Rogers, *Updated OPAL opacities*, ApJ 464, 943 (1996), file `GN93hz`.
- J. W. Ferguson et al., *Low-temperature opacities*, ApJ 623, 585 (2005), set `f05.g93`.

The original tables are not in this repository; `tools/data/README.md` says where to get them.
Neither source states a licence. Cite both papers if you use the table.

## Synthetic stellar observatory

Open [the observatory](https://inquilinekea.github.io/StellarGCM/web/observatory.html?star=achernar) to
see why a rapidly rotating star's apparent luminosity, projected disk, continuum and velocity
distribution change with inclination. The interior panel also has an **Observe solved model** link:
its current converged model (including slider changes) is passed through same-tab session storage,
not uploaded anywhere. The standalone observatory can load any of the fourteen original presets.

- Numerically integrates the same model's Roche equipotential and gravity-darkened latitude
  temperatures over 72×144 cells, including normal vectors, projected area, visible area,
  Planck continuum, and a user-controlled grey limb law normalized by 1 − u/3.
- View local temperature, bolometric brightness or projected rigid-rotation velocity on the resolved
  disk; click a cell for local values. View 19-angle luminosity and projected-area curves.
- Compare spectra for pole-on, equator-on, and arbitrary inclination; distance changes the measured
  flux by inverse square, not the intrinsic or isotropic-equivalent luminosity.
- Rotational broadening kernel is the continuum-weighted line-of-sight velocity distribution
  at 550 nm, normalized to unit area, not a computed absorption spectrum.
- Audit angularly averaged luminosity closure, integrated continuum bands, projected area and
  line-kernel normalization. Export current and comparison spectra and velocity kernel as CSV.

At grey limb coefficient 0.45 the preset's predicted pole/equator isotropic-equivalent bolometric
luminosity ratios are 1.0003 (Sun), 1.714 (Altair), 1.319 (Vega) and 2.013 (Achernar).
These are modeled directional ratios, not interferometric measurements. This observatory is
blackbody-only: no atmosphere transfer, wind absorption, line profiles, extinction or resolved
differential rotation. Its Roche geometry, gravity-darkening relation and original 1-D
structure approximation remain limited, especially for the Wolf-Rayet optically thick wind.

Independent numerical checks (all 14 presets plus analytic spherical/blackbody limit):
`node tools/test_observatory.js`.


## Gravity-darkened stellar transit observatory

[Open the transit observatory](https://inquilinekea.github.io/StellarGCM/web/transit.html?star=achernar).
The interior simulator and synthetic observatory pass the currently solved model through same-tab session storage. The transit integrates the 440, 550, 800 nm and bolometric blocked fluxes and a constant-temperature reference over the same rotating Roche surface and grey limb law, so the matched comparison isolates the model's temperature-dependent brightness distribution. It also computes the Rossiter–McLaughlin first-moment proxy (remaining 550 nm continuum-weighted projected velocity minus the unobscured centroid). The path uses a straight chord with constant radius in units of R_eq, projected spin angle and offset. Large default k=0.16 is deliberately illustrative and can mean a stellar-sized opaque companion on a large star; the small-companion preset uses k=0.02. No companion luminosity or atmosphere is included. The adjustable high-resolution surface midpoint grid with 8 × 8 fractional coverage at occultor boundaries and lower-resolution comparison expose ingress/egress aliasing and small-feature numerical sensitivity; neither is a rigorous error bound. The lines represent monochromatic Planck radiance, not instrument filters or measured transits. For motivation: Barnes (2009), doi:10.1088/0004-637X/705/1/683; Ohta et al. (2005), doi:10.1086/428344. Test numerical limits with `node tools/test_transit.js`.
