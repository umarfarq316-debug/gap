"use strict";

/**
 * @module plpflags.js
 * @description This module contains the flags decorator for the product model.
 * */

//API includes
var Resource = require("dw/web/Resource");

// Helper function to get the marketing flags and organize them by the position number
function getMarketingFlags(product) {
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var LinkedHashSet = require("dw/util/LinkedHashSet");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var productHelpers = require("*/cartridge/scripts/helpers/productHelpers");
    var flags = new LinkedHashSet();
    var flagConfig = productHelpers.getCustomAttribute(product, "gapIncMarketingFlags");
    var CustomObjectMgr = require("dw/object/CustomObjectMgr");
    // var marketingFlagsConfigObj = CustomObjectMgr.getCustomObject("gapIncMarketingFlagsConfig", "ID") ? CustomObjectMgr.getCustomObject("gapIncMarketingFlagsConfig", "ID") : {};
    var marketingFlagsConfigObj = CustomObjectMgr.getCustomObject("gapIncMarketingFlagsConfig", "ID");
    var flagColorConfig = {};
    if (marketingFlagsConfigObj) {
        flagColorConfig = marketingFlagsConfigObj.custom ? marketingFlagsConfigObj.custom.ConfigJSON : {};
    }
    var brand = BrandHelper.getActiveBrandId();

    if (flagConfig !== null) {
        var flagObject = JSONHelper.parse(flagConfig);
        var keys = Object.keys(flagObject);
        var Site = require('dw/system/Site');
        var today = Site.getCalendar().time;
        for (var i= 0; i < keys.length; i++) {
            var key = keys[i];

            //check for valid date
            var startDate = flagObject[key].startDate ? new Date(flagObject[key].startDate) : today;
            var endDate = flagObject[key].endDate ? new Date(flagObject[key].endDate) : today;

            if (today.getTime() >= startDate.getTime() && today.getTime() <= endDate.getTime()) {
                // If the flag is active, set it as the active flag and break the loop
                var activeFlag = key;
                if (flagObject[activeFlag]) {
                    flagObject = flagObject[activeFlag];
                }
                // Get position, if no position configured then shown at the last position
                var position = flagObject.position ? flagObject.position : keys.length ;

                // Get marketingFlag flag value
                var flagValue = flagObject.marketingFlag;

                // Get color value to style the flag from product attribute or fallback to default color code if no color configured
                var colorConfig = flagColorConfig ? JSONHelper.parse(flagColorConfig)[brand] : null;
                var textColor = colorConfig != null && !empty(colorConfig[flagValue]) && !empty(colorConfig[flagValue].fontColor)
                    ? colorConfig[flagValue].fontColor : Resource.msg("product.flag.color.default", "product", null);

                // Get border color value to style the flag from product attribute or fallback to default transparent border color
                var borderColor = colorConfig != null && !empty(colorConfig[flagValue]) && !empty(colorConfig[flagValue].borderColor)
                    ? colorConfig[flagValue].borderColor : Resource.msg("product.flag.border.transparent", "product", null);

                flags.add({
                    position : position,
                    value: flagValue,
                    color: textColor,
                    borderColor : borderColor
                });
                // sort flags based on position
                var sortedFlags = flags.length > 0 ? flags.toArray().sort((a, b) => { return a.position - b.position;}) : flags;
                return sortedFlags;
                break;
            }

        }
    }
}

module.exports = function (object, apiProduct) {
    // Add the marketing flags to the product object
    Object.defineProperty(object, "marketingFlags", {
        enumerable: true,
        value: getMarketingFlags(apiProduct)
    });
};
