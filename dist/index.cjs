/*! react-leaflet-magnifying-glass v3.0.0 | MIT */
'use strict';

var react = require('react');
var reactLeaflet = require('react-leaflet');
var L = require('leaflet');
var cloneLayer = require('leaflet-clonelayer');

L.MagnifyingGlass = L.Layer.extend({
  options: {
    radius: 100,
    zoomOffset: 3,
    layers: [],
    fixedPosition: false,
    latLng: [0, 0],
    fixedZoom: -1
  },
  initialize: function(options) {
    L.Util.setOptions(this, options);
    this._fixedZoom = this.options.fixedZoom != -1;
    this._mainMap = null;
    this._glassMap = null;
  },
  getMap: function() {
    return this._glassMap;
  },
  _createMiniMap: function(elt) {
    return new L.Map(elt, {
      layers: this.options.layers,
      zoom: this._getZoom(),
      maxZoom: this._mainMap.getMaxZoom(),
      minZoom: this._mainMap.getMinZoom(),
      crs: this._mainMap.options.crs,
      fadeAnimation: false,
      // disable every controls and interaction means
      attributionControl: false,
      zoomControl: false,
      boxZoom: false,
      touchZoom: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      dragging: false,
      keyboard: false
    });
  },
  _getZoom: function() {
    return this._fixedZoom ? this.options.fixedZoom : this._mainMap.getZoom() + this.options.zoomOffset;
  },
  _updateZoom: function() {
    this._glassMap.setZoom(this._getZoom());
  },
  setRadius: function(radius) {
    this.options.radius = radius;
    if (this._wrapperElt) {
      this._wrapperElt.style.width = this.options.radius * 2 + "px";
      this._wrapperElt.style.height = this.options.radius * 2 + "px";
    }
  },
  setLatLng: function(latLng) {
    this.options.latLng = latLng;
    this._update(latLng);
  },
  _updateFromMouse: function(evt) {
    this._update(evt.latlng, evt.layerPoint);
  },
  _updateFixed: function() {
    this._update(this.options.latLng);
  },
  _update: function(latLng, layerPoint) {
    this._glassMap.setView(latLng, this._getZoom(), {
      pan: { animate: false }
    });
    layerPoint = layerPoint || this._mainMap.latLngToLayerPoint(latLng);
    this._wrapperElt.style.left = layerPoint.x - this.options.radius + "px";
    this._wrapperElt.style.top = layerPoint.y - this.options.radius + "px";
  },
  /**
  As defined by ILayer
  */
  onAdd: function(map) {
    this._mainMap = map;
    this._wrapperElt = L.DomUtil.create("div", "leaflet-magnifying-glass");
    var glassMapElt = L.DomUtil.create("div", "", this._wrapperElt);
    if (L.Browser.webkit)
      L.DomUtil.addClass(glassMapElt, "leaflet-magnifying-glass-webkit");
    this._glassMap = this._createMiniMap(glassMapElt);
    L.DomEvent.addListener(this._wrapperElt, "click", this._fireClick, this);
    var opts = this.options;
    this.setRadius(opts.radius);
    this.setLatLng(opts.latLng);
    this._glassMap.whenReady(function() {
      if (opts.fixedPosition) {
        this._mainMap.on("zoomend", this._updateFixed, this);
        L.DomUtil.addClass(this._wrapperElt, "leaflet-zoom-hide");
      } else {
        this._mainMap.on("mousemove", this._updateFromMouse, this);
        if (!this._fixedZoom) {
          this._mainMap.on("zoomend", this._updateZoom, this);
        }
      }
    }, this);
    map.getPanes().popupPane.appendChild(this._wrapperElt);
    this._glassMap.invalidateSize();
    return this;
  },
  _fireClick: function(domMouseEvt) {
    this.fire("click", domMouseEvt);
    L.DomEvent.stopPropagation(domMouseEvt);
  },
  /**
  As defined by ILayer
  */
  onRemove: function(map) {
    map.off("viewreset", this._updateFixed, this);
    map.off("mousemove", this._updateFromMouse, this);
    map.off("zoomend", this._updateZoom, this);
    for (var i = 0, l = this.options.layers.length; i < l; i++) {
      this._glassMap.removeLayer(this.options.layers[i]);
    }
    this._glassMap.remove();
    L.DomEvent.removeListener(this._wrapperElt, "click", this._fireClick);
    map.getPanes().popupPane.removeChild(this._wrapperElt);
    this._mainMap = null;
    return this;
  }
});
L.magnifyingGlass = function(options) {
  return new L.MagnifyingGlass(options);
};

