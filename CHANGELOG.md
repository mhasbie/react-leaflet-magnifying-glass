react-leaflet-magnifying-glass Changelog
=========================


## 3.0.0 (2026-12-17)

* Add React 18/19 and React-Leaflet v4/v5 compatibility
* Replace legacy `MapControl` and `withLeaflet` APIs with `useMap` and `forwardRef`; preserve the imperative `ref.leafletElement` (the current control) and `ref.magnifyingGlass` (the current layer) as getters, since both are recreated when layers or options change
* Pass through the `title`, `fixedPosition` and `latLng` options to the Leaflet magnifying glass control/layer; `forceSeparateButton` remains accepted but forced to `true`
* Fix the vendored control's options never being applied (`position`, `title` and `forceSeparateButton` were silently ignored because the upstream `initialize` checked `hasOwnProperty` on the options object derived by Leaflet's class constructor); it now uses `L.setOptions`
* Fix layers already on the map when the component mounts (e.g. a `<TileLayer>` rendered before it) not being cloned into the glass, and option changes being ignored until the next layer event; seed from the map on mount and recreate the control/glass when options change, preserving the toggled-on state
* Fix `ImageOverlay` changes after mounting (`bounds`, `url`, `opacity`, `zIndex`) not being reflected in the magnifying glass, which kept showing the initial state (fixes #1); changes are mirrored live to the overlay's clone in the glass
* Clean up layer listeners, the control and the glass layer on unmount, and skip layers that cannot be cloned instead of throwing from the map's `layeradd` dispatch
* Vendor Leaflet.MagnifyingGlass and its control as unmodified ESM snapshots in `src/vendor/` because upstream publishes no npm package (asserted against upstream master `6112339`), with only the local modifications listed in each file's header
* Keep `leaflet-clonelayer` as a runtime dependency, now external in the published bundles instead of being bundled by webpack (bundlers and CDN import maps resolve it; see the standalone react-leaflet v5 example)
* Inject the component CSS at runtime in the bundles, preserving the previous webpack style-loader behavior
* Replace Babel, Jest, and Webpack with a Rollup build (ESM and CJS bundles) and Vitest/Playwright tests; remove the `lib` build and the `lodash` dependency
* Modernize package metadata (`type`, `exports`, `main`/`module`, `files`, `sideEffects`) and peer dependencies (`leaflet ^1.9.4`, `react ^18 || ^19`, `react-leaflet ^4 || ^5`)
* Breaking: remove the UMD bundles. Browser/CDN users should load the ESM bundle via an import map or an `+esm` CDN URL (see the standalone react-leaflet v5 example) instead of the `ReactLeafletMagnifyingGlass` global
* Breaking: drop support for `react-leaflet` v1 and v2, React 16, and Leaflet 1.4
* Keep the legacy react-leaflet v1/v2 example pages unchanged for reference; they are pinned to the removed 2.0.0 UMD build on CDN


## 2.0.0 (2019-02-05)

* Update dependencies
* Update README
* Add example
* Add unit test
