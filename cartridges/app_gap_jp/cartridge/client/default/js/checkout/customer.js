"use strict";

/**
 * @module checkout/customer.js
 * @description This module contains the functions for manipulation checkout customer section
 */

module.exports = {
    /**
     * @method switchView
     * @memberof module:checkout/customer
     *
     * @description This function is used to switch between customer and guest checkout
     */
    switchView: function () {
        $(document).on("click", ".js-btn-switch-card", function (e) {
            e.preventDefault();
            $.spinner().start();
            var target = $(this).attr("data-card");
            $(this).parents(".customer-card").addClass("d-none");
            $("#" + target).removeClass("d-none");
            $(".ping-row #email").focus();
            $(".ping-row #username").focus();
            $.spinner().stop();
        });
    }

    
};
$(window).on("load", function () {
    $(".ping-row #email").focus();
    $(".ping-row #username").focus();
});
