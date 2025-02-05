"use strict";

var processInclude = require("base/util");

document.addEventListener('DOMContentLoaded', function () {
    processInclude(require("./blackBox/blackBoxCart"));
});
