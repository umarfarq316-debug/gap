"use strict";

/**
 * @module productDetail.js
 * @requires jQuery
 * This module contains the client logic for the product detail page.
 */

window.jQuery = window.$ = require("jquery");
var processInclude = require("base/util");

$(document).ready(function () {
    //bootstrap modules
    require("bootstrap/js/src/carousel.js");

    //PDP client script includes
    processInclude(require("base/product/detail"));
});
