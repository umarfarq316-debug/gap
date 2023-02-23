"use strict";

/**
 * @function
 * @name getOptimizelyConfigData
 * @description Returns the Optimizely configuration data
 * @param {Object} requestHttpPath - The current request HTTP path
 * @returns {Object} configData - The Optimizely configuration data
 */
function getOptimizelyConfigData(requestHttpPath) {
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var isOptimizelyEnabled = preferenceHelper.getValue("enableOptimizely");
    var configData = {};

    // If Optimizely is enabled, then set the script URL
    // If Optimizely is not enabled, then do not set the script URL
    if (isOptimizelyEnabled) {
        var isOptimizelyAllowed = isOptimizelyEnabled;
        var optimizelyScripts = preferenceHelper.getBrandValueFromJson("optimizelyScripts");
        var notApplicablePageTypes = preferenceHelper.getValue("notApplicablePageTypesForOptimizely");

        var optimizelyScriptUrl = optimizelyScripts && optimizelyScripts.scriptUrl ? optimizelyScripts.scriptUrl : null;

        // Check if the current request HTTP path is not applicable for Optimizely
        // If so, do not allow Optimizely to run on the page
        // This is to prevent Optimizely from running on pages that are not supported by Optimizely
        // For example, the cart page
        // If the current request HTTP path is not applicable for Optimizely, then set isOptimizelyAllowed to false
        // If the current request HTTP path is applicable for Optimizely, then set isOptimizelyAllowed to true
        if (notApplicablePageTypes.some(function (param) { return requestHttpPath.indexOf(param) >= 0; }) || optimizelyScriptUrl == null) {
            isOptimizelyAllowed = false;
        }

        // If Optimizely is allowed to run on the page, then set the script URL
        // If Optimizely is not allowed to run on the page, then do not set the script URL
        if (isOptimizelyAllowed && optimizelyScriptUrl) {
            configData = {
                enabled: isOptimizelyEnabled,
                scriptUrl: optimizelyScriptUrl,
                allowed: isOptimizelyAllowed
            };
        } else {
            configData = {
                enabled: isOptimizelyEnabled,
                allowed: isOptimizelyAllowed
            };
        }
    } else {
        configData = {
            enabled: isOptimizelyEnabled,
            allowed: isOptimizelyEnabled
        };
    }

    return configData;
}

module.exports = {
    getOptimizelyConfigData: getOptimizelyConfigData
};
