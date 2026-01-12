# Google Maps Shape Manager

A lightweight interactive component for creating, editing and managing polygons on Google Maps. Designed to integrate with OutSystems (or plain web pages) and provide reliable, user-friendly drawing/editing UX plus JSON export/import.

---

## 🚀 Quick start

1. Copy `src/scripts/google-maps-shape-manager-core.js` into your OutSystems **Scripts** folder (include it on the page). This is the main module that implements all drawing/editing logic.
2. Include `src/scripts/gmsm-onready.js` on the page (or call `window.GMSM.init({ parameters: $parameters, actions: $actions })` from an OnReady JavaScript node). **Important:** `$parameters` and `$actions` are available in OutSystems only on `OnReady`.
3. Ensure your page provides the expected `$parameters` (see Parameters section below).

---

## ✅ Features (short)
- Draw polygons with a live dashed preview line and cursor marker
- Close polygon by double-click or by clicking the first vertex/marker
- Keyboard shortcuts: Esc (cancel), Enter (finish), Ctrl/Cmd+Z (undo)
- Mini toolbar during drawing: Undo + Save/Finish
- Vertex markers with index labels and per-vertex removal
- Hover popup for polygons (Delete polygon / Remove vertex)
- Toggle Drag button (visible only when `Draggable = true`): click to enable/disable drag-and-drop for polygons (dragend triggers update)
- Automatic polygon ID generation with collision avoidance for loaded polygons
- Optional: hide Points of Interest (POI) like shops/restaurants with `HidePOI`

---

## Parameters (available in `$parameters`)
- `latitude` (number) — initial center latitude (required)
- `longitude` (number) — initial center longitude (required)
- `Zoom` (number) — initial zoom level (required)
- `WigetId` (string) — element id where the map will be mounted (required)
- `api` (string) — Google Maps API key (required)
- `Editable` (boolean) — enable drawing/editing controls
- `Draggable` (boolean) — enable polygon dragging. When `true`, a **Toggle Drag** button is shown in the toolbar allowing users to enable/disable drag-and-drop at runtime; when enabled, polygon `dragend` events trigger an update action.
- `StartPolygons` (string) — JSON string with initial polygons (see schema)
- `FillColor`, `FillOpacity`, `StrokeColor`, `StrokeWeight` — visual options
- `BasicMapType` (string) — one of `roadmap|satellite|hybrid|terrain` (defaults to `roadmap`)
- `HidePOI` (boolean) — when true, hides POI icons and labels on the map
- `CloseThresholdMeters` (number) — distance (meters) under which a double-click near the first point will close without duplicating the vertex (default: 15)
- `ShowRemovePolygonMessagem` (boolean) — show confirm dialog when deleting polygon

> Note: `$parameters` are provided by OutSystems in the page OnReady scope. Call `window.GMSM.init(...)` from OnReady or include `gmsm-onready.js` which assumes `$parameters` is available.

---

## Integration (OutSystems)
- Option A (recommended): add `google-maps-shape-manager-core.js` to the **Scripts** folder and include it in the page. Add `gmsm-onready.js` as well (it will call `window.GMSM.init` automatically on OnReady using the page-provided `$parameters`).

- Option B (manual OnReady): include only the core script and in your Screen `OnReady` action add a JavaScript node that runs:

```javascript
window.GMSM.init({ parameters: $parameters, actions: $actions });
```

- Events / actions the module expects/uses (from OutSystems):
  - `$actions.CreatePolygon(payloadJson)` — called when a polygon is created
  - `$actions.UpdatePolygon(payloadJson)` — called after polygon edits
  - `$actions.DeletePolygon(payloadJson)` — called when polygon removed
  - `$actions.ListAllUpdatePolygons(payloadJson)` — called to send full polygon list
  - `$actions.MapInitialized(callback)` — original callback; core module also calls `$actions.MapInitialized` if provided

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

## Changelog (highlights)
- Added: `HidePOI` parameter to remove business POI markers
- Added: click-first-vertex-to-close behavior
- Added: live preview polyline & cursor marker
- Added: hover popup with Delete + Remove vertex
- Improved: ID generation uses reserved IDs from loaded polygons
- Added: Toggle Drag button (shown when `Draggable = true`) to enable/disable drag-and-drop for shapes at runtime
- Improved: Accessibility/UX (mini-toolbar, keyboard shortcuts, ARIA labels)

---

If you'd like, I can also:
- Translate all UI text to Portuguese (button labels, tooltips)
- Add a `ShowVertexMarkers` parameter to toggle vertex markers
- Add examples for unit tests or end-to-end checks

Contributions welcome — open an issue or send PRs. 

