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
| RR Lyrae star | helium-burning core, metal-poor, in the instability strip | full model |
| Wolf-Rayet star | stripped helium star with a dense wind | full model |
| Red giant, AGB star | huge convective envelope | envelope on an inert core, brightness given |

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
  buoyancy loss.
- Time is in turbulent-diffusion times; the page converts to years with a rough estimate.

**Tachoclines**: every boundary between a convective and a radiative zone gets four layers.
- Penetration layer: plumes keep the gradient nearly adiabatic.
- Overshoot layer: plumes still mix but the layer is stable.
- Shear layer: where the rotation changes between the two zones, measured in the flow model.
- Magnetic storage layer: stable enough to hold strong toroidal field against buoyancy.

**Pulsation and winds**
- RR Lyrae: period from the van Albada and Baker relation when the model lies in an approximate
  instability strip. Mira-type period for AGB stars from a period-mass-radius relation. The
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
| Sun | 1.03 | 1.04 | 5,735 | 1, 1, 5,772; convection zone base 0.728 of the radius (real 0.713) |
| Procyon A | 2.14 | 6.4 | 6,277 | 2.05, 6.9, 6,530 |
| Sirius A | 1.84 | 20 | 8,996 | 1.71, 25, 9,940 |
| Altair | 1.78 | 10.8 | 7,825 | 1.6 to 2.0, 10.6, 6,900 to 8,500 |
| Vega | 2.06 | 33 | 9,602 | 2.4 to 2.8, 40 to 47, 8,900 to 10,100 |
| Achernar | 5.3 | 1,950 | 16,620 | 6.8 to 9.2, about 3,000, 12,700 to 17,100 |
| RR Lyrae star | 4.97 | 38 | 6,433 | period 0.505 days (RR Lyrae itself: 0.567) |
| Wolf-Rayet star | 1.13 | 216,000 | 116,900 | typical of a 12 solar-mass helium star |
| AGB star | 272 | 4,620 | 2,885 | Mira-like |

The presets are not fitted to these stars. Sirius and Vega come out too faint, and Achernar too
small.

## Limits

- No time evolution, no mass transfer, no thermal pulses, no helium flash.
- Rotation changes the structure only through a spherical average; the 2D shape is drawn from
  the Roche model, not solved.
- The flow model is a mean-field model with tuned coefficients. Its rotation patterns and
  magnetic cycles are qualitative and have not been compared with helioseismology or published
  dynamo benchmarks. In fast rotators with thin surface convection zones it shows almost no field.
- The four tachocline layer thicknesses are scaling estimates, except the shear layer.
- Wind and pulsation numbers are fitted relations applied to the model's mass, radius and
  brightness.

## Opacity data

`web/opacity-data.js` is a packed, reduced table built by `tools/make_opacity.js` from:

- C. A. Iglesias and F. J. Rogers, *Updated OPAL opacities*, ApJ 464, 943 (1996), file `GN93hz`.
- J. W. Ferguson et al., *Low-temperature opacities*, ApJ 623, 585 (2005), set `f05.g93`.

The original tables are not in this repository; `tools/data/README.md` says where to get them.
Neither source states a licence. Cite both papers if you use the table.
