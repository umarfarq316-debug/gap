"use strict";

/**
 * @namespace StaffStyling
 */

var server = require("server");

/**
 * StaffStyling-GaiaxShowAll
 */
server.get("GaiaxShowAll", function (req, res, next) {
    res.render("/gaiax/showAll");

    next();
});

/**
 * StaffStyling-GaiaxShowThumbnail
 */
server.get("GaiaxShowThumbnail", function (req, res, next) {
    res.render("/gaiax/showThumbnail");

    next();
});

/**
 * StaffStyling-GaiaxShowStaff :
 */
server.get("GaiaxShowStaff", function (req, res, next) {
    res.render("/gaiax/showStaff");

    next();
});

module.exports = server.exports();

