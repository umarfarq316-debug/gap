"use strict";

var addressHelpers = require("./address");
var cleave = require("../components/cleave");
var creditCardValidator = require("card-validator");

/**
 * updates the billing address selector within billing forms
 * @param {Object} order - the order model
 * @param {Object} customer - the customer model
 */
function updateBillingAddressSelector(order, customer) {
    var shippings = order.shipping;

    var form = $("form[name$=billing]")[0];
    var $billingAddressSelector = $("#billingAddressSelector", form);
    var hasSelectedAddress = false;

    if ($billingAddressSelector && $billingAddressSelector.length === 1) {
        $billingAddressSelector.empty();
        // Add New Address option
        $billingAddressSelector.append(addressHelpers.methods.optionValueForAddress(
            null,
            false,
            order,
            { type: "billing" }));

        if (order.resources && order.resources.shippingAddresses) {
            // Separator -
            $billingAddressSelector.append(addressHelpers.methods.optionValueForAddress(
                order.resources.shippingAddresses, false, order, {
                    // className: "multi-shipping",
                    type: "billing"
                }
            ));
        }

        shippings.forEach(function (aShipping) {
            if (!order.billing.billingAddress.address) return;
            var isSelected = order.billing.matchingAddressId === aShipping.UUID;
            hasSelectedAddress = hasSelectedAddress || isSelected;
            if(!aShipping.bopisAddress) {
                // Shipping Address option
                $billingAddressSelector.append(
                    addressHelpers.methods.optionValueForAddress(aShipping, isSelected, order,
                        {
                            // className: "multi-shipping",
                            type: "billing"
                        }
                    )
                );
            }
        });

        if (customer.addresses && customer.addresses.length > 0) {
            $billingAddressSelector.append(addressHelpers.methods.optionValueForAddress(
                order.resources.accountAddresses, false, order));
            customer.addresses.forEach(function (address) {
                var isSelected = order.billing.matchingAddressId === address.ID;
                hasSelectedAddress = hasSelectedAddress || isSelected;
                // Customer Address option
                $billingAddressSelector.append(
                    addressHelpers.methods.optionValueForAddress({
                        UUID: "ab_" + address.ID,
                        shippingAddress: address
                    }, isSelected, order, { type: "billing" })
                );
            });
        }

        if (customer.customerPaymentInstruments && customer.customerPaymentInstruments.length) {
            customer.customerPaymentInstruments.forEach(function (paymentInstrument) {
                var billingAddress = paymentInstrument.billingAddress;
                var isSelected = paymentInstrument.isDefaultPayment;
                // Customer Address option
                $billingAddressSelector.append(
                    addressHelpers.methods.optionValueForAddress({
                        UUID: billingAddress.addressId,
                        shippingAddress: billingAddress
                    }, isSelected, order, { type: "billing" })
                );
            });
        }
    }

    if (hasSelectedAddress
        || (!order.billing.matchingAddressId && order.billing.billingAddress.address)) {
        // show
        $(form).attr("data-address-mode", "edit");
    } else {
        $(form).attr("data-address-mode", "new");
    }

    $billingAddressSelector.show();
}

/**
 * Updates the billing address form values within payment forms without any payment instrument validation
 * @param {Object} order - the order model
 */
function updateBillingAddress(order) {
    var billing = order.billing;
    if (!billing.billingAddress || !billing.billingAddress.address) return;

    var form = $("form[name=dwfrm_billing]");
    if (!form) return;

    $("input[name$=_firstName]", form).val(billing.billingAddress.address.firstName);
    $("input[name$=_lastName]", form).val(billing.billingAddress.address.lastName);
    $("input[name$=_address1]", form).val(billing.billingAddress.address.address1);
    $("input[name$=_address2]", form).val(billing.billingAddress.address.address2);
    $("input[name$=_city]", form).val(billing.billingAddress.address.city);
    $("input[name$=_postalCode]", form).val(billing.billingAddress.address.postalCode);
    $("select[name$=_stateCode],input[name$=_stateCode]", form)
        .val(billing.billingAddress.address.stateCode);
    $("select[name$=_country]", form).val(billing.billingAddress.address.countryCode.value);
    $("input[name$=_phone]", form).val(billing.billingAddress.address.phone);
    $("input[name$=_email]", form).val(order.orderEmail);
}

/**
 * Validate and update payment instrument form fields
 * @param {Object} order - the order model
 */
