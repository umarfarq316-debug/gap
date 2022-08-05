"use strict";
/**
 * @module cart.js
 * module contains UI logic for cart pages
 */
var toggleElement = require("../components/toggleElement");

module.exports = function () {
    //show modal
    toggleElement.toggleElement("click", "show", ".remove-product", "#removeProductModal");

    //closes modal if clicked on cancel or X
    toggleElement.toggleElement("click", "hide", "button[data-dismiss]", "#removeProductModal");

    $("body").on("cart:beforeUpdate", function (e) {
        e.preventDefault();

        $("#removeProductModal").modal("hide");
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
    });
};
