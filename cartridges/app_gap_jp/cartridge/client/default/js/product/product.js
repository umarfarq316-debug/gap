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

function scrollToReviewsSection() {
    //On click of rating stars on PDP, scroll to reviews section
    if (document.getElementById("pr-reviewsnippet")) {
        document.getElementById("pr-reviewsnippet").onclick = function () {
            document.getElementById("pr-reviewdisplay").scrollIntoView();
        };
    }
}

module.exports = function () {
    productAttributes();
    scrollToReviewsSection();

    $(window).on("resize", debounce(function () {
        productAttributes();
    }, 500));
};