function validateAndUpdateBillingPaymentInstrument(order) {
    var billing = order.billing;
    if (!billing.payment || !billing.payment.selectedPaymentInstruments
        || billing.payment.selectedPaymentInstruments.length <= 0) return;

    var form = $("form[name=dwfrm_billing]");
    if (!form) return;

    var instrument = billing.payment.selectedPaymentInstruments[0];
    $("select[name$=expirationMonth]", form).val(instrument.expirationMonth);
    $("select[name$=expirationYear]", form).val(instrument.expirationYear);
    $("select[name$=cardNumber]", form).val(instrument.cardNumber);
    // Force security code clear
    $("input[name$=securityCode]", form).val("");
}

/**
 * Updates the billing address form values within payment forms
 * @param {Object} order - the order model
 */
function updateBillingAddressFormValues(order) {
    module.exports.methods.updateBillingAddress(order);
    module.exports.methods.validateAndUpdateBillingPaymentInstrument(order);
}

/**
 * clears the billing address form values
 */
function clearBillingAddressFormValues() {
    updateBillingAddressFormValues({
        billing: {
            billingAddress: {
                address: {
                    countryCode: {}
                }
            }
        }
    });
}

/**
 * update billing address summary and contact information
 * @param {Object} order - checkout model to use as basis of new truth
 */
function updateBillingAddressSummary(order) {
    // update billing address summary
    var addressSummary = "";
    if (order.billing.payment.selectedPaymentInstruments.length > 0) {
        for (var i = 0; i < order.billing.payment.selectedPaymentInstruments.length; i++) {
            var paymentInstrument = order.billing.payment.selectedPaymentInstruments[i];
            if (paymentInstrument.paymentMethod === "CREDIT_CARD" || paymentInstrument.paymentMethod === "GIFT_CARD" ) {
                if ($(".billing .address-summary").length === 0) {
                    addressSummary = "<div class=\"summary-details billing card-section card-items-billing-address pt-2\">" +
                        "<span class=\"summary-section-label billing-addr-label card-info-title d-block pb-1\">" + order.resources.billingAddressHeader + "</span>" +
                        "<div class =\"address-summary\">" +
                            "<div>" +
                                "<span class=\"lastName\">" +
                                    (order.billing.billingAddress.address.lastName ? order.billing.billingAddress.address.lastName : "") +
                                " </span>" +
                                "<span class=\"firstName\">"+
                                    (order.billing.billingAddress.address.firstName ? order.billing.billingAddress.address.firstName : "") +
                                "</span>" +
                                "<span class=\"postalCode postal-code d-block\">"+
                                    (order.billing.billingAddress.address.postalCode ? order.billing.billingAddress.address.postalCode : "") +
                                "</span>" +
                                "<span class=\"stateCode state-code\">"+
                                    (order.billing.billingAddress.address.stateCode ? order.billing.billingAddress.address.stateCode : "") +
                                "</span>" +
                                "<span class=\"city\">"+
                                    (order.billing.billingAddress.address.city ? order.billing.billingAddress.address.city : "") +
                                "</span>" +
                                "<span class=\"address1\">"+
                                    (order.billing.billingAddress.address.address1 ? order.billing.billingAddress.address.address1 : "") +
                                "</span>" +
                                "<span class=\"address2\">"+
                                    (order.billing.billingAddress.address.address2 ? order.billing.billingAddress.address.address2 : "") +
                                "</span>" +
                            "</div>" +
                        "</div>" +
                    "</div>" +
                    "<div class=\"billing-phone\">" +
                        (order.billing.billingAddress.address.phone ? order.billing.billingAddress.address.phone : "") +
                    "</div>";
                    $(".card-summary .js-billing-summary").append(addressSummary);
                } else {
                    $(".billing").remove();
                    $(".billing-phone").empty();
                    addressSummary = "<div class=\"summary-details billing card-section card-items-billing-address pt-2\">" +
                        "<span class=\"summary-section-label billing-addr-label card-info-title d-block pb-1\">" + order.resources.billingAddressHeader + "</span>" +
                        "<div class =\"address-summary\">" +
                            "<div>" +
                                "<span class=\"lastName\">" +
                                    (order.billing.billingAddress.address.lastName ? order.billing.billingAddress.address.lastName : "") +
                                " </span>" +
                                "<span class=\"firstName\">"+
                                    (order.billing.billingAddress.address.firstName ? order.billing.billingAddress.address.firstName : "") +
                                "</span>" +
                                "<span class=\"postalCode postal-code d-block\">"+
                                    (order.billing.billingAddress.address.postalCode ? order.billing.billingAddress.address.postalCode : "") +
                                "</span>" +
                                "<span class=\"stateCode state-code\">"+
                                    (order.billing.billingAddress.address.stateCode ? order.billing.billingAddress.address.stateCode : "") +
                                "</span>" +
                                "<span class=\"city\">"+
                                    (order.billing.billingAddress.address.city ? order.billing.billingAddress.address.city : "") +
                                "</span>" +
                                "<span class=\"address1\">"+
                                    (order.billing.billingAddress.address.address1 ? order.billing.billingAddress.address.address1 : "") +
                                "</span>" +
                                "<span class=\"address2\">"+
                                    (order.billing.billingAddress.address.address2 ? order.billing.billingAddress.address.address2 : "") +
                                "</span>" +
                            "</div>" +
                        "</div>" +
                    "</div>" +
                    "<div class=\"billing-phone\">" +
                        (order.billing.billingAddress.address.phone ? order.billing.billingAddress.address.phone : "") +
                    "</div>";
                    $(".card-summary .js-billing-summary").append(addressSummary);
                }
            } else {
                $(".billing").empty();
                $(".billing-phone").empty();
            }
        }
    }

    // update billing parts of order summary
    $(".order-summary-email").text(order.orderEmail);

    if (order.billing.billingAddress.address) {
        $(".order-summary-phone").text(order.billing.billingAddress.address.phone);
    }
}

