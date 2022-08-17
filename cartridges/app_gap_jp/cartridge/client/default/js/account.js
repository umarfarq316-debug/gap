"use strict";

/**
 * @module js/account.js
 * @requires jQuery
 * @description Initializes the account page/dashboard
 */

window.jQuery = window.$ = require("jquery");
var processInclude = require("base/util");

$(document).ready(function () {
    processInclude(require("./account/account"));
});

require("base/components/spinner");
