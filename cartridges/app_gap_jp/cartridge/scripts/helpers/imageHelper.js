"use strict";

var Logger = require("dw/system/Logger");
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");

module.exports = {
    getUrl: function (image, type) {
        var result = {
            mobile: image,
            tablet: image,
            desktop: image
        };

        try {
            if (type) {
                var imageConfig = preferenceHelper.getBrandValueFromJson("imageConfig");

                if (Object.prototype.hasOwnProperty.call(imageConfig, type)) {
                    var config = imageConfig[type];
                    if (config.desktop && config.desktop.width) {
                        result.desktop = image + "?q=h&w=" + config.desktop.width;
                        result.mobile = result.tablet = result.desktop;
                    }
                    if (config.tablet && config.tablet.width) {
                        result.tablet = image + "?q=h&w=" + config.tablet.width;
                        result.mobile = result.tablet;
                    }
                    if (config.mobile && config.mobile.width) {
                        result.mobile = image + "?q=h&w=" + config.mobile.width;
                    }
                }
            }
        } catch (e) {
            Logger.error("[imageHelper.js] Failed to parse imageConfig!");
        }

        return result;
    }
};
