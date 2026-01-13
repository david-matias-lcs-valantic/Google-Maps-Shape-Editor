/**
 * ════════════════════════════════════════════════════════════════════════════════
 * PAGE ONREADY INITIALIZATION CODE - ENHANCED VERSION
 * OutSystems ODC - Google Maps Shape Editor
 * ════════════════════════════════════════════════════════════════════════════════
 * 
 * LOCATION: Web Block → Events → Page OnReady → JavaScript Expression
 * 
 * IMPROVEMENTS:
 * - Action instances created with proper error handling
 * - Action logging for debugging
 * - Graceful fallbacks for missing actions
 * - Action availability verification
 * ════════════════════════════════════════════════════════════════════════════════
 */
(function() {
    // STEP 1: Verify GoogleMapsShapeEditor library is loaded
    if (typeof initializeGoogleMapsShapeEditor !== 'function') {
        console.error('❌ GoogleMapsShapeEditor.js not loaded');
        alert('Error: Google Maps Shape Editor library not initialized');
        return;
    }

    try {
        // STEP 2: Prepare parameters object with all values from $parameters
        const parameters = {
            latitude: $parameters.latitude,
            longitude: $parameters.longitude,
            api: $parameters.api,
            WigetId: $parameters.WigetId,
            Zoom: $parameters.Zoom,
            BasicMapType: $parameters.BasicMapType || 'roadmap',
            HidePOI: $parameters.HidePOI || false,
            Draggable: $parameters.Draggable || false,
            Editable: $parameters.Editable || false,
            StartPolygons: $parameters.StartPolygons || null,
            CloseThresholdMeters: $parameters.CloseThresholdMeters || 15,
            StrokeColor: $parameters.StrokeColor || '#1a73e8',
            StrokeWeight: $parameters.StrokeWeight || 2,
            FillColor: $parameters.FillColor || '#1a73e8',
            FillOpacity: $parameters.FillOpacity || 0.35,
            ShowRemovePolygonMessagem: $parameters.ShowRemovePolygonMessagem || false,
            ShowConsoleLogs: $parameters.ShowConsoleLogs || false // New validation
        };

        // Helper function for conditional logging
        const log = parameters.ShowConsoleLogs ? console.log.bind(console) : () => {};
        const warn = parameters.ShowConsoleLogs ? console.warn.bind(console) : () => {};
        const error = parameters.ShowConsoleLogs ? console.error.bind(console) : () => {};

        // STEP 3: Create action instances with proper encapsulation and error handling
        const actions = {

            MapInitialized: (typeof $actions.MapInitialized === 'function')
                ? function(mapInstance) {
                    try {
                        log('📤 [MapInitialized] Calling OutSystems action with map instance');
                        const result = $actions.MapInitialized(mapInstance);
                        log('✓ [MapInitialized] Action completed successfully');
                        return result;
                    } catch (err) {
                        error('❌ [MapInitialized] Action failed:', err.message || err);
                        throw err;
                    }
                }
                : function(mapInstance) {
                    warn('⚠️ [MapInitialized] Action not available (null). Map instance would have been passed:', mapInstance);
                },
            
            CreatePolygon: (typeof $actions.CreatePolygon === 'function')
                ? function(payload) {
                    try {
                        log('📤 [CreatePolygon] Calling OutSystems action with payload:', JSON.parse(payload));
                        const result = $actions.CreatePolygon(payload);
                        log('✓ [CreatePolygon] Action completed successfully');
                        return result;
                    } catch (err) {
                        error('❌ [CreatePolygon] Action failed:', err.message || err);
                        throw err;
                    }
                }
                : function(payload) {
                    warn('⚠️ [CreatePolygon] Action not available (null). Payload would have been:', JSON.parse(payload));
                },
            
            UpdatePolygon: (typeof $actions.UpdatePolygon === 'function')
                ? function(payload) {
                    try {
                        log('📤 [UpdatePolygon] Calling OutSystems action with payload:', JSON.parse(payload));
                        const result = $actions.UpdatePolygon(payload);
                        log('✓ [UpdatePolygon] Action completed successfully');
                        return result;
                    } catch (err) {
                        error('❌ [UpdatePolygon] Action failed:', err.message || err);
                        throw err;
                    }
                }
                : function(payload) {
                    warn('⚠️ [UpdatePolygon] Action not available (null). Payload would have been:', JSON.parse(payload));
                },
            
            DeletePolygon: (typeof $actions.DeletePolygon === 'function')
                ? function(payload) {
                    try {
                        log('📤 [DeletePolygon] Calling OutSystems action with payload:', JSON.parse(payload));
                        const result = $actions.DeletePolygon(payload);
                        log('✓ [DeletePolygon] Action completed successfully');
                        return result;
                    } catch (err) {
                        error('❌ [DeletePolygon] Action failed:', err.message || err);
                        throw err;
                    }
                }
                : function(payload) {
                    warn('⚠️ [DeletePolygon] Action not available (null). Payload would have been:', JSON.parse(payload));
                },
            
            ListAllUpdatePolygons: (typeof $actions.ListAllUpdatePolygons === 'function')
                ? function(payload) {
                    try {
                        log('📤 [ListAllUpdatePolygons] Calling OutSystems action with payload:', JSON.parse(payload));
                        const result = $actions.ListAllUpdatePolygons(payload);
                        log('✓ [ListAllUpdatePolygons] Action completed successfully');
                        return result;
                    } catch (err) {
                        error('❌ [ListAllUpdatePolygons] Action failed:', err.message || err);
                        throw err;
                    }
                }
                : function(payload) {
                    warn('⚠️ [ListAllUpdatePolygons] Action not available (null). Payload would have been:', JSON.parse(payload));
                }
        };

        // STEP 3.5: Verify which actions are available
        log('═══════════════════════════════════════════════════════════════');
        log('📋 OUTSYSTEMS ACTIONS AVAILABILITY CHECK');
        log('═══════════════════════════════════════════════════════════════');
        
        const actionNames = ['MapInitialized', 'CreatePolygon', 'UpdatePolygon', 'DeletePolygon', 'ListAllUpdatePolygons'];
        const availableActions = [];
        const unavailableActions = [];
        
        actionNames.forEach(actionName => {
            if (typeof $actions[actionName] === 'function') {
                log(`✓ ${actionName}: AVAILABLE`);
                availableActions.push(actionName);
            } else {
                log(`✗ ${actionName}: NOT AVAILABLE`);
                unavailableActions.push(actionName);
            }
        });
        
        log('═══════════════════════════════════════════════════════════════');
        log(`📊 Status: ${availableActions.length}/${actionNames.length} actions available`);
        
        if (unavailableActions.length > 0) {
            warn(`⚠️  Missing actions: ${unavailableActions.join(', ')}`);
            warn('   Map will work but these events will not sync to OutSystems');
        }
        
        if (availableActions.length === 0) {
            warn('⚠️  WARNING: No actions available!');
        } else {
            log(`✓ Ready: ${availableActions.join(', ')}`);
        }
        log('═══════════════════════════════════════════════════════════════');

        // STEP 4: Initialize the GoogleMapsShapeEditor module
        log('🔧 Initializing GoogleMapsShapeEditor...');
        const initSuccess = initializeGoogleMapsShapeEditor(parameters, actions);
        
        if (!initSuccess) {
            error('❌ Failed to initialize - invalid parameters');
            error('Required parameters:', {
                latitude: parameters.latitude,
                longitude: parameters.longitude,
                api: parameters.api ? '***' : 'MISSING',
                WigetId: parameters.WigetId,
                Zoom: parameters.Zoom
            });
            return;
        }

        // STEP 5: Load Google Maps API and initialize the map
        log('🗺️  Loading Google Maps API...');
        loadGoogleMapsAPI();

        log('✅ Google Maps Shape Editor initialized successfully');
        log('🎯 Ready for user interaction');

    } catch (error) {
        error('❌ Exception during initialization:', error);
        error('Stack:', error.stack);
        alert('Error initializing map: ' + (error.message || 'Unknown error'));
    }
})();

