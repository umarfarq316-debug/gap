"use strict";

var LazyLoad = require("vanilla-lazyload");

module.exports = function () {
    new LazyLoad({
        use_native: true
    });
};