/**
 * Updates the billing information in checkout, based on the supplied order model
 * @param {Object} order - checkout model to use as basis of new truth
 * @param {Object} customer - customer model to use as basis of new truth
 * @param {Object} [options] - options
 */
function updateBillingInformation(order, customer) {
    updateBillingAddressSelector(order, customer);

    // update billing address form
    updateBillingAddressFormValues(order);

    // update billing address summary and billing parts of order summary
    updateBillingAddressSummary(order);
}

/**
 * Updates the payment information in checkout, based on the supplied order model
 * @param {Object} order - checkout model to use as basis of new truth
 */
function updatePaymentInformation(order) {
    // update payment details
    var $paymentSummary = $(".payment-details");
    var htmlToAppend = "";

    if (order.billing.payment && order.billing.payment.selectedPaymentInstruments
        && order.billing.payment.selectedPaymentInstruments.length > 0) {
        for (var i = 0; i < order.billing.payment.selectedPaymentInstruments.length; i++) {
            var paymentInstrument = order.billing.payment.selectedPaymentInstruments[i];
            if (paymentInstrument && paymentInstrument.type) {
                htmlToAppend += "<div class='credit-card-number'><span class ='d-inline-block card-type " +paymentInstrument.type.toLowerCase()
            + "'" + "></span><span id='cardNumber'>" + order.resources.lastFour + " "
            + paymentInstrument.lastFour
            + "</span></div><div class='credit-card-expiration-date'><span>"
            + order.resources.cardEnding + " "
            + paymentInstrument.expirationMonth
            + "/" + paymentInstrument.expirationYear
            + "</span></div>";
            }
        }
    }

    $paymentSummary.empty().append(htmlToAppend);
}

/**
 * Updates the gift card information in checkout, based on the supplied order model
 * @param {Object} order - checkout model to use as basis of new truth
 */
