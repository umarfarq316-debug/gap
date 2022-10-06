"use strict";

var processInclude = require("./util");

$(document).ready(function () {
    processInclude(require("./components/addressBook"));
    processInclude(require("./components/inputFields"));
});
