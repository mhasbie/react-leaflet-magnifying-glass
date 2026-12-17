import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GeoJSON, MapContainer, Marker, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import MagnifyingGlassControl from '../dist/index.js';

const markerIcon = L.icon({
	iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
	shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
	iconSize: [25, 41],
	iconAnchor: [12, 41],
	popupAnchor: [1, -34],
	shadowSize: [41, 41],
});

const geojson = {
	type: 'FeatureCollection',
	features: [
		{
			type: 'Feature',
			properties: { id: 1 },
			geometry: {
				type: 'Polygon',
				coordinates: [[
					[101.448205, 2.935403],
					[101.452839, 2.935961],
					[101.450479, 2.932746],
					[101.448205, 2.935403],
				]],
			},
		},
		{
			type: 'Feature',
			properties: { id: 2 },
			geometry: {
				type: 'Polygon',
				coordinates: [[
					[101.427943, 2.951690],
					[101.431891, 2.952804],
					[101.428801, 2.951690],
					[101.427943, 2.951690],
				]],
			},
		},
		{
			type: 'Feature',
			properties: { id: 3 },
			geometry: {
				type: 'Polygon',
				coordinates: [[
					[101.448765, 3.006379],
					[101.476918, 2.993179],
					[101.434346, 2.981693],
					[101.448765, 3.006379],
				]],
			},
		},
	],
};

const DEFAULT_OPTIONS = {
	position: 'topleft',
	radius: 120,
	zoomOffset: 3,
	fixedZoom: -1,
	fixedPosition: false,
};

