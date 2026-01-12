// ===============================
// Global variables
// ===============================
let map = null;
const shapes = [];
let updateTimeout = null;
let initialLoadCompleted = false;

// ===============================
// Drawing state
// ===============================
let drawingPath = null;
let drawingPolyline = null;
let drawingPreviewPolyline = null;
let drawingPreviewMarker = null;
let drawingPreviewMarkerElement = null;
let firstPointMarker = null;
let firstPointMarkerElement = null;
let firstPointLatLng = null;
let vertexMarkers = [];
let drawingTooltip = null;
let miniToolbarElement = null;
let keydownListener = null;
let mouseMoveListener = null;
let isDrawing = false;
// Toggle for enabling polygon drag-and-drop at runtime
let shapesDraggable = false; 

// ===============================
// Polygon ID generator
// ===============================
let _polygonIdCounter = 0;

function reservePolygonId(id) {
    if (!id) return;
    // Prefer explicit polygon-N pattern
    const m = /^polygon-(\d+)$/.exec(id);
    if (m) {
        const n = Number(m[1]);
        if (n > _polygonIdCounter) _polygonIdCounter = n;
        return;
    }
    // Fallback: take last number in the id if present
    const m2 = id.match(/(\d+)(?!.*\d)/);
    if (m2) {
        const n = Number(m2[1]);
        if (n > _polygonIdCounter) _polygonIdCounter = n;
    }
}

function generateId() {
    _polygonIdCounter++;
    let id = "polygon-" + _polygonIdCounter;
    // Ensure generated id doesn't collide with existing shapes
    while (shapes.some(s => s.id === id)) {
        _polygonIdCounter++;
        id = "polygon-" + _polygonIdCounter;
    }
    return id;
}

// ===============================
// Validate parameters
// ===============================
function validateParameters() {
    const keys = ["latitude", "longitude", "api", "WigetId", "Zoom"];
    return keys.every(k => $parameters[k] != null);
}

