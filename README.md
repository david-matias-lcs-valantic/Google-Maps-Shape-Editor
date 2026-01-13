# Google Maps Shape Manager

A lightweight interactive component for creating, editing and managing polygons on Google Maps. Designed to integrate with OutSystems (or plain web pages) and provide reliable, user-friendly drawing/editing UX plus JSON export/import.

---

## 🚀 Quick start

1. Copy `GoogleMapsShapeManager.js` into your OutSystems **Scripts** folder and include it on the page. This is the main module that implements all drawing/editing logic.
2. Copy `PAGE_ONREADY_CODE_ENHANCED.js` code into your Screen's **OnReady** event JavaScript node. This initializes the module with `$parameters` and `$actions`. **Important:** `$parameters` and `$actions` are available in OutSystems only on `OnReady`.
3. Ensure your page provides the expected `$parameters` (see Parameters section below).

**Alternative (legacy):** `Google Maps Shape Manager.js` is the older inline version that directly accesses global `$parameters` and `$actions` variables.

---

## ✅ Features (short)
- Draw polygons with a live dashed preview line and cursor marker
- Close polygon by double-click or by clicking the first vertex/marker
- Keyboard shortcuts: Esc (cancel), Enter (finish), Ctrl/Cmd+Z (undo)
- Mini toolbar during drawing: Undo + Save/Finish
- Vertex markers with index labels and per-vertex removal
- Hover popup for polygons showing polygon ID (Delete polygon / Remove vertex)
- Toggle Drag button (visible only when `Draggable = true`): click to enable/disable drag-and-drop for polygons (dragend triggers update)
- Automatic polygon ID generation with collision avoidance for loaded polygons
- Optional: hide Points of Interest (POI) like shops/restaurants with `HidePOI`

---

## Parameters (available in `$parameters`)

### Required Parameters
- `latitude` (number) — initial center latitude (required)
- `longitude` (number) — initial center longitude (required)
- `Zoom` (number) — initial zoom level (required)
- `WigetId` (string) — element id where the map will be mounted (required)
- `api` (string) — Google Maps API key (required)

### Optional Parameters
- `Editable` (boolean) — enable drawing/editing controls (default: false)
- `Draggable` (boolean) — enable polygon dragging. When `true`, a **Toggle Drag** button is shown in the toolbar allowing users to enable/disable drag-and-drop at runtime; when enabled, polygon `dragend` events trigger an update action (default: false)
- `StartPolygons` (string) — JSON string with initial polygons (see schema)
- `FillColor` (string) — polygon fill color (default: `#1a73e8`)
- `FillOpacity` (number) — polygon fill opacity 0-1 (default: 0.35)
- `StrokeColor` (string) — polygon border color (default: `#1a73e8`)
- `StrokeWeight` (number) — polygon border width in pixels (default: 2)
- `BasicMapType` (string) — one of `roadmap|satellite|hybrid|terrain` (defaults to `roadmap`)
- `HidePOI` (boolean) — when true, hides POI icons and labels on the map (default: false)
- `CloseThresholdMeters` (number) — distance (meters) under which a double-click near the first point will close without duplicating the vertex (default: 15)
- `ShowRemovePolygonMessagem` (boolean) — show confirm dialog when deleting polygon (default: false)
- `ShowConsoleLogs` (boolean) — enable detailed console logging for debugging (default: false)

> Note: `$parameters` are provided by OutSystems in the page OnReady scope. The `PAGE_ONREADY_CODE_ENHANCED.js` code handles initialization and passes these parameters to the module.

---

## Integration (OutSystems)

### Setup Steps:
1. Add `GoogleMapsShapeManager.js` to your OutSystems **Scripts** folder
2. Include the script in your Screen's **JavaScript** property
3. Copy the code from `PAGE_ONREADY_CODE_ENHANCED.js` into your Screen's **OnReady** event → JavaScript node
4. Configure the required `$parameters` in your Screen
5. Create the following Client Actions (handlers for polygon events):

### Required Client Actions:
The module calls these OutSystems actions via `$actions` object:

- **`MapInitialized`** — called when map finishes initialization (optional)
  - No input parameters
  
- **`CreatePolygon`** — called when a polygon is created
  - Input: `payloadJson` (Text) — JSON with polygon data
  
- **`UpdatePolygon`** — called after polygon edits (vertex move, drag)
  - Input: `payloadJson` (Text) — JSON with updated polygon data
  