function App() {
	const [options, setOptions] = useState(DEFAULT_OPTIONS);
	const setOption = (key, value) => setOptions((current) => ({ ...current, [key]: value }));

	const usageExample = `import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import MagnifyingGlassControl from 'react-leaflet-magnifying-glass';

<MapContainer center={[2.938926, 101.483459]} zoom={12}>
  <TileLayer
    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  />
  <GeoJSON data={geojson} />
  <MagnifyingGlassControl
    position="${options.position}"
    radius={${options.radius}}
    zoomOffset={${options.zoomOffset}}
    fixedZoom={${options.fixedZoom}}
    fixedPosition={${options.fixedPosition}}
  />
</MapContainer>`;

	return (
		<>
			<section id="demo" className="row mb-4">
				<div className="col-md-8 mb-4">
					<div className="card h-100">
						<div className="card-body">
							<h2 className="h4 mb-3">Interactive demo</h2>
							<div className="map-frame">
								<MapContainer center={[2.938926, 101.483459]} zoom={12}>
									<TileLayer
										attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
										url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
									/>
									<GeoJSON data={geojson} />
									<Marker position={[2.938926, 101.483459]} icon={markerIcon} />
									<Marker position={[2.935403, 101.448205]} icon={markerIcon} />
									<MagnifyingGlassControl {...options} latLng={[2.938926, 101.483459]} />
								</MapContainer>
							</div>
							<p className="small text-muted mt-3 mb-0">
								Click the magnifying glass button, then move the mouse over the map.
								Changing an option in the sidebar recreates the glass.
							</p>
						</div>
					</div>
				</div>

				<div className="col-md-4 mb-4">
					<div className="card h-100">
						<div className="card-body">
							<h2 className="h4"><i className="fa fa-cogs"></i> Options</h2>
							<hr />
							<div>
								<div className="form-group">
									<label htmlFor="position">Position</label>
									<select
										className="form-control"
										id="position"
										value={options.position}
										onChange={(event) => setOption('position', event.target.value)}
									>
										<option value="topleft">Top left</option>
										<option value="topright">Top right</option>
										<option value="bottomleft">Bottom left</option>
										<option value="bottomright">Bottom right</option>
									</select>
								</div>
								<div className="form-group">
									<label htmlFor="radius">Radius ({options.radius})</label>
									<input
										className="form-control"
										id="radius"
										type="range" min="50" max="200" step="10"
										value={options.radius}
										onChange={(event) => setOption('radius', Number(event.target.value))}
									/>
								</div>
								<div className="form-group">
									<label htmlFor="zoom-offset">Zoom offset ({options.zoomOffset})</label>
									<input
										className="form-control"
										id="zoom-offset"
										type="range" min="-2" max="6" step="1"
										value={options.zoomOffset}
										onChange={(event) => setOption('zoomOffset', Number(event.target.value))}
									/>
								</div>
								<div className="form-group">
									<label htmlFor="fixed-zoom">Fixed zoom</label>
									<select
										className="form-control"
										id="fixed-zoom"
										value={options.fixedZoom}
										onChange={(event) => setOption('fixedZoom', Number(event.target.value))}
									>
										<option value={-1}>-1 (main zoom + zoomOffset)</option>
										<option value={10}>10</option>
										<option value={15}>15</option>
									</select>
								</div>
								<div className="form-group form-check">
									<input
										className="form-check-input"
										id="fixed-position"
										type="checkbox"
										checked={options.fixedPosition}
										onChange={(event) => setOption('fixedPosition', event.target.checked)}
									/>
									<label className="form-check-label" htmlFor="fixed-position">Fixed position</label>
								</div>
							</div>
						</div>
					</div>
				</div>
			</section>

			<section id="codepen" className="row mb-4">
				<div className="col-12">
					<div className="card">
						<div className="card-body">
							<h2 className="h4">CodePen demo</h2>
							<hr />
							<iframe height="420" style={{ width: '100%' }} scrolling="no" title="react-leaflet-magnifying-glass example for react-leaflet@5.x" src="https://codepen.io/editor/m_hasbie/embed/01a281de-acee-7564-9705-b36a1835523d?default-tab=js%2Cresult&theme-id=-2" frameBorder="no" loading="lazy" allowtransparency="true">
								See the Pen <a href="https://codepen.io/editor/m_hasbie/pen/01a281de-acee-7564-9705-b36a1835523d">
									react-leaflet-magnifying-glass example for react-leaflet@5.x</a> by M. Hasbie (<a href="https://codepen.io/m_hasbie">@m_hasbie</a>)
								on <a href="https://codepen.io">CodePen</a>.
							</iframe>
						</div>
					</div>
				</div>
			</section>

			<section id="installation" className="row mb-4">
				<div className="col-12">
					<div className="card">
						<div className="card-body">
							<h2 className="h4">Installation</h2>
							<hr />
							<p>Install the package, alongside React, React-Leaflet, and Leaflet.</p>
							<div className="card bg-dark text-white">
								<div className="card-body">
									<code className="text-white">npm install react-leaflet-magnifying-glass --save</code>
								</div>
							</div>
							<p className="small text-muted mt-3 mb-0">
								This package supports React 18 or 19 and React-Leaflet 4 or 5. A vendored copy of
								Leaflet.MagnifyingGlass (including its styles) is bundled into this package, and{' '}
								<code>leaflet-clonelayer</code> is installed as a runtime dependency, so there is
								nothing extra to install or import. There is no UMD/global build; for browser use
								load the ESM bundle via an import map or an <code>+esm</code> CDN URL, as in the{' '}
								<a href="https://github.com/mhasbie/react-leaflet-magnifying-glass/blob/master/example/react-leaflet-v5.html">
									standalone react-leaflet v5 example
								</a>.
							</p>
						</div>
					</div>
				</div>
			</section>

			<section id="usage" className="row mb-4">
				<div className="col-12">
					<div className="card">
						<div className="card-body">
							<h2 className="h4">Usage</h2>
							<hr />
							<p>Render <code>MagnifyingGlassControl</code> as a child of a React-Leaflet map.</p>
							<pre className="card bg-dark text-white p-3 mb-0"><code className="text-white">{usageExample}</code></pre>
						</div>
					</div>
				</div>
			</section>

			<section id="options" className="row mb-4">
				<div className="col-12">
					<div className="card">
						<div className="card-body">
							<h2 className="h4">Options</h2>
							<hr />
							<p>
								Any props passed to <code>MagnifyingGlassControl</code> are passed down to the
								Leaflet magnifying glass layer or its control.
							</p>
							<div className="table-responsive">
								<table className="table table-hover table-striped table-bordered">
									<thead className="thead-dark">
										<tr><th>Option</th><th>Type</th><th>Default</th><th>Description</th></tr>
									</thead>
									<tbody>
										<tr><td><code>position</code></td><td>string</td><td><code>'topleft'</code></td><td>Magnifier control position. One of (<code>topleft</code>,<code>topright</code>,<code>bottomleft</code>,<code>bottomright</code>).</td></tr>
										<tr><td><code>title</code></td><td>string</td><td><code>'Toggle Magnifying Glass'</code></td><td>Sets the text which appears as the tooltip of the magnifying glass button.</td></tr>
										<tr><td><code>radius</code></td><td>Integer</td><td><code>100</code></td><td>The radius of the magnifying glass, in pixels.</td></tr>
										<tr><td><code>zoomOffset</code></td><td>Integer</td><td><code>3</code></td><td>The zoom level offset between the main map zoom and the magnifying glass.</td></tr>
										<tr><td><code>fixedZoom</code></td><td>Integer</td><td><code>-1</code></td><td>If different than <code>-1</code>, defines a fixed zoom level to always use in the magnifying glass, ignoring the main map zoom and the <code>zoomOffset</code> value.</td></tr>
										<tr><td><code>fixedPosition</code></td><td>Boolean</td><td><code>false</code></td><td>If set to <code>true</code>, the magnifying glass stays at <code>latLng</code> instead of following the mouse.</td></tr>
										<tr><td><code>latLng</code></td><td>LatLng</td><td><code>[0, 0]</code></td><td>Position of the magnifying glass when <code>fixedPosition</code> is <code>true</code>.</td></tr>
										<tr><td><code>forceSeparateButton</code></td><td>Boolean</td><td><code>true</code> (forced)</td><td>Accepted for backwards compatibility but always forced to <code>true</code>; a button grouped into the zoom control would be removed when the control is recreated during updates.</td></tr>
									</tbody>
								</table>
							</div>
							<p className="mb-0">
								The component clones the map&rsquo;s layers into the magnifying glass as they are added to or
								removed from the map, so tile layers, markers, GeoJSON and vector layers appear inside the glass
								at the magnified zoom. Toggling the glass on, and changing layers or options while it is on,
								preserves its active state. Layers that cannot be cloned are skipped.
							</p>
						</div>
					</div>
				</div>
			</section>

			<section id="refs" className="row mb-5">
				<div className="col-12">
					<div className="card">
						<div className="card-body">
							<h2 className="h4">Refs</h2>
							<hr />
							<p>
								Use a React ref to access the underlying Leaflet objects, for example{' '}
								<code>ref.current.magnifyingGlass.getMap()</code> returns the mini map shown inside the glass.
							</p>
							<div className="table-responsive">
								<table className="table table-hover table-striped table-bordered mb-0">
									<thead className="thead-dark">
										<tr><th>Property</th><th>Description</th></tr>
									</thead>
									<tbody>
										<tr><td><code>ref.current.leafletElement</code></td><td>The current <code>L.Control.MagnifyingGlass</code> control instance (recreated when options change).</td></tr>
										<tr><td><code>ref.current.magnifyingGlass</code></td><td>The current <code>L.magnifyingGlass</code> layer instance; for example <code>ref.current.magnifyingGlass.getMap()</code> returns the mini map shown inside the glass.</td></tr>
									</tbody>
								</table>
							</div>
						</div>
					</div>
				</div>
			</section>
		</>
	);
}

createRoot(document.getElementById('container')).render(<App />);
