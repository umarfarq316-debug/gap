"use strict";

var frontendUtils = require("../util/frontendUtils");

/**
 * @module account/account.js
 * @description Customer account dashboard page
 */

function validateCardExpiryDate() {
    var monthErrorMsg = $("#expirationMonthInvalidMessage");
    var yearErrorMsg = $("#expirationYearInvalidMessage");
    if (monthErrorMsg.text().trim().length > 0) {
        $(".not-selected-month").show();
        $(".not-selected-both").hide();
    } else if (yearErrorMsg.text().trim().length > 0) {
        $(".not-selected-year").show();
        $(".not-selected-both").hide();
    } else {
        $(".not-selected-month").hide();
        $(".not-selected-year").hide();
    }
    if (monthErrorMsg.text().trim().length > 0 && yearErrorMsg.text().trim().length > 0) {
        $(".not-selected-both").show();
        $(".not-selected-month").hide();
        $(".not-selected-year").hide();
    }

    if ($(this).parent().find(monthErrorMsg).text().trim().length < 0) {
        $(".not-selected-month").hide();
    }
    if ($(this).parent().find(yearErrorMsg).text().trim().length < 0) {
        $(".not-selected-year").hide();
    }
    if (monthErrorMsg.text().trim().length === 0 && yearErrorMsg.text().trim().length === 0) {
        $(".not-selected-both").hide();
        $(".not-selected-month").hide();
        $(".not-selected-year").hide();
    }

    // Get the entered month and year values
    var enteredMonth = parseInt($("#expirationMonth").val());
    var enteredYear = parseInt($("#expirationYear").val());

    // Create a Date object for the current date
    var currentDate = new Date();

    // Get the current month and year
    var currentMonth = currentDate.getMonth() + 1;
    var currentYear = currentDate.getFullYear();

    $(".expiry-date-error").hide();
    $(".expirationMonth, .expirationYear").removeClass("is-error");
    // Compare the entered date with the current date
    if (enteredYear < currentYear || (enteredYear === currentYear && enteredMonth != 0 && enteredMonth < currentMonth)) {
        $(".past-date-error").show();
        $(".expirationMonth, .expirationYear").addClass("is-error");
    } else if (isNaN(enteredYear) && (isNaN(enteredMonth) || enteredMonth == 0)) {
        $(".not-selected-both").show();
        $(".expirationMonth, .expirationYear").addClass("is-error");
    } else if (isNaN(enteredYear)) {
        $(".not-selected-year").show();
        $(".expirationYear").addClass("is-error");
    } else if (isNaN(enteredMonth) || enteredMonth == 0) {
        $(".not-selected-month").show();
        $(".expirationMonth").addClass("is-error");
    }
}

function todaysStoreOpeningHourHistory () {
    const days = [
        { class: "sun", label: "日" },
        { class: "mon", label: "月" },
        { class: "tue", label: "火" },
        { class: "wed", label: "水" },
        { class: "thu", label: "木" },
        { class: "fri", label: "金" },
        { class: "sat", label: "土" }
    ];
    const today = new Date();
    const todayIndex = today.getDay();
    const todayInfo = days[todayIndex];
    const todayHoursText = $('.office-hours.' + todayInfo.class).text();
    if(todayHoursText) {
        $('#current-day-opening-time').text(`本日の営業時間: ${todayHoursText}`);
    }
}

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

            if ($paymentHeader.data("async") && ($(".service-error-card").is(":visible") || $(".empty-list-card").is(":visible"))) {
                if ($(".view-payments").hasClass("d-none")) {
                    $(".view-payments").removeClass("d-none");
                } else {
                    $(".view-payments").addClass("d-none");
                }
            }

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
    },
    /**
     * @method validatePasswordRules
     * @description This method validate password rules
     * @param {Object} $ - jQuery
     */
    validatePasswordRules: function (thisElement) {
        var $pwdRuleContainer = $(".pwd-rule-container");
        if ($pwdRuleContainer.length) {
            var pwd = thisElement.value;
            $pwdRuleContainer.find("span").removeClass("show-warning");
            //8 to 24 characters
            (pwd.length >= 8 && pwd.length <= 24) ? $pwdRuleContainer.find(".pwd-rule-length").removeClass("show-warning") : $pwdRuleContainer.find(".pwd-rule-length").addClass("show-warning");
            //A number
            pwd.match("[0-9]") ? $pwdRuleContainer.find(".pwd-rule-number").removeClass("show-warning") : $pwdRuleContainer.find(".pwd-rule-number").addClass("show-warning");
            //A lowercase letter
            pwd.match("[a-z]") ? $pwdRuleContainer.find(".pwd-rule-lower").removeClass("show-warning") : $pwdRuleContainer.find(".pwd-rule-lower").addClass("show-warning");
            //An uppercase letter
            pwd.match("[A-Z]") ? $pwdRuleContainer.find(".pwd-rule-upper").removeClass("show-warning") : $pwdRuleContainer.find(".pwd-rule-upper").addClass("show-warning");
            //A special character
            pwd.match('[-“"@#$%^&*()_+]') ? $pwdRuleContainer.find(".pwd-rule-specialchar").removeClass("show-warning") : $pwdRuleContainer.find(".pwd-rule-specialchar").addClass("show-warning");
        }

        $('#registration-form-password').on('input', function(event) {
            // Get the current value of the input field
            let currentValue = event.target.value;
            // Replace special character “ with "
            let newValue = currentValue.replace(/”/g, '"');
            // Only update the value of the input field if it has changed
            if (newValue !== currentValue) {
                event.target.value = newValue;
            }
        });

        $('#registration-form-password-confirm').on('input', function(event) {
            // Get the current value of the input field
            let currentValue = event.target.value;
            // Replace special character “ with "
            let newValue = currentValue.replace(/”/g, '"');
            // Only update the value of the input field if it has changed
            if (newValue !== currentValue) {
                event.target.value = newValue;
            }
        });
    }
};

