"use strict";

/**
 * @module checkout.js
 * module contains UI logic for checkout pages
 */

var processInclude = require("base/util");

$(document).ready(function () {
    processInclude(require("./components/inputFields"));
    processInclude(require("./checkout/checkout"));
});
