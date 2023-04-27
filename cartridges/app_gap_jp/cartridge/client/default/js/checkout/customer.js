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
            $.spinner().stop();
            // Get the offset top position of the div to scroll to
            var scrollPos = $(".checkout-container .customer-section").offset().top;

            // Animate the scroll to the div's position over 500 milliseconds
            $("html, body").animate({ scrollTop: scrollPos }, 500);
        });
    }

};

$(document).ready(function () {
    if ($(".checkout-container .customer-section").length > 0) {
        var scrollPos = $(".checkout-container .customer-section").offset().top;
        // Animate the scroll to the div's position over 500 milliseconds
        $("html, body").animate({ scrollTop: scrollPos }, 500);
    }
});