/**
 * ════════════════════════════════════════════════════════════════════════════════
 * WHAT THIS CODE DOES
 * ════════════════════════════════════════════════════════════════════════════════
 * 
 * 1. VERIFIES
 *    - GoogleMapsShapeEditor library is loaded
 *    - All required parameters are present
 *    - OutSystems actions are available
 * 
 * 2. PREPARES
 *    - Parameters object with default values
 *    - Action instances with logging and error handling
 *    - Graceful fallbacks for missing actions
 * 
 * 3. INITIALIZES
 *    - Injects parameters and actions into module
 *    - Loads Google Maps API
 *    - Creates map instance
 *    - Sets up toolbar (if Editable=true)
 *    - Loads initial polygons (if provided)
 * 
 * ════════════════════════════════════════════════════════════════════════════════
 * HOW ACTIONS ARE INSTANCED
 * ════════════════════════════════════════════════════════════════════════════════
 * 
 * Each action is wrapped in a function instance:
 * 
 * CreatePolygon: function(payload) {
 *     try {
 *         console.log('📤 [CreatePolygon] Calling...', payload);
 *         return $actions.CreatePolygon(payload);  ← Calls actual OutSystems action
 *     } catch (err) {
 *         console.error('❌ [CreatePolygon] Failed:', err);
 *         throw err;
 *     }
 * }
 * 
 * Benefits:
 * ✓ Logging for debugging (what/when/why)
 * ✓ Error handling with proper stack traces
 * ✓ Graceful fallbacks if action not available
 * ✓ Each action has its own error context
 * ✓ Can be extended with additional logic later
 * 
 * ════════════════════════════════════════════════════════════════════════════════
 * CONSOLE OUTPUT EXAMPLE
 * ════════════════════════════════════════════════════════════════════════════════
 * 
 * When page loads:
 *   ═══════════════════════════════════════════════════════════════
 *   📋 OUTSYSTEMS ACTIONS AVAILABILITY CHECK
 *   ═══════════════════════════════════════════════════════════════
 *   ✓ CreatePolygon: AVAILABLE
 *   ✓ UpdatePolygon: AVAILABLE
 *   ✓ DeletePolygon: AVAILABLE
 *   ✓ ListAllUpdatePolygons: AVAILABLE
 *   ═══════════════════════════════════════════════════════════════
 *   📊 Status: 4/4 actions available
 *   ✓ Ready: CreatePolygon, UpdatePolygon, DeletePolygon, ListAllUpdatePolygons
 *   ═══════════════════════════════════════════════════════════════
 * 
 * When user draws polygon:
 *   📤 [CreatePolygon] Calling OutSystems action with payload: {...}
 *   ✓ [CreatePolygon] Action completed successfully
 * 
 * If action fails:
 *   📤 [CreatePolygon] Calling OutSystems action with payload: {...}
 *   ❌ [CreatePolygon] Action failed: Error message
 * 
 * ════════════════════════════════════════════════════════════════════════════════
 */
