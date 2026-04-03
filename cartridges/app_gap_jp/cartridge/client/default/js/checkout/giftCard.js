"use strict";
var frontendUtils = require("../util/frontendUtils");

module.exports = function () {
    $(document).on('click', '#gift-card-modal-launch-btn', function (e) {
        e.preventDefault();
        $('#checkout-gift-card-modal').modal('show');
    });

    $(document).on("submit", "#gift-card-add-form", function (e) {
        e.preventDefault();
    });

    $(document).on('click', '#giftcard-balance-check-btn', function () {
        var $modal = $('#checkout-gift-card-modal');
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
            $modal.spinner().start();
            $.ajax({
                url: $url,
                type: "POST",
                data: $formData,
                dataType: "json",
                success: function (response) {
                    if(response.success && response.balance) {
                        $('#gift-card-add-form').addClass('d-none');
                        $('#giftcard-balance-details').removeClass('d-none');
                        $('#applied-giftcard-number').text('*'.repeat(16 - response.giftCardNumber.length) + response.giftCardNumber);
                        $('#applied-giftcard-balance').text(response.balance + ' 円');
                        $('#applied-giftcard-expiry').text(frontendUtils.formatISOLikeDateToJPDate(response.expiry_date));
                        $('#return-to-checkout').text('適用しないで購入手続きへ戻る');
                    }
                },
                complete: function () {
                     $modal.spinner().stop();
                }
            });
        }
    });

    $(document).on('click', '#giftcard-apply-btn', function () {
        var $modal = $('#checkout-gift-card-modal');
        var url = $(this).data('url');
        var $giftCardForm = $('#gift-card-add-form');
        var giftCardNumber = $('#giftCardNumber').val();
        var giftCardPin = $('#giftCardPin').val();
        var $formData = {
            csrf_token: $("input[name=csrf_token]").val(),
            giftCardNumber: giftCardNumber,
            giftCardPin: giftCardPin
        }
        $modal.spinner().start();
        $.ajax({
            url: url,
            type: "POST",
            data: $formData,
            dataType: "json",
            success: function (response) {
                $('#applied-gift-cards').empty().append(response.renderedTemplate);
                var $giftCardAmountValue = parseInt(response.giftCardAmount.replace(/[^\d]/g, ''), 10);
                var $remainingBalanceAmount = parseInt(response.differencePayment.replace(/[^\d]/g, ''), 10);
                if ($giftCardAmountValue > 0) {
                    $('#giftcard-summary-total').removeClass('d-none');
                    if (response.giftCardAmount) {
                        $('#giftcard-amount').text(response.giftCardAmount);
                    }
                    if (response.differencePayment) {
                        $('#difference-payment-amount').text(response.differencePayment);
                    }
                    $('.paypay-option-wrap').addClass('paypay-payment-disabled');
                }
                if (!$remainingBalanceAmount > 0) {
                    $('.credit-card-new-wrap').addClass('payment-disabled');
                }
                $giftCardForm[0].reset();
                $giftCardForm.removeClass('d-none');
                $('#giftcard-balance-details').addClass('d-none');
                $('#return-to-checkout').text('購入手続きへ戻る');
                $modal.modal('hide');
            },
            complete: function () {
                $modal.spinner().stop();
            }
        });
    });

    $(document).on('click', '.gift-card-remove-button', function () {
        var $appliedGiftCard = $('#applied-gift-cards');
        var $url = $appliedGiftCard.data('action');
        var $giftCardNumber = $(this).closest('.gift-card-details').data('giftcardnumber');
        var $uuid = $(this).closest('.gift-card-details').data('uuid');
        var $queryString = {
            giftCardNumber: $giftCardNumber,
            uuid: $uuid
        };
        $url = frontendUtils.appendToUrl($url, $queryString);

        $.spinner().start();
        $.ajax({
            url: $url,
            type: "GET",
            dataType: "json",
            success: function (response) {
                $appliedGiftCard.empty().append(response.renderedTemplate);
                var $giftCardAmountValue = parseInt(response.giftCardAmount.replace(/[^\d]/g, ''), 10);
                var $remainingBalanceAmount = parseInt(response.differencePayment.replace(/[^\d]/g, ''), 10);
                if ($giftCardAmountValue == 0) {
                    $('#giftcard-summary-total').addClass('d-none');
                    $('.paypay-option-wrap').removeClass('paypay-payment-disabled');
                } else {
                    if (response.giftCardAmount) {
                        $('#giftcard-amount').text(response.giftCardAmount);
                    }
                    if (response.differencePayment) {
                        $('#difference-payment-amount').text(response.differencePayment);
                    }
                }
                if ($remainingBalanceAmount > 0) {
                    $('.credit-card-new-wrap').removeClass('payment-disabled');
                }
            },
            complete: function () {
                $.spinner().stop();
            }
        });
    });
}