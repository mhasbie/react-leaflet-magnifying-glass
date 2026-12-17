import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import cloneLayer from 'leaflet-clonelayer';
import './vendor/leaflet.magnifyingglass';
import './vendor/L.MagnifyingGlass.Control';
import './leaflet.magnifyingglass.css';
import './Control.MagnifyingGlass.css';

// Layout effect so cleanup detaches layer listeners before react-leaflet's
// passive-effect layer teardown (and MapContainer's map.remove() on unmount)
// can fire layerremove events into a half-removed map. Falls back to a
// passive effect where there is no window (SSR).
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// Layers whose options contain another Leaflet layer (e.g. a layer toggling
// control) cannot be cloned faithfully, and group layers (which have
// `_layers`) reach the map as their individual child layers, so only plain
// leaf layers are cloned — same predicate the legacy class component used.
function isClonableLayer(layer) {
	if (!layer || !layer._leaflet_id || layer.options?.isMagnifyingGlassLayer) {
		return false;
	}
	if ('_layers' in layer) {
		return false;
	}
	const options = layer.options || {};
	return !Object.values(options).some((option) => option instanceof L.Layer);
}

const MagnifyingGlassControl = forwardRef(function MagnifyingGlassControl(props, ref) {
	const map = useMap();
	const controlRef = useRef(null);
	const magnifyingGlassRef = useRef(null);
	// Whether the glass layer is toggled on. Captured in cleanup before the
	// refs are nulled so recreation (option changes) can restore it.
	const wasActiveRef = useRef(false);

	useImperativeHandle(ref, () => ({
		get leafletElement() {
			return controlRef.current;
		},
		get magnifyingGlass() {
			return magnifyingGlassRef.current;
		}
	}), []);

	const {
		position = 'topleft',
		title = 'Toggle Magnifying Glass',
		// Accepted for backwards compatibility with the legacy wrapper, but
		// always forced to `true` below: with the button grouped into the
		// zoom control, removing/recreating the control during updates
		// would remove the entire grouped button.
		forceSeparateButton,
		radius = 100,
		zoomOffset = 3,
		fixedZoom = -1,
		fixedPosition = false,
		latLng = [0, 0],
		...rest
	} = props;
	delete rest.leaflet;

	const optionKey = JSON.stringify({
		position,
		title,
		radius,
		zoomOffset,
		fixedZoom,
		fixedPosition,
		latLng
	});

	useIsomorphicLayoutEffect(() => {
		const clonedLayers = new Map();

		const rebuild = () => {
			// Map already removed (unmount teardown): nothing to rebuild on.
			if (!map._controlCorners) return;

			const wasActive = magnifyingGlassRef.current
				? map.hasLayer(magnifyingGlassRef.current)
				: wasActiveRef.current;

			if (magnifyingGlassRef.current && map.hasLayer(magnifyingGlassRef.current)) {
				map.removeLayer(magnifyingGlassRef.current);
			}
			controlRef.current?.remove();

			const magnifyingGlass = L.magnifyingGlass({
				radius,
				zoomOffset,
				fixedZoom,
				fixedPosition,
				latLng,
				isMagnifyingGlassLayer: true,
				layers: [...clonedLayers.values()]
			});
			const control = L.control.magnifyingglass(magnifyingGlass, {
				position,
				title,
				forceSeparateButton: true
			});
			magnifyingGlassRef.current = magnifyingGlass;
			controlRef.current = control;
			wasActiveRef.current = wasActive;
			control.addTo(map);
			if (wasActive) {
				magnifyingGlass.addTo(map);
			}
		};

		const addLayer = (layer, shouldRebuild = true) => {
			if (!isClonableLayer(layer)) return;
			try {
				clonedLayers.set(layer._leaflet_id, cloneLayer(layer));
			} catch {
				// Unknown/unsupported layer type (e.g. markercluster): skip it
				// instead of breaking the host map's layeradd dispatch.
				return;
			}
			if (shouldRebuild) {
				rebuild();
			}
		};

		const removeLayer = (layer) => {
			if (clonedLayers.delete(layer?._leaflet_id)) {
				rebuild();
			}
		};

		const onLayerAdd = (event) => addLayer(event.layer);
		const onLayerRemove = (event) => removeLayer(event.layer);

		// Seed layers already on the map (e.g. a <TileLayer> rendered before
		// this component), then track layers added/removed afterwards.
		map.eachLayer((layer) => addLayer(layer, false));

		map.on('layeradd', onLayerAdd);
		map.on('layerremove', onLayerRemove);

		rebuild();

		return () => {
			map.off('layeradd', onLayerAdd);
			map.off('layerremove', onLayerRemove);
			if (map._controlCorners) {
				wasActiveRef.current = magnifyingGlassRef.current
					? map.hasLayer(magnifyingGlassRef.current)
					: wasActiveRef.current;
				if (magnifyingGlassRef.current && map.hasLayer(magnifyingGlassRef.current)) {
					map.removeLayer(magnifyingGlassRef.current);
				}
			}
			controlRef.current?.remove();
			controlRef.current = null;
			magnifyingGlassRef.current = null;
		};
		// Recreate the control and glass layer only when the
		// Leaflet magnifying glass options change.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [map, optionKey]);

	return null;
});

export default MagnifyingGlassControl;
