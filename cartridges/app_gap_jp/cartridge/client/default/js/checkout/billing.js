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
