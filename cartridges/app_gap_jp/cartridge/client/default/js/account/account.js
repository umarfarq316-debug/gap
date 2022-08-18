"use strict";

/**
 * @module account/account.js
 * @description Customer account dashboard page
 */

module.exports = {
    /**
     * @method getPaymentMethods
     * @description Get payment methods for the customer
     * @param {Object} $ - jQuery
     */
    getPaymentMethods: function () {

        $(".payments-header").on("click", function (e) {
            e.preventDefault();

            var url = $(".view-payments").attr("href");
            var $paymentHeader = $(this);

            // checks if ajax call is already made
            // if not, make ajax call and set the flag to true
            if (!$paymentHeader.data("async")) {
                $.spinner().start();

                $.ajax({
                    url: url,
                    type: "get",
                    success: function (res) {
                        // gets default payment from the response
                        // and appends to the payment method section in the account dashboard page
                        var defaultPaymentCard = $(res).find(".paymentInstruments .selected");
                        if (defaultPaymentCard.length) {
                            var cardInfo = defaultPaymentCard.find(".card-info-group");
                            var billinginfo = defaultPaymentCard.find(".billing-info-group");

                            $("#paymentsCard").empty().append(cardInfo).append(billinginfo);
                        } else {
                            // determines the error is service error or empty payment list and displays it
                            var $errorCard= $(res).find(".h3.service-error").length ? $(".service-error-card") : $(".empty-list-card");

                            $errorCard.removeClass("d-none");
                            $(".view-payments").addClass("d-none");
                        }

                        $paymentHeader.data("async", "true");
                        $.spinner().stop();
                    },
                    error: function () {
                        // displays generic service error
                        $(".service-error-card").removeClass("d-none");
                        $(".view-payments").addClass("d-none");

                        $paymentHeader.data("async", "true");
                        $.spinner().stop();
                    }
                });
            }
        });
    }
};
