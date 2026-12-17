import React, { createRef } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeoJSON, ImageOverlay, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import MagnifyingGlassControl from '../src/index';

const mapOptions = {
	center: [0, 0],
	zoom: 3,
	minZoom: 1,
	maxZoom: 22,
	style: { height: '400px', width: '600px' },
};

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

const MapCapture = ({ onMap }) => {
	onMap(useMap());
	return null;
};

const tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

const boundsToArray = (bounds) => [
	[bounds.getSouth(), bounds.getWest()],
	[bounds.getNorth(), bounds.getEast()],
];

const getClonedImageOverlay = (magnifyingGlassControlRef) =>
	magnifyingGlassControlRef.current.magnifyingGlass.options.layers
		.find((layer) => layer instanceof L.ImageOverlay);

describe('MagnifyingGlassControl', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		cleanup();
	});

	it('renders with the provided options and position', () => {
		const magnifyingGlassFactory = vi.spyOn(L, 'magnifyingGlass');
		const controlFactory = vi.spyOn(L.control, 'magnifyingglass');
		const magnifyingGlassControlRef = createRef();
		const { container } = render(
			<MapContainer {...mapOptions}>
				<TileLayer url={tileUrl} />
				<MagnifyingGlassControl
					ref={magnifyingGlassControlRef}
					position="topleft"
					title="Toggle Magnifying Glass"
					radius={100}
					zoomOffset={3}
				/>
			</MapContainer>
		);

		expect(magnifyingGlassFactory).toHaveBeenLastCalledWith(
			expect.objectContaining({
				radius: 100,
				zoomOffset: 3,
				fixedZoom: -1,
				isMagnifyingGlassLayer: true,
			})
		);
		// The tile layer rendered before the control is seeded/cloned, so the
		// latest glass (rebuilt when the tile layer was added) contains it.
		const glassOptions = magnifyingGlassFactory.mock.calls.at(-1)[0];
		expect(glassOptions.layers).toHaveLength(1);
		expect(glassOptions.layers[0]).toBeInstanceOf(L.TileLayer);

		expect(controlFactory).toHaveBeenLastCalledWith(
			expect.anything(),
			expect.objectContaining({ position: 'topleft', forceSeparateButton: true })
		);
		expect(magnifyingGlassControlRef.current.leafletElement.options.position).toEqual('topleft');
		expect(magnifyingGlassControlRef.current.magnifyingGlass).toBe(magnifyingGlassFactory.mock.results.at(-1).value);

		const button = container.querySelector('.leaflet-control-magnifying-glass');
		expect(button).toBeInTheDocument();
		expect(button.closest('.leaflet-top.leaflet-left')).not.toBeNull();
		// Separate button: not grouped into the zoom control container.
		expect(button.parentElement).toHaveClass('leaflet-bar');
		expect(button.parentElement).not.toHaveClass('leaflet-control-zoom');

		// NOTE: runtime CSS injection is a Rollup build behaviour (Vitest stubs
		// CSS imports when importing src/), so it is asserted against the
		// built bundle in the Playwright e2e suite instead.
	});

	it('clones layers added after mount and drops them when removed', () => {
		const magnifyingGlassControlRef = createRef();
		const renderMap = (showExtras) => (
			<MapContainer {...mapOptions}>
				<TileLayer url={tileUrl} />
				{showExtras && <Marker position={[0.5, 0.5]} />}
				{showExtras && <GeoJSON data={geojson} />}
				<MagnifyingGlassControl ref={magnifyingGlassControlRef} />
			</MapContainer>
		);
		const { rerender } = render(renderMap(false));

		expect(magnifyingGlassControlRef.current.magnifyingGlass.options.layers).toHaveLength(1);

		rerender(renderMap(true));

		let layers = magnifyingGlassControlRef.current.magnifyingGlass.options.layers;
		expect(layers).toHaveLength(3);
		expect(layers.some((layer) => layer instanceof L.Marker)).toBe(true);
		expect(layers.some((layer) => layer instanceof L.Polygon)).toBe(true);

		rerender(renderMap(false));

		layers = magnifyingGlassControlRef.current.magnifyingGlass.options.layers;
		expect(layers).toHaveLength(1);
		expect(layers[0]).toBeInstanceOf(L.TileLayer);
	});

	it('preserves the active state when layers change and options change', () => {
		const magnifyingGlassControlRef = createRef();
		let map;
		const renderMap = (showMarker, radius) => (
			<MapContainer {...mapOptions}>
				<TileLayer url={tileUrl} />
				{showMarker && <Marker position={[0.5, 0.5]} />}
				<MagnifyingGlassControl ref={magnifyingGlassControlRef} radius={radius} />
				<MapCapture onMap={(instance) => { map = instance; }} />
			</MapContainer>
		);
		const { container, rerender } = render(renderMap(false, 100));
		const ref = magnifyingGlassControlRef;

		expect(map.hasLayer(ref.current.magnifyingGlass)).toBe(false);

		act(() => { fireEvent.click(container.querySelector('.leaflet-control-magnifying-glass')); });
		expect(map.hasLayer(ref.current.magnifyingGlass)).toBe(true);
		expect(container.querySelector('.leaflet-magnifying-glass')).not.toBeNull();

		// Adding a layer rebuilds the glass; it stays on the map.
		rerender(renderMap(true, 100));
		expect(map.hasLayer(ref.current.magnifyingGlass)).toBe(true);
		expect(ref.current.magnifyingGlass.options.layers).toHaveLength(2);

		// Changing options also rebuilds; glass stays on, with new radius.
		rerender(renderMap(true, 150));
		expect(map.hasLayer(ref.current.magnifyingGlass)).toBe(true);
		expect(ref.current.magnifyingGlass.options.radius).toBe(150);

		act(() => { fireEvent.click(container.querySelector('.leaflet-control-magnifying-glass')); });
		expect(map.hasLayer(ref.current.magnifyingGlass)).toBe(false);
	});

	it('recreates the control when options change and removes it on unmount', () => {
		const controlFactory = vi.spyOn(L.control, 'magnifyingglass');
		const renderMap = (position, radius) => (
			<MapContainer {...mapOptions}>
				<TileLayer url={tileUrl} />
				<MagnifyingGlassControl position={position} radius={radius} />
			</MapContainer>
		);
		const { container, rerender, unmount } = render(renderMap('topleft', 100));
		// Mount may build more than once (initial build, then a rebuild when
		// the sibling tile layer's layeradd arrives); count relatively.
		const callsAfterMount = controlFactory.mock.calls.length;
		const firstControl = controlFactory.mock.results.at(-1).value;
		const firstRemove = vi.spyOn(firstControl, 'remove');

		// Same props: no recreation.
		rerender(renderMap('topleft', 100));
		expect(controlFactory).toHaveBeenCalledTimes(callsAfterMount);

		rerender(renderMap('bottomright', 120));

		expect(controlFactory).toHaveBeenCalledTimes(callsAfterMount + 1);
		expect(firstRemove).toHaveBeenCalledTimes(1);
		expect(container.querySelector('.leaflet-control-magnifying-glass').parentElement.parentElement)
			.toHaveClass('leaflet-bottom', 'leaflet-right');

		const secondControl = controlFactory.mock.results.at(-1).value;
		const secondRemove = vi.spyOn(secondControl, 'remove');
		unmount();

		expect(secondRemove).toHaveBeenCalledTimes(1);
		expect(container.querySelector('.leaflet-control-magnifying-glass')).toBeNull();
	});

	it('passes through fixedPosition, latLng and fixedZoom', () => {
		const magnifyingGlassFactory = vi.spyOn(L, 'magnifyingGlass');
		render(
			<MapContainer {...mapOptions}>
				<TileLayer url={tileUrl} />
				<MagnifyingGlassControl fixedPosition latLng={[1, 2]} fixedZoom={10} zoomOffset={2} />
			</MapContainer>
		);

		expect(magnifyingGlassFactory).toHaveBeenLastCalledWith(
			expect.objectContaining({ fixedPosition: true, latLng: [1, 2], fixedZoom: 10, zoomOffset: 2 })
		);
	});

	it('skips layers it cannot clone instead of throwing', () => {
		const magnifyingGlassControlRef = createRef();
		let map;
		render(
			<MapContainer {...mapOptions}>
				<TileLayer url={tileUrl} />
				<MagnifyingGlassControl ref={magnifyingGlassControlRef} />
				<MapCapture onMap={(instance) => { map = instance; }} />
			</MapContainer>
		);
		const layersBefore = magnifyingGlassControlRef.current.magnifyingGlass.options.layers.length;
		const UnknownLayer = L.Layer.extend({
			onAdd() { return this; },
			onRemove() { return this; },
		});

		expect(() => {
			act(() => { new UnknownLayer().addTo(map); });
		}).not.toThrow();
		expect(magnifyingGlassControlRef.current.magnifyingGlass.options.layers).toHaveLength(layersBefore);
	});

	it('mirrors ImageOverlay prop changes into its glass clone (issue #1)', () => {
		const magnifyingGlassControlRef = createRef();
		const overlayRef = createRef();
		const renderMap = ({ bounds, url, opacity, zIndex }) => (
			<MapContainer {...mapOptions}>
				<ImageOverlay ref={overlayRef} url={url} bounds={bounds} opacity={opacity} zIndex={zIndex} />
				<MagnifyingGlassControl ref={magnifyingGlassControlRef} />
			</MapContainer>
		);
		const { rerender } = render(renderMap({
			bounds: [[0, 0], [1, 1]], url: 'https://example.org/a.png', opacity: 1, zIndex: 1,
		}));

		expect(overlayRef.current).toBeInstanceOf(L.ImageOverlay);
		expect(boundsToArray(getClonedImageOverlay(magnifyingGlassControlRef).getBounds()))
			.toEqual([[0, 0], [1, 1]]);

		const glassBefore = magnifyingGlassControlRef.current.magnifyingGlass;
		rerender(renderMap({
			bounds: [[0, 0], [2, 3]], url: 'https://example.org/b.png', opacity: 0.5, zIndex: 5,
		}));

		const clone = getClonedImageOverlay(magnifyingGlassControlRef);
		expect(boundsToArray(clone.getBounds())).toEqual([[0, 0], [2, 3]]);
		expect(clone._url).toBe('https://example.org/b.png');
		expect(clone.options.opacity).toBe(0.5);
		expect(clone.options.zIndex).toBe(5);
		// Mirrored in place: changing props does not rebuild the glass.
		expect(magnifyingGlassControlRef.current.magnifyingGlass).toBe(glassBefore);
	});

	it('mirrors imperative ImageOverlay changes while the glass is active, without rebuilding it', () => {
		const magnifyingGlassControlRef = createRef();
		const overlayRef = createRef();
		const { container } = render(
			<MapContainer {...mapOptions}>
				<ImageOverlay ref={overlayRef} url="https://example.org/a.png" bounds={[[0, 0], [1, 1]]} />
				<MagnifyingGlassControl ref={magnifyingGlassControlRef} />
			</MapContainer>
		);

		act(() => { fireEvent.click(container.querySelector('.leaflet-control-magnifying-glass')); });
		expect(container.querySelector('.leaflet-magnifying-glass')).not.toBeNull();

		const source = overlayRef.current;
		const glassBefore = magnifyingGlassControlRef.current.magnifyingGlass;
		let result;
		act(() => { result = source.setBounds([[0, 0], [3, 4]]); });
		// The source layer's own behaviour (including chaining) is preserved.
		expect(result).toBe(source);

		act(() => {
			source.setUrl('https://example.org/c.png');
			source.setOpacity(0.25);
			source.setZIndex(9);
		});

		const clone = getClonedImageOverlay(magnifyingGlassControlRef);
		expect(boundsToArray(clone.getBounds())).toEqual([[0, 0], [3, 4]]);
		expect(clone._url).toBe('https://example.org/c.png');
		expect(clone.options.opacity).toBe(0.25);
		expect(clone.options.zIndex).toBe(9);
		expect(magnifyingGlassControlRef.current.magnifyingGlass).toBe(glassBefore);
	});

	it('stops mirroring and restores the source methods when the ImageOverlay is removed', () => {
		const magnifyingGlassControlRef = createRef();
		const overlayRef = createRef();
		const renderMap = (show) => (
			<MapContainer {...mapOptions}>
				{show && <ImageOverlay ref={overlayRef} url="https://example.org/a.png" bounds={[[0, 0], [1, 1]]} />}
				<MagnifyingGlassControl ref={magnifyingGlassControlRef} />
			</MapContainer>
		);
		const { rerender } = render(renderMap(true));
		const source = overlayRef.current;
		expect(source.setBounds).not.toBe(L.ImageOverlay.prototype.setBounds);

		rerender(renderMap(false));

		expect(getClonedImageOverlay(magnifyingGlassControlRef)).toBeUndefined();
		expect(source.setBounds).toBe(L.ImageOverlay.prototype.setBounds);
		expect(source.setUrl).toBe(L.ImageOverlay.prototype.setUrl);
		expect(source.setOpacity).toBe(L.ImageOverlay.prototype.setOpacity);
		expect(source.setZIndex).toBe(L.ImageOverlay.prototype.setZIndex);
		expect(() => { act(() => { source.setBounds([[5, 5], [6, 6]]); }); }).not.toThrow();
		expect(getClonedImageOverlay(magnifyingGlassControlRef)).toBeUndefined();
	});

	it('keeps mirroring after an options-change recreation and restores methods on unmount', () => {
		const magnifyingGlassControlRef = createRef();
		const overlayRef = createRef();
		const renderMap = (radius) => (
			<MapContainer {...mapOptions}>
				<ImageOverlay ref={overlayRef} url="https://example.org/a.png" bounds={[[0, 0], [1, 1]]} />
				<MagnifyingGlassControl ref={magnifyingGlassControlRef} radius={radius} />
			</MapContainer>
		);
		const { rerender, unmount } = render(renderMap(100));
		const source = overlayRef.current;

		// Recreation (cleanup + re-seed) must not leave a stale or double wrapper.
		rerender(renderMap(150));
		expect(source.setBounds).not.toBe(L.ImageOverlay.prototype.setBounds);

		act(() => { source.setBounds([[0, 0], [7, 8]]); });
		expect(boundsToArray(getClonedImageOverlay(magnifyingGlassControlRef).getBounds()))
			.toEqual([[0, 0], [7, 8]]);

		unmount();
		expect(source.setBounds).toBe(L.ImageOverlay.prototype.setBounds);
		expect(source.setUrl).toBe(L.ImageOverlay.prototype.setUrl);
		expect(source.setOpacity).toBe(L.ImageOverlay.prototype.setOpacity);
		expect(source.setZIndex).toBe(L.ImageOverlay.prototype.setZIndex);
	});
});