function updateGiftCardInformation(order) {
    var htmlToAppend = "";
    if (order.billing.payment && order.billing.payment.selectedPaymentInstruments
        && order.billing.payment.selectedPaymentInstruments.length > 0) {
        for (var i = 0; i < order.billing.payment.selectedPaymentInstruments.length; i++) {
            var paymentInstrument = order.billing.payment.selectedPaymentInstruments[i];
            if (paymentInstrument && paymentInstrument.paymentMethod === 'GIFT_CARD') {
                htmlToAppend += "<div class='gift-card-number-billing-details d-flex'>"
                    + "<svg xmlns='http://www.w3.org/2000/svg' width='20' height='13' viewBox='0 0 20 13' fill='none'>"
                    + "<path fill-rule='evenodd' clip-rule='evenodd' d='M18.3333 1.29998H1.66667C1.43655 1.29998 1.25 1.49144 1.25 1.72762V11.2895C1.25 11.5256 1.43655 11.7171 1.66667 11.7171H18.3333C18.5635 11.7171 18.75 11.5256 18.75 11.2895V1.72762C18.75 1.49144 18.5635 1.29998 18.3333 1.29998ZM1.66667 0.0170898H18.3333C19.2538 0.0170898 20 0.782919 20 1.72762V11.2895C20 12.2342 19.2538 13 18.3333 13H1.66667C0.746192 13 0 12.2342 0 11.2895V1.72762C0 0.782919 0.746192 0.0170898 1.66667 0.0170898Z' fill='#2B2B2B'/>"
                    + "<path d='M6.86719 3.52399C7.03586 3.08483 7.25164 2.69971 7.52148 2.50739C8.38688 1.89073 9.57577 2.11058 10.1768 2.9986C10.6141 3.64501 10.6179 4.46662 10.2549 5.10406H20V6.38727H7.86426C7.93945 6.46935 8.01529 6.54715 8.09668 6.61774C8.57678 7.03407 9.22043 7.30505 10.2441 7.53766L10.0645 8.37262C8.99165 8.12888 8.19231 7.81961 7.55957 7.27106C7.29609 7.04257 7.07123 6.7772 6.86719 6.47321V12.9996H5.61719V6.49567C5.41698 6.79042 5.19656 7.04809 4.93945 7.27106C4.30676 7.81971 3.50731 8.12885 2.43457 8.37262L2.25391 7.53766C3.2777 7.30505 3.92124 7.03407 4.40137 6.61774C4.4829 6.54703 4.55945 6.46952 4.63477 6.38727H0V5.10406H2.34766C1.98463 4.46661 1.98847 3.64503 2.42578 2.9986C3.02678 2.11064 4.21568 1.89074 5.08105 2.50739C5.29209 2.65784 5.46907 2.9267 5.61719 3.24664V0.0171509H6.86719V3.52399ZM4.58691 3.23688C4.11418 2.90023 3.46499 3.02043 3.13672 3.50543C2.80844 3.9907 2.92562 4.65777 3.39844 4.99469C3.4249 5.01338 3.55592 5.07412 3.86133 5.09918C3.89404 5.10186 3.92788 5.10237 3.96191 5.10406H4.3877C4.5268 5.09792 4.6704 5.08702 4.81445 5.07184C4.9676 5.0557 5.11654 5.03644 5.25488 5.0152C5.22594 4.87482 5.19209 4.72467 5.15332 4.57184C5.06798 4.23543 4.96429 3.90899 4.84473 3.64606C4.71471 3.36015 4.61291 3.2554 4.58691 3.23688ZM9.46582 3.50543C9.13759 3.02041 8.48837 2.9003 8.01562 3.23688C7.98963 3.2554 7.88783 3.36015 7.75781 3.64606C7.63824 3.90899 7.53457 4.23541 7.44922 4.57184C7.41045 4.72468 7.3766 4.87481 7.34766 5.0152C7.48603 5.03644 7.63489 5.0557 7.78809 5.07184C7.93218 5.08702 8.0757 5.09792 8.21484 5.10406H8.64062C8.67444 5.10237 8.70773 5.10184 8.74023 5.09918C9.04625 5.07411 9.17785 5.01331 9.2041 4.99469C9.67692 4.65777 9.7941 3.9907 9.46582 3.50543Z' fill='#2B2B2B'/>"
                    + "</svg>"
                    + "下4桁："
                    + "<span>" + paymentInstrument.maskedGiftCardCode + "</span>"
                    + "</div>";
            }
        }
    }

    var giftCardBillingDetailsHtml = "<div class='gift-card-billing-details pt-2 mt-2 d-none'>"
        + "<div class='gift-card-billing-details-title mb-1'>"
        + "ギフトカード情報"
        + "</div>"
        + "<div class='gift-card-number-summary-details'>"
        + "</div>"
        + "</div>";

    // Rebuild the gift-card-billing-details block inside .card-summary .js-billing-summary
    var billingSummary = $(".card-summary .js-billing-summary");
    billingSummary.find(".gift-card-billing-details").remove();
    billingSummary.append(giftCardBillingDetailsHtml);

    var giftCardPaymentSummary = billingSummary.find(".gift-card-number-summary-details");
    var giftCardBillingDetails = billingSummary.find(".gift-card-billing-details");

    giftCardPaymentSummary.append(htmlToAppend);

    var toggleGiftcarsdDetails = htmlToAppend ? 'removeClass' : 'addClass';
    giftCardBillingDetails[toggleGiftcarsdDetails]('d-none');
}

/**
 * clears the credit card form
 */
function clearCreditCardForm() {
    $("input[name$='_cardNumber']").data("cleave").setRawValue("");
    $("select[name$='_expirationMonth'] option:first").attr("selected", "selected");
    $("select[name$='_expirationYear'] option:first").attr("selected", "selected");
    $("input[name$='_securityCode']").val("");
}

