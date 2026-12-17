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

// Leaflet's ImageOverlay mutators (setBounds/setUrl/setOpacity/setZIndex)
// fire no event, so an in-place change to a source overlay (e.g. react-leaflet
// applying new props, or a direct setBounds() call) would never reach the
// snapshot clone in the glass (issue #1). Wrap them on the source instance to
// mirror each change onto its clone. The wrappers preserve `this`, arguments
// and the return value, and are removed again — deleting the own properties
// restores the prototype methods — when the layer is dropped. Returns the
// uninstaller, or null when there is nothing to mirror (non-image layers, a
// clone of a different type, or a source that cannot be patched).
function mirrorImageOverlayChanges(layer, clone) {
	if (!(layer instanceof L.ImageOverlay) || !(clone instanceof L.ImageOverlay)) {
		return null;
	}
	const patched = [];
	const patch = (name, sync) => {
		const original = layer[name];
		if (typeof original !== 'function') return;
		const wrapper = function (...args) {
			const result = original.apply(this, args);
			try {
				sync(...args);
			} catch {
				// Mirroring must not break the source layer's own call.
			}
			return result;
		};
		try {
			layer[name] = wrapper;
			patched.push([name, wrapper]);
		} catch {
			// Frozen/sealed layer object: skip mirroring for this method.
		}
	};
	patch('setBounds', () => {
		const bounds = layer.getBounds();
		// Copy into a fresh bounds object: sharing the source's LatLngBounds
		// would alias any later in-place mutation of it.
		clone.setBounds(L.latLngBounds(bounds.getSouthWest(), bounds.getNorthEast()));
	});
	patch('setUrl', (url) => clone.setUrl(url));
	patch('setOpacity', (opacity) => clone.setOpacity(opacity));
	patch('setZIndex', (zIndex) => clone.setZIndex(zIndex));
	if (!patched.length) return null;
	return () => {
		for (const [name, wrapper] of patched) {
			// Only remove our own wrapper; leave anything installed since.
			if (layer[name] === wrapper) {
				try { delete layer[name]; } catch { /* ignore */ }
			}
		}
	};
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
				layers: [...clonedLayers.values()].map((entry) => entry.clone)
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
			let clone;
			try {
				clone = cloneLayer(layer);
			} catch {
				// Unknown/unsupported layer type (e.g. markercluster): skip it
				// instead of breaking the host map's layeradd dispatch.
				return;
			}
			// Re-adding a layer replaces its clone; unpatch the old entry first
			// so the new mirroring wraps prototype methods, not old wrappers.
			clonedLayers.get(layer._leaflet_id)?.unpatch?.();
			clonedLayers.set(layer._leaflet_id, {
				clone,
				unpatch: mirrorImageOverlayChanges(layer, clone),
			});
			if (shouldRebuild) {
				rebuild();
			}
		};

		const removeLayer = (layer) => {
			const entry = clonedLayers.get(layer?._leaflet_id);
			if (!entry) return;
			entry.unpatch?.();
			clonedLayers.delete(layer._leaflet_id);
			rebuild();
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
			// Restore the source layers' original methods (options-change
			// recreation re-clones and re-patches from the prototype).
			for (const entry of clonedLayers.values()) {
				entry.unpatch?.();
			}
			clonedLayers.clear();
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
