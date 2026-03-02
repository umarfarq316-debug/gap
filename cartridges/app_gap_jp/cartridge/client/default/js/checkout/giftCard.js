"use strict";

module.exports = function () {
    $(document).on('click', '#gift-card-modal-launch-btn', function (e) {
        e.preventDefault();
        $('#checkout-gift-card-modal').modal('show');
    });

    $(document).on("submit", "#gift-card-add-form", function (e) {
        e.preventDefault();
    });

    $(document).on('click', '#giftcard-balance-check-btn', function () {
        var $giftCardForm = $('#gift-card-add-form');
        var $url = $giftCardForm.data('action');
        var $giftCardNumber = $giftCardForm.find('#giftCardNumber').val();
        var $giftCardPin = $giftCardForm.find('#giftCardPin').val();
        var $formData = {
            csrf_token: $("input[name=csrf_token]").val(),
            giftCardNumber: $giftCardNumber,
            giftCardPin: $giftCardPin
        }
        if ($giftCardForm.get(0).checkValidity()) {
            $.spinner().start();
            $.ajax({
                url: $url,
                type: "POST",
                data: $formData,
                dataType: "html",
                success: function (response) {
                    // response.gcAmount
                },
                complete: function () {
                     $.spinner().stop();
                }
            });
        }
    });

    $(document).on('click', '#giftcard-apply-btn', function () {
        //gift card apply
        var $giftCardForm = $('#gift-card-add-form');
        var $url = $giftCardForm.data('action');
        var $giftCardNumber = $giftCardForm.find('#giftCardNumber').val();
        var $giftCardPin = $giftCardForm.find('#giftCardPin').val();
        var $formData = {
            csrf_token: $("input[name=csrf_token]").val(),
            giftCardNumber: $giftCardNumber,
            giftCardPin: $giftCardPin
        }
        if ($giftCardForm.get(0).checkValidity()) {
            $.spinner().start();
            $.ajax({
                url: $url,
                type: "POST",
                data: $formData,
                dataType: "html",
                success: function (response) {
                    // response.gcAmount
                },
                complete: function () {
                     $.spinner().stop();
                }
            });
        }
    });

    $(document).on('click', '.gift-card-remove-button', function () {
        //gift card remove
    });
}