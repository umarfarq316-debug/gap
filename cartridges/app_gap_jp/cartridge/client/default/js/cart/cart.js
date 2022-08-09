"use strict";
/**
 * @module cart.js
 * module contains UI logic for cart pages
 */
var toggleElement = require("../components/toggleElement");

module.exports = function () {
    //show modal
    toggleElement.toggleElement("click", "show", ".remove-product-line", "#removeProductModalMiniCart");

    //closes modal if clicked on cancel or X
    toggleElement.toggleElement("click", "hide", "button[data-dismiss]", "#removeProductModalMiniCart, #removeProductModalCart");

    $("body").on("cart:beforeUpdate", function (e) {
        e.preventDefault();

        $("#removeProductModalMiniCart, #removeProductModalCart").modal("hide");
    });

    //Scrolls the user to focus the promo code input field
    $(".sticky-footer .sticky-promo-code").on("click", function (e) {
        e.preventDefault();
        $(".promo-code-input input").trigger("focus");
    });

    //show toast message after product is removed
    $("body").off("cart:update").on("cart:update", function (e, data) {
        e.preventDefault();

        if ($(".add-to-cart-messages").length === 0) {
            $("body").append(
                "<div class=\"add-to-cart-messages\"></div>"
            );
        }

        $(".add-to-cart-messages").append(
            "<div class=\"alert " + "alert-remove" + " add-to-basket-alert text-center\" role=\"alert\">"
            + data.message
            + "</div>"
        );

        setTimeout(function () {
            $(".add-to-cart-messages").remove();
        }, 5000);

        //To handle Free Shipping countdown after user changes quantity
        var subTotal = data.totals.subTotal.substring(1).split(",").join("");
        var shippingCost = data.totals.totalShippingCost.substring(1).split(",").join("");
        var shippingValue = $(".shipping-qualified").attr("shippingCost");
        var formatedValue;

        $(".qualified-text").hide();
        $(".result-error").empty();
        $(".result-success, .result-error, .result-error-show").addClass("d-none");

        if (shippingCost == 0) {
            $(".result-success").removeClass("d-none");
        }
        else {
            $(".result-error-show, .result-error").removeClass("d-none");
            formatedValue = (shippingValue - subTotal).toString().replace(/\B(?<!\.\d*)(?=(\d{3})+(?!\d))/g, ",");
            $(".result-error").text(formatedValue);
        }
    });
};