// ===============================
// Google Maps callback
// ===============================
window.initMap = function() {
    if (!validateParameters()) return;

    const mapElement = document.getElementById($parameters.WigetId);
    if (!mapElement) return;

    mapElement.style.position = "relative"; // Ensure container positioning

   // Initialize the map with optional styles to hide POIs
    const mapOptions = {
        center: {
            lat: Number($parameters.latitude),
            lng: Number($parameters.longitude)
        },
        zoom: Number($parameters.Zoom),
        mapTypeId: $parameters.BasicMapType,
        streetViewControl: false,  // Removes the yellow street view icon
        mapTypeControl: false,     // Removes the map type selector
        fullscreenControl: false   // Removes the fullscreen button
    };

    // Optionally hide Points of Interest (businesses, restaurants, stores)
    // Set $parameters.HidePOI = true to disable POI icons and labels
    if ($parameters.HidePOI) {
        mapOptions.styles = [
            { featureType: "poi", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
            { featureType: "poi.business", elementType: "labels.text", stylers: [{ visibility: "off" }] },
            { featureType: "poi", elementType: "labels.text", stylers: [{ visibility: "off" }] }
        ];
    }

    map = new google.maps.Map(mapElement, mapOptions);
    // Initialize shapesDraggable according to $parameters and create toolbar if editing is enabled
    shapesDraggable = !!$parameters.Draggable;
    if ($parameters.Editable) {
        createToolbar();
    }

    // Load initial polygons (if any)
    if ($parameters.StartPolygons) {
        try {
            addPolygons(JSON.parse($parameters.StartPolygons));
        } catch (e) {
            console.error("Invalid StartPolygons JSON", e);
            alert("Error loading initial polygons. Please check the format.");
        }
    }

    // Mark initial load as complete
    initialLoadCompleted = true;
    updatePolygons(); // Force initial sync

    // Notify OutSystems that the map is initialized, providing the live map instance
    if (typeof $actions.MapInitialized === "function") {
        try {
            $actions.MapInitialized(map);
        } catch (err) {
            console.error("Error calling MapInitialized action:", err);
        }
    }
};

// ===============================
// Toolbar creation
// ===============================
function createToolbar() {
    const container = document.getElementById($parameters.WigetId);
    if (!container || document.getElementById("mapToolbar")) return;

    const toolbar = document.createElement("div");
    toolbar.id = "mapToolbar";
    toolbar.style.cssText = `
        position:absolute;
        top:10px;
        left:50%;
        transform:translateX(-50%);
        background:white;
        border-radius:4px;
        box-shadow:0 2px 6px rgba(0,0,0,.3);
        display:flex;
        z-index:5;
    `;

    toolbar.innerHTML = `
        <button id="drawPolygonBtn" title="Draw Polygon">⬠</button>
        <button id="cancelDrawBtn" title="Cancel Drawing">✕</button>
    `;

    ensureGlobalButtonStyle();
    toolbar.querySelectorAll("button").forEach(btn => {
        btn.classList.add('gmsm-btn','gmsm-btn-ghost');
    });

    container.appendChild(toolbar);

    // If Draggable param is enabled, add a toggle button to enable/disable dragging shapes
    if ($parameters.Draggable) {
        const dragBtn = document.createElement('button');
        dragBtn.id = 'toggleDragBtn';
        dragBtn.title = 'Toggle drag shapes';
        dragBtn.setAttribute('aria-label', 'Toggle drag shapes');
        dragBtn.style.marginLeft = '8px';
        // Use unified classes; toggle active look with 'toggle-active'
        dragBtn.className = 'gmsm-btn gmsm-btn-ghost' + (shapesDraggable ? ' toggle-active' : '');
        dragBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M4 7h6V3l6 6-6 6v-4H4zM20 17h-6v4l-6-6 6-6v4h6z" fill="currentColor"/></svg>';
        dragBtn.onclick = () => toggleShapesDraggable();
        // Insert before cancel button for visual grouping
        const cancelBtn = toolbar.querySelector('#cancelDrawBtn');
        if (cancelBtn) toolbar.insertBefore(dragBtn, cancelBtn);
        else toolbar.appendChild(dragBtn);
    }

    initToolbarEvents();
}

// ===============================
// Toolbar events
// ===============================
function initToolbarEvents() {
    const drawBtn = document.getElementById("drawPolygonBtn");
    const cancelBtn = document.getElementById("cancelDrawBtn");
    const dragBtn = document.getElementById("toggleDragBtn");

    if (drawBtn) drawBtn.onclick = () => isDrawing ? stopDrawing() : startDrawing();
    if (cancelBtn) cancelBtn.onclick = cancelDrawing;
    if (dragBtn) dragBtn.onclick = () => toggleShapesDraggable();
}

// ===============================
// Drawing logic
// ===============================
function startDrawing() {
    if (!$parameters.Editable) return;

    isDrawing = true;
    drawingPath = new google.maps.MVCArray();
    vertexMarkers = [];
    // Create UI helpers
    createDrawingTooltip();
    createMiniToolbar();
    // Keyboard shortcuts for drawing session
    keydownListener = (ev) => handleKeyDown(ev);
    document.addEventListener('keydown', keydownListener);


    drawingPolyline = new google.maps.Polyline({
        map,
        path: drawingPath,
        strokeColor: $parameters.StrokeColor,
        strokeWeight: $parameters.StrokeWeight
    });

    map.setOptions({ draggableCursor: "crosshair", disableDoubleClickZoom: true });

    // Create a preview line that follows the cursor (ghost line) with dashed style
    drawingPreviewPolyline = new google.maps.Polyline({
        map,
        path: new google.maps.MVCArray(),
        strokeColor: $parameters.StrokeColor,
        strokeWeight: Math.max(1, ($parameters.StrokeWeight || 2) - 1),
        strokeOpacity: 0.7,
        clickable: false,
        // dashed line pattern
        icons: [{
            icon: {
                path: 'M 0,-1 0,1',
                strokeOpacity: 1,
                scale: 4,
                strokeColor: $parameters.StrokeColor
            },
            offset: '0',
            repeat: '10px'
        }]
    });

    // small circular marker that follows the cursor (uses AdvancedMarkerElement when available)
    const markerEl = document.createElement('div');
    const markerSize = Math.max(8, ($parameters.StrokeWeight || 2) + 2);
    markerEl.style.width = markerSize + 'px';
    markerEl.style.height = markerSize + 'px';
    markerEl.style.borderRadius = '50%';
    markerEl.style.background = $parameters.StrokeColor || '#1a73e8';
    markerEl.style.boxSizing = 'border-box';
    markerEl.style.border = '2px solid #ffffff';
    markerEl.style.pointerEvents = 'none';
    markerEl.style.display = 'none';

    // Prefer AdvancedMarkerElement if available (migration from Marker)
    if (google.maps && google.maps.marker && typeof google.maps.marker.AdvancedMarkerElement === 'function') {
        drawingPreviewMarker = new google.maps.marker.AdvancedMarkerElement({
            map,
            position: null,
            content: markerEl
        });
        drawingPreviewMarkerElement = markerEl;
    } else {
        // Fallback: create a DOM Overlay-based marker to avoid using deprecated google.maps.Marker
        drawingPreviewMarker = createDomOverlayMarker(markerEl, null);
        drawingPreviewMarkerElement = markerEl;
        // note: createDomOverlayMarker sets the element into the map but keeps it hidden until positioned
    }

    mouseMoveListener = map.addListener("mousemove", updateDrawingPreview);

    map.addListener("click", addDrawingPoint);
    map.addListener("dblclick", finishPolygonDrawing);

    activateDrawButton(true);
}

function addDrawingPoint(e) {
    if (!isDrawing || !e || !e.latLng) return;
    drawingPath.push(e.latLng);

    // If this is the first point, add a persistent marker to indicate it
    if (drawingPath.getLength() === 1) {
        firstPointLatLng = e.latLng;
        createFirstPointMarker(firstPointLatLng);
    }

    // Create a visible vertex marker for this point
    createVertexMarker(e.latLng, drawingPath.getLength());

    // Update tooltip and mini-toolbar
    updateMetricsDisplay();
    updateMiniToolbar();
}

function updateDrawingPreview(e) {
    if (!isDrawing || !drawingPreviewPolyline || !drawingPreviewMarker || !e || !e.latLng) return;
    const pts = drawingPath ? drawingPath.getArray() : [];
    if (pts.length === 0) {
        drawingPreviewPolyline.setPath([]);
        // hide preview marker (handle both AdvancedMarkerElement and Marker)
        if (drawingPreviewMarkerElement) {
            drawingPreviewMarkerElement.style.display = 'none';
        } else if (typeof drawingPreviewMarker.setVisible === 'function') {
            drawingPreviewMarker.setVisible(false);
        }
        return;
    }
    const last = pts[pts.length - 1];
    drawingPreviewPolyline.setPath([last, e.latLng]);

    // Move and show the cursor marker
    if (drawingPreviewMarkerElement) {
        if (typeof drawingPreviewMarker.setPosition === 'function') {
            drawingPreviewMarker.setPosition(e.latLng);
            if (typeof drawingPreviewMarker.setVisible === 'function') drawingPreviewMarker.setVisible(true);
        } else {
            drawingPreviewMarker.position = e.latLng;
        }
        drawingPreviewMarkerElement.style.display = '';
    } else if (typeof drawingPreviewMarker.setPosition === 'function') {
        drawingPreviewMarker.setPosition(e.latLng);
        drawingPreviewMarker.setVisible(true);
    }

    // Position and update the drawing tooltip near the cursor
    if (drawingTooltip && typeof drawingTooltip.setPosition === 'function') {
        drawingTooltip.setPosition(e.latLng);
        updateMetricsDisplay();
    }

}

function finishPolygonDrawing(e) {
    if (!isDrawing) return;

    // If the dblclick happens close to the first point, treat as closure and do not duplicate the point
    const THRESHOLD_METERS = Number($parameters.CloseThresholdMeters) || 15; // configurable threshold (meters)
    if (e && e.latLng) {
        if (firstPointLatLng) {
            try {
                const dist = google.maps.geometry.spherical.computeDistanceBetween(e.latLng, firstPointLatLng);
                if (dist > THRESHOLD_METERS) {
                    drawingPath.push(e.latLng);
                }
            } catch (err) {
                // If geometry not available or error, fall back to adding point
                drawingPath.push(e.latLng);
            }
        } else {
            drawingPath.push(e.latLng);
        }
    }

    if (!drawingPath || drawingPath.getLength() < 3) {
        console.warn("finishPolygonDrawing: not enough points to create a polygon", drawingPath && drawingPath.getLength());
        return;
    }

    const polygon = new google.maps.Polygon({
        paths: drawingPath.getArray(),
        ...getPolygonOptions()
    });

    // Explicitly attach polygon to the map (defensive)
    polygon.setMap(map);

    polygon.__id = generateId();
    shapes.push({ id: polygon.__id, shape: polygon });

    if ($parameters.Editable) {
        bindPolygonEvents(polygon);
    }

    const payload = polygonToPayload(polygon);

    if (typeof $actions.CreatePolygon === "function") {
        try {
            $actions.CreatePolygon(JSON.stringify(payload));
        } catch (err) {
            console.error("Error calling CreatePolygon action:", err);
        }
    } else {
        console.warn("CreatePolygon action is not available. Polygon payload:", payload);
    }

    stopDrawing();
    updatePolygonsDebounced();
}

function cancelDrawing() {
    if (!isDrawing) return;
    if (drawingPolyline) drawingPolyline.setMap(null);
    stopDrawing();
}

function stopDrawing() {
    isDrawing = false;
    drawingPath = null;

    if (drawingPolyline) {
        drawingPolyline.setMap(null);
        drawingPolyline = null;
    }

    google.maps.event.clearListeners(map, "click");
    google.maps.event.clearListeners(map, "dblclick");
    if (mouseMoveListener) { mouseMoveListener.remove(); mouseMoveListener = null; }
    if (drawingPreviewPolyline) { drawingPreviewPolyline.setMap(null); drawingPreviewPolyline = null; }
    if (drawingPreviewMarker) {
        try {
            if (typeof drawingPreviewMarker.setMap === 'function') {
                drawingPreviewMarker.setMap(null);
            }
            if (drawingPreviewMarkerElement) {
                drawingPreviewMarkerElement.remove();
                drawingPreviewMarkerElement = null;
            }
        } catch (err) {
            // ignore cleanup errors
            console.warn('Error cleaning preview marker:', err);
        }
        drawingPreviewMarker = null;
    }

    // remove first point marker if present
    removeFirstPointMarker();
    removeAllVertexMarkers();
    removeDrawingTooltip();
    removeMiniToolbar();

    if (keydownListener) { document.removeEventListener('keydown', keydownListener); keydownListener = null; }

    map.setOptions({ draggableCursor: null, disableDoubleClickZoom: false });

    activateDrawButton(false);
}

function activateDrawButton(active) {
    const btn = document.getElementById("drawPolygonBtn");
    if (!btn) return;
    btn.classList.toggle('primary', !!active);
}

// ===============================
// Polygon events
// ===============================
function bindPolygonEvents(polygon) {
    // Show a hover popup with delete button instead of removing on click
    polygon.addListener("mouseover", (e) => {
        if (!$parameters.Editable) return;
        showDeletePopup(polygon, e && e.latLng);
    });

    polygon.addListener("mouseout", () => {
        if (!$parameters.Editable) return;
        hideDeletePopup(polygon);
    });

    // attach dragend listener dynamically based on shapesDraggable state
    try {
        if (shapesDraggable) {
            polygon.__dragListener = polygon.addListener("dragend", () => notifyPolygonUpdated(polygon));
        } else if (polygon.__dragListener) {
            google.maps.event.removeListener(polygon.__dragListener);
            polygon.__dragListener = null;
        }
    } catch (err) { /* ignore */ }

    if ($parameters.Editable) {
        const path = polygon.getPath();
        ["set_at", "insert_at", "remove_at"].forEach(evt =>
            path.addListener(evt, () => notifyPolygonUpdated(polygon))
        );
    }
}

// ===============================
// Delete popup helpers (hover with delete button)
// ===============================
function createDeletePopup(polygon) {
    // If already created, return
    if (polygon.__deletePopup) return polygon.__deletePopup;

    const container = document.createElement('div');
    container.className = 'gm-delete-popup';
    container.style.padding = '6px';
    container.style.background = 'white';
    container.style.border = '1px solid rgba(0,0,0,0.2)';
    container.style.borderRadius = '4px';
    container.style.boxShadow = '0 2px 6px rgba(0,0,0,0.15)';
    container.style.fontSize = '13px';
    container.style.fontFamily = 'Arial, sans-serif';
    container.style.pointerEvents = 'auto';

    const label = document.createElement('div');
    label.className = 'gm-delete-popup-label';
    label.style.marginBottom = '6px';
    label.style.color = '#333';
    label.style.fontWeight = '600';
    label.textContent = 'Polygon';
    container.appendChild(label);

    const btnRemoveVertex = document.createElement('button');
    btnRemoveVertex.textContent = 'Remove vertex';
    btnRemoveVertex.className = 'gmsm-btn warning';
    btnRemoveVertex.style.marginRight = '6px';

    const btnDelete = document.createElement('button');
    btnDelete.textContent = 'Delete polygon';
    btnDelete.className = 'gmsm-btn danger';

    const btnWrap = document.createElement('div');
    btnWrap.appendChild(btnRemoveVertex);
    btnWrap.appendChild(btnDelete);
    container.appendChild(btnWrap);

    // When using AdvancedMarkerElement, we attach DOM directly
    let markerOrInfo = null;
    if (google.maps && google.maps.marker && typeof google.maps.marker.AdvancedMarkerElement === 'function') {
        markerOrInfo = new google.maps.marker.AdvancedMarkerElement({
            map: map,
            position: getPolygonAnchor(polygon),
            content: container
        });
        // Keep a reference to DOM for hover behavior
        polygon.__deletePopupEl = container;
        polygon.__deletePopupMarker = markerOrInfo;
    } else {
        // Fallback using InfoWindow (attach domready listener to wire events)
        markerOrInfo = new google.maps.InfoWindow({
            content: container
        });
        polygon.__deletePopupInfoWindow = markerOrInfo;
    }

    // Wire delete polygon click
    btnDelete.addEventListener('click', (ev) => {
        ev.stopPropagation();
        let proceed = true;
        if ($parameters.ShowRemovePolygonMessagem) {
            proceed = confirm('Remove this polygon?');
        }
        if (proceed) {
            removePolygonById(polygon.__id);
            hideDeletePopup(polygon);
        }
    });

    // Wire remove vertex click (index will be set by showDeletePopup)
    btnRemoveVertex.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const idx = polygon.__deletePopupVertexIndex;
        if (typeof idx === 'number') {
            removeVertexFromPolygon(polygon, idx);
            hideDeletePopup(polygon);
        }
    });

    polygon.__deletePopup = markerOrInfo;
    // store references to controls for later updates
    polygon.__deletePopupLabel = label;
    polygon.__deletePopupRemoveBtn = btnRemoveVertex;
    polygon.__deletePopupDeleteBtn = btnDelete;
    return markerOrInfo;
}