L.Control.MagnifyingGlass = L.Control.extend({
  _magnifyingGlass: false,
  options: {
    position: "topleft",
    title: "Toggle Magnifying Glass",
    forceSeparateButton: false
  },
  initialize: function(magnifyingGlass, options) {
    this._magnifyingGlass = magnifyingGlass;
    L.setOptions(this, options);
  },
  onAdd: function(map) {
    var className = "leaflet-control-magnifying-glass", container;
    if (map.zoomControl && !this.options.forceSeparateButton) {
      container = map.zoomControl._container;
    } else {
      container = L.DomUtil.create("div", "leaflet-bar");
    }
    this._createButton(this.options.title, className, container, this._clicked, map, this._magnifyingGlass);
    return container;
  },
  _createButton: function(title, className, container, method, map, magnifyingGlass) {
    var link = L.DomUtil.create("a", className, container);
    link.href = "#";
    link.title = title;
    L.DomEvent.addListener(link, "click", L.DomEvent.stopPropagation).addListener(link, "click", L.DomEvent.preventDefault).addListener(link, "click", function() {
      method(map, magnifyingGlass);
    }, map);
    return link;
  },
  _clicked: function(map, magnifyingGlass) {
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
L.control.magnifyingglass = function(magnifyingGlass, options) {
  return new L.Control.MagnifyingGlass(magnifyingGlass, options);
};

const css$1 = ".leaflet-magnifying-glass {\r\n  border-radius: 50%;\r\n  border: 1px solid gray;\r\n  box-shadow: 0 0 5px gray;\r\n  position: absolute;\r\n  overflow: hidden;\r\n  -moz-box-sizing: border-box;\r\n  box-sizing: border-box;\r\n}\r\n\r\n.leaflet-magnifying-glass > .leaflet-container {\r\n  height: \t100%;\r\n  width: \t100%;\r\n}\r\n\r\n/* Webkit-only workaround for the border-radius clipping bug,\r\napplied to the map container */\r\n.leaflet-magnifying-glass-webkit {\r\n  border-radius: 50%;\r\n  -webkit-mask-image: url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAA5JREFUeNpiYGBgAAgwAAAEAAGbA+oJAAAAAElFTkSuQmCC);\r\n}";
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.setAttribute('data-react-leaflet-magnifying-glass', '');
  style.textContent = css$1;
  document.head.appendChild(style);
}

const css = "/* http://commons.wikimedia.org/wiki/File:Magnifying_glass_icon.svg */\r\n.leaflet-control-magnifying-glass {\r\n\tbackground-image: url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAQAAAC1+jfqAAAAzUlEQVQoFQXBsUpCUQAA0INbvMlVcFC3UFJCEFpczOWB5hKCa+APJPgRLbk6h1+gUIuj0NgX2NKiGVE+64W3c4CCqVfBm5kKAABNHxY6zrU9SPQBgLydWwD07NUBYGIOALjzBABrXQBARSoCIFUFAESCAkDGuxwAIOdoC5Dx6BoA0PfsE4CyxBUAGr50AICBg3tlWSUj337FAAAXllLBn5WeocSNGgDAiaIIMBZs1QAAALj0I9g4AwAAoGUv2KkDAAAQOwheAAAAILZ2+g9v1zZYRtFGvAAAAABJRU5ErkJggg==);\r\n}\r\n";
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.setAttribute('data-react-leaflet-magnifying-glass', '');
  style.textContent = css;
  document.head.appendChild(style);
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? react.useLayoutEffect : react.useEffect;
function isClonableLayer(layer) {
  var _a;
  if (!layer || !layer._leaflet_id || ((_a = layer.options) == null ? void 0 : _a.isMagnifyingGlassLayer)) {
    return false;
  }
  if ("_layers" in layer) {
    return false;
  }
  const options = layer.options || {};
  return !Object.values(options).some((option) => option instanceof L.Layer);
}
function mirrorImageOverlayChanges(layer, clone) {
  if (!(layer instanceof L.ImageOverlay) || !(clone instanceof L.ImageOverlay)) {
    return null;
  }
  const patched = [];
  const patch = (name, sync) => {
    const original = layer[name];
    if (typeof original !== "function") return;
    const wrapper = function(...args) {
      const result = original.apply(this, args);
      try {
        sync(...args);
      } catch (e) {
      }
      return result;
    };
    try {
      layer[name] = wrapper;
      patched.push([name, wrapper]);
    } catch (e) {
    }
  };
  patch("setBounds", () => {
    const bounds = layer.getBounds();
    clone.setBounds(L.latLngBounds(bounds.getSouthWest(), bounds.getNorthEast()));
  });
  patch("setUrl", (url) => clone.setUrl(url));
  patch("setOpacity", (opacity) => clone.setOpacity(opacity));
  patch("setZIndex", (zIndex) => clone.setZIndex(zIndex));
  if (!patched.length) return null;
  return () => {
    for (const [name, wrapper] of patched) {
      if (layer[name] === wrapper) {
        try {
          delete layer[name];
        } catch (e) {
        }
      }
    }
  };
}
const MagnifyingGlassControl = react.forwardRef(function MagnifyingGlassControl2(props, ref) {
  const map = reactLeaflet.useMap();
  const controlRef = react.useRef(null);
  const magnifyingGlassRef = react.useRef(null);
  const wasActiveRef = react.useRef(false);
  react.useImperativeHandle(ref, () => ({
    get leafletElement() {
      return controlRef.current;
    },
    get magnifyingGlass() {
      return magnifyingGlassRef.current;
    }
  }), []);
  const {
    position = "topleft",
    title = "Toggle Magnifying Glass",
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
    const clonedLayers = /* @__PURE__ */ new Map();
    const rebuild = () => {
      var _a;
      if (!map._controlCorners) return;
      const wasActive = magnifyingGlassRef.current ? map.hasLayer(magnifyingGlassRef.current) : wasActiveRef.current;
      if (magnifyingGlassRef.current && map.hasLayer(magnifyingGlassRef.current)) {
        map.removeLayer(magnifyingGlassRef.current);
      }
      (_a = controlRef.current) == null ? void 0 : _a.remove();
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
      var _a, _b;
      if (!isClonableLayer(layer)) return;
      let clone;
      try {
        clone = cloneLayer(layer);
      } catch (e) {
        return;
      }
      (_b = (_a = clonedLayers.get(layer._leaflet_id)) == null ? void 0 : _a.unpatch) == null ? void 0 : _b.call(_a);
      clonedLayers.set(layer._leaflet_id, {
        clone,
        unpatch: mirrorImageOverlayChanges(layer, clone)
      });
      if (shouldRebuild) {
        rebuild();
      }
    };
    const removeLayer = (layer) => {
      var _a;
      const entry = clonedLayers.get(layer == null ? void 0 : layer._leaflet_id);
      if (!entry) return;
      (_a = entry.unpatch) == null ? void 0 : _a.call(entry);
      clonedLayers.delete(layer._leaflet_id);
      rebuild();
    };
    const onLayerAdd = (event) => addLayer(event.layer);
    const onLayerRemove = (event) => removeLayer(event.layer);
    map.eachLayer((layer) => addLayer(layer, false));
    map.on("layeradd", onLayerAdd);
    map.on("layerremove", onLayerRemove);
    rebuild();
    return () => {
      var _a, _b;
      map.off("layeradd", onLayerAdd);
      map.off("layerremove", onLayerRemove);
      for (const entry of clonedLayers.values()) {
        (_a = entry.unpatch) == null ? void 0 : _a.call(entry);
      }
      clonedLayers.clear();
      if (map._controlCorners) {
        wasActiveRef.current = magnifyingGlassRef.current ? map.hasLayer(magnifyingGlassRef.current) : wasActiveRef.current;
        if (magnifyingGlassRef.current && map.hasLayer(magnifyingGlassRef.current)) {
          map.removeLayer(magnifyingGlassRef.current);
        }
      }
      (_b = controlRef.current) == null ? void 0 : _b.remove();
      controlRef.current = null;
      magnifyingGlassRef.current = null;
    };
  }, [map, optionKey]);
  return null;
});

module.exports = MagnifyingGlassControl;
//# sourceMappingURL=index.cjs.map
