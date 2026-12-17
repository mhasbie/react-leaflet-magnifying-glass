import { describe, expect, it } from 'vitest';
import L from 'leaflet';
import cloneLayer from 'leaflet-clonelayer';

describe('leaflet-clonelayer (consumed dependency)', () => {
	it('clones a TileLayer with its url and options', () => {
		const layer = L.tileLayer('https://example.org/{z}/{x}/{y}.png', { maxZoom: 18 });
		const clone = cloneLayer(layer);

		expect(clone).toBeInstanceOf(L.TileLayer);
		expect(clone).not.toBe(layer);
		expect(clone._url).toBe(layer._url);
		expect(clone.options.maxZoom).toBe(18);
	});

	it('clones a WMS tile layer', () => {
		const layer = L.tileLayer.wms('https://example.org/wms', { layers: 'base' });
		const clone = cloneLayer(layer);

		expect(clone).toBeInstanceOf(L.TileLayer.WMS);
		expect(clone).not.toBe(layer);
	});

	it('clones markers, circles, polygons and GeoJSON layers', () => {
		expect(cloneLayer(L.marker([1, 2]))).toBeInstanceOf(L.Marker);
		expect(cloneLayer(L.circle([1, 2], { radius: 50 }))).toBeInstanceOf(L.Circle);
		expect(cloneLayer(L.polygon([[[0, 0], [1, 0], [1, 1]]]))).toBeInstanceOf(L.Polygon);

		const geojson = L.geoJson({
			type: 'Feature',
			properties: {},
			geometry: { type: 'Point', coordinates: [2, 1] },
		});
		expect(cloneLayer(geojson)).toBeInstanceOf(L.GeoJSON);
	});

	it('clones layer groups and feature groups with their inner layers', () => {
		const group = L.layerGroup([L.marker([0, 0])]);
		const groupClone = cloneLayer(group);
		expect(groupClone).toBeInstanceOf(L.LayerGroup);
		expect(groupClone.getLayers()).toHaveLength(1);

		const featureGroup = L.featureGroup([L.marker([0, 0])]);
		const featureGroupClone = cloneLayer(featureGroup);
		expect(featureGroupClone).toBeInstanceOf(L.FeatureGroup);
		expect(featureGroupClone.getLayers()).toHaveLength(1);
	});

	it('throws for unknown layer types', () => {
		const UnknownLayer = L.Layer.extend({});
		expect(() => cloneLayer(new UnknownLayer())).toThrow();
	});
});