function getPolygonAnchor(polygon) { 
    // Prefer centroid of path for better placement
    const path = polygon.getPath().getArray();
    if (!path || path.length === 0) return null;
    let lat = 0, lng = 0;
    path.forEach(p => { lat += p.lat(); lng += p.lng(); });
    return { lat: lat / path.length, lng: lng / path.length };
}

// ===============================
// DOM Overlay marker helper (fallback for AdvancedMarkerElement)
// ===============================
function createDomOverlayMarker(el, position) {
    if (!google.maps || !google.maps.OverlayView) {
        // Return a no-op object to avoid checks elsewhere
        return {
            setPosition() {},
            setMap() {},
            setVisible() {},
            remove() {}
        };
    }

    function DomOverlay(el, pos) {
        google.maps.OverlayView.call(this);
        this.el = el;
        this.position = pos || null;
        this.visible = false;
    }
    DomOverlay.prototype = Object.create(google.maps.OverlayView.prototype);
    DomOverlay.prototype.constructor = DomOverlay;

    DomOverlay.prototype.onAdd = function() {
        const panes = this.getPanes();
        panes.overlayMouseTarget.appendChild(this.el);
        this.el.style.position = 'absolute';
        this.el.style.display = 'none';
    };

    DomOverlay.prototype.draw = function() {
        if (!this.position) return;
        const proj = this.getProjection();
        if (!proj) return;
        const pt = proj.fromLatLngToDivPixel(this.position);
        const w = this.el.offsetWidth;
        const h = this.el.offsetHeight;
        this.el.style.left = (pt.x - w / 2) + 'px';
        this.el.style.top = (pt.y - h / 2) + 'px';
        this.el.style.display = this.visible ? '' : 'none';
    };

    DomOverlay.prototype.onRemove = function() {
        if (this.el.parentNode) this.el.parentNode.removeChild(this.el);
    };

    DomOverlay.prototype.setPosition = function(pos) {
        this.position = pos;
        if (this.getProjection()) this.draw();
    };

    DomOverlay.prototype.setVisible = function(v) {
        this.visible = !!v;
        this.el.style.display = this.visible ? '' : 'none';
    };

    DomOverlay.prototype.remove = function() { this.setMap(null); };

    const overlay = new DomOverlay(el, position);
    overlay.setMap(map);
    return overlay;
}

