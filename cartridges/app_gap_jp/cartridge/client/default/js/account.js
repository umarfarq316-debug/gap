"use strict";

/**
 * @module js/account.js
 * @requires jQuery
 * @description Initializes the account page/dashboard
 */

if (!window.jQuery || !window.$) {
    window.jQuery = window.$ = require("jquery");
}

var processInclude = require("base/util");

$(document).ready(function () {
    processInclude(require("./account/account"));
    processInclude(require("./checkout/customer"));
});

require("base/components/spinner");
