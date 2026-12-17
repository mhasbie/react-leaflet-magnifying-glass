import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import L from 'leaflet';
import { GeoJSON, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import MagnifyingGlassControl from '../../dist/index.js';

const markerIcon = L.icon({
	iconUrl: '/leaflet/images/marker-icon.png',
	shadowUrl: '/leaflet/images/marker-shadow.png',
	iconSize: [25, 41],
	iconAnchor: [12, 41],
	shadowSize: [41, 41],
});

const geojson = {
	type: 'FeatureCollection',
	features: [{
		type: 'Feature',
		properties: { id: 1 },
		geometry: {
			type: 'Polygon',
			coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]],
		},
	}],
};

function MapCapture() {
	window.__map = useMap();
	return null;
}

function App() {
	const magnifyingGlassRef = useRef(null);
	window.__mgRef = magnifyingGlassRef;
	const [showExtraMarker, setShowExtraMarker] = useState(false);

	return (
		<>
			<h1>Magnifying glass fixture</h1>
			<div className="controls">
				<button onClick={() => setShowExtraMarker((value) => !value)}>
					Toggle extra marker
				</button>
			</div>
			<div className="map-frame">
				<MapContainer center={[0, 0]} zoom={4} minZoom={1} maxZoom={22} className="map">
					<TileLayer url="/tile/{z}/{x}/{y}.png" />
					<Marker position={[0, 0]} icon={markerIcon} />
					<GeoJSON data={geojson} />
					{showExtraMarker && <Marker position={[0.5, 0.5]} icon={markerIcon} />}
					<MagnifyingGlassControl
						ref={magnifyingGlassRef}
						position="topleft"
						radius={100}
						zoomOffset={3}
					/>
					<MapCapture />
				</MapContainer>
			</div>
		</>
	);
}

createRoot(document.getElementById('root')).render(<App />);
