"use strict";

var LazyLoad = require("vanilla-lazyload");

module.exports = function () {
    var lazyInstance = new LazyLoad({
        use_native: true
    });

    $("body").on("minicart:updated", function () {
        lazyInstance.update();
    });

    $("body").on("product:afterAddToCart", function () {
        lazyInstance.update();
    });

    $("body").on("product:afterRemoveFromWishlist", function () {
        lazyInstance.update();
    });
};

