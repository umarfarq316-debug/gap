"use strict";
var debounce = require("lodash/debounce");
var breakpointUtil = require("../util/breakpoints");

function productAttributes() {
    var breakpointSize  = breakpointUtil.breakpoints.lg;
    var windowWidth = $(window).width();

    if (windowWidth > breakpointSize) {
        if ($(".product-attribute-tabs").length) {
            $(".product-attribute-tabs").tab();
        }
    } else {
        if ($(".tab-content").length) {
            $(".tab-content").collapse("show").addClass("show");
        }
    }

    $(".tabs-br").collapse();
}

module.exports = function () {
    productAttributes();

    $(window).on("resize", debounce(function () {
        productAttributes();
    }, 500));
};
