"use strict";

/**
 * @module productDetail.js
 * @requires jQuery
 * This module contains the client logic for the product detail page.
 */

var processInclude = require("base/util");
require("base/components/spinner");

$(document).ready(function () {
    //bootstrap modules
    require("bootstrap/js/src/carousel.js");

    //PDP client script includes
    processInclude(require("./product/detail"));
    processInclude(require("./product/wishlist"));
    processInclude(require("./wishlist/wishlist"));
    processInclude(require("./product/product"));
    processInclude(require("./product/sizeguide"));
});
