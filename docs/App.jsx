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
		<div>
			<div className="demo-controls">
				<label>
					position
					<select
						value={options.position}
						onChange={(event) => setOption('position', event.target.value)}
					>
						<option value="topleft">topleft</option>
						<option value="topright">topright</option>
						<option value="bottomleft">bottomleft</option>
						<option value="bottomright">bottomright</option>
					</select>
				</label>
				<label>
					radius ({options.radius})
					<input
						type="range" min="50" max="200" step="10"
						value={options.radius}
						onChange={(event) => setOption('radius', Number(event.target.value))}
					/>
				</label>
				<label>
					zoomOffset ({options.zoomOffset})
					<input
						type="range" min="-2" max="6" step="1"
						value={options.zoomOffset}
						onChange={(event) => setOption('zoomOffset', Number(event.target.value))}
					/>
				</label>
				<label>
					fixedZoom
					<select
						value={options.fixedZoom}
						onChange={(event) => setOption('fixedZoom', Number(event.target.value))}
					>
						<option value={-1}>-1 (main zoom + zoomOffset)</option>
						<option value={10}>10</option>
						<option value={15}>15</option>
					</select>
				</label>
				<label>
					<input
						type="checkbox"
						checked={options.fixedPosition}
						onChange={(event) => setOption('fixedPosition', event.target.checked)}
					/>
					fixedPosition
				</label>
			</div>
			<p>Click the magnifying glass button, then move the mouse over the map.</p>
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
			<h2>Usage</h2>
			<pre><code>{usageExample}</code></pre>
		</div>
	);
}

createRoot(document.getElementById('container')).render(<App />);
