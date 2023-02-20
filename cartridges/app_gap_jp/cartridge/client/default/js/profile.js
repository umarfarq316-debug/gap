"use strict";

var processInclude = require("base/util");

$(document).ready(function () {
    processInclude(require("./profile/profile"));
    processInclude(require("./components/inputFields"));
});
