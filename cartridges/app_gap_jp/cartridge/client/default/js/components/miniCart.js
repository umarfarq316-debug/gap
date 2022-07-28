"use strict";

var base = require("base/components/miniCart");
var cart = require("../cart/cart");

module.exports = function () {
    base();
    cart();

    $(".minicart").off("count:update").on("count:update", function (event, count) {
        if (count && $.isNumeric(count.quantityTotal)) {
            var thresholdQty = $(".minicart .minicart-link").attr("data-max-threshold");
            var displayQuantity = count.quantityTotal > thresholdQty ? parseInt(thresholdQty, 10) + "+" : count.quantityTotal;
            $(".minicart .minicart-quantity").text(displayQuantity);
            $(".minicart .minicart-link").attr({
                "aria-label": count.minicartCountOfItems,
                title: count.minicartCountOfItems
            });
        }
    });
};