$(document).ready(function () {
    todaysStoreOpeningHourHistory();
    if ($(".text_field").length > 0) {
        setTimeout(function () {
            $(".text_field").attr("type", "text");
        }, 1000);
    }

    $('.password-eye-icon').click(function () {
        var passwordField = $(this).parent().find('input');
        var passwordFieldType = passwordField.attr('type');

        if (passwordFieldType === 'password') {
          passwordField.attr('type', 'text');
          $(this).addClass('strike');
        } else {
          passwordField.attr('type', 'password');
          $(this).removeClass('strike');
        }
    });


    // for PTJE-938 credit card  month / year  handling error message

    $(document).on("blur change", ".expiration-date select", function (e) {
        if (e.cancelable != undefined) {
            validateCardExpiryDate();
        }
    });

    $("form.payment-form [type='submit']").on("click", function () {
        validateCardExpiryDate();
    });

    $(".submitpaymentvalidate").on("click", function () {
        validateCardExpiryDate();
    });
});

$(window).on("load", function () {
    if ($(".crm-account-upgrade").length > 0) {
        let zipInput = $("input#customerZipCodedefault");
        let zipVal = zipInput.val();

        if (zipVal === "und-efin" || zipVal === "undefined") {
            zipInput.val(""); // or use ' ' if you want a space
        }
    }
});

$(document).ready(function () {
    $(document).on("submit", "#giftcard-balance__lookup__form", function (e) {
        e.preventDefault();
    });

    $(document).on('click', '#giftcard-balance__lookup', function () {
        var $giftCardForm = $('#giftcard-balance__lookup__form');
        var $url = $giftCardForm.data('action');
        var $giftCardNumber = $giftCardForm.find('#giftCardNumber').val();
        var $giftCardPin = $giftCardForm.find('#giftCardPin').val();
        var $csrfToken = $giftCardForm.find('input[name=csrf_token]').val();
        var $formData = {
            csrf_token: $csrfToken,
            giftCardNumber: $giftCardNumber,
            giftCardPin: $giftCardPin
        }
        if ($giftCardForm.get(0).checkValidity()) {
            $.spinner().start();
            $.ajax({
                url: $url,
                type: "POST",
                data: $formData,
                dataType: "json",
                success: function (response) {
                    if(response.success && response.balance) {
                        $('#giftcard-balance__lookup__form').addClass('d-none');
                        $('#giftcard-balance-details').removeClass('d-none');
                        var $maskedNum = '*'.repeat(15).match(/.{1,5}/g).join('\u00A0\u00A0');
                        $('#applied-giftcard-number').text($maskedNum + '\u00A0\u00A0' + response.giftCardNumber);
                        $('#applied-giftcard-balance').text(Number(response.balance).toLocaleString('ja-JP') + ' 円');
                        var $expiryDate = frontendUtils.formatISOLikeDateToJPDate(response.expiry_date);
                        $('#applied-giftcard-expiry').text($expiryDate);
                        if (new Date($expiryDate) < new Date()) {
                            $('#expiry-date-error').removeClass('d-none');
                        } else {
                            $('#expiry-date-error').addClass('d-none');
                        }
                        if (response.balance == 0) {
                            $('#zero-balance-error').removeClass('d-none');
                        } else {
                            $('#zero-balance-error').addClass('d-none');
                        }
                        $('.return-to-balance__lookup__form').removeClass('d-none');
                        $('#balance__lookup__error').addClass('d-none');
                    }
                    else {
                        $('#balance__lookup__error').removeClass('d-none');
                        $('#balance__lookup__error').removeClass('d-none').find('.error-text').empty().text('CARD#(19桁)、またはPIN#(4桁)が正しくありません。ご確認の上もう一度お試しください。');
                        $giftCardForm[0].reset();
                    }
                },
                complete: function () {
                    $.spinner().stop();
                }
            });
        }
    });

    $(document).on('click', '#return-balance-lookup-cta', function (e) {
        e.preventDefault();
        var $giftCardForm = $('#giftcard-balance__lookup__form');
        $giftCardForm.removeClass('d-none');
        $giftCardForm[0].reset();
        $('#giftcard-balance-details').addClass('d-none');
        $('.return-to-balance__lookup__form').addClass('d-none');
    });
});