- **`DeletePolygon`** — called when polygon is removed
  - Input: `payloadJson` (Text) — JSON with deleted polygon data
  
- **`ListAllUpdatePolygons`** — called to sync full polygon list
  - Input: `payloadJson` (Text) — JSON array with all polygons

> **Note:** The `PAGE_ONREADY_CODE_ENHANCED.js` initialization code includes action availability checking and graceful fallbacks. If an action is not available, it will log a warning but continue working.

### Architecture:
- **GoogleMapsShapeManager.js**: Core module with zero dependencies on global variables. Functions receive `$parameters` and `$actions` as arguments.
- **PAGE_ONREADY_CODE_ENHANCED.js**: Initialization wrapper that:
  - Validates parameters
  - Wraps actions with error handling and logging
  - Calls `initializeGoogleMapsShapeEditor(parameters, actions)`
  - Calls `loadGoogleMapsAPI()` to start map loading

---

## JSON schema for polygons
Each polygon exported/imported follows this pattern (the code converts to/from the internal Google Maps Lat/Lng objects):
```json
{
  "Id": "polygon-1",
  "Location": [{"Lat": 40.7128, "Lng": -74.0060}, ...],
  "AreaM2": 1234.56,
  "PerimeterM": 321.0
}
```

---

## UX notes & shortcuts
- Live dashed preview line and a small cursor marker while drawing
- Click the first vertex or its marker to immediately close (if 3+ points)
- Mini-toolbar shows **Undo** and **Save** while drawing
- Hover over any polygon to see popup with polygon ID, Delete and Remove vertex options
  - When hovering near a vertex: shows polygon ID + vertex number
  - When hovering elsewhere: shows only polygon ID
- **Toggle Drag** button (visible only when `Draggable = true`): click to enable/disable drag-and-drop for all polygons at runtime; when drag is enabled, moving a polygon fires the `$actions.UpdatePolygon` via `dragend`.
- Keyboard:
  - Esc — cancel drawing
  - Enter — finish drawing
  - Ctrl/Cmd+Z — undo last point

---

## Troubleshooting & tips
- If the map doesn't appear: ensure `api` (Google Maps API key) and `WigetId` are correct and `window.GMSM.init` was called from OnReady
- To hide local POIs (shops/restaurants), set `HidePOI = true` in `$parameters` (map styles are applied at initialization)
- If polygons don't get created on double-click, try clicking the first point to close — useful on touch or when dblclick is suppressed

---

## Files in this Repository

- **`GoogleMapsShapeManager.js`** (1242 lines) — Modular architecture with no global dependencies. All functions accept `parameters` and `actions` as arguments. Recommended for new implementations.
  
- **`Google Maps Shape Manager.js`** (1258 lines) — Legacy version that directly accesses `$parameters` and `$actions` global variables. Kept for backward compatibility.
  
- **`PAGE_ONREADY_CODE_ENHANCED.js`** (271 lines) — Initialization code for OutSystems OnReady event. Includes:
  - Parameter validation and default values
  - Action availability checking
  - Wrapped action instances with error handling
  - Conditional console logging (controlled by `ShowConsoleLogs` parameter)
  - Detailed status logging for debugging

---

## Changelog (highlights)
- **Architecture:** Modular design with explicit parameter/action injection (no global dependencies)
- **Added:** `ShowConsoleLogs` parameter for detailed debugging output
- **Added:** `HidePOI` parameter to rdisplaying polygon ID emove business POI markers from map
- **Added:** Click-first-vertex-to-close behavior (in addition to double-click)
- **Added:** Live preview polyline with dashed style & cursor marker while drawing
- **Added:** Hover popup on polygons with Delete + Remove vertex options
- **Added:** First point marker indicator during drawing
- **Added:** Toggle Drag button (shown when `Draggable = true`) to enable/disable drag-and-drop at runtime
- **Added:** Cancel drawing button (shown only while drawing)
- **Improved:** ID generation with collision avoidance using reserved IDs from loaded polygons
- **Improved:** Enhanced error handling with try-catch blocks and graceful fallbacks
- **Improved:** Accessibility (ARIA labels, keyboard shortcuts: Esc, Enter, Ctrl/Cmd+Z)
- **Improved:** Mini-toolbar during drawing with Undo + Save buttons
- **Improved:** Action logging with emoji indicators for better debugging
- **Fixed:** Map controls disabled (Street View, Map Type selector, Fullscreen)

---

Contributions welcome — open an issue or send PRs. 

