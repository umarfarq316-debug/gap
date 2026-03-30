"use strict";
var frontendUtils = require("../util/frontendUtils");

//converts compact ISO-like format date to yyyy/mm/dd format
function formatGiftCardExpiryDate(expiryDateStr) {
    var d = new Date(
        expiryDateStr.replace(
            /(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})Z/,
            '$1-$2-$3T$4:$5:00Z'
        )
    );
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
}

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
                        $('#applied-giftcard-expiry').text(formatGiftCardExpiryDate(response.expiry_date));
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
                if (response.giftCardAmount) {
                    $('#giftcard-amount').text(response.giftCardAmount);
                }
                if (response.differencePayment) {
                    $('#difference-payment-amount').text(response.differencePayment);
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
                if (response.giftCardAmount) {
                    $('#giftcard-amount').text(response.giftCardAmount);
                }
                if (response.differencePayment) {
                    $('#difference-payment-amount').text(response.differencePayment);
                }
            },
            complete: function () {
                $.spinner().stop();
            }
        });
    });

    // Gift Card Number (16 digits)
    $(document).on("input", "#giftCardNumber", function () {
        let value = $(this).val().replace(/\D/g, '');
        $(this).val(value.slice(0, 16));
    });

    // Gift Card PIN (4 digits)
    $(document).on("input", "#giftCardPin", function () {
        let value = $(this).val().replace(/\D/g, '');
        $(this).val(value.slice(0, 4));
    });
}