// ===============================
// Drawing UX helpers: vertex markers, tooltip, mini-toolbar
// ===============================
function createVertexMarker(latLng, index) {
    const el = document.createElement('div');
    el.className = 'gm-vertex-marker';
    el.style.position = 'absolute';
    el.style.transform = 'translate(-50%, -50%)';
    el.style.pointerEvents = 'auto';

    const dot = document.createElement('div');
    dot.style.width = '10px';
    dot.style.height = '10px';
    dot.style.borderRadius = '50%';
    dot.style.background = $parameters.StrokeColor || '#1a73e8';
    dot.style.border = '2px solid white';
    dot.style.boxSizing = 'border-box';
    dot.style.display = 'inline-block';
    dot.style.verticalAlign = 'middle';

    const label = document.createElement('span');
    label.textContent = index.toString();
    label.style.marginLeft = '6px';
    label.style.fontSize = '12px';
    label.style.color = '#333';

    el.appendChild(dot);
    el.appendChild(label);

    let marker = null;
    if (google.maps && google.maps.marker && typeof google.maps.marker.AdvancedMarkerElement === 'function') {
        marker = new google.maps.marker.AdvancedMarkerElement({ map, position: latLng, content: el });
    } else {
        marker = createDomOverlayMarker(el, latLng);
    }

    vertexMarkers.push({ marker, el });

    // If this is the first vertex during an active drawing session, allow clicking it to close the polygon
    if (index === 1) {
        try {
            el.style.cursor = 'pointer';

            // small tooltip on the numeric label
            label.title = 'Clicke to close polygon';
            label.style.cursor = 'pointer';
            label.setAttribute && label.setAttribute('role', 'button');

            const _firstVertexClick = (ev) => {
                try { if (ev && ev.stopPropagation) ev.stopPropagation(); if (isDrawing && drawingPath && typeof drawingPath.getLength === 'function' && drawingPath.getLength() >= 3) finishPolygonDrawing(); } catch (err) {}
            };

            // wire click on both the whole marker and the label for convenience
            el.addEventListener && el.addEventListener('click', _firstVertexClick);
            label.addEventListener && label.addEventListener('click', _firstVertexClick);
            if (marker && typeof marker.addListener === 'function') marker.addListener('click', _firstVertexClick);
        } catch (err) { /* ignore */ }
    }

    if (marker && typeof marker.setVisible === 'function') marker.setVisible(true);
}

