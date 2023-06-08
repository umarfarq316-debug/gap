"use strict";

var cart = require("../cart/cart");

var updateMiniCart = true;

module.exports = function () {
    cart();

    $(".minicart").on("count:update", function (event, count) {
        if (count && $.isNumeric(count.quantityTotal)) {
            $(".minicart .minicart-quantity").text(count.quantityTotal);
            $(".minicart .minicart-link").attr({
                "aria-label": count.minicartCountOfItems,
                title: count.minicartCountOfItems
            });
        }
    });

    $(document).on("click", '.cart-icon-dark' ,function () {
        $('body').addClass('removeShippingCSS');
    });

    $(document).on("click", '#quickViewModal' ,function () {
        $('body').removeClass('removeShippingCSS');
    });

    $(".minicart").on("mouseenter focusin touchstart", function () {
        if ($(".search:visible").length === 0) {
            return;
        }
        var url = $(".minicart").data("action-url");
        var count = parseInt($(".minicart .minicart-quantity").text(), 10);

        if (count !== 0 && $(".minicart .popover.show").length === 0) {
            if (!updateMiniCart) {
                $(".minicart .popover").addClass("show");
                return;
            }

            $(".minicart .popover").addClass("show");
            $(".minicart .popover").spinner().start();
            $.get(url, function (data) {
                $(".minicart .popover").empty();
                $(".minicart .popover").append(data);
                updateMiniCart = false;
                $.spinner().stop();
                $("body").trigger("minicart:updated");
            });
        }
    });
    $("body").on("touchstart click", function (e) {
        if ($(".minicart").has(e.target).length <= 0) {
            $(".minicart .popover").removeClass("show");
        }
    });
    $(".minicart").on("mouseleave focusout", function (event) {
        if ((event.type === "focusout" && $(".minicart").has(event.target).length > 0)
            || (event.type === "mouseleave" && $(event.target).is(".minicart .quantity"))
            || $("body").hasClass("modal-open")) {
            event.stopPropagation();
            return;
        }
        $(".minicart .popover").removeClass("show");
    });
    $("body").on("change", ".minicart .quantity", function () {
        if ($(this).parents(".bonus-product-line-item").length && $(".cart-page").length) {
            location.reload();
        }
    });
    $("body").on("product:afterAddToCart", function () {
        updateMiniCart = true;
    });
    $("body").on("cart:update", function () {
        updateMiniCart = true;
    });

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
