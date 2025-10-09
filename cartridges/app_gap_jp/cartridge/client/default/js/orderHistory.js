"use strict";

var processInclude = require("./util");

$(document).ready(function () {
    processInclude(require("./orderHistory/orderHistory"));
    processInclude(require("./orderHistory/orderCancel"));
});
