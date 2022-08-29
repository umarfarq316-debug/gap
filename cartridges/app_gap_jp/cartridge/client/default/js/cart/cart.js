"use strict";
/**
 * @module cart.js
 * module contains UI logic for cart pages
 */
var base = require("../product/base");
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

    //show toast message after promo code is removed
    $("body").off("promotion:success").on("promotion:success", function (e, data) {
        e.preventDefault();

        if ($(".remove-coupon-toast-message").length === 0) {
            $("body").append(
                "<div class='remove-coupon-toast-message'></div>"
            );
        }

        if (data.toastMessage) {
            $(".remove-coupon-toast-message").append(
                "<div class='alert alert-remove add-to-basket-alert text-center' role='alert'>"
                + data.toastMessage
                + "</div>"
            );
        }

        setTimeout(function () {
            $(".remove-coupon-toast-message").remove();
        }, 5000);
        $.spinner().stop();
    });

    //show toast message after product is removed
    $("body").off("cart:update").on("cart:update", function (e, data) {
        e.preventDefault();

        if ($(".add-to-cart-messages").length === 0) {
            $("body").append(
                "<div class=\"add-to-cart-messages\"></div>"
            );
        }

        if (data.message) {
            $(".add-to-cart-messages").append(
                "<div class=\"alert " + "alert-remove" + " add-to-basket-alert text-center\" role=\"alert\">"
                + data.message
                + "</div>"
            );
        }

        setTimeout(function () {
            $(".add-to-cart-messages").remove();
        }, 5000);
        $.spinner().stop();

        //Update cart quantity
        var numOfItems = data.numItems || data.basket.numItems;
        $(".item-quantity").text(numOfItems);

        //update shippingCost and FREE if available
        $(".free-shipping-qualified").addClass("d-none");
        $(".shipping-discount-total, .info").empty();
        var shippingCost = data.totals ? data.totals.totalShippingCost : data.basket.totals.totalShippingCost;
        var parseShippingCost = parseInt(shippingCost.substring(1).split(",").join("").trim(), 10);

        if (parseShippingCost !== 0) {
            $(".shipping-discount-total").text(shippingCost);
        } else {
            $(".free-shipping-qualified").removeClass("d-none");
        }

        //To handle Free Shipping countdown after user changes quantity
        var subTotal = data.totals ? data.totals.subTotal.substring(1).split(",").join("") : data.basket.totals.subTotal.substring(1).split(",").join("");
        var subTotalTrim = subTotal.trim();
        var shippingValue = $(".shipping-qualified").attr("shippingCost");
        var parseShippingValue = parseInt(shippingValue, 10);
        var formatedValue;

        $(".qualified-text").hide();
        $(".result-error").empty();
        $(".result-success, .result-error, .result-error-show").addClass("d-none");

        if (parseShippingValue == subTotal || subTotal > parseShippingValue) {
            $(".result-success").removeClass("d-none");
        }
        else {
            $(".result-error-show, .result-error").removeClass("d-none");
            formatedValue = (parseShippingValue - subTotalTrim).toLocaleString();
            $(".result-error").text(formatedValue);
        }
    });

    base.selectAttribute();
    base.colorAttribute();
    base.removeBonusProduct();
    base.selectBonusProduct();
    base.enableBonusProductSelection();
    base.showMoreBonusProducts();
    base.addBonusProductsToCart();
    base.focusChooseBonusProductModal();
    base.trapChooseBonusProductModalFocus();
    base.onClosingChooseBonusProductModal();
};