function removeAllVertexMarkers() {
    try {
        vertexMarkers.forEach(v => {
            try {
                if (v.marker && typeof v.marker.setMap === 'function') v.marker.setMap(null);
                if (v.el && v.el.parentNode) v.el.parentNode.removeChild(v.el);
            } catch (err) {/* ignore */}
        });
    } catch (err) { /* ignore */ }
    vertexMarkers = [];
}

function createDrawingTooltip() {
    if (drawingTooltip) return drawingTooltip;
    const el = document.createElement('div');
    el.className = 'gm-drawing-tooltip';
    el.style.padding = '6px 8px';
    el.style.background = 'rgba(0,0,0,0.75)';
    el.style.color = 'white';
    el.style.fontSize = '12px';
    el.style.borderRadius = '4px';
    el.style.pointerEvents = 'none';
    el.innerHTML = '<div id="gm-drawing-instructions">Click to add point • Double-click to finish • Esc to cancel</div><div id="gm-drawing-stats" style="margin-top:4px;font-size:11px;opacity:0.9"></div>';

    drawingTooltip = createDomOverlayMarker(el, null);
    drawingTooltip.el = el; // keep reference
    return drawingTooltip;
}

function removeDrawingTooltip() {
    try {
        if (drawingTooltip) {
            if (typeof drawingTooltip.setMap === 'function') drawingTooltip.setMap(null);
            if (drawingTooltip.el && drawingTooltip.el.parentNode) drawingTooltip.el.parentNode.removeChild(drawingTooltip.el);
        }
    } catch (err) { /* ignore */ }
    drawingTooltip = null;
}

function updateMetricsDisplay() {
    if (!drawingTooltip || !drawingTooltip.el || !drawingPath) return;
    const statsEl = drawingTooltip.el.querySelector('#gm-drawing-stats');
    if (!statsEl) return;
    const pts = drawingPath.getArray();
    const count = pts.length;
    let area = 0;
    let perimeter = 0;
    try {
        if (count >= 3) {
            area = google.maps.geometry.spherical.computeArea(drawingPath.getArray());
        }
        if (count >= 2) {
            perimeter = google.maps.geometry.spherical.computeLength(drawingPath.getArray());
        }
    } catch (err) { /* ignore */ }
    statsEl.textContent = `Points: ${count}${count>=2?` • Perimeter: ${perimeter.toFixed(1)} m`:''}${count>=3?` • Area: ${area.toFixed(1)} m²`:''}`;
}

function ensureMiniToolbarStyle() {
    if (document.getElementById('gm-mini-toolbar-style')) return;
    const s = document.createElement('style');
    s.id = 'gm-mini-toolbar-style';
    s.textContent = `
    .gm-mini-toolbar{ display:flex; gap:8px; }
    .gm-mini-toolbar .gm-btn{ padding:6px 10px; border-radius:8px; border:1px solid rgba(0,0,0,0.08); background:#fff; box-shadow:0 1px 2px rgba(0,0,0,0.05); cursor:pointer; font-weight:600; transition: transform .12s ease, box-shadow .12s ease, background .12s ease; display:inline-flex; align-items:center; gap:8px; }
    .gm-mini-toolbar .gm-btn .icon{ font-size:14px; line-height:1; }
    .gm-mini-toolbar .gm-btn-ghost{ background:#fff; color:#333; }
    .gm-mini-toolbar .gm-btn-ghost:hover{ background:#f6f7f9; }
    .gm-mini-toolbar .gm-btn-primary{ background:#1a73e8; color:#fff; border:none; }
    .gm-mini-toolbar .gm-btn-primary:hover{ filter:brightness(.95); box-shadow:0 6px 14px rgba(26,115,232,0.16); }
    .gm-mini-toolbar .gm-btn:active{ transform:translateY(1px); }
    `;
    document.head.appendChild(s);
}

