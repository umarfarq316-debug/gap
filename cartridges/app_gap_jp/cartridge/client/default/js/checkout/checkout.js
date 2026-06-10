"use strict";

var customerHelpers = require("base/checkout/customer");
var addressHelpers = require("./address");
var shippingHelpers = require("./shipping");
var billingHelpers = require("./billing");
var summaryHelpers = require("./summary");
var formHelpers = require("base/checkout/formErrors");
var scrollAnimate = require("base/components/scrollAnimate");
var toolTip = require("../components/toolTip");
var address = require("../components/address");


/**
 * Create the jQuery Checkout Plugin.
 *
 * This jQuery plugin will be registered on the dom element in checkout.isml with the
 * id of "checkout-main".
 *
 * The checkout plugin will handle the different state the user interface is in as the user
 * progresses through the varying forms such as shipping and payment.
 *
 * Billing info and payment info are used a bit synonymously in this code.
 *
 */
(function ($) {
    $.fn.checkout = function () { // eslint-disable-line
        var plugin = this;

        //
        // Collect form data from user input
        //
        var formData = {
            // Customer Data
            customer: {},

            // Shipping Address
            shipping: {},

            // Billing Address
            billing: {},

            // Payment
            payment: {},

            // Gift Codes
            giftCode: {}
        };

        var tealiumModules = [
            "signIn",
            "shipping",
            "billing",
            "orderPlacement"
        ];

        //
        // The different states/stages of checkout
        //
        var checkoutStages = [
            "customer",
            "shipping",
            "payment",
            "placeOrder",
            "submitted"
        ];

        /**
         * Updates the URL to determine stage
         * @param {number} currentStage - The current stage the user is currently on in the checkout
         */
        function updateUrl(currentStage) {
            var checkout_path = location.search && location.search.indexOf("stage") == -1
                ? location.pathname + location.search + "&" : location.pathname + "?";

            history.pushState(
                checkoutStages[currentStage],
                document.title,
                checkout_path
                + "stage="
                + checkoutStages[currentStage]
                + "#"
                + checkoutStages[currentStage]
            );
            // Load EFO script(auto address population) based on current checkout step
            address.loadEFOScripts(checkoutStages[currentStage]);
        }        

        function addRemoveStickyHeader(currentStage) {
            if (currentStage=="3") {
                $(".order-summary-header").removeClass("sticky-order-summery-header");
                $(".simplified-header").removeClass("sticky-simplified-header");
            } else if (currentStage=="1" || currentStage=="2") {
                $(".order-summary-header").addClass("sticky-order-summery-header");
                $(".simplified-header").addClass("sticky-simplified-header");
            }
        }

        $(document).ready(function () {
            // Extract the ACS url that will provide the content for the challenge iframe
            if ($('#IdentifyactionUrl').length > 0) {
                const acsURL = $("#IdentifyactionUrl").val();
                const IFRAME_NAME = 'threeDSChallengeIframe';
                const threedsContainer = $('#identifyPopupDiv');

                const $iframe = $('<iframe>', {
                    name: IFRAME_NAME,
                    height: "400px",
                    style: 'border: none;'
                });
                threedsContainer.append($iframe);

                const form = $('<form>', {
                    id: 'cReqForm',
                    action: acsURL,
                    target: IFRAME_NAME,
                    method: 'POST'
                });
                
                const $input = $('<input>', {
                    type: 'hidden',
                    name: 'creq',
                    value: $("#Identifyencodedjson").val()
                });
                
                form.append($input);
                threedsContainer.append(form);

                setTimeout(function () {
                    var nativeForm = form.get(0);
                    if (nativeForm) {
                        nativeForm.removeAttribute('target'); // Remove target to avoid rendering inside iframe
                        threedsContainer.get(0).removeChild(nativeForm);
                    }
                }, 100);
                form.removeAttr('target');
                form.submit();
            }
            checkCreditCardExpiry();
            $(".submitpaymentvalidate").on("click", function (e) {
                const $btn = $(this);

                $(".payment-error-msg").remove();
                let hasExpiredCard = false;
                $(".saved-payment-instrument").each(function () {
                    const $card = $(this);

                    if ($card.hasClass("selected-payment") && $card.hasClass("card-expired")) {
                        hasExpiredCard = true;
                    }
                });

                if (hasExpiredCard && $(".user-payment-instruments.container").is(":visible")) {
                    e.preventDefault();
                    const errorHtml = `
                        <div class="payment-error-msg text-danger mb-1 expired-card-err">
                                有効なカードを選択、または新しいクレジットカードを登録してください。
                        </div>
                    `;
                    $btn.before(errorHtml);
                }
            });


            function updateNameFromSelect() {
                const $select = $("#shipmentSelector-default");
                const $selected = $select.find("option:selected");

                // Get values from data attributes
                const firstName = $selected.data("first-name") || "";
                const lastName  = $selected.data("last-name") || "";

                // Clear and apply
                $("#shipping-fname").val("");  
                $("#shipping-fname").val(firstName);
                $("#shipping-lname").val("");
                $("#shipping-lname").val(lastName);
            }

            function updateNameFromSelectAddress() {
                const $select = $("#shipmentSelector-default");
                const $selected = $select.find("option:selected");
                if ($("#shipping-lname").val() == "" || $("#shipping-fname").val() == "") {
                    // Get values from data attributes
                    const firstName = $selected.data("first-name") || "";
                    const lastName  = $selected.data("last-name") || "";

                    // Clear and apply
                    $("#shipping-fname").val("");  
                    $("#shipping-fname").val(firstName);
                    $("#shipping-lname").val("");
                    $("#shipping-lname").val(lastName);
                }
            }

            // Run on page load
            $(document).ready(function () {
                updateNameFromSelectAddress();
            });

            // Run on change
            $("#shipmentSelector-default").on("change", function () {
                updateNameFromSelect();
                todaysStoreOpeningHourCart();
            });

            function todaysStoreOpeningHourCart() {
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

            $(document).on('change', 'input[name="payment-method"]', function () {
                if ($(this).hasClass('credit-card-section-input') && $(this).is(':checked')) {
                    // Show credit card section
                    $('.credit-card-selection-new, .credit-card-selection-new .select-credit-card-text, .credit-card-selection-new .tab-content').removeClass('d-none');
                    $('.paypay-supplement-text').addClass('d-none');
                    $(".paypay-option-wrap").removeClass("active");
                    $(".credit-card-new-wrap").addClass("active");
                    $('.stored-payments .saved-payment-instrument')
                        .removeClass('selected-payment')
                        .first()
                        .addClass('selected-payment');
                    resetBillingAddressBOPIS();
                    $('.payment-summary button.edit-button').trigger('click');
                    
                } else {
                    $('.credit-card-selection-new').addClass('d-none');
                    $('.paypay-supplement-text').removeClass('d-none');
                    $('.stored-payments .saved-payment-instrument')
                        .removeClass('selected-payment');
                    $(".credit-card-new-wrap").removeClass("active");
                    $(".paypay-option-wrap").addClass("active");    
                    $(".submitpaymentvalidate").show();
                }
            });

            $(document).on('click', 'input[name="payment-method"]', function () {
                if ($(this).hasClass('credit-card-section-input') && $(this).is(':checked')) {
                    $('.credit-card-selection-new, .credit-card-selection-new .select-credit-card-text, .credit-card-selection-new .tab-content').removeClass('d-none');
                }
            });

            $(document).off("click", ".paypay-button").on("click", ".paypay-button", function (e) {
                e.preventDefault();
                var url = $(this).attr("href");

                $.spinner().start();
                // Add custom text below the spinner
                var msg = $("#paypay-msg").html();
                if ($(".custom-spinner-text").length === 0) {
                    $("body").append(`
                        <div class="custom-spinner-text">
                            ${msg}
                        </div>
                    `);
                }

                setTimeout(function () {
                    window.location.href = "/cart";
                }, 300000); // 5 minutes = 300000 ms

                $.ajax({
                    url: url,
                    method: "GET",
                    dataType: "json",
                    success: function (data) {
                        if (!data.error) {
                            if (data.redirectUrl) {
                                window.location.href = data.redirectUrl;
                            }
                        } else {
                            if (data.errorMessage) {
                                if (data.errorType == "technical") {
                                    $(".error-message.technical-error").show();
                                    $(".technical-error .error-message-text").html(data.errorMessage);
                                } else if (data.errorType == "ooserror") {
                                    $(".error-message.payment-error").show();
                                    $(".payment-error .payment-error-message-text").html(data.OOSerrorMessage);
                                } else if(data.errorType == "icmerror"){
                                    $(".error-message.payment-error").show();
                                    $(".payment-error .payment-error-message-text").html(data.errorMessage);
                                } else {
                                    $(".error-message.payment-error").show();
                                    $(".payment-error .payment-error-message-text-s3").html(data.errorMessage);
                                    $(".payment-summary button.edit-button").trigger("click");
                                    $("#expirationMonth").val($("#expirationMonth option:first").val());
                                    $("#expirationYear").val($("#expirationYear option:first").val());
                                }
                                $(document).trigger("utag:checkoutError", { errorMessage: data.errorMessage});
                            }
                        }
                    },
                    error: function (data) {
                        if (data.error) {
                            window.location.href = data.redirectUrl;
                        }
                    },
                    complete: function () {
                        $.spinner().stop();
                        $(".custom-spinner-text").remove();
                    }
                });
            });

            var stage = checkoutStages[members.currentStage];
            if (stage === "placeOrder") {
                $(".next-step-button-payment.next-step-second").addClass('with-step4');
                $(".paypay-button").removeClass('d-none');
            } else {
                $(".next-step-button-payment.next-step-second").removeClass('with-step4');
            }

            if (stage === "payment") { 
                $(".next-step-button-payment.next-step-second").addClass('with-step3');
                $(".paypay-button").addClass('d-none');
            } else {
                $(".next-step-button-payment.next-step-second").removeClass('with-step3');
            }

            // script to persist selected payment method on page refresh  paypay OR creditcard
            const method = sessionStorage.getItem("selectedPaymentMethod");
            const $placeOrderBtn = $(".js-place-order");
            const $paypayBtn = $(".next-step-second.with-step4 .paypay-button");
            const $stickyPlaceOrderBtn = $(".order-review-actions .sticky-place-order-btn");
            const $stickyPaypayBtn = $(".order-review-actions .paypay-button");

            if (method === "creditCardSection" || method === "giftcardCreditcardMixed" || method === "giftcardonly") {
                $placeOrderBtn.removeClass("d-none");
                $paypayBtn.addClass("d-none");
                $stickyPlaceOrderBtn.removeClass("d-none");
                $stickyPaypayBtn.addClass("d-none");
                $(".next-step-button-payment").removeClass("payPaySection");
            } else if (method === "payPaySection") {
                $placeOrderBtn.addClass("d-none");
                $paypayBtn.removeClass("d-none");
                $stickyPlaceOrderBtn.addClass("d-none");
                $stickyPaypayBtn.removeClass("d-none");
                $(".next-step-button-payment").addClass("payPaySection");
            }

            if ($(".shipping-summary.card-summary").hasClass("payPayNotSelected")) {
                $(".shipping-section .submit-shipping").on("click", function () {
                    $(".credit-card-new-wrap input[name='payment-method']").prop("checked", true).trigger("change");
                });
            }

            if (sessionStorage.getItem("sourceApp") === "nativeAppLogin") {
                $(".paypay-option-wrap").addClass("d-none");
                $(".credit-card-new-wrap input[name='payment-method']").prop("checked", true).trigger("change");
                $(".shipping-section .submit-shipping").on("click", function () {
                    $(".credit-card-new-wrap input[name='payment-method']").prop("checked", true).trigger("change");
                });
            }

            resetBillingAddressBOPIS();

            $(document).on("click", ".shipping-section .submit-shipping", function () {
                resetBillingAddressBOPIS();
            });

            $(document).on("keydown", ".saved-payment-security-code", function (e) {
                const value = this.value.replace(/\D/g, '');
                const allowedKeys = [
                    "Backspace", "Delete", "ArrowLeft", "ArrowRight",
                    "Tab", "Home", "End"
                ];
                if (e.ctrlKey || e.metaKey) {
                    return;
                }
                if (e.key === " ") {
                    e.preventDefault();
                    return;
                }
                if (allowedKeys.includes(e.key)) {
                    return;
                }
                if (value.length >= 4) {
                    e.preventDefault();
                }
            });

            $(document).on("input blur", ".saved-payment-security-code", function () {
                const $input = $(this);
                let value = this.value.replace(/\D/g, '').slice(0, 4);
                this.value = value;
                const isValid = /^[0-9]{3,4}$/.test(value);
                $input.toggleClass('is-invalid', !isValid)
                    .toggleClass('is-valid', isValid);
                $(".submitpaymentvalidate, .js-address-validate button")
                    .prop("disabled", !isValid);
            });

             
        });

        function resetBillingAddressBOPIS() {
            if ($('.check-isBopis').val() < 1) {
                $('#billingAddressSelector').val('').trigger('change');  
                $(".address-selector-block").remove();
                $('.credit-card-selection-new .summary-section-label').addClass('d-none');
            }
        }

        $(document).on("click", ".pay-pay-option-label", function () {
            if ($(".next-step-button").hasClass("d-none")) {
                $(".js-address-validate").addClass("d-none");
                $(".next-step-button-payment").removeClass("d-none");
                $(".js-place-order").addClass("d-none");
            }
        });

        $(document).on("click", ".credit-card-section-input", function () {
            if ($(".next-step-button-payment .paypay-button").length > 0) {
                $(".next-step-button-payment .paypay-button").empty();
            }
        });

        $(document).on("click", ".credit-card-option", function () {
            $(".js-address-validate").removeClass("d-none");
            $(".next-step-button-payment").addClass("d-none");
        });

        // Collect browser information
        function getBrowserInfo() {
            try {
                return {
                    accept_header: navigator.userAgent,
                    user_agent: navigator.userAgent,
                    color_depth: screen.colorDepth,
                    java_enabled: navigator.javaEnabled(),
                    java_script_enabled: (typeof window !== "undefined"),
                    language: "en-JP",
                    screen_height: screen.height,
                    screen_width: screen.width,
                    time_zone_offset: new Date().getTimezoneOffset()
                };
            } catch (error) {
                return null;
            }
        }
        
        var header = $(".order-summary-header");
        var orderReviewStep = $(".ghost-state.order-review-step");
        // var headerHeight = header.outerHeight();
        var orderReviewStep0nConfirm =   $(".payment-summary.order-review-step");
        $(window).scroll(function () {

            var scrollPos = $(window).scrollTop();
            var orderReviewStepTop = orderReviewStep.offset().top;
            // var orderReviewStep0nConfirmTop = orderReviewStep0nConfirm.offset().top;
            var orderReviewStepBottom = orderReviewStepTop + orderReviewStep.outerHeight();
            // var orderReviewStep0nConfirmBottom = orderReviewStep0nConfirmTop + orderReviewStep0nConfirm.outerHeight();
            var windowHeight = $(window).height();


            if (orderReviewStep.is(":visible")) {
                if (orderReviewStepBottom > scrollPos && orderReviewStepTop < scrollPos + windowHeight) {
                    // header.removeClass("sticky-order-summery-header"); 
                    // $(".simplified-header").removeClass("sticky-simplified-header");
                } else {
                    header.addClass("sticky-order-summery-header"); 
                    $(".simplified-header").addClass("sticky-simplified-header");
                }
            }

            if (orderReviewStep0nConfirm.is(":visible")) {
                 
                header.hide();
                $(".simplified-header").removeClass("sticky-simplified-header");
            } else {
                header.show();
                header.addClass("sticky-order-summery-header"); 
                $(".simplified-header").addClass("sticky-simplified-header");
            }
            
        });

        $(".checkout-container .edit-button").on ("click", function () {
            header.show();
            header.addClass("sticky-order-summery-header"); 
            $(".simplified-header").addClass("sticky-simplified-header");
        });

        $(".sticky-place-order-btn").on ("click", function () {
            $(".next-step-button-payment .btn.place-order").trigger("click");
        });


        //
        // Local member methods of the Checkout plugin
        //
        var members = {

            // initialize the currentStage variable for the first time
            currentStage: 0,

            /**
             * Set or update the checkout stage (AKA the shipping, billing, payment, etc... steps)
             * @returns {Object} a promise
             */
            updateStage: function () {
                var stage = checkoutStages[members.currentStage];
                var defer = $.Deferred(); // eslint-disable-line

                if (stage === "customer") {
                    //
                    // Clear Previous Errors
                    //
                    customerHelpers.methods.clearErrors();
                    //
                    // Submit the Customer Form
                    //
                    var customerFormSelector = customerHelpers.methods.isGuestFormActive() ? customerHelpers.vars.GUEST_FORM : customerHelpers.vars.REGISTERED_FORM;
                    var customerForm = $(customerFormSelector);
                    $.ajax({
                        url: customerForm.attr("action"),
                        type: "post",
                        data: customerForm.serialize(),
                        success: function (data) {
                            if (data.redirectUrl) {
                                window.location.href = data.redirectUrl;
                            } else {
                                customerHelpers.methods.customerFormResponse(defer, data);
                            }
                        },
                        error: function (err) {
                            if (err.responseJSON && err.responseJSON.redirectUrl) {
                                window.location.href = err.responseJSON.redirectUrl;
                            }
                            // Server error submitting form
                            defer.reject(err.responseJSON);
                        }
                    });
                    return defer;
                } else if (stage === "shipping") {
                    //
                    // Clear Previous Errors
                    //
                    formHelpers.clearPreviousErrors(".shipping-form");

                    //
                    // Submit the Shipping Address Form
                    //
                    var isMultiShip = $("#checkout-main").hasClass("multi-ship");
                    var formSelector = isMultiShip ?
                        ".multi-shipping .active form" : ".single-shipping .shipping-form";
                    var form = $(formSelector);

                    if (isMultiShip && form.length === 0) {
                        // disable the next:Payment button here
                        $("body").trigger("checkout:disableButton", ".next-step-button button");
                        // in case the multi ship form is already submitted
                        var url = $("#checkout-main").attr("data-checkout-get-url");
                        $.ajax({
                            url: url,
                            method: "GET",
                            success: function (data) {
                                // enable the next:Payment button here
                                $("body").trigger("checkout:enableButton", ".next-step-button button");
                                if (!data.error) {
                                    $("body").trigger("checkout:updateCheckoutView", {order: data.order, customer: data.customer, currentStage: "shipping" });
                                    defer.resolve();
                                } else if (data.message && $(".shipping-error .alert-danger").length < 1) {
                                    var errorMsg = data.message;
                                    var errorHtml = "<div class='alert alert-danger alert-dismissible valid-cart-error " +
                                        "fade show' role='alert'>" +
                                        "<button type='button' class='close' data-dismiss='alert' aria-label='Close'>" +
                                        "<span aria-hidden='true'>&times;</span>" +
                                        "</button>" + errorMsg + "</div>";
                                    $(".shipping-error").append(errorHtml);
                                    scrollAnimate($(".shipping-error"));

                                    $(document).trigger("utag:checkoutError", { errorMessage: errorMsg });
                                    defer.reject();
                                } else if (data.redirectUrl) {
                                    window.location.href = data.redirectUrl;
                                }
                            },
                            error: function () {
                                // enable the next:Payment button here
                                $("body").trigger("checkout:enableButton", ".next-step-button button");
                                // Server error submitting form
                                defer.reject();
                            }
                        });
                    } else {
                        // validating whether the Bluefin Library URL has loaded
                        if (!window.ShieldconexIFrame) {
                            form.find("input[name='bluefinLibraryURL']").val("false");
                        }
                        var shippingFormData = form.serialize();

                        $("body").trigger("checkout:serializeShipping", {
                            form: form,
                            data: shippingFormData,
                            callback: function (data) {
                                shippingFormData = data;
                            }
                        });
                        // disable the next:Payment button here
                        $("body").trigger("checkout:disableButton", ".next-step-button button");
                        $.ajax({
                            url: form.attr("action"),
                            type: "post",
                            data: shippingFormData,
                            success: function (data) {
                                // enable the next:Payment button here
                                $("body").trigger("checkout:enableButton", ".next-step-button button");
                                shippingHelpers.methods.shippingFormResponse(defer, data);

                                if ($.trim(data.renderedPaymentInstruments)) {
                                    $(".stored-payments").empty().html(
                                        data.renderedPaymentInstruments
                                    );

                                    $(".cancel-new-payment").trigger("click");
                                    $(".cancel-new-payment").removeClass("checkout-hidden");
                                    $(".btn-choose-saved-cards").removeClass("d-none");
                                    $(".selected-payment").trigger("click");
                                } else {
                                    $(".btn-choose-saved-cards").addClass("d-none");
                                }

                                $(".stored-payments .selected-payment").trigger("click");

                                if (data.customer.paymentCardListError) {
                                    $(".error-message").show();
                                    $(".error-message-text").html(data.customer.paymentCardListError);
                                    scrollAnimate($(".error-message"));


                                    $(document).trigger("utag:checkoutError", {
                                        errorMessage: data.customer.paymentCardListError
                                    });
                                }

                                if (data.bopisFlag.mixed || data.bopisFlag.pureShip) {
                                    var totalLineitem = data.order.items.items.length;
                                    var pickupLineitemCount = data.order.items.items.filter(
                                    item =>
                                        item.bopis &&
                                        item.bopis.fulfillmentType === "pickup"
                                    ).length;
                                    var shipLineitemCount = totalLineitem - pickupLineitemCount;

                                    var deliveryTypeHeader = "<span class=\"delivery-type-header\">"+
                                            data.resources.headingOrderSummaryDelivery.replace("{0}", shipLineitemCount) +
                                        "</span>";
                                    $(".product-summary-block").prepend(deliveryTypeHeader);
                                }
                                $('.store-picup-person-name').text(data.form.shippingAddress.addressFields.pickuplName.htmlValue +' '+ data.form.shippingAddress.addressFields.pickupflName.htmlValue);

                                // clear any coupon error message
                                if ($(".coupon-expire-error-message").length) {
                                    $(".coupon-expire-error-message").hide();
                                }
                                // re-init the credit card validation handler
                                billingHelpers.handleCreditCardNumber();

                                toolTip.tooltipFunctionality();
                            },
                            error: function (err) {
                                // enable the next:Payment button here
                                $("body").trigger("checkout:enableButton", ".next-step-button button");
                                if (err.responseJSON && err.responseJSON.redirectUrl) {
                                    window.location.href = err.responseJSON.redirectUrl;
                                }
                                // Server error submitting form
                                defer.reject(err.responseJSON);
                            }
                        });
                    }
                    $(".3ds-error-message-text").hide();
                    return defer;
                } else if (stage === "payment") {
                    //
                    // Submit the Billing Address Form
                    //
                    var paymentMethodMap = {
                        creditCardSection: "CREDIT_CARD",
                        payPaySection: "PAYPAY",
                        giftCardOnlySection: "GIFT_CARD"
                    };
                    if ($("input[name=payment-method]:checked").length) {
                        var selectedInput = $("input[name=payment-method]:checked");
                        var selectedId = selectedInput.attr("id");
                        var selectedPI = paymentMethodMap[selectedId] || null;
                    } else {
                        var selectedPI = paymentMethodMap['giftCardOnlySection'];
                    }
                    var remainingAmount = $('.checkout-gift-card-section').data('remainingamountaftergiftcard');

                    if (!selectedPI) {
                        console.error("Unknown payment method selected:", selectedId);
                        defer.reject();
                        return defer;
                    }

                    $("body").trigger("checkout:disableButton", ".next-step-button button");

                    if (selectedPI === "PAYPAY") {
                        defer.resolve();
                        // Background call to SubmitPayment to update basket
                        var csrfToken = $("input[name=csrf_token]").val();
                        $.ajax({
                            url: $("#dwfrm_billing").attr("action"), // CheckoutServices-SubmitPayment
                            method: "POST",
                            data: {
                                paymentMethod: selectedPI,
                                csrf_token: csrfToken
                            },
                            success: function (data) {
                                if (!data.error) {
                                    $(".payment-details").hide();
                                    //$(".place-order").hide();
                                    setTimeout(function () {
                                        if ($(".paypay-logo-image").length === 0) {
                                            $(".paypay-logo-placeholder").html(
                                                '<img class="paypay-logo-image" src="' + data.renderedPaypayInstrument + '" alt="PayPay Logo">'
                                            );
                                            $(".paypay-logo-placeholder").append($(".paypay-supplement-text").first().clone(true));
                                        }
                                    }, 200);
                                    if (($(".paypay-button").length > 0)||($(".paypay-button").length === 0)) {
                                        $(".next-step-button-payment .paypay-button").remove();
                                        var payPayButtonHTML = `<a href="${data.paypayRedirectUrl}" class="paypay-button paypay-btn-ui">
                                                <img src="${data.paypayImageUrl}" 
                                                    alt="Pay with PayPay" class="paypay-img" 
                                                />
                                            </a>`;
                                        $("#threedsContainer").after(payPayButtonHTML);
                                    }
                                    $("body").trigger("checkout:updateCheckoutView", {
                                        order: data.order,
                                        customer: data.customer,
                                        currentStage: "payment"
                                    });
                                    
                                } else {
                                    console.error("PayPay SubmitPayment error:", data);
                                }
                            },
                            error: function (err) {
                                console.error("PayPay SubmitPayment AJAX error:", err);
                            }
                        });

                        $("body").trigger("checkout:enableButton", ".next-step-button button");
                        return defer;
                    }

                    if (
                        stage === 'payment' &&
                        selectedPI === 'GIFT_CARD' &&
                        remainingAmount == 0
                    ) {
                        var paymentForm = {
                            paymentMethod: selectedPI,
                            csrf_token: $("input[name=csrf_token]").val()
                        }
                        $.ajax({
                            url: $("#dwfrm_billing").attr("action"),
                            method: "POST",
                            data: paymentForm,
                            success: function (data) {
                                if (!data.error) {
                                    // enable the next:Place Order button here
                                    $(".js-place-order").css("display", "").show();
                                    $(".js-place-order").removeClass("d-none");
                                    $("body").trigger("checkout:enableButton", ".next-step-button button");
                                    $("body").trigger("checkout:updateCheckoutView", { order: data.order, customer: data.customer, currentStage: "payment" });
                                    scrollAnimate();
                                    defer.resolve(data);
                                } else {
                                    $("body").trigger("checkout:enableButton", ".next-step-button button");
                                    defer.reject(data);
                                }
                            },
                            error: function (err) {
                                $("body").trigger("checkout:enableButton", ".next-step-button button");
                                defer.reject(err.responseJSON);
                            }
                        });
                        return defer;
                    }

                    $(document).off("after:tokenize").on("after:tokenize", function (event, creditCardData) { // eslint-disable-line
                        if ($(".paypay-logo-image").length > 0) {
                            $(".paypay-logo-placeholder").empty();
                        }
                        if (creditCardData) {
                            var values = creditCardData.values;
                            var dataToken = values.length ? values[0].value : "";
                            var cardType = billingHelpers.methods.getCreditCardType(dataToken);

                            $(".cardNumber").val(dataToken);
                            $("#cardType").val(cardType);
                        }

                        formHelpers.clearPreviousErrors(".payment-form");

                        var billingAddressForm = $("#dwfrm_billing .billing-address-block :input").serialize();

                        $("body").trigger("checkout:serializeBilling", {
                            form: $("#dwfrm_billing .billing-address-block"),
                            data: billingAddressForm,
                            callback: function (data) {
                                if (data) {
                                    billingAddressForm = data;
                                }
                            }
                        });

                        var activeTabId = $(".tab-pane.active").attr("id");
                        var paymentInfoSelector = "#dwfrm_billing ." + activeTabId + " .payment-form-fields :input";
                        var paymentInfoForm = $(paymentInfoSelector).serialize();

                        $("body").trigger("checkout:serializeBilling", {
                            form: $(paymentInfoSelector),
                            data: paymentInfoForm,
                            callback: function (data) {
                                if (data) {
                                    paymentInfoForm = data;
                                }
                            }
                        });

                        var paymentForm = billingAddressForm + "&" + paymentInfoForm;

                        if ($(".data-checkout-stage").data("customer-type") === "registered") {
                            // if payment method is credit card
                            if ($(".payment-information").data("payment-method-id") === "CREDIT_CARD") {
                                if (!($(".payment-information").data("is-new-payment"))) {
                                    var cvvCode = $(".saved-payment-instrument." +
                                        "selected-payment .saved-payment-security-code").val();

                                    if (cvvCode === "") {
                                        var cvvElement = $(".saved-payment-instrument." +
                                            "selected-payment " +
                                            ".form-control");
                                        cvvElement.addClass("is-invalid");
                                        scrollAnimate(cvvElement);
                                        defer.reject();
                                        return defer;
                                    }

                                    var $savedPaymentInstrument = $(".saved-payment-instrument.selected-payment");

                                    // selected credit card data
                                    var ccNumber = $savedPaymentInstrument.data("card-number");
                                    var creditCardType = $savedPaymentInstrument.data("card-type");
                                    var expirationMonth = $savedPaymentInstrument.data("expiry-month");
                                    var expirationYear = $savedPaymentInstrument.data("expiry-year");
                                    var addressID = $savedPaymentInstrument.data("address-id");
                                    var selectedAddressID = $("#billingAddressSelector option:selected").val();
                                    var updatePaymentCard = addressID !== selectedAddressID;

                                    // if selected address and payment card address are different, update payment card info
                                    if (updatePaymentCard) {
                                        paymentForm += "&updatePaymentCard=" + updatePaymentCard + "&addressId=" + addressID;
                                    }

                                    paymentForm += "&storedPaymentUUID=" +
                                        $savedPaymentInstrument.data("uuid");

                                    paymentForm += "&securityCode=" + cvvCode + "&creditCardNumber=" + ccNumber + "&creditCardType=" + creditCardType.toUpperCase() +
                                                "&creditCardExpirationYear=" + expirationYear + "&creditCardExpirationMonth=" + expirationMonth;
                                }
                            }
                        }
                        // disable the next:Place Order button here
                        $("body").trigger("checkout:disableButton", ".next-step-button button");

                        $.ajax({
                            url: $("#dwfrm_billing").attr("action"),
                            method: "POST",
                            data: paymentForm,
                            success: function (data) {
                                // enable the next:Place Order button here
                                $("body").trigger("checkout:enableButton", ".next-step-button button");
                                //clear invalid-feedback div if any previous errors
                                formHelpers.clearPreviousErrors(".payment-form");
                                $(".js-place-order").css("display", "").show();
                                $(".js-place-order").removeClass("d-none");
                                // look for field validation errors
                                if (data.error) {
                                    if (data.fieldErrors.length) {
                                        data.fieldErrors.forEach(function (error) {
                                            if (Object.keys(error).length) {
                                                formHelpers.loadFormErrors(".payment-form", error);
                                            }
                                        });
                                    }

                                    if (data.serverErrors.length) {
                                        var errText = "";

                                        data.serverErrors.forEach(function (error) {
                                            $(".error-message").show();
                                            $(".error-message-text").html(error);
                                            scrollAnimate($(".error-message"));

                                            errText += error;
                                        });

                                        $(document).trigger("utag:checkoutError", { errorMessage: errText});
                                    }

                                    if (data.cartError) {
                                        window.location.href = data.redirectUrl;
                                    }

                                    defer.reject();
                                } else {
                                    //
                                    // Populate the Address Summary
                                    //
                                    $("body").trigger("checkout:updateCheckoutView", { order: data.order, customer: data.customer, currentStage: "payment"});
                                    $(".3ds-error-message-text").hide();
                                    if (data.renderedPaymentInstruments) {
                                        $(".stored-payments").empty().html(
                                            data.renderedPaymentInstruments
                                        );
                                    }

                                    if (data.customer.registeredUser
                                        && data.customer.customerPaymentInstruments && data.customer.customerPaymentInstruments.length
                                    ) {
                                        $(".cancel-new-payment").removeClass("checkout-hidden");
                                    }

                                    if (data.bopisFlag.mixed || data.bopisFlag.pureShip) {
                                        var totalLineitem = data.order.items.items.length;
                                        var pickupLineitemCount = data.order.items.items.filter(
                                            item =>
                                                item.bopis &&
                                                item.bopis.fulfillmentType === "pickup"
                                            ).length;
                                        var shipLineitemCount = totalLineitem - pickupLineitemCount;
                                        var deliveryTypeHeader = "<span class=\"delivery-type-header\">"+
                                                data.resources.headingOrderSummaryDelivery.replace("{0}", shipLineitemCount) +
                                            "</span>";
                                        $(".product-summary-block").prepend(deliveryTypeHeader);
                                    }

                                    scrollAnimate();
                                    defer.resolve(data);
                                }                               
                            },
                            error: function (err) {
                                // enable the next:Place Order button here
                                $("body").trigger("checkout:enableButton", ".next-step-button button");
                                if (err.responseJSON && err.responseJSON.redirectUrl) {
                                    window.location.href = err.responseJSON.redirectUrl;
                                }
                            }
                        });
                    });
                    $(document).trigger("get:dataToken");
                    return defer;
                } else if (stage === "placeOrder") {
                    // disable the placeOrder button here
                    $("body").trigger("checkout:disableButton", ".next-step-button button");

                    $("body").trigger("checkout:disableButton", ".order-review-actions .sticky-place-order-btn");
                    $.spinner().start();
                    const browserInfo = getBrowserInfo();
                    $.ajax({
                        url: $(".place-order").data("action"),
                        method: "POST",
                        data: {
                            browserInfo: JSON.stringify(browserInfo)
                        },
                        success: function (data) {
                            // enable the placeOrder button here
                            $("body").trigger("checkout:enableButton", ".next-step-button button");
                            $("body").trigger("checkout:enableButton", ".order-review-actions .sticky-place-order-btn");
                            if (data.error) {
                                if (data.cartError) {
                                    window.location.href = data.redirectUrl;
                                    defer.reject();
                                } else {
                                    $(document).trigger("utag:checkoutError", { errorMessage: data.errorMessage });
                                    if (data.invalidAddressMessage) {
                                        $(".invalid-address-err-message").show();
                                    } else if(data.icmError == "icmError") {
                                        $(".error-message.payment-error").show();
                                        $(".payment-error .payment-error-message-text").html(data.icmErrorMessage);
                                    }
                                    // go to appropriate stage and display error message
                                    defer.reject(data);
                                }
                                $.spinner().stop();
                            } else if (data.encodedJSON) {
                                const encodedJSON = data.encodedJSON;
                                if (data.rescode == "IdentifyShopper") {
                                    $('#threedsIdentifyUrl').val(data.threeDSMethodNotificationURL);
                                    const threeDSMethodURL = data.actionUrl;
                                    const $threedsContainer = $('#threedsContainer');
                                    const IFRAME_NAME = 'threeDSMethodIframe';

                                    const $iframe = $('<iframe>', {
                                        name: IFRAME_NAME,
                                        width: '0',
                                        height: '0',
                                        style: 'display: none;'
                                    });

                                    $threedsContainer.append($iframe);

                                    const $form = $('<form>', {
                                        id: 'threedsMethodForm',
                                        action: threeDSMethodURL,
                                        target: 'threeDSMethodIframe',
                                        method: 'POST'
                                    });
                                    
                                    const $input = $('<input>', {
                                        type: 'hidden',
                                        name: 'threeDSMethodData',
                                        value: data.encodedJSON
                                    });
                                    $form.append($input);
                                    $threedsContainer.append($form);

                                    setTimeout(function () {
                                        var nativeForm = $form.get(0);
                                        if (nativeForm) {
                                            nativeForm.removeAttribute('target'); // Remove target to avoid rendering inside iframe
                                            $threedsContainer.get(0).removeChild(nativeForm);
                                        }
                                    }, 100);
                                    
                                    $form.removeAttr('target'); 
                                      
                                    var url = $("#setCookieUrl").val() + "?identifyTimeStamp=" + Date.now();
                                    $.ajax({
                                        url: url,
                                        method: "GET",
                                        success: function (response) {
                                            if (response.success) {
                                                console.log("Server confirmed cookie set:", response);
                                            }
                                        },
                                        error: function () {
                                            console.error("Error setting cookie:");
                                        }
                                    });
                                    $form.submit();
                                } else if (data.rescode == "ChallengeShopper") {
                                    $('#threedsChallengeUrl').val(data.threedsredirect);
                                    const acsURL = data.actionUrl;
                                    const IFRAME_NAME = 'threeDSChallengeIframe';
                                    const threedsContainer = $('#threedsContainer');
                                    const $iframe = $('<iframe>', {
                                        name: IFRAME_NAME,
                                        height: "400px",
                                        style: 'border: none;'
                                    });
                                    threedsContainer.append($iframe);

                                    const form = $('<form>', {
                                        id: 'cReqForm',
                                        action: acsURL,
                                        target: IFRAME_NAME,
                                        method: 'POST'
                                    });
                                    
                                    const $input = $('<input>', {
                                        type: 'hidden',
                                        name: 'creq',
                                        value: encodedJSON
                                    });
                                    form.append($input);
                                    threedsContainer.append(form);
 
                                    setTimeout(function () {
                                        var nativeForm = form.get(0);
                                        if (nativeForm) {
                                            nativeForm.removeAttribute('target');
                                            threedsContainer.get(0).removeChild(nativeForm);
                                        }
                                    }, 100);
                                    
                                    form.removeAttr('target');
                                    
                                    var url = $("#setCookieUrl").val() + "?challengeTimeStamp=" + Date.now();
                                    $.ajax({
                                        url: url,
                                        method: "GET",
                                        success: function (response) {
                                            if (response.success) {
                                                console.log("Server confirmed cookie set:", response);
                                            }
                                        },
                                        error: function () {
                                            console.error("Error setting cookie:");
                                        }
                                    });
                                    form.submit();

                                }
                                $.spinner().stop();
                            } else {
                                $(".invalid-address-err-message").hide();
                                var redirect = $("<form>")
                                    .appendTo(document.body)
                                    .attr({
                                        method: "POST",
                                        action: data.continueUrl
                                    });

                                $("<input>")
                                    .appendTo(redirect)
                                    .attr({
                                        name: "orderID",
                                        value: data.orderID
                                    });

                                $("<input>")
                                    .appendTo(redirect)
                                    .attr({
                                        name: "orderToken",
                                        value: data.orderToken
                                    });

                                redirect.submit();
                                defer.resolve(data);
                            }
                        },
                        error: function () {
                            // enable the placeOrder button here
                            $("body").trigger("checkout:enableButton", $(".next-step-button button"));
                            $("body").trigger("checkout:enableButton", ".order-review-actions .sticky-place-order-btn");
                            $.spinner().stop();
                        },
                        complete: function (data) {
                            $("body").trigger("checkout:enableButton", ".next-step-button button");     
                            $("body").trigger("checkout:enableButton", ".order-review-actions .sticky-place-order-btn");                                                 
                        }
                    });
                    return defer;
                }
                var p = $("<div>").promise(); // eslint-disable-line
                setTimeout(function () {
                    p.done(); // eslint-disable-line
                }, 500);
                return p; // eslint-disable-line
            },

            /**
             * Initialize the checkout stage.
             *
             * TODO: update this to allow stage to be set from server?
             */
            initialize: function () {
                // set the initial state of checkout
                members.currentStage = checkoutStages
                    .indexOf($(".data-checkout-stage").data("checkout-stage"));
                $(plugin).attr("data-checkout-stage", checkoutStages[members.currentStage]);

                $("body").on("click", ".submit-customer-login", function (e) {
                    e.preventDefault();
                    members.nextStage();
                });

                $("body").on("click", ".submit-customer", function (e) {
                    e.preventDefault();
                    members.nextStage();
                });

                var checkoutContainerLeft = $(".container-heading, .checkout-container, .simplified-footer");
                $(document).on("click", ".order-summary-header .toggle-arrow, .order-summary-header .add-promo-code", function (e) {
                    var isPromoTextEvent = $(e.target).is(".add-promo-code");
                    var $arrows = $(".order-summary-header .toggle-arrow");

                    // checks if target element is not promo text and summary is expanded, collapse the summary if so
                    if ($(this).hasClass("expanded") && !isPromoTextEvent) {
                        $arrows.addClass("down-arrow").removeClass("up-arrow expanded");
                        $(".summary").hide();
                        $(".order-review:visible").length ? $(".summary").css("padding-top", "0").addClass("expanded") : $(".summary").css("padding-top", "14.6rem").removeClass("expanded");
                        checkoutContainerLeft.show();
                    } else {
                        $arrows.removeClass("down-arrow").addClass("up-arrow expanded");
                        $(".summary").show();
                        $(".order-review:visible").length ? $(".summary").css("padding-top", "0").addClass("expanded") : $(".summary").css("padding-top", "14.6rem").removeClass("expanded");
                        checkoutContainerLeft.hide();

                        // focus the promotion/coupon form if the target element is promotion text
                        if (isPromoTextEvent) {
                            $("#couponCode").get(0).focus();
                        }
                    }
                });

                //Collapse the summary section
                $("body").on("click", ".continue-checkout-btn", function (e) {
                    e.preventDefault();
                    $(".order-summary-header .toggle-arrow").addClass("down-arrow").removeClass("up-arrow");
                    $(".summary").hide();
                    checkoutContainerLeft.show();
                    $("html, body").animate({
                        scrollTop: $(".simplified-header").offset().top
                    });
                });

                //Scrolls the user to focus the promo code input field
                $("body").on("click", ".order-summary-main .add-promo-code", function (e) {
                    e.preventDefault();
                    $(".promo-code-input input").trigger("focus");
                });

                //
                // Handle Payment option selection
                //
                $("input[name$='paymentMethod']", plugin).on("change", function () {
                    $(".credit-card-form").toggle($(this).val() === "CREDIT_CARD");
                });

                //
                // Handle Next State button click
                //
                $(plugin).on("click", ".next-step-button button", function () {
                    members.nextStage();
                });

                //
                // Handle Edit buttons on shipping and payment summary cards
                //
                $(".customer-summary .edit-button", plugin).on("click", function () {
                    members.gotoStage("customer");                    
                });

                $(".shipping-summary .edit-button", plugin).on("click", function () {
                    $(".order-review-actions").addClass("d-none");
                    if (!$("#checkout-main").hasClass("multi-ship")) {
                        $("body").trigger("shipping:selectSingleShipping");
                        
                        var url = $("#shippingUrl").val();
                        $.ajax({
                            url: url,
                            method: "GET",
                            success: function (data) {
                                if (!data.error) {
                                    $(".invalid-address-err-message").hide();
                                    var selectelement = $(".dynamicaddresslist");
                                    selectelement.empty();
                                    selectelement.append("<option value='new'>お届け先住所を選択</option>");
                                    // Loop through the addressList in the JSON data and create options
                                    data.addressList.forEach(function (address) {
                                        var option = $("<option>");
                                        option.attr("data-first-name", address.fn);
                                        option.attr("data-last-name", address.ln);
                                        // Added a comment to the code to fix PTJE-2183.
                                        // if (address.a2) {
                                        //     option.attr("data-address", `${address.a1}, ${address.a2}`);
                                        // } else {
                                        //     option.attr("data-address", `${address.a1}`);
                                        // }
                                        option.attr("data-city", address.city);
                                        option.attr("data-state-code", address.state);
                                        option.attr("data-country-code", address.country);
                                        option.attr("data-phone", address.phone);
                                        option.attr("data-address1", address.a1);
                                        if ("a2" in address) {
                                            option.attr("data-address2", address.a2);
                                        }
                                        else {
                                            option.attr("data-address2", "");
                                        }
                                        option.attr("data-postal-code", address.zip);
                                        if (address.default) {
                                            option.prop("selected", "selected");
                                        }
                                        option.val("ab_" + address.id); // Set the value attribute
                                        if (address.a2) {
                                            option.text(`${address.ln} ${address.fn}, ${address.zip},${address.state}, ${address.city}, ${address.a1}, ${address.a2}`);
                                        } else {
                                            option.text(`${address.ln} ${address.fn}, ${address.zip},${address.state}, ${address.city}, ${address.a1}`);
                                        }
                                        // Append the option to the select element
                                        selectelement.append(option);
                                    });
                                }
                            }
                        });
                    }
                    $('#checkout-main').removeClass('multi-ship');
                    members.gotoStage("shipping");
                });

                $(".payment-summary .edit-button", plugin).on("click", function () {
                    members.gotoStage("payment"); 
                    $(".order-review-actions").addClass("d-none");
                    setTimeout(function () {
                        if ($(".paypay-option-wrap").hasClass("active")) {
                            $(".js-address-validate").addClass("d-none");
                            $(".next-step-button-payment").removeClass("d-none");
                            $(".js-place-order").addClass("d-none");
                            $(".paypay-button").addClass("d-none");
                        } else {
                            $(".user-payment-instruments .saved-payment-instrument:first-child").trigger("click");
                        }
                    }, 50);
                });

                //
                // remember stage (e.g. shipping)
                //
                updateUrl(members.currentStage);

                //
                // Listen for foward/back button press and move to correct checkout-stage
                //
                $(window).on("popstate", function (e) {
                    //
                    // Back button when event state less than current state in ordered
                    // checkoutStages array.
                    //
                    if (e.state === null ||
                        checkoutStages.indexOf(e.state) < members.currentStage) {
                        members.handlePrevStage(false);
                    } else if (checkoutStages.indexOf(e.state) > members.currentStage) {
                        // Forward button  pressed
                        members.handleNextStage(false);
                    }
                });

                //
                // Set the form data
                //
                plugin.data("formData", formData);
            },

            /**
             * The next checkout state step updates the css for showing correct buttons etc...
             */
            nextStage: function () {
                var promise = members.updateStage();

                promise.done(function () {
                    // Update UI with new stage
                    $(".error-message").hide();
                    members.handleNextStage(true);
                });

                promise.fail(function (data) {
                    // show errors
                    if (data) {
                        if (data.errorStage) {
                            members.gotoStage(data.errorStage.stage);

                            if (data.errorStage.step === "billingAddress") {
                                var $billingAddressSameAsShipping = $(
                                    "input[name$='_shippingAddressUseAsBillingAddress']"
                                );
                                if ($billingAddressSameAsShipping.is(":checked")) {
                                    $billingAddressSameAsShipping.prop("checked", false);
                                }
                            }
                        }

                        if (data.errorMessage) {
                            if (data.errorType == "technical") {
                                $(".error-message.technical-error").show();
                                $(".technical-error .error-message-text").html(data.errorMessage);
                            } else if (data.errorType == "ooserror") {
                                $(".error-message.payment-error").show();
                                $(".payment-error .payment-error-message-text").html(data.OOSerrorMessage);
                            } else if (data.icmError == "icmError") {
                                $(".error-message.payment-error").show();
                                $(".payment-error .payment-error-message-text").html(data.icmErrorMessage);
                            } else {
                                $(".error-message.payment-error").show();
                                $(".payment-error .payment-error-message-text-s3").html(data.errorMessage);
                                $(".payment-summary button.edit-button").trigger("click");
                                $('#expirationMonth').val($('#expirationMonth option:first').val());
                                $('#expirationYear').val($('#expirationYear option:first').val());
                            }
                            $(document).trigger("utag:checkoutError", { errorMessage: data.errorMessage});
                        }
                    }
                });
            },

            /**
             * The next checkout state step updates the css for showing correct buttons etc...
             *
             * @param {boolean} bPushState - boolean when true pushes state using the history api.
             */
            handleNextStage: function (bPushState) {
                if (members.currentStage < checkoutStages.length - 1) {
                    // move stage forward
                    members.currentStage++;

                    //
                    // show new stage in url (e.g.payment)
                    //
                    if (bPushState) {
                        updateUrl(members.currentStage);
                    }

                    // push tealium view data to data layer on each checkout stage updates
                    $(document).trigger("utag:checkout", {
                        checkoutStage: tealiumModules[members.currentStage]
                    });
                }

                addRemoveStickyHeader(members.currentStage);

                // Set the next stage on the DOM
                $(plugin).attr("data-checkout-stage", checkoutStages[members.currentStage]);
                var stage = checkoutStages[members.currentStage];
                if (stage === "placeOrder") {
                    $(".next-step-button-payment.next-step-second").addClass('with-step4');
                    $(".paypay-button").removeClass('d-none');
                } else {
                    $(".next-step-button-payment.next-step-second").removeClass('with-step4');
                }

                if (stage === "payment") { 
                    $(".next-step-button-payment.next-step-second").addClass('with-step3');
                    $(".paypay-button").addClass('d-none');
                    if ($(".paypay-option-wrap").hasClass("active")) {
                        $(".js-address-validate").addClass("d-none");
                        $(".next-step-button-payment").removeClass("d-none");
                    }
                } else {
                    $(".next-step-button-payment.next-step-second").removeClass('with-step3');
                }
                
                $("body").trigger("checkout:newstage");
            },

            /**
             * Previous State
             */
            handlePrevStage: function () {
                if (members.currentStage > 0) {
                    // move state back
                    members.currentStage--;
                    updateUrl(members.currentStage);           

                    if (checkoutStages[members.currentStage] === "shipping" && $(".shipping-address-block") && !$(".shipping-address-block").hasClass("d-none")) {
                        $(".js-address-validate").removeClass("d-none");
                        $(".next-step-button").addClass("d-none");
                    }

                    if (checkoutStages[members.currentStage] === "payment") {
                        $('.js-place-order').addClass('d-none');
                    }
                }

                $(plugin).attr("data-checkout-stage", checkoutStages[members.currentStage]);
            },

            /**
             * Use window history to go to a checkout stage
             * @param {string} stageName - the checkout state to goto
             */
            gotoStage: function (stageName) {
                members.currentStage = checkoutStages.indexOf(stageName);
                updateUrl(members.currentStage);
                $(plugin).attr("data-checkout-stage", checkoutStages[members.currentStage]);
                addRemoveStickyHeader(members.currentStage);

                // push tealium view data to data layer while editing a specific checkout step
                $(document).trigger("utag:checkout", {
                    checkoutStage: tealiumModules[members.currentStage]
                });
            }
        };

        //
        // Initialize the checkout
        //
        members.initialize();
        addRemoveStickyHeader(members.currentStage);

        return this;
    };
}(jQuery)); // eslint-disable-line


var exports = {
    initialize: function () {
        $("#checkout-main").checkout();
        toolTip.tooltipFunctionality();

        //Forgot password link
        require("../login/login").resetPassword();
        require("../login/login").reloadOnClose();
        require("../components/bluefin").init();
    },

    updateCheckoutView: function () {
        $("body").on("checkout:updateCheckoutView", function (e, data) {
            if (data.csrfToken) {
                $("input[name*='csrf_token']").val(data.csrfToken);
            }
            customerHelpers.methods.updateCustomerInformation(data.customer, data.order);
            shippingHelpers.methods.updateMultiShipInformation(data.order);
            summaryHelpers.updateTotals(data.order.totals);
            data.order.shipping.forEach(function (shipping) {
                shippingHelpers.methods.updateShippingInformation(
                    shipping,
                    data.order,
                    data.customer,
                    data.options
                );
            });
            billingHelpers.methods.updateShippingUUID(data.order);
            billingHelpers.methods.updateBillingInformation(
                data.order,
                data.customer,
                data.options
            );
            billingHelpers.methods.updatePaymentInformation(data.order, data.options);
            billingHelpers.methods.updateGiftCardInformation(data.order);
            var instruments = data.order.billing.payment.selectedPaymentInstruments || [];
            var selectedMethod = instruments.length ? instruments[0].paymentMethod : data.paymentMethod;
            if (instruments.length > 1) {
                var selectedMethod = 'GIFT_CARD_CC_MIXED';
            }
            setTimeout(function () {
                if (selectedMethod === "PAYPAY") {
                    $(".paypay-button").show();
				    $(".paypay-logo-image").show();
                    $(".payment-details").hide();
                    $(".order-review-actions .sticky-place-order-btn").hide();
                    sessionStorage.setItem("selectedPaymentMethod", 'payPaySection');
                    $(".next-step-button-payment").addClass("payPaySection");
                } else if (selectedMethod === "CREDIT_CARD") {
                    $(".place-order").show();
                    $(".paypay-button").hide();
				    $(".paypay-logo-image").hide();
                    $(".payment-details").show();
                    $(".place-order").show();
                    $(".order-review-actions .sticky-place-order-btn").show().removeClass("d-none");
                    sessionStorage.setItem("selectedPaymentMethod", 'creditCardSection');
                    $(".next-step-button-payment").removeClass("payPaySection");
                    if ($('.check-isBopis').val() < 1) {
                        $('#billingAddressSelector').val('').trigger('change');
                    }
                } else if (selectedMethod === "GIFT_CARD_CC_MIXED") {
                    $(".place-order").show();
                    $(".paypay-button").hide();
				    $(".paypay-logo-image").hide();
                    $(".payment-details").show();
                    $(".place-order").show();
                    $(".order-review-actions .sticky-place-order-btn").show().removeClass("d-none");
                    sessionStorage.setItem("selectedPaymentMethod", 'giftcardCreditcardMixed');
                    $(".next-step-button-payment").removeClass("payPaySection");
                    if ($('.check-isBopis').val() < 1) {
                        $('#billingAddressSelector').val('').trigger('change');
                    }
                } else if (selectedMethod === "GIFT_CARD"){
                    $(".place-order").show();
                    $(".paypay-button").hide();
				    $(".paypay-logo-image").hide();
                    $(".payment-details").show();
                    $(".place-order").show();
                    $(".order-review-actions .sticky-place-order-btn").show().removeClass("d-none");
                    sessionStorage.setItem("selectedPaymentMethod", 'giftcardonly');
                    $(".next-step-button-payment").removeClass("payPaySection");
                    if ($('.check-isBopis').val() < 1) {
                        $('#billingAddressSelector').val('').trigger('change');
                    }
                }
                else {
                    $(".paypay-button").hide();
                    $(".paypay-logo-image").hide();
                }
            }, 500);
            summaryHelpers.updateOrderProductSummaryInformation(data.order, data.options, data.currentStage);
        });
    },

    disableButton: function () {
        $("body").on("checkout:disableButton", function (e, button) {
            $(button).prop("disabled", true);
        });
    },

    enableButton: function () {
        $("body").on("checkout:enableButton", function (e, button) {
            $(button).prop("disabled", false);
        });
    }
};

// for PTJE-938 credit card  month / year  handling error message

$("select").on("blur", function () {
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

    // Compare the entered date with the current date
    if (enteredYear < currentYear || (enteredYear === currentYear && enteredMonth < currentMonth)) {
        $(".past-date-error").show();
        $(".expirationMonth").addClass("is-error");
        $(".expirationYear").addClass("is-error");
    } else {
    // Proceed with further actions
        $(".expirationMonth").removeClass("is-error");
        $(".expirationYear").removeClass("is-error");
        $(".past-date-error").hide();
    }

});

$(".info-icon").on("click", function (e) {
    e.stopPropagation();
    var tooltip = $(this).next(".icon-hover-info");
// Close other open tooltips
    $(".icon-hover-info.active").not(tooltip).removeClass("active");
// Toggle current tooltip
    tooltip.toggleClass("active");
});

// Close tooltip when clicking outside
$(document).on("click", function () {
    $(".icon-hover-info.active").removeClass("active");
});

function checkCreditCardExpiry() {
    $(".saved-payment-instrument").each(function () {
        const $card = $(this);

        const expiryMonth = parseInt($card.data("expiry-month"), 10);  
        const expiryYear = parseInt($card.data("expiry-year"), 10);    

        if (!expiryMonth || !expiryYear) return;
        const expiryDate = new Date(expiryYear, expiryMonth, 0);
        expiryDate.setHours(23, 59, 59, 999);

        const today = new Date();

        if (today > expiryDate) { 
            if ($card.find(".expired-card-error").length === 0) {
                const errorHtml = `
                    <div class="expired-card-error text-danger">
                        有効期限が切れています。
                    </div>
                `; 
                $card.append(errorHtml);
            }
            $card.addClass("card-expired");
            $(".card-expired .expired-card-error").removeClass("d-none");
        }
    });
}


[customerHelpers, billingHelpers, shippingHelpers, addressHelpers].forEach(function (library) {
    Object.keys(library).forEach(function (item) {
        if (typeof library[item] === "object") {
            exports[item] = $.extend({}, exports[item], library[item]);
        } else {
            exports[item] = library[item];
        }
    });
});

module.exports = exports;
