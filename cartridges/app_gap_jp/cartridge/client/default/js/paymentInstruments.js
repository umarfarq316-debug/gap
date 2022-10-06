"use strict";

var processInclude = require("base/util");

$(document).ready(function () {
    processInclude(require("./account/paymentinstrument"));
    processInclude(require("./components/inputFields"));
});

require("base/components/spinner");
