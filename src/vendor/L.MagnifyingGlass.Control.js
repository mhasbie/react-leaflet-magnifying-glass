/*
 * Unmodified snapshot of the Leaflet.MagnifyingGlass toggle control
 * (https://github.com/bbecquet/Leaflet.MagnifyingGlass, examples/example_button.js),
 * Copyright (c) 2013 Benjamin Becquet, MIT licensed (see the LICENSE file).
 * Upstream ships the control only as example code, so it is kept in-repo instead of being depended on.
 * Local modifications relative to upstream: ESM import of leaflet instead of the global L,
 * the surrounding example/demo code (window.onload init) is omitted, and initialize() uses
 * L.setOptions — upstream's hasOwnProperty loop never copies anything because the Leaflet
 * class constructor already derived this.options from the prototype options via setOptions,
 * so position/title/forceSeparateButton were silently ignored.
 */
import L from 'leaflet';

L.Control.MagnifyingGlass = L.Control.extend({

	_magnifyingGlass: false,

	options: {
		position: 'topleft',
		title: 'Toggle Magnifying Glass',
		forceSeparateButton: false
	},

	initialize: function (magnifyingGlass, options) {
		this._magnifyingGlass = magnifyingGlass;
		// Override default options (L.setOptions also handles the derived
		// this.options object created by the Leaflet class constructor)
		L.setOptions(this, options);
	},

	onAdd: function (map) {
		var className = 'leaflet-control-magnifying-glass', container;

		if (map.zoomControl && !this.options.forceSeparateButton) {
		container = map.zoomControl._container;
		} else {
		container = L.DomUtil.create('div', 'leaflet-bar');
		}

		this._createButton(this.options.title, className, container, this._clicked, map, this._magnifyingGlass);
		return container;
	},

	_createButton: function (title, className, container, method, map, magnifyingGlass) {
		var link = L.DomUtil.create('a', className, container);
		link.href = '#';
		link.title = title;

		L.DomEvent
		.addListener(link, 'click', L.DomEvent.stopPropagation)
		.addListener(link, 'click', L.DomEvent.preventDefault)
		.addListener(link, 'click', function() {method(map, magnifyingGlass);}, map);

		return link;
	},

	_clicked: function (map, magnifyingGlass) {
		if (!magnifyingGlass) {
		return;
		}

		if (map.hasLayer(magnifyingGlass)) {
		map.removeLayer(magnifyingGlass);
		} else {
		magnifyingGlass.addTo(map);
		}
	}
});

L.control.magnifyingglass = function (magnifyingGlass, options) {
	return new L.Control.MagnifyingGlass(magnifyingGlass, options);
};