function ensureGlobalButtonStyle() {
    if (document.getElementById('gmsm-global-btn-style')) return;
    const s = document.createElement('style');
    s.id = 'gmsm-global-btn-style';
    s.textContent = `
    /* Unified button styles for GMSM */
    .gmsm-btn, .gm-mini-toolbar .gm-btn {
        border: none;
        background: #fff;
        padding: 8px 10px;
        cursor: pointer;
        font-size: 14px;
        border-radius: 6px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: #333;
        box-shadow: 0 1px 2px rgba(0,0,0,0.04);
        transition: transform .12s ease, box-shadow .12s ease, background .12s ease;
    }
    .gmsm-btn:hover, .gm-mini-toolbar .gm-btn:hover { background: #f1f1f1; }
    .gmsm-btn:active, .gm-mini-toolbar .gm-btn:active { transform: translateY(1px); }
    .gmsm-btn.primary { background: #1a73e8; color: #fff; border: none; }
    .gmsm-btn.ghost { background: #fff; color: #333; border: 1px solid rgba(0,0,0,0.06); }
    .gmsm-btn.toggle-active { background: #1a73e8; color: #fff; }
    .gmsm-btn.warning { background: #ff9800; color: #fff; }
    .gmsm-btn.danger { background: #e53935; color: #fff; }
    `;
    document.head.appendChild(s);
}

function createMiniToolbar() {
    if (miniToolbarElement) return miniToolbarElement;
    ensureMiniToolbarStyle();
    const el = document.createElement('div');
    el.className = 'gm-mini-toolbar';
    el.style.position = 'absolute';
    el.style.zIndex = 9999;

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'gm-btn gm-btn-ghost';
    undoBtn.classList.add('gmsm-btn','gmsm-btn-ghost');
    undoBtn.innerHTML = '<span class="icon">↺</span><span class="label">Undo</span>';
    undoBtn.setAttribute('aria-label','Undo last point');

    const finishBtn = document.createElement('button');
    finishBtn.type = 'button';
    finishBtn.className = 'gm-btn gm-btn-primary';
    finishBtn.classList.add('gmsm-btn','primary');
    finishBtn.innerHTML = '<span class="icon">✔</span><span class="label">Save</span>';
    finishBtn.setAttribute('aria-label','Finish drawing');

    undoBtn.onclick = () => undoLastPoint();
    finishBtn.onclick = () => finishDrawingNow();

    el.appendChild(undoBtn);
    el.appendChild(finishBtn);

    // Place toolbar in map container
    const container = document.getElementById($parameters.WigetId);
    container.appendChild(el);
    miniToolbarElement = el;
    updateMiniToolbar();
    return el;
}

function removeMiniToolbar() {
    try {
        if (miniToolbarElement && miniToolbarElement.parentNode) miniToolbarElement.parentNode.removeChild(miniToolbarElement);
    } catch (err) { /* ignore */ }
    miniToolbarElement = null;
}

function updateMiniToolbar() {
    if (!miniToolbarElement) return;
    // Position toolbar near top-right of map container
    const container = document.getElementById($parameters.WigetId);
    miniToolbarElement.style.top = '10px';
    miniToolbarElement.style.right = '10px';
    miniToolbarElement.style.position = 'absolute';
}

function undoLastPoint() {
    if (!isDrawing || !drawingPath || drawingPath.getLength() === 0) return;
    const len = drawingPath.getLength();
    drawingPath.removeAt(len - 1);
    const vm = vertexMarkers.pop();
    try { if (vm && vm.marker && typeof vm.marker.setMap === 'function') vm.marker.setMap(null); if (vm && vm.el && vm.el.parentNode) vm.el.parentNode.removeChild(vm.el); } catch (err) {}

    if (drawingPath.getLength() === 0) {
        removeFirstPointMarker();
    }
    updateMetricsDisplay();
}

function finishDrawingNow() {
    // Finish using current path
    finishPolygonDrawing();
}

function handleKeyDown(ev) {
    if (!isDrawing) return;
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        undoLastPoint();
        ev.preventDefault();
    } else if (ev.key === 'Escape') {
        cancelDrawing();
    } else if (ev.key === 'Enter') {
        finishDrawingNow();
    }
}


function createFirstPointMarker(latLng) {
    // Remove any existing
    removeFirstPointMarker();

    const el = document.createElement('div');
    el.className = 'gm-first-point-marker';
    el.style.width = '14px';
    el.style.height = '14px';
    el.style.borderRadius = '50%';
    el.style.background = '#ffffff';
    el.style.border = `3px solid ${$parameters.StrokeColor || '#1a73e8'}`;
    el.style.boxSizing = 'border-box';
    // Allow clicks so user can click it to close the polygon while drawing
    el.style.pointerEvents = 'auto';
    el.style.cursor = 'pointer';
    // Small tooltip and accessibility attributes
    el.title = 'Clique para fechar';
    el.setAttribute && el.setAttribute('role', 'button');
    el.setAttribute && el.setAttribute('aria-label', 'Clique para fechar');

    // ensure pulse CSS exists
    ensurePulseStyle();
    el.classList.add('gm-first-point-pulse');

    // click handler: if drawing and we have >=3 points, finish polygon without adding duplicate
    const _firstPointClickHandler = (ev) => {
        try {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            if (isDrawing && drawingPath && typeof drawingPath.getLength === 'function' && drawingPath.getLength() >= 3) {
                finishPolygonDrawing();
            }
        } catch (err) { /* ignore */ }
    };
    el.addEventListener && el.addEventListener('click', _firstPointClickHandler);

    if (google.maps && google.maps.marker && typeof google.maps.marker.AdvancedMarkerElement === 'function') {
        firstPointMarker = new google.maps.marker.AdvancedMarkerElement({ map, position: latLng, content: el });
        firstPointMarkerElement = el;
        if (firstPointMarker && typeof firstPointMarker.addListener === 'function') firstPointMarker.addListener('click', _firstPointClickHandler);
    } else {
        firstPointMarker = createDomOverlayMarker(el, latLng);
        firstPointMarkerElement = el;
    }
    // make it visible
    if (firstPointMarker && typeof firstPointMarker.setVisible === 'function') firstPointMarker.setVisible(true);

function ensurePulseStyle() {
    if (document.getElementById('gm-pulse-style')) return;
    const style = document.createElement('style');
    style.id = 'gm-pulse-style';
    style.textContent = `
    .gm-first-point-pulse {
        animation: gm-pulse 1.6s infinite ease-in-out;
    }
    @keyframes gm-pulse {
        0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(26,115,232, 0.7); }
        70% { transform: scale(1.15); box-shadow: 0 0 0 12px rgba(26,115,232, 0); }
        100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(26,115,232, 0); }
    }
    `;
    document.head.appendChild(style);
}
}

