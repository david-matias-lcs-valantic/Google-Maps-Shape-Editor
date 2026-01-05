# Google Maps Shape Manager

The Google Maps Shape Manager is an interactive component that allows users to efficiently manage shapes (polygons) on Google Maps. Users can create, edit, move, and delete polygons directly on the map. The component also supports importing polygons from JSON and automatically exports updated data for integration with external systems, such as OutSystems.

## Key Features ✅
- **Polygon Creation:** Easily draw custom shapes directly on the map.
- **Interactive Editing:** Modify existing polygons (drag or adjust vertices intuitively).
- **Simple Removal:** Click on a polygon to delete it from the map.
- **Data Export:** Automatically exports updated polygon data (minimum 3 locations) to external systems in JSON format.
- **Polygon Import:** Load polygons from JSON with automatic conversion of coordinates (Lat/Lng).
- **Unique ID Support:** Each polygon is assigned a unique identifier for easy tracking and manipulation.

## Ideal for 💡
Dynamic map applications, such as geographic planning, restricted area creation, and monitoring systems.

**Integration:** Works well with platforms like `OutSystems` for visual manipulation of geospatial data.

## Architecture 🔧
A brief overview of how the component is structured and how data flows between OutSystems and the embedded JavaScript layer.

- **Overall pattern:** The component is an OutSystems Block that initializes on `OnReady`, renders polygons using an embedded JavaScript module (Google Maps API), and communicates changes back to the parent application via output events and JSON payloads.

- **Key OutSystems elements:**
  - `Config` (input) – visual and behavior settings such as `Editable`, `Draggable`, `FillColor`, `FillOpacity`, `StrokeColor`, `StrokeWeight`, `Zoom`.
  - `StartPolygons` (input) – `PolygonList` array of polygons (each with `Id`, `Location`, `AreaM2`, `PerimeterM`).
  - `CurrentLocation` (input/output) – `Lat`/`Lng` used as the map center/initial position.
  - `OnReady` (action) – initializes the block, serializes polygon inputs (JSONSerialize_StartPolygons), sets the first location if none is provided, and calls the JavaScript initializer (via the `JavaScript` node).
  - `SetListPolygons` (action) – used to pass in `JsonPolygonsData` or to programmatically set polygons.
  - `EventListPolygons` (output event) – emitted whenever polygon data changes (add/edit/delete) to return up-to-date JSON to the host application.

- **JavaScript responsibilities:**
  - Initialize Google Maps instance and draw polygons based on incoming JSON data.
  - Provide interactive drawing/editing/deleting tools; ensure each polygon has a **unique ID**.
  - Convert polygon coordinates between Google Maps Lat/Lng and the JSON schema used by OutSystems.
  - Emit updated polygon JSON whenever a polygon is created or changed. Exports contain polygon points (Lat/Lng) and metadata; the UI enforces a minimum of **3 locations** per polygon.

- **Data flow (simplified):**
  1. Parent app → `SetListPolygons` / `StartPolygons` (JSON) → OutSystems serializes and passes to JavaScript.
  2. JavaScript renders polygons on the map and attaches edit handlers.
  3. User edits/draws/deletes polygons → JavaScript validates changes and emits JSON to `EventListPolygons`.
  4. Host app receives `EventListPolygons` payload and can persist or forward data (e.g., to `API_Client`, OutSystems server actions, or external systems).

- **JSON example:**

```json
[
  {
    "id": "poly-123",
    "locations": [ {"lat": 40.7128, "lng": -74.0060}, {"lat": 40.7138, "lng": -74.0050}, {"lat": 40.7120, "lng": -74.0040} ],
    "areaM2": 1234.56,
    "perimeterM": 321.0
  }
]
```

**Notes:**
- The component ensures polygons have at least 3 points before exporting or saving.
- Styling and interactivity are configurable via the `Config` inputs.
- The attached screenshot shows the `OnReady` flow and the block tree (actions/inputs/outputs) used to implement this architecture.

## Integration Example ✅

### OutSystems (pseudo-steps)
1. On your Screen's `OnReady` action, prepare JSON for polygons and call the block's `SetListPolygons` action:

```text
Assign JsonPolygonsData = JSONSerialize(YourPolygonList)
Call GoogleMapsShapes.SetListPolygons(JsonPolygonsData)
```

2. Handle updates from the block by subscribing to `EventListPolygons` and deserializing the payload:

```text
On EventListPolygons(JsonPolygonsData)
  Assign UpdatedPolygonList = JSONDeserialize(JsonPolygonsData)
  // Persist or forward UpdatedPolygonList as needed
```

### Web / JavaScript (direct integration)
```javascript
// initialize
GoogleMapsShapeManager.init(elementId, polygonsJson, config)

// listen for changes
GoogleMapsShapeManager.on('polygonsChanged', (polygonsJson) => {
  const polygons = JSON.parse(polygonsJson)
  console.log('Updated polygons', polygons)
})

// programmatically set polygons
GoogleMapsShapeManager.setPolygons(polygonsJson)
```

## ASCII Architecture Diagram 🔁

Parent App (OutSystems) --> Google Maps Shape Manager (Block)
  |-- Inputs: `StartPolygons`, `Config`, `CurrentLocation`
  |-- Actions: `SetListPolygons`, `OnReady`
  |-- Outputs: `EventListPolygons`
        |
        v
  Embedded JavaScript (Google Maps API)
    - Renders polygons
    - Handles draw/edit/delete
    - Emits JSON updates back to the block

Example flow:

[Parent App] --(SetListPolygons JSON)--> [Block] --(init)--> [JS/Google Maps]
[User edits polygons] --> [JS] --(EventListPolygons JSON)--> [Block] --> [Parent App]

## Usage Examples & Test Data 🧪

### Sample Input (start polygons)
```json
[
  {
    "id": "poly-123",
    "locations": [
      {"lat": 40.7128, "lng": -74.0060},
      {"lat": 40.7138, "lng": -74.0050},
      {"lat": 40.7120, "lng": -74.0040}
    ],
    "areaM2": 1234.56,
    "perimeterM": 321.0
  }
]
```

### Example sequence tests
- Create: Draw a new polygon with 3+ points → expect `EventListPolygons` with new polygon and unique `id`.
- Edit: Move a vertex → expect `EventListPolygons` with updated `locations`, recalculated `areaM2` and `perimeterM`.
- Delete: Click or use delete control on polygon → expect `EventListPolygons` without that polygon entry.

---
