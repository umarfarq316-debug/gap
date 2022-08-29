"use strict";

/**
 * @namespace Product
 */

var server = require("server");
var preferences = require("*/cartridge/scripts/helpers/preference");

server.extend(module.superModule);

/**
 * Product-Show : In this endpoint configuration of social icons are retrieved and set in viewData
 * @name Base/Product-Show
 * @function
 * @memberof Product
 */
server.append("Show", function (req, res, next) {
    var viewData = res.getViewData();
    var socialPreferences = preferences.getBrandValueFromJson("productSharingConfigs");
    viewData.socialIcons = socialPreferences;
    res.setViewData(viewData);

    return next();
});

module.exports = server.exports();