function removeFirstPointMarker() {
    try {
        if (firstPointMarker) {
            if (typeof firstPointMarker.setMap === 'function') firstPointMarker.setMap(null);
            if (firstPointMarkerElement && firstPointMarkerElement.parentNode) firstPointMarkerElement.remove();
        }
    } catch (err) { /* ignore */ }
    firstPointMarker = null;
    firstPointMarkerElement = null;
    firstPointLatLng = null;
}


function getClosestVertexAndIndex(polygon, latLng) {
    if (!latLng) return { index: -1, vertex: null, distance: Infinity };
    const path = polygon.getPath().getArray();
    if (!path || path.length === 0) return { index: -1, vertex: null, distance: Infinity };

    let best = null;
    let bestDist = Infinity;
    let bestIdx = -1;
    path.forEach((p, idx) => {
        try {
            const d = google.maps.geometry.spherical.computeDistanceBetween(latLng, p);
            if (d < bestDist) { bestDist = d; best = p; bestIdx = idx; }
        } catch (err) {
            // ignore
        }
    });
    return { index: bestIdx, vertex: best, distance: bestDist };
}

function showDeletePopup(polygon, latLng) {
    const popup = createDeletePopup(polygon);
    // Anchor popup to the closest vertex when a mouse position is provided
    const closest = latLng ? getClosestVertexAndIndex(polygon, latLng) : { index: -1, vertex: null, distance: Infinity };
    const vertex = closest.vertex;
    const pos = vertex || getPolygonAnchor(polygon);
    if (!pos) return;

    // update popup UI: if we have a valid vertex, show index and enable remove vertex
    if (typeof polygon.__deletePopupLabel !== 'undefined') {
        if (closest.index >= 0) {
            polygon.__deletePopupLabel.textContent = `Vertex #${closest.index + 1}`;
            polygon.__deletePopupVertexIndex = closest.index;
            if (polygon.__deletePopupRemoveBtn) polygon.__deletePopupRemoveBtn.style.display = '';
        } else {
            polygon.__deletePopupLabel.textContent = 'Polygon';
            polygon.__deletePopupVertexIndex = null;
            if (polygon.__deletePopupRemoveBtn) polygon.__deletePopupRemoveBtn.style.display = 'none';
        }
    }

    if (polygon.__deletePopupMarker) {
        polygon.__deletePopupMarker.position = pos;
        if (polygon.__deletePopupEl) polygon.__deletePopupEl.style.display = '';
    } else if (polygon.__deletePopupInfoWindow) {
        polygon.__deletePopupInfoWindow.setPosition(pos);
        polygon.__deletePopupInfoWindow.open({ map, position: pos });
        // InfoWindow content is a DOM node; ensure button events are wired (they are via closure)
    }

    // Cancel any pending hide timeout
    if (polygon.__deleteHideTimeout) { clearTimeout(polygon.__deleteHideTimeout); polygon.__deleteHideTimeout = null; }

    // Add hover listeners to popup's DOM element to keep it open when hovering over popup
    if (polygon.__deletePopupEl) {
        polygon.__deletePopupEl.onmouseenter = () => { if (polygon.__deleteHideTimeout) { clearTimeout(polygon.__deleteHideTimeout); polygon.__deleteHideTimeout = null; } };
        polygon.__deletePopupEl.onmouseleave = () => hideDeletePopup(polygon);
    }
}

function hideDeletePopup(polygon) {
    // Small delay to allow moving between polygon and popup
    if (polygon.__deleteHideTimeout) clearTimeout(polygon.__deleteHideTimeout);
    polygon.__deleteHideTimeout = setTimeout(() => {
        try {
            if (polygon.__deletePopupMarker) {
                if (polygon.__deletePopupEl) polygon.__deletePopupEl.style.display = 'none';
            }
            if (polygon.__deletePopupInfoWindow) {
                polygon.__deletePopupInfoWindow.close();
            }
        } catch (err) { /* ignore */ }
        polygon.__deleteHideTimeout = null;
    }, 200);
}

function destroyDeletePopup(polygon) {
    try {
        if (polygon.__deletePopupMarker) {
            // Advanced marker cleanup
            if (polygon.__deletePopupEl) { polygon.__deletePopupEl.remove(); polygon.__deletePopupEl = null; }
            polygon.__deletePopupMarker.map = null;
            polygon.__deletePopupMarker = null;
        }
        if (polygon.__deletePopupInfoWindow) {
            polygon.__deletePopupInfoWindow.close();
            polygon.__deletePopupInfoWindow = null;
        }
    } catch (err) { /* ignore */ }
    polygon.__deletePopup = null;
}

