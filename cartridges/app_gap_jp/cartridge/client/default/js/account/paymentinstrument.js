"use strict";

var formValidation = require("../components/formValidation");
var cleave = require("../components/cleave");
var toolTip = require("../components/toolTip");
var scrollAnimate = require("base/components/scrollAnimate");
var utils = require("../utils");
var billing = require("../checkout/billing");

var url;

/**
 * handles the ajax error
 * @param {String} message
 */
function handleError(message) {
    $(".alert-danger").remove();

    var errorContent = "<div class=\"alert alert-danger alert-dismissible fade show\" role=\"alert\">" +
        "<button type=\"button\" class=\"close\" data-bs-dismiss=\"alert\" aria-label=\"Close\">" +
        "<span aria-hidden=\"true\">&times;</span>" +
        "</button>" +
        "<strong>Error!</strong> " + message +
        "</div>";

    $(".paymentInstruments").prepend(errorContent);
    scrollAnimate($(".alert-danger"));
}

module.exports = {
    removePayment: function () {
        $(document).on("click", ".remove-payment", function (e) {
            e.preventDefault();

            var $paymentMethod = $(this).parents(".payment-method");
            var cardInfo = $paymentMethod.find(".card-info-group");
            var addressInfo = $paymentMethod.find(".billing-info-group");

            if (cardInfo.length && addressInfo.length) {
                $(".payment-to-remove").empty().addClass("payment-card")
                    .append(cardInfo.html())
                    .append(addressInfo.html());
            }

            url = utils.appendParamsToUrl($(this).data("url"), {
                UUID: $(this).data("id"),
                addressID: $(this).data("addressId")
            });

            $(".delete-confirmation-btn")
                .off("click") // remove event handlers if any, that were attached previously.
                .on("click", function (f) {
                    f.preventDefault();

                    $.spinner().start();
                    $(".remove-payment").trigger("payment:remove", f);

                    // make a ajax call to delete the payment instrument
                    // if payment removed successfully, the page gets re-rendered with updated payment list
                    // else display the error message.
                    $.ajax({
                        url: url,
                        type: "get",
                        success: function (data) {
                            if (data.error) {
                                handleError(data.message);
                            } else {
                                $(".paymentInstruments").empty().html($(data).find(".paymentInstruments").html());
                            }

                            $.spinner().stop();
                        },
                        error: function (err) {
                            handleError(err.message);
                            $.spinner().stop();
                        }
                    });
                });
        });
    },

    submitPayment: function () {
        $("form.payment-form").on("submit", function (e) {
            var $form = $(this);
            e.preventDefault();
            url = $form.attr("action");
            $.spinner().start();
            $("form.payment-form").trigger("payment:submit", e);

            $(document).off("after:tokenize").on("after:tokenize", function (event, creditCardData) { // eslint-disable-line
                if (creditCardData) {
                    var values = creditCardData.values;
                    var dataToken = values.length ? values[0].value : "";
                    var cardType = cleave.getCreditCardType(dataToken);

                    $(".cardNumber").val(dataToken);
                    $("#cardType").val(cardType);
                }

                var formData = cleave.serializeData($form);

                // checks if address is selected from the address book and add addressID to the form data
                // the address fields will be validated only if the address is not selected from the address book
                if (!$("#paymentAddressSelector option:selected").is(":disabled") && $("#paymentAddressSelector").val()) {
                    formData+= "&addressId=" + $("#paymentAddressSelector").val().replace("ab_", "");
                }

                $.ajax({
                    url: url,
                    type: "post",
                    dataType: "json",
                    data: formData,
                    success: function (data) {
                        $.spinner().stop();
                        if (!data.success) {
                            formValidation($form, data);
                            $(".save-address-error").html(data.invalidAddressMessage);
                            $("form.payment-form").trigger("payment:submit:error", data);
                        } else {
                            $(".save-address-error").empty();
                            location.href = data.redirectUrl;
                        }
                    },
                    error: function (err) {
                        if (err.redirectUrl) {
                            window.location.href = err.responseJSON.redirectUrl;
                        }
                        $.spinner().stop();
                    }
                });
            });

            $(document).trigger("get:dataToken");

            return false;
        }).on("payment:submit:error", function(e, data) { // eslint-disable-line
            var serviceError = $(".service-error");
            serviceError.empty();

            if (data && data.serviceErrorMessage) {
                var errorHtml = "<div class=\"alert alert-danger alert-dismissible " +
                    "fade show\" role=\"alert\">" +
                    "</button>" + data.serviceErrorMessage + "</div>";

                serviceError.append(errorHtml);
                scrollAnimate($(".account-register"));
            }
        });
    },

    makeDefault: function () {
        $(document). on("click", ".make-default", function (e) {
            e.preventDefault();

            $.spinner().start();
            var $paymentMethod = $(this).parents(".payment-method");
            var billingAddress = $paymentMethod.find("[name=\"billing-address\"]");
            url = $(this).data("url");

            // request data
            var data = {
                defaultPayment: true,
                storedPaymentUUID: $(this).data("id"),
                addressId: $(this).data("addressId"),
                creditCardExpirationMonth: $(this).data("expiryMonth"),
                creditCardExpirationYear:$(this).data("expiryYear"),
                billingAddress: billingAddress.val()
            };

            // makes ajax request to set the selected credit card as default payment method
            // if successful, re-renders the payment list with updated default payment method at the top
            $.ajax({
                url: url,
                type: "post",
                data: data,
                success: function (res) {
                    if (res.error) {
                        handleError(res.message);
                    } else {
                        $(".paymentInstruments").empty().html($(res).find(".paymentInstruments").html());
                    }

                    $.spinner().stop();
                },
                error: function (err) {
                    handleError(err.message);
                    $.spinner().stop();
                }
            });
        });
    },

    selectAddress: function () {
        $(document).on("change", "#paymentAddressSelector", function () {
            var form = $(this).closest("form");
            var selectedOption = $(this).find("option:selected");
            var addressAttributes = selectedOption.data();

            Object.keys(addressAttributes).forEach(function (attr) {
                if (attr == "stateCode") {
                    form.find("[name$=" + attr + "] option").removeAttr("selected");
                    form.find("[name$=" + attr + "] option[id=" + addressAttributes[attr] +"]").attr("selected", "selected");
                } else {
                    form.find("[name$=" + attr + "]").val(addressAttributes[attr]);
                }
            });
        });

        $("#paymentAddressSelector").trigger("change");
    },

    toggleAddressForm: function () {
        $(document).on("click", "button.js-add-new-address", function (e) {
            e.preventDefault();

            $(".payment-address-block input:not(.billingCountry)").val("");
            $(".payment-address-block select option").removeAttr("selected");
            $(".payment-address-block").removeClass("d-none");
            $(".address-list-block").addClass("d-none");
            $("#paymentAddressSelector option:selected").prop("disabled", true);

            $(this).closest("form").trigger("invalid");
        });

        $(document).on("click", ".back-to-saved-address", function (e) {
            e.preventDefault();

            $(".payment-address-block").addClass("d-none");
            $(".address-list-block").removeClass("d-none");
            $("#paymentAddressSelector option:selected").prop("disabled", false);
            $("#paymentAddressSelector").trigger("change");

            $(this).closest("form").trigger("valid");
        });
    },

    initialize: function () {
        toolTip.tooltipFunctionality();
        require("../components/bluefin").init();
    },

    handleCreditCardNumber: billing.handleCreditCardNumber,
    handleSecurityCodeNumber: billing.handleSecurityCodeNumber
};
