# Google Maps Shape Editor

A lightweight interactive component for creating, editing, and managing polygons on Google Maps. Designed to integrate with **OutSystems** (or plain web pages) and provide a reliable, user-friendly drawing and editing experience with JSON import/export.

---

## 🚀 Quick start

1. Copy `GoogleMapsShapeManager.js` into your OutSystems **Scripts** folder and include it on the page.
   This is the main module that implements all drawing and editing logic.
2. Copy `PAGE_ONREADY_CODE_ENHANCED.js` into your Screen’s **OnReady** JavaScript node.
   This initializes the module with `$parameters` and `$actions`.

> ⚠️ Important: `$parameters` and `$actions` are available in OutSystems **only** inside `OnReady`.

**Alternative (legacy):**
`Google Maps Shape Manager.js` is the older inline version that directly accesses global `$parameters` and `$actions`.

---

## ✅ Features

* Draw polygons with live dashed preview line and cursor marker
* Close polygon by double-click or by clicking the first vertex
* Keyboard shortcuts:

  * `Esc` — cancel drawing
  * `Enter` — finish polygon
  * `Ctrl / Cmd + Z` — undo last point
* Mini toolbar during drawing (Undo + Save)
* Editable vertices with index labels and per-vertex removal
* Hover popup showing polygon ID with options to delete polygon or remove vertex
* Toggle **Drag** button (visible only when `Draggable = true`)
* Automatic polygon ID generation with collision avoidance
* Import polygons from JSON
* Automatic JSON export on create, update, drag, or delete
* Optional hiding of Google Maps POI (shops, restaurants, etc.)

---

## 🧭 Best Use Cases

The **Google Maps Shape Editor** is ideal for applications that require **interactive, accurate, and auditable control of geographic areas**.

### 📐 Geographic Planning & Zoning

* Define zoning boundaries and planning regions
* Manage land parcels and development areas
* Adjust boundaries visually without redeploying the application

### 🚧 Operational & Safety Areas

* Create exclusion zones or safety perimeters
* Define restricted or controlled access areas
* Quickly update operational boundaries during live operations

### 🗺️ Asset & Territory Management

* Assign service territories and coverage zones
* Manage delivery areas or responsibility regions
* Calculate area (m²) and perimeter automatically

### 🏗️ Infrastructure & Utilities

* Map utility networks, inspection zones, or maintenance regions
* Track service areas for energy, telecom, or water infrastructure
* Maintain spatial consistency across operational systems

### 🌱 Environmental & Monitoring Systems

* Define protected or monitored areas
* Track land usage and environmental impact
* Store auditable polygon data externally

### 🧩 Low-Code & Enterprise Platforms

* Seamless integration with **OutSystems**
* Clean JSON output for persistence and workflows
* Ideal for enterprise dashboards and back-office tools

---

## 📌 Parameters (`$parameters`)

### Required

* `latitude` (number) — initial map center latitude
* `longitude` (number) — initial map center longitude
* `Zoom` (number) — initial zoom level
* `WigetId` (string) — HTML element ID for the map
* `api` (string) — Google Maps API key

### Optional

* `Editable` (boolean) — enable drawing and editing
* `Draggable` (boolean) — allow polygon drag-and-drop (with toggle button)
* `StartPolygons` (string) — JSON string with initial polygons
* `FillColor` (string) — polygon fill color (default `#1a73e8`)
* `FillOpacity` (number) — polygon fill opacity (default `0.35`)
* `StrokeColor` (string) — polygon border color
* `StrokeWeight` (number) — border width in pixels
* `BasicMapType` (string) — one of `roadmap | satellite | hybrid | terrain`
* `HidePOI` (boolean) — hide Google Maps POI icons
* `CloseThresholdMeters` (number) — distance threshold to close polygon
* `ShowRemovePolygonMessagem` (boolean) — show confirmation on delete
* `ShowConsoleLogs` (boolean) — enable debug logs

---

## 📦 JSON schema for polygons

```json
{
  "Id": "polygon-1",
  "Location": [{"Lat": 40.7128, "Lng": -74.0060}],
  "AreaM2": 1234.56,
  "PerimeterM": 321.0
}
```

---

## 📝 License
This project is licensed under the BSD 3-Clause License.
See the full license text in the LICENSE file for details.