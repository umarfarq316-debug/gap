"use strict";

/**
 * @module checkout.js
 * module contains UI logic for checkout pages
 */

var processInclude = require("base/util");

$(document).ready(function () {
    // form handler
    processInclude(require("./components/formHandler"));

    // checkout main includes
    processInclude(require("base/checkout/checkout"));
    processInclude(require("./components/inputFields"));
    processInclude(require("./checkout/checkout"));
});
