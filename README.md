# react-leaflet-magnifying-glass

[![version](https://img.shields.io/npm/v/react-leaflet-magnifying-glass.svg?style=plastic)](http://npm.im/react-leaflet-magnifying-glass)
[![react-leaflet compatibility](https://img.shields.io/npm/dependency-version/react-leaflet-magnifying-glass/peer/react-leaflet.svg?style=plastic)](https://github.com/mhasbie/react-leaflet-magnifying-glass)
[![issues](https://img.shields.io/github/issues/mhasbie/react-leaflet-magnifying-glass.svg?style=plastic)](https://github.com/mhasbie/react-leaflet-magnifying-glass/issues)
[![downloads](https://img.shields.io/npm/dt/react-leaflet-magnifying-glass.svg?style=plastic)](http://npm-stat.com/charts.html?package=react-leaflet-magnifying-glass&from=2018-01-01)
[![MIT License](https://img.shields.io/npm/l/react-leaflet-magnifying-glass.svg?style=plastic)](http://opensource.org/licenses/MIT)


React wrapper of [Leaflet.MagnifyingGlass](https://github.com/bbecquet/Leaflet.MagnifyingGlass)
for [react-leaflet](https://github.com/PaulLeCam/react-leaflet).

This plugin allows you to add a "magnifying glass" effect to a Leaflet map, able to display a portion of the map in a different zoom (and actually display different content).

Compatible with React-Leaflet v4 and v5. React 18 and 19 are supported (pair React 18 with React-Leaflet v4, and React 19 with React-Leaflet v5).

*Tested with React 18.3.1 / 19.2.3, Leaflet 1.9.4, React-Leaflet 4.2.1, React-Leaflet 5.0.0*


## Demos

| Version	| Demo	|
| ---		| ---	|
| `react-leaflet@5.x`	| [GitHub Pages](https://mhasbie.github.io/react-leaflet-magnifying-glass/), [`CodePen`](https://codepen.io/editor/m_hasbie/pen/01a281de-acee-7564-9705-b36a1835523d), [`example/react-leaflet-v5.html`](./example/react-leaflet-v5.html) |
| `react-leaflet@2.x`	| [`CodePen`](https://codepen.io/m_hasbie/full/zeExOr/) |
| `react-leaflet@1.9.1` | [`CodePen`](https://codepen.io/m_hasbie/full/bzoGym/) |


## Installation

### Install via NPM

```bash
npm install --save react-leaflet-magnifying-glass
```

A snapshot of the Leaflet.MagnifyingGlass plugin (including its styles) is bundled into this package, and `leaflet-clonelayer` is installed as a runtime dependency, so there is nothing extra to install or import.

There is no UMD/global build. For browser use without a bundler, load the ESM bundle via an import map or an `+esm` CDN URL, as in the [standalone react-leaflet v5 example](./example/react-leaflet-v5.html).

## Testing

Unit tests run with Vitest and React Testing Library. Run the unit tests with `npm run test:unit`, or run the unit and browser tests with `npm run test:all`. The Playwright suite uses Chromium; install it locally with `npx playwright install chromium`.

Run `npm run build:demo` to regenerate the bundle served by GitHub Pages after changing the demo source.

## Usage example for react-leaflet **v4 and v5**

```javascript
import { MapContainer, TileLayer } from 'react-leaflet';
import MagnifyingGlassControl from 'react-leaflet-magnifying-glass';

const options = {
	position: 'topleft',
	radius: 100,
	zoomOffset: 3
};

<MapContainer center={[2.935403, 101.448205]} zoom={10}>
  <TileLayer
    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    attribution='&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
  />

  <MagnifyingGlassControl {...options} />
</MapContainer>
```

## Options

Any props passed to `MagnifyingGlassControl` are passed down to the Leaflet magnifying glass layer or its control.

| Option          | Type      | Default | Description |
| --------------- | --------- | ------- | ----------- |
| `position`      | `string`  | `topleft` | Magnifier control position. One of (`topleft`,`topright`,`bottomleft`,`bottomright`). |
| `title`         | `string`  | `Toggle Magnifying Glass` | Sets the text which appears as the tooltip of the magnifying glass button. |
| `radius`        | `Integer` | `100`   | The radius of the magnifying glass, in pixels. |
| `zoomOffset`    | `Integer` | `3`     | The zoom level offset between the main map zoom and the magnifying glass. |
| `fixedZoom`     | `Integer` | `-1`    | If different than `-1`, defines a fixed zoom level to always use in the magnifying glass, ignoring the main map zoom and the `zoomOffset` value. |
| `fixedPosition` | `Boolean` | `false` | If set to `true`, the magnifying glass stays at `latLng` instead of following the mouse. |
| `latLng`        | `LatLng`  | `[0, 0]` | Position of the magnifying glass when `fixedPosition` is `true`. |
| `forceSeparateButton` | `Boolean` | `true` (forced) | Accepted for backwards compatibility but always forced to `true`; a button grouped into the zoom control would be removed when the control is recreated during updates. |

The component clones the map's layers into the magnifying glass as they are added to or removed from the map, so tile layers, markers, GeoJSON and vector layers appear inside the glass at the magnified zoom. Changes to an `ImageOverlay` after it has been added (`bounds`, `url`, `opacity`, `zIndex`) are mirrored live to its clone in the glass, whether the glass is open or closed. Toggling the glass on, and changing layers or options while it is on, preserves its active state. Layers that cannot be cloned are skipped.

### Refs

Use a React ref to access the underlying Leaflet objects:

- `ref.current.leafletElement` — the current `L.Control.MagnifyingGlass` control instance (recreated when options change).
- `ref.current.magnifyingGlass` — the current `L.magnifyingGlass` layer instance; for example `ref.current.magnifyingGlass.getMap()` returns the mini map shown inside the glass.


# TODO

- Support magnifying `Leaflet.markercluster` layer


# Credits
Credits goes to [bbecquet](https://github.com/bbecquet) and all the [contributors](https://github.com/bbecquet/Leaflet.MagnifyingGlass/graphs/contributors) for the original work. This package bundles an unmodified snapshot of Leaflet.MagnifyingGlass ([`src/vendor/leaflet.magnifyingglass.js`](./src/vendor/leaflet.magnifyingglass.js) and [`src/vendor/L.MagnifyingGlass.Control.js`](./src/vendor/L.MagnifyingGlass.Control.js), MIT licensed, Copyright Benjamin Becquet) because upstream publishes no npm package; layer cloning uses [`leaflet-clonelayer`](https://github.com/jieter/leaflet-clonelayer), installed as a runtime dependency. Local modifications to the snapshot are listed in each vendored file's header.

# License

MIT License
