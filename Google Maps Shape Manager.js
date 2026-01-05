// ===============================
// Global variables
// ===============================
let map = null;
let drawingManager = null;

// Each item: { id, type, shape }
const shapes = [];

// Debounce timer for updates
let updateTimeout = null;

// Flag to avoid exporting empty data during initial load
let initialLoadCompleted = false;

// ===============================
// Utility: generate a stable unique ID
// ===============================
function generateId() {
    return window.crypto ? .randomUUID ?
        crypto.randomUUID() :
        "polygon-" + Date.now() + "-" + Math.floor(Math.random() * 100000);
}

// ===============================
// Validate required parameters
// ===============================
function validateParameters() {
    const keys = ["latitude", "longitude", "api", "WigetId"];
    return keys.every(
        key => $parameters[key] !== undefined && $parameters[key] !== null
    );
}

// ===============================
// Google Maps callback
// ===============================
window.initMap = function() {
    if (!validateParameters()) return;

    const mapElement = document.getElementById($parameters.WigetId);
    if (!mapElement) return;

    // Create the map
    map = new google.maps.Map(mapElement, {
        center: {
            lat: Number($parameters.latitude),
            lng: Number($parameters.longitude)
        },
        zoom: $parameters.Zoom
    });

    initDrawingManager();

    // Load initial polygons (DO NOT sync yet)
    if ($parameters.StartPolygons) {
        try {
            const data = JSON.parse($parameters.StartPolygons);
            addPolygons(data);
        } catch (e) {
            console.error("Invalid StartPolygons JSON", e);
        }
    }

    // Initial load finished → now syncing is allowed
    initialLoadCompleted = true;

    // Force first correct sync
    updatePolygons();
};

// ===============================
// Drawing Manager configuration
// ===============================
function initDrawingManager() {
    drawingManager = new google.maps.drawing.DrawingManager({
        drawingControl: $parameters.Editable,
        drawingControlOptions: {
            position: google.maps.ControlPosition.TOP_CENTER,
            drawingModes: [google.maps.drawing.OverlayType.POLYGON]
        },
        polygonOptions: {
            fillColor: $parameters.FillColor,
            fillOpacity: $parameters.FillOpacity,
            strokeColor: $parameters.StrokeColor,
            strokeWeight: $parameters.StrokeWeight,
            editable: $parameters.Editable,
            draggable: $parameters.Draggable
        }
    });

    drawingManager.setMap(map);

    google.maps.event.addListener(
        drawingManager,
        "overlaycomplete",
        onOverlayComplete
    );
}

// ===============================
// Fired when a polygon is drawn
// ===============================
function onOverlayComplete(event) {
    const polygon = event.overlay;

    polygon.__id = generateId();

    shapes.push({
        id: polygon.__id,
        type: event.type,
        shape: polygon
    });


    if ($parameters.Editable) {
        bindPolygonEvents(polygon);
    }
    updatePolygonsDebounced();
}

// ===============================
// Attach polygon events
// ===============================
function bindPolygonEvents(polygon) {
    // Click → remove polygon
    polygon.addListener("click", () => {

        if ($parameters.ShowRemovePolygonMessagem) {
            if (confirm("Remove this polygon?")) {
                removePolygonById(polygon.__id);
            }
        } else {
            removePolygonById(polygon.__id);
        }
    });

    // Dragging finished
    polygon.addListener("dragend", updatePolygonsDebounced);

    // Vertex edits
    const path = polygon.getPath();
    path.addListener("set_at", updatePolygonsDebounced);
    path.addListener("insert_at", updatePolygonsDebounced);
    path.addListener("remove_at", updatePolygonsDebounced);
}

// ===============================
// Remove all polygons from the map
// ===============================
function clearPolygons() {
    shapes.forEach(s => s.shape.setMap(null));
    shapes.length = 0;
}

// ===============================
// Remove polygon by ID
// ===============================
function removePolygonById(id) {
    const index = shapes.findIndex(s => s.id === id);
    if (index === -1) return;

    shapes[index].shape.setMap(null);
    shapes.splice(index, 1);

    updatePolygonsDebounced();
}

// ===============================
// Debounced update (performance)
// ===============================
function updatePolygonsDebounced() {
    clearTimeout(updateTimeout);
    updateTimeout = setTimeout(updatePolygons, 300);
}

// ===============================
// Export polygons to OutSystems
// ===============================
function updatePolygons() {
    if (!initialLoadCompleted) {

        return;
    }

    const polygonList = shapes.map(s => {
        const metrics = calculateAreaAndPerimeter(s.shape);

        return {
            Id: s.id,
            Location: s.shape.getPath().getArray().map(p => ({
                Lat: p.lat(),
                Lng: p.lng()
            })),
            AreaM2: Number(metrics.AreaM2.toFixed(2)),
            PerimeterM: Number(metrics.PerimeterM.toFixed(2))
        };
    });

    $actions.SetListPolygons(
        JSON.stringify({ PolygonList: polygonList })
    );
}

// ===============================
// Import polygons from JSON
// ===============================
function addPolygons(data) {
    const polygonList = data ? .PolygonList ? ? data;
    if (!Array.isArray(polygonList)) return;

    polygonList.forEach(p => {
        if (!Array.isArray(p.Location) || p.Location.length < 3) return;

        const polygon = new google.maps.Polygon({
            paths: p.Location.map(pt =>
                new google.maps.LatLng(Number(pt.Lat), Number(pt.Lng))
            ),
            fillColor: $parameters.FillColor,
            fillOpacity: $parameters.FillOpacity,
            strokeColor: $parameters.StrokeColor,
            strokeWeight: $parameters.StrokeWeight,
            editable: $parameters.Editable,
            draggable: $parameters.Draggable,
            map
        });

        polygon.__id = p.Id ? ? generateId();

        shapes.push({
            id: polygon.__id,
            type: google.maps.drawing.OverlayType.POLYGON,
            shape: polygon
        });

        if ($parameters.Editable) {
            bindPolygonEvents(polygon);
        }
    });

    updatePolygonsDebounced();
}

// ===============================
// Area and perimeter calculation
// ===============================
function calculateAreaAndPerimeter(polygon) {
    const path = polygon.getPath();
    if (path.getLength() < 3) {
        return { AreaM2: 0, PerimeterM: 0 };
    }

    return {
        AreaM2: google.maps.geometry.spherical.computeArea(path),
        PerimeterM: google.maps.geometry.spherical.computeLength(path)
    };
}

// ===============================
// Google Maps API loader
// ===============================
(function loadGoogleMaps() {
    if (window.google ? .maps) {
        window.initMap();
        return;
    }

    const script = document.createElement("script");
    script.src =
        "https://maps.googleapis.com/maps/api/js" +
        "?key=" + encodeURIComponent($parameters.api) +
        "&callback=initMap" +
        "&libraries=drawing,geometry" +
        "&loading=async";

    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
})();