function removeVertexFromPolygon(polygon, index) {
    try {
        const path = polygon.getPath();
        if (!path || index < 0 || index >= path.getLength()) return;
        path.removeAt(index);

        // If polygon now has fewer than 3 points, remove the whole polygon
        if (path.getLength() < 3) {
            removePolygonById(polygon.__id);
            return;
        }

        // Update UI and notify
        if (initialLoadCompleted && typeof $actions.UpdatePolygon === 'function') {
            const payload = polygonToPayload(polygon);
            $actions.UpdatePolygon(JSON.stringify(payload));
        }
        updatePolygonsDebounced();

        // If a popup is open, update its anchor/label
        hideDeletePopup(polygon);
    } catch (err) {
        console.error('Error removing vertex:', err);
    }
} 

// ===============================
// Notify polygon update
// ===============================
function notifyPolygonUpdated(polygon) {
    if (initialLoadCompleted && typeof $actions.UpdatePolygon === "function") {
        const payload = polygonToPayload(polygon);
        $actions.UpdatePolygon(JSON.stringify(payload));
    }
}

// ===============================
// Remove polygon by ID
// ===============================
function removePolygonById(id) {
    const idx = shapes.findIndex(s => s.id === id);
    if (idx === -1) return;

    const polygon = shapes[idx].shape;
    const payload = polygonToPayload(polygon);

    // Clean up any delete popup attached to the polygon
    destroyDeletePopup(polygon);

    // Remove drag listener if present
    try { if (polygon.__dragListener) { google.maps.event.removeListener(polygon.__dragListener); polygon.__dragListener = null; } } catch (err) { /* ignore */ }

    polygon.setMap(null);
    shapes.splice(idx, 1);

    updatePolygonsDebounced();
    $actions.DeletePolygon(JSON.stringify(payload));
}

// ===============================
// Debounced update
// ===============================
function updatePolygonsDebounced() {
    clearTimeout(updateTimeout);
    updateTimeout = setTimeout(updatePolygons, 300);
}

// Toggle helpers for dragging shapes
function setShapesDraggable(enabled) {
    shapesDraggable = !!enabled;
    // Update existing polygons
    shapes.forEach(s => {
        try {
            s.shape.setOptions({ draggable: shapesDraggable });
            if (shapesDraggable) {
                if (!s.shape.__dragListener) s.shape.__dragListener = s.shape.addListener('dragend', () => notifyPolygonUpdated(s.shape));
            } else {
                if (s.shape.__dragListener) { google.maps.event.removeListener(s.shape.__dragListener); s.shape.__dragListener = null; }
            }
        } catch (err) { /* ignore */ }
    });

    // Update UI state of the toggle button if present
    const dragBtn = document.getElementById('toggleDragBtn');
    if (dragBtn) {
        dragBtn.classList.toggle('toggle-active', shapesDraggable);
    }
}

function toggleShapesDraggable() {
    setShapesDraggable(!shapesDraggable);
}

// ===============================
// Export polygons
// ===============================
function updatePolygons() {
    if (!initialLoadCompleted) return;

    const polygonList = shapes.map(s => polygonToPayload(s.shape));
    $actions.ListAllUpdatePolygons(JSON.stringify({ PolygonList: polygonList }));
}

// ===============================
// Import polygons
// ===============================
function addPolygons(data) {
    const list = data?.PolygonList ?? data;
    if (!Array.isArray(list)) return;

    list.forEach(p => {
        if (!p.Location || p.Location.length < 3) return;

        const polygon = new google.maps.Polygon({
            paths: p.Location.map(pt => ({ lat: pt.Lat, lng: pt.Lng })),
            ...getPolygonOptions()
        });

        polygon.__id = p.Id || generateId();
        // Reserve any numeric id to avoid future collisions
        reservePolygonId(polygon.__id);
        shapes.push({ id: polygon.__id, shape: polygon });

        if ($parameters.Editable) {
            bindPolygonEvents(polygon);
        }

        // Ensure drag listener state reflects current toggle
        try {
            if (shapesDraggable) polygon.__dragListener = polygon.addListener('dragend', () => notifyPolygonUpdated(polygon));
        } catch (err) { /* ignore */ }
    });
}

// ===============================
// Polygon settings centralization
// ===============================
function getPolygonOptions() {
    return {
        fillColor: $parameters.FillColor,
        fillOpacity: $parameters.FillOpacity,
        strokeColor: $parameters.StrokeColor,
        strokeWeight: $parameters.StrokeWeight,
        editable: !!$parameters.Editable,
        // Use the runtime toggle state (shapesDraggable) so newly created polygons follow chosen behavior
        draggable: !!shapesDraggable,
        map
    };
}

// ===============================
// Payload & metrics
// ===============================
function polygonToPayload(polygon) {
    const path = polygon.getPath().getArray();
    const metrics = calculateAreaAndPerimeter(polygon);

    return {
        Id: polygon.__id,
        Location: path.map(p => ({ Lat: p.lat(), Lng: p.lng() })),
        AreaM2: Number(metrics.AreaM2.toFixed(2)),
        PerimeterM: Number(metrics.PerimeterM.toFixed(2))
    };
}

function calculateAreaAndPerimeter(polygon) {
    const path = polygon.getPath();
    return {
        AreaM2: google.maps.geometry.spherical.computeArea(path),
        PerimeterM: google.maps.geometry.spherical.computeLength(path)
    };
}

// ===============================
// Google Maps loader
// ===============================
(function loadGoogleMaps() {
    if (window.google?.maps) return window.initMap();

    const script = document.createElement("script");
    script.src =
        "https://maps.googleapis.com/maps/api/js" +
        "?key=" + encodeURIComponent($parameters.api) +
        "&callback=initMap" +
        "&libraries=geometry,drawing" +
        "&loading=async"; // Optimized loading
    script.async = true;

    script.onerror = () => {
        console.error("Failed to load Google Maps API. Check your API key.");
        alert("Error loading Google Maps API.");
    };

    document.head.appendChild(script);
})();