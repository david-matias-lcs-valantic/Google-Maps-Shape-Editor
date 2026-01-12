/**
 * ================================================================================
 * OUTSYSTEMS ODC REFACTORING GUIDE
 * Google Maps Shape Manager - JavaScript Modularization
 * ================================================================================
 * 
 * This document provides the refactored code structure following OutSystems ODC
 * best practices. The refactoring separates lifecycle-controlled initialization
 * from utility definitions, eliminating auto-execution patterns.
 * 
 * ================================================================================
 * ARCHITECTURE OVERVIEW
 * ================================================================================
 * 
 * OLD PATTERN (❌ DO NOT USE):
 * - Single monolithic .js file with auto-executing IIFE at bottom
 * - Global variables scattered throughout
 * - Google Maps loader executed immediately on script load
 * - Functions with implicit dependencies on $parameters and $actions
 * - Cannot be properly controlled by OutSystems lifecycle
 * 
 * NEW PATTERN (✅ ODC COMPLIANT):
 * - External utility file: GoogleMapsShapeManager.js (Scripts folder)
 *   * Contains only function definitions and safe initializers
 *   * Parameters and actions injected via initializeGoogleMapsShapeManager()
 *   * No auto-execution on script load
 * 
 * - Page OnReady Logic Block (OutSystems property)
 *   * Explicitly calls initialization with $parameters and $actions
 *   * Loads Google Maps API
 *   * Handles all lifecycle-dependent startup
 * 
 * ================================================================================
 * FILE STRUCTURE
 * ================================================================================
 * 
 * 1. External JavaScript File:
 *    Path: <Application Root>/Scripts/GoogleMapsShapeManager.js
 *    Role: All function definitions, utilities, Google Maps logic
 *    Execution: Only on explicit function calls
 * 
 * 2. Page OnReady (OutSystems):
 *    Location: Web block's "On Ready" event handler
 *    Content: Initialization sequence with injected parameters/actions
 *    Trigger: Automatically when page initializes
 * 
 * ================================================================================
 * STEP 1: EXTERNAL JAVASCRIPT FILE SETUP
 * ================================================================================
 * 
 * File Location:
 *   OutSystems Developer Cloud → Applications → <Your App> → Scripts
 * 
 * File Name:
 *   GoogleMapsShapeManager.js
 * 
 * Content:
 *   - USE the GoogleMapsShapeManager.js file created in this workspace
 *   - Copy the entire content into the Scripts folder in your ODC application
 *   - No modifications needed to this file
 * 
 * Why This Works:
 *   ✓ All functions are defined once and reused
 *   ✓ Parameters/actions passed explicitly via initializeGoogleMapsShapeManager()
 *   ✓ No IIFE auto-execution
 *   ✓ Compatible with $parameters and $actions from Page OnReady
 *   ✓ Full Google Maps lifecycle control
 * 
 * ================================================================================
 * STEP 2: REFERENCE EXTERNAL JAVASCRIPT IN WEB BLOCK
 * ================================================================================
 * 
 * In OutSystems ODC Web Block:
 * 
 * 1. Open Web Block properties
 * 2. Go to "JavaScript" → "External Libraries"
 * 3. Add reference to GoogleMapsShapeManager.js:
 *    Path: /Scripts/GoogleMapsShapeManager.js
 * 
 * Alternative (Inline reference):
 *   In Web Block HTML, add before content:
 *   <script src="/Scripts/GoogleMapsShapeManager.js"></script>
 * 
 * ================================================================================
 * STEP 3: PAGE ONREADY INITIALIZATION CODE
 * ================================================================================
 * 
 * Location:
 *   Web Block → Logic → [Right-click on web block] → Add Event Handler → Page OnReady
 *   OR Web Block properties → Events → On Ready → Create/Edit Logic
 * 
 * Code Type:
 *   JavaScript expression or function call
 * 
 * Implementation:
 *   See "PAGE ONREADY CODE" section below
 * 
 * ================================================================================
 * KEY FUNCTIONS EXPORTED FROM GoogleMapsShapeManager.js
 * ================================================================================
 * 
 * Initialization:
 *   initializeGoogleMapsShapeManager(parameters, actions)
 *     ↓ Purpose: Inject $parameters and $actions into module scope
 *     ↓ Parameters: 
 *        - parameters: Object containing $parameters (latitude, longitude, api, etc.)
 *        - actions: Object containing $actions (CreatePolygon, UpdatePolygon, etc.)
 *     ↓ Returns: Boolean (true if successful)
 *     ↓ Call: FIRST, before any other function
 * 
 * Google Maps Loading:
 *   loadGoogleMapsAPI()
 *     ↓ Purpose: Load Google Maps API script and initialize map
 *     ↓ Parameters: None (uses injected _parameters)
 *     ↓ Returns: void
 *     ↓ Side Effects: Creates map, sets up toolbar if Editable=true
 *     ↓ Call: AFTER initializeGoogleMapsShapeManager()
 * 
 * Drawing Controls:
 *   startDrawing()
 *     ↓ Enables polygon drawing mode
 *   stopDrawing()
 *     ↓ Disables polygon drawing mode
 *   cancelDrawing()
 *     ↓ Cancels current drawing operation
 * 
 * Polygon Management:
 *   updatePolygons()
 *     ↓ Exports all polygons via ListAllUpdatePolygons action
 *   addPolygons(data)
 *     ↓ Imports polygons from array/object
 *   removePolygonById(id)
 *     ↓ Removes specific polygon by ID
 * 
 * Shape Dragging:
 *   setShapesDraggable(enabled)
 *     ↓ Enable/disable shape dragging for all polygons
 *   toggleShapesDraggable()
 *     ↓ Toggle shape dragging on/off
 * 
 * ================================================================================
 * PAGE ONREADY CODE
 * ================================================================================
 * 
 * This code should be executed in the Page OnReady event of your Web Block.
 * It handles the complete initialization sequence.
 * 
 * OPTION A: Direct JavaScript Code (Recommended for ODC)
 * ─────────────────────────────────────────────────────
 * 
 * Execute this as a JavaScript snippet in Page OnReady:
 * 
 * (function() {
 *     // Step 1: Inject parameters and actions into the module
 *     if (typeof initializeGoogleMapsShapeManager !== 'function') {
 *         console.error('GoogleMapsShapeManager.js not loaded');
 *         alert('Error: Google Maps Shape Manager library not initialized');
 *         return;
 *     }
 * 
 *     // Prepare parameters object with all required values
 *     const parameters = {
 *         latitude: $parameters.latitude,
 *         longitude: $parameters.longitude,
 *         api: $parameters.api,
 *         WigetId: $parameters.WigetId,
 *         Zoom: $parameters.Zoom,
 *         BasicMapType: $parameters.BasicMapType || 'roadmap',
 *         HidePOI: $parameters.HidePOI || false,
 *         Draggable: $parameters.Draggable || false,
 *         Editable: $parameters.Editable || false,
 *         StartPolygons: $parameters.StartPolygons || null,
 *         CloseThresholdMeters: $parameters.CloseThresholdMeters || 15,
 *         StrokeColor: $parameters.StrokeColor || '#1a73e8',
 *         StrokeWeight: $parameters.StrokeWeight || 2,
 *         FillColor: $parameters.FillColor || '#1a73e8',
 *         FillOpacity: $parameters.FillOpacity || 0.35,
 *         ShowRemovePolygonMessagem: $parameters.ShowRemovePolygonMessagem || false
 *     };
 * 
 *     // Prepare actions object
 *     const actions = {
 *         CreatePolygon: typeof $actions.CreatePolygon === 'function' 
 *             ? $actions.CreatePolygon 
 *             : () => console.warn('CreatePolygon action not available'),
 *         UpdatePolygon: typeof $actions.UpdatePolygon === 'function' 
 *             ? $actions.UpdatePolygon 
 *             : () => console.warn('UpdatePolygon action not available'),
 *         DeletePolygon: typeof $actions.DeletePolygon === 'function' 
 *             ? $actions.DeletePolygon 
 *             : () => console.warn('DeletePolygon action not available'),
 *         ListAllUpdatePolygons: typeof $actions.ListAllUpdatePolygons === 'function' 
 *             ? $actions.ListAllUpdatePolygons 
 *             : () => console.warn('ListAllUpdatePolygons action not available')
 *     };
 * 
 *     // Step 2: Initialize the module with parameters and actions
 *     const initSuccess = initializeGoogleMapsShapeManager(parameters, actions);
 *     if (!initSuccess) {
 *         console.error('Failed to initialize Google Maps Shape Manager');
 *         alert('Error initializing Google Maps Shape Manager');
 *         return;
 *     }
 * 
 *     // Step 3: Load Google Maps API and initialize the map
 *     // This will trigger the Google Maps API call and initialize the map
 *     loadGoogleMapsAPI();
 * 
 *     console.log('Google Maps Shape Manager initialized successfully');
 * })();
 * 
 * ================================================================================
 * OPTION B: OutSystems Action with JavaScript Executor (Alternative)
 * ──────────────────────────────────────────────────────────────────
 * 
 * If you prefer to use an OutSystems Server Action with JavaScript:
 * 
 * 1. Create a new Server Action called "InitializeGoogleMapsShapeManager"
 * 2. Add JavaScript node with the code from OPTION A
 * 3. Call this action from Page OnReady
 * 
 * Benefits:
 *   - Can add error handling at OutSystems level
 *   - Easier to debug with OutSystems debugging tools
 *   - Can dispatch notifications on errors
 * 
 * ================================================================================
 * REQUIRED $PARAMETERS
 * ================================================================================
 * 
 * All of these must be provided by the parent block/page:
 * 
 * Parameter Name              | Type    | Required | Description
 * ────────────────────────────┼─────────┼──────────┼──────────────────────────
 * latitude                    | Decimal | Yes      | Map center latitude
 * longitude                   | Decimal | Yes      | Map center longitude
 * api                         | Text    | Yes      | Google Maps API key
 * WigetId                     | Text    | Yes      | ID of map container element
 * Zoom                        | Integer | Yes      | Initial map zoom level
 * BasicMapType                | Text    | No       | 'roadmap', 'satellite', 'terrain', 'hybrid'
 * HidePOI                     | Boolean | No       | Hide points of interest on map
 * Draggable                   | Boolean | No       | Allow shape dragging
 * Editable                    | Boolean | No       | Allow polygon editing/drawing
 * StartPolygons               | Text    | No       | JSON string of initial polygons
 * CloseThresholdMeters        | Decimal | No       | Distance threshold for closing polygons
 * StrokeColor                 | Text    | No       | Polygon stroke color (hex)
 * StrokeWeight                | Integer | No       | Polygon stroke width (pixels)
 * FillColor                   | Text    | No       | Polygon fill color (hex)
 * FillOpacity                 | Decimal | No       | Polygon fill opacity (0-1)
 * ShowRemovePolygonMessagem   | Boolean | No       | Show confirmation before deleting polygons
 * 
 * ================================================================================
 * REQUIRED $ACTIONS
 * ================================================================================
 * 
 * These actions must be available in your OutSystems web block:
 * 
 * Action Name              | Payload Type | When Called
 * ────────────────────────┼──────────────┼─────────────────────────────────
 * CreatePolygon           | JSON String  | User finishes drawing a polygon
 * UpdatePolygon           | JSON String  | User modifies existing polygon
 * DeletePolygon           | JSON String  | User deletes a polygon
 * ListAllUpdatePolygons   | JSON String  | Periodic sync of all polygons
 * 
 * Payload Structure (PolygonPayload):
 * {
 *     "Id": "polygon-1",
 *     "Location": [
 *         { "Lat": 40.7128, "Lng": -74.0060 },
 *         { "Lat": 40.7580, "Lng": -73.9855 },
 *         ...
 *     ],
 *     "AreaM2": 1234567.89,
 *     "PerimeterM": 5432.10
 * }
 * 
 * ListAllUpdatePolygons Payload Structure:
 * {
 *     "PolygonList": [
 *         { polygon payload },
 *         { polygon payload },
 *         ...
 *     ]
 * }
 * 
 * ================================================================================
 * LIFECYCLE FLOW
 * ================================================================================
 * 
 * Page Load (OutSystems)
 *     ↓
 * Web Block OnReady Event Triggered
 *     ↓
 * Execute Page OnReady Logic
 *     ↓
 * Call initializeGoogleMapsShapeManager($parameters, $actions)
 *     ├─ Validates parameters
 *     └─ Stores references for later use
 *     ↓
 * Call loadGoogleMapsAPI()
 *     ├─ Loads Google Maps API script
 *     ├─ Initializes map instance
 *     ├─ Creates toolbar (if Editable)
 *     ├─ Loads initial polygons (if provided)
 *     └─ Marks initialization complete
 *     ↓
 * User Interaction (Drawing, Editing, Dragging)
 *     ├─ Drawing: startDrawing() → addDrawingPoint() → finishPolygonDrawing()
 *     ├─ Editing: Polygon events bind to notifyPolygonUpdated()
 *     ├─ Dragging: dragend listener calls notifyPolygonUpdated()
 *     └─ Deleting: removePolygonById() → DeletePolygon action
 *     ↓
 * Periodic Updates
 *     ├─ Debounced updatePolygons() calls ListAllUpdatePolygons action
 *     └─ Updates OutSystems with current polygon state
 * 
 * ================================================================================
 * DEBUGGING & TROUBLESHOOTING
 * ================================================================================
 * 
 * Problem: "GoogleMapsShapeManager.js not loaded"
 * Solution:
 *   1. Verify script is added to Scripts folder in ODC application
 *   2. Check JavaScript reference in web block properties
 *   3. Ensure script loads before Page OnReady executes
 *   4. Check browser console for 404 or loading errors
 * 
 * Problem: "Invalid parameters provided to GoogleMapsShapeManager"
 * Solution:
 *   1. Verify all required $parameters are set
 *   2. Check parameter values in Page OnReady debug
 *   3. Ensure WigetId matches actual map container element ID
 *   4. Validate API key is correct and enabled for Maps JavaScript API
 * 
 * Problem: "Failed to load Google Maps API"
 * Solution:
 *   1. Check API key is valid in Google Cloud Console
 *   2. Enable Maps JavaScript API in Google Cloud Console
 *   3. Verify API key restrictions don't block your domain
 *   4. Check browser console for specific error message
 * 
 * Problem: Map not appearing or blank
 * Solution:
 *   1. Verify map container element (WigetId) exists in DOM
 *   2. Ensure container has CSS height/width defined
 *   3. Check browser console for errors
 *   4. Verify Google Maps API loaded successfully (check Network tab)
 * 
 * Problem: Events (CreatePolygon, etc.) not firing
 * Solution:
 *   1. Verify actions are defined and available
 *   2. Check Page OnReady code includes action references
 *   3. Verify Editable parameter is true for drawing/editing
 *   4. Check browser console for action call errors
 * 
 * ================================================================================
 * BEST PRACTICES
 * ================================================================================
 * 
 * ✓ DO:
 *   - Call initializeGoogleMapsShapeManager() BEFORE loadGoogleMapsAPI()
 *   - Store result of initializeGoogleMapsShapeManager() to verify success
 *   - Wrap Page OnReady code in error handling (try-catch or conditionals)
 *   - Use descriptive parameter names ($parameters.latitude, not $parameters.x)
 *   - Validate $actions exist before using them
 *   - Keep all map logic in external JavaScript file
 *   - Use debouncing for frequent updates (updatePolygonsDebounced)
 * 
 * ✗ DON'T:
 *   - Call functions before initializeGoogleMapsShapeManager()
 *   - Put auto-executing code in external JavaScript file
 *   - Modify GoogleMapsShapeManager.js global variables directly
 *   - Create multiple map instances or call loadGoogleMapsAPI() multiple times
 *   - Forget to provide all required $parameters
 *   - Skip error handling in Page OnReady
 *   - Use $parameters directly in exported functions (pass explicitly instead)
 * 
 * ================================================================================
 * EXAMPLE: COMPLETE WEB BLOCK SETUP
 * ================================================================================\n\n// Web Block Properties:\n// - Name: GoogleMapsShapeManagerBlock\n// - Responsive: Yes\n// - JavaScript References: /Scripts/GoogleMapsShapeManager.js\n//\n// Web Block Parameters (Inputs):\n//   - latitude: Decimal (0)\n//   - longitude: Decimal (0)\n//   - api: Text (required)\n//   - WigetId: Text (\"map-container\")\n//   - Zoom: Integer (13)\n//   - ... (all other parameters)\n//\n// Web Block Actions (Outputs):\n//   - CreatePolygon(payload: Text)\n//   - UpdatePolygon(payload: Text)\n//   - DeletePolygon(payload: Text)\n//   - ListAllUpdatePolygons(payload: Text)\n//\n// Web Block HTML:\n//   <div id=\"map-container\" style=\"width: 100%; height: 600px;\"></div>\n//\n// Web Block On Ready Event:\n//   (Execute OPTION A code from \"PAGE ONREADY CODE\" section above)\n//\n// Usage in Parent Page:\n//   <GoogleMapsShapeManagerBlock\n//       latitude={PageVars.MapLatitude}\n//       longitude={PageVars.MapLongitude}\n//       api={Settings.GoogleMapsAPIKey}\n//       WigetId=\"map-container\"\n//       Zoom={15}\n//       Editable={true}\n//       Draggable={true}\n//       OnCreatePolygon={CreatePolygonAction}\n//       OnUpdatePolygon={UpdatePolygonAction}\n//       OnDeletePolygon={DeletePolygonAction}\n//       OnListAllUpdatePolygons={SyncPolygonsAction}\n//   />\n\n================================================================================\n*/\n