function updatePaymentCardForm(newCard) {
    var bluefinIframe = $("#bluefin-frame");
    var creditCardFormFields = (newCard && bluefinIframe.length ? "" : "input[name$='_cardNumber'], ") +
        "select[name$='_expirationMonth'], select[name$='_expirationYear'], input[name$='_securityCode']";

    if (newCard) {
        $(creditCardFormFields).attr("required", true);
    } else {
        $(creditCardFormFields).removeAttr("required");
    }

    $(".next-step-second:not(.d-none) .submit-payment").prop("disabled", true);
}

/**
 * Adds the shippent UUID to a button on billing page.
 * This UUID will be used to identify the shipping address in the address dropdown on billing.
 */
function updateShippingUUID(order) {
    var shippings = order.shipping;
    var form = $("form[name$=billing]")[0];

    if (shippings.length > 0) {
        $(".back-btn-same-as-shipping", form).attr("shipping-add-uuid", shippings[0].UUID);
    }
}

/**
 * Updates the billing address form fields with the selected address
 * @param {JQuerySelector} form
 * @param {JQuerySelector} selectedOption
 */
function updateSelectedBillingAddress(form, selectedOption) {
    if (!form.length || !selectedOption.length) {
        return;
    }

    var optionID = selectedOption[0].value;

    if (optionID === "new") {
        // Show Address
        $(form).attr("data-address-mode", "new");
    } else {
        // Hide Address
        $(form).attr("data-address-mode", "shipment");
    }

    // Copy fields
    var addressAttrs = selectedOption.data();
    var element;

    Object.keys(addressAttrs).forEach(function (attr) {
        element = attr === "countryCode" ? "country" : attr;
        if (element === "cardNumber") {
            $(".cardNumber").data("cleave").setRawValue(addressAttrs[attr]);
        } else {
            $("[name$=" + element + "]", form).val(addressAttrs[attr]);
        }
    });
}

