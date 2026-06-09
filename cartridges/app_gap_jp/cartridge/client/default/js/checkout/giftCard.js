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
                        $('#vaultEntries').val(JSON.stringify(response.vaultEntriesResult));
                        $('#balance__lookup__error').addClass('d-none');
                        var $expiryDate = frontendUtils.formatISOLikeDateToJPDate(response.expiry_date);
                        if (response.balance == 0 || new Date($expiryDate) < new Date()) {
                            $('#giftcard-zero-balance-alert').removeClass('d-none');
                        }

                        $('#gcBalanceData').val(JSON.stringify({
                            balance: response.balance,
                            expiry_date: response.expiry_date,
                            gift_card_identifier: response.gift_card_identifier,
                            giftCardNumber: response.giftCardNumber,
                            giftCardPin: response.giftCardPin,
                            response_code: response.response_code
                        }));

                        // if (new Date($expiryDate) < new Date()) {
                        //     $('#expiry-date-error').removeClass('d-none');
                        // }

                        if (response.balance > 0 && new Date($expiryDate) >= new Date()) {
                            $('#gift-card-add-form').addClass('d-none');
                            $('#giftcard-balance-details').removeClass('d-none');
                            var $maskedNum = '*'.repeat(15).match(/.{1,5}/g).join('\u00A0\u00A0');
                            $('#applied-giftcard-number').text($maskedNum + '\u00A0\u00A0' + response.giftCardNumber);
                            $('#applied-giftcard-balance').text(Number(response.balance).toLocaleString('ja-JP') + ' 円');
                            $('#applied-giftcard-expiry').text($expiryDate);
                            $('#return-to-checkout').text('適用しないで購入手続きへ戻る');
                        }
                    } else if (response.result && response.result.error && response.result.isDuplicateGC) {
                        $('#balance__lookup__error').removeClass('d-none').find('.error-text').empty().text('このギフトカードはすでに登録されています。');
                    } else {
                        //$giftCardForm[0].reset();
                        $('#giftcard-zero-balance-alert, #expiry-date-error').addClass('d-none');
                        $('#balance__lookup__error').removeClass('d-none').find('.error-text').empty().text('CARD#(19桁)、またはPIN#(4桁)が正しくありません。ご確認の上もう一度お試しください。');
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
        var $giftCardContainer = $('.checkout-gift-card-section');
        var $maxGiftCardQty = $giftCardContainer.data('gift-card-max-count');
        var giftCardNumber = $('#giftCardNumber').val();
        var vaultEntries = $('#vaultEntries').val();
        var gcBalanceData = JSON.parse($('#gcBalanceData').val() || '{}');
        var $formData = {
            csrf_token: $("input[name=csrf_token]").val(),
            giftCardNumber: giftCardNumber,
            vaultEntries: vaultEntries,
            gcBalance: gcBalanceData.balance,
            gcExpiryDate: gcBalanceData.expiry_date,
            gcIdentifier: gcBalanceData.gift_card_identifier,
            gcResponseCode: gcBalanceData.response_code,
            giftCardPin: gcBalanceData.giftCardPin
        }
        $modal.spinner().start();
        $.ajax({
            url: url,
            type: "POST",
            data: $formData,
            dataType: "json",
            success: function (response) {
                if(!response.result.error && response.result.balanceResponse.gcBalance) {
                    $('#applied-gift-cards').empty().append(response.renderedTemplate);
                    var $giftCardAmountValue = parseInt(response.giftCardAmount.replace(/[^\d]/g, ''), 10);
                    var $remainingBalanceAmount = parseInt(response.differencePayment.replace(/[^\d]/g, ''), 10);
                    if ($giftCardAmountValue > 0) {
                        $('.giftcard-summary-total').removeClass('d-none');
                        if (response.giftCardAmount) {
                            $('.giftcard-amount').text(response.giftCardAmount);
                        }
                        if (response.differencePayment) {
                            $('.difference-payment-amount').text(response.differencePayment);
                            $giftCardContainer.attr('data-remainingamountaftergiftcard', $remainingBalanceAmount);
                        }
                        $('.paypay-option-wrap').addClass('paypay-payment-disabled');
                    }
                    if (!$remainingBalanceAmount > 0) {
                        $('.credit-card-new-wrap').addClass('payment-disabled').removeClass('active');
                        $('input[name="payment-method"]').prop('checked', false);
                        $('.credit-card-selection-new .tab-content, .select-credit-card-text').addClass('d-none');
                        $('#gift-card-modal-launch-btn').addClass('d-none');
                        $('#dwfrm_billing').find('#saved-payment-security-code').removeAttr('required pattern minlength maxlength');
                        $('.order-amount-fulfilled-by-giftcard-alert').removeClass('d-none');
                    }
                    // else {
                    //    $('#creditCardSection').prop('checked', true).trigger('change');
                    //    $('#creditCardSection').closest('.credit-card-new-wrap').addClass('active');
                    // }
                    $('.credit-card-selection-new').removeClass('d-none');
                    $('.credit-card-selection-new .tab-content, .select-credit-card-text').addClass('d-none');
                    $giftCardForm[0].reset();
                    $giftCardForm.removeClass('d-none');
                    $('#giftcard-balance-details').addClass('d-none');
                    $('#return-to-checkout').text('購入手続きへ戻る');
                    var selectedPaymentId = $("input[name='payment-method']:checked").attr("id");
                    if (selectedPaymentId === 'payPaySection') {
                        $('input[name="payment-method"]').prop('checked', false).closest('.paypay-option-wrap').removeClass('active');
                    }

                    if (!response.result.error && response.result.existingCount > ($maxGiftCardQty - 1)) {
                        $('#gift-card-modal-launch-btn').addClass('d-none');
                        $('#giftcard-max-qty-alert').removeClass('d-none');
                    }
                    $('#balance__lookup__error').addClass('d-none');
                    $('#giftcard-zero-balance-alert').addClass('d-none');
                    $modal.modal('hide');
                } else if (response.result.error && response.result.isFullAmountGC) {
                    $modal.spinner().stop();
                    $('#giftcard-zero-balance-alert').removeClass('d-none').text('Already amount covered by giftcard');
                } else if (response.result.error && response.result.isZeroBalanceGC) {
                    $modal.spinner().stop();
                    $('#giftcard-zero-balance-alert').removeClass('d-none');
                } else if (response.result.error && response.result.isDuplicateGC) {
                    $('#gift-card-add-form').removeClass('d-none');
                    $('#giftcard-balance-details').addClass('d-none');
                    $('#balance__lookup__error').removeClass('d-none').find('.error-text').empty().text('このギフトカードは既に適用されています。');
                    $('#giftcard-zero-balance-alert').addClass('d-none');
                }
                $modal.spinner().stop();
            },
            complete: function () {
                $modal.spinner().stop();
            }
        });
    });

    $(document).on('click', '.gift-card-remove-button', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var $appliedGiftCard = $('#applied-gift-cards');
        var $url = $appliedGiftCard.data('action');
        var $giftCardNumber = $(this).closest('.gift-card-details').data('giftcardnumber');
        var $uuid = $(this).closest('.gift-card-details').data('uuid');
        var $giftCardContainer = $('.checkout-gift-card-section');
        var $maxGiftCardQty = $giftCardContainer.data('gift-card-max-count');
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
                $giftCardContainer.attr('data-remainingamountaftergiftcard', $remainingBalanceAmount);
                if ($giftCardAmountValue == 0) {
                    $('.giftcard-summary-total').addClass('d-none');
                    $('.paypay-option-wrap').removeClass('paypay-payment-disabled');
                    $('#payPaySection').prop('checked', true).closest('.paypay-option-wrap').addClass('active');
                } else {
                    if (response.giftCardAmount) {
                        $('.giftcard-amount').text(response.giftCardAmount);
                    }
                    if (response.differencePayment) {
                        $('.difference-payment-amount').text(response.differencePayment);
                    }
                }
                if ($remainingBalanceAmount > 0) {
                    $('.credit-card-new-wrap').removeClass('payment-disabled');
                    $('#gift-card-modal-launch-btn').removeClass('d-none');
                    $('.order-amount-fulfilled-by-giftcard-alert').addClass('d-none');
                }
                if ((response.existingCount - 1) <= $maxGiftCardQty && $remainingBalanceAmount > 0) {
                    $('#gift-card-modal-launch-btn').removeClass('d-none');
                    $('#giftcard-max-qty-alert').addClass('d-none');
                } else if ($remainingBalanceAmount <= 0) {
                    $('#gift-card-modal-launch-btn').addClass('d-none');
                }
            },
            complete: function () {
                $.spinner().stop();
            }
        });
    });

    $('#checkout-gift-card-modal').on('hidden.bs.modal', function () {
        const $giftCardEntryForm = $('#gift-card-add-form');
        $giftCardEntryForm.removeClass('d-none');
        $giftCardEntryForm[0].reset();
        $giftCardEntryForm.find('.form-group , input.form-control').removeClass('is-invalid');
        $('#giftcard-zero-balance-alert, #balance__lookup__error, #giftcard-balance-details').addClass('d-none');
    });
}