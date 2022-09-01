"use strict";

/**
 * @module search.js
 *
 * This module contains the client logic for the search result page.
 */

var processInclude = require("base/util");

$(document).ready(function () {
    //Search result page client script includes
    processInclude(require("./search/search"));
    processInclude(require("base/product/quickView"));
    processInclude(require("./product/wishlistHeart"));
    processInclude(require("./wishlist/wishlist"));
});
