"use strict";

var processInclude = require("base/util");

$(document).ready(function () {
    processInclude(require("./login/login"));
    
    // form handler
    processInclude(require("./components/formHandler"));
    processInclude(require("./components/inputFields"));
});