module.exports = {
    methods: {
        updateBillingAddressSelector: updateBillingAddressSelector,
        updateBillingAddressFormValues: updateBillingAddressFormValues,
        clearBillingAddressFormValues: clearBillingAddressFormValues,
        updateBillingInformation: updateBillingInformation,
        updatePaymentInformation: updatePaymentInformation,
        updateGiftCardInformation: updateGiftCardInformation,
        clearCreditCardForm: clearCreditCardForm,
        updateBillingAddress: updateBillingAddress,
        validateAndUpdateBillingPaymentInstrument: validateAndUpdateBillingPaymentInstrument,
        updateBillingAddressSummary: updateBillingAddressSummary,
        updateShippingUUID: updateShippingUUID,
        getCreditCardType: cleave.getCreditCardType
    },

    showBillingDetails: function () {
        $(".btn-show-billing-details").on("click", function () {
            $(this).parents("[data-address-mode]").attr("data-address-mode", "new");
        });
    },

    hideBillingDetails: function () {
        $(".btn-hide-billing-details").on("click", function () {
            $(this).parents("[data-address-mode]").attr("data-address-mode", "shipment");
        });
    },

    selectBillingAddress: function () {
        $(".payment-form .addressSelector:not(.billingState)").on("change", function () {
            var form = $(this).parents("form");
            var selectedOption = $("option:selected", this);

            updateSelectedBillingAddress(form, selectedOption);
        });

        if ($("#billingAddressSelector").find(":selected").length) {
            $("#billingState").removeAttr("required");
        }
    },

    handleSecurityCodeNumber: function () {
        $("#securityCode").on("blur", function () {
            var securityCodeElem = $(this);
            var errorMsg = securityCodeElem.data("invalid-number");
            var securityCodeLength = $(this).val().length;

            if (securityCodeLength < 3 || securityCodeLength > 4) {
                securityCodeElem.addClass("is-invalid");
                $("input[id=securityCode]")[0].setCustomValidity("");
                $("#securityCodeInvalidMessage").text(errorMsg);
            } else {
                securityCodeElem.removeClass("is-invalid");
                $("input[id=securityCode]")[0].setCustomValidity("");
                $("#securityCodeInvalidMessage").text("");
            }
        });
    },

    handleCreditCardNumber: function () {
        cleave.handleCreditCardNumber(".cardNumber", "#cardType");
        $("#cardNumber").on("blur", function () {
            var cardNumberElem = $("#cardNumber");
            var errorMsg = cardNumberElem.data("invalid-number");
            var cardNumber = $(this).val();
            var isValidCardNumber = creditCardValidator.number(cardNumber).isValid;

            if (cardNumber) {
                if (!isValidCardNumber) {
                    cardNumberElem.addClass("is-invalid");
                    $("input[id=cardNumber]")[0].setCustomValidity("invalid Error");
                    $("#cardNumberInvalidMessage").text(errorMsg);
                }
                else {
                    cardNumberElem.removeClass("is-invalid");
                    $("input[id=cardNumber]")[0].setCustomValidity("");
                    $("#cardNumberInvalidMessage").text("");
                }
            }
        });
    },

    santitizeForm: function () {
        $("body").on("checkout:serializeBilling", function (e, data) {
            var serializedForm = cleave.serializeData(data.form);

            data.callback(serializedForm);
        });
    },

    selectSavedPaymentInstrument: function () {
        $(document).on("click", ".saved-payment-instrument", function (e) {
            e.preventDefault();

            $(this).not(".selected-payment").find(".saved-payment-security-code").val("");
            $(".saved-payment-instrument").removeClass("selected-payment");
            $(this).addClass("selected-payment");
            $(".saved-payment-instrument .card-image").removeClass("checkout-hidden");
            $(".saved-payment-instrument .security-code-input").addClass("checkout-hidden");
            $(".saved-payment-instrument.selected-payment" +
                " .card-image").addClass("checkout-hidden");
            $(".saved-payment-instrument.selected-payment " +
                ".security-code-input").removeClass("checkout-hidden");
            $(".saved-payment-security-code").removeAttr("required");
            $(this).find(".saved-payment-security-code").attr("required", true);
            $("#saveCreditCard").removeAttr("checked");
            $(".payment-information").data("is-new-payment", false);
            $("#billingAddressSelector option").removeAttr("selected");

            var selectedOption = $("#billingAddressSelector option[value=\"" + $(this).data("address-id") + "\"]");
            selectedOption.attr("selected", "selected");

            updateSelectedBillingAddress($("#dwfrm_billing"), selectedOption);

            updatePaymentCardForm(false);
            $(".expired-card-err").remove();
        });

        $(document).on("click", ".saved-payment-security-code", function (e) {
            e.stopPropagation();
        });

        var $selectedPaymentCard = $(".user-payment-instruments .selected-payment");
        if ($selectedPaymentCard.length) {
            $selectedPaymentCard.trigger("click");
        }
    },

    addNewPaymentInstrument: function () {
        $(".btn.add-payment").on("click", function (e) {
            e.preventDefault();
            $(".payment-information").data("is-new-payment", true);
            clearCreditCardForm();
            updatePaymentCardForm(true);
            $(".saved-payment-security-code").removeAttr("required");
            $(".saved-payment-security-code").val("");
            $(".credit-card-form").removeClass("checkout-hidden");
            $(".user-payment-instruments").addClass("checkout-hidden");
            $(".expired-card-err").remove();
        });
    },

    cancelNewPayment: function () {
        $(".cancel-new-payment").on("click", function (e) {
            e.preventDefault();
            $(".payment-information").data("is-new-payment", false);
            clearCreditCardForm();
            $(".selected-payment").trigger("click");
            $(".user-payment-instruments").removeClass("checkout-hidden");
            $(".credit-card-form").addClass("checkout-hidden");
        });
    },

    clearBillingForm: function () {
        $("body").on("checkout:clearBillingForm", function () {
            clearBillingAddressFormValues();
        });
    },

    paymentTabs: function () {
        $(".payment-options .nav-item").on("click", function (e) {
            e.preventDefault();
            var methodID = $(this).data("method-id");
            $(".payment-information").data("payment-method-id", methodID);
        });
    },

    /**
     * populates the shipping address into billing address form
     */
    shippingAddressToBilling: function () {
        $(".back-btn-same-as-shipping").on("click", function (e) {
            e.preventDefault();
            var $el = $(this);

            if ($el.parents("#dwfrm_billing").length > 0) {
                // Handle shipping address case
                var $newEl = $el.parents("#dwfrm_billing").find(".addressSelector option[value='"+ $el.attr("shipping-add-uuid")+"']");
                $newEl.prop("selected", "selected");
                $newEl.parent().trigger("change");
                $(".js-add-new-address").show();
                $(".addressSelector").show();
                $("#billingLabel").show();
            }
        });
    }

};
