"use strict";

var formValidation = require("base/components/formValidation");
var cleave = require("../components/cleave");

var url;

module.exports = {
    removePayment: function () {
        $(".remove-payment").on("click", function (e) {
            e.preventDefault();
            url = $(this).data("url") + "?UUID=" + $(this).data("id");
            $(".payment-to-remove").empty().append($(this).data("card"));

            $(".delete-confirmation-btn").click(function (f) {
                f.preventDefault();
                $(".remove-payment").trigger("payment:remove", f);
                $.ajax({
                    url: url,
                    type: "get",
                    dataType: "json",
                    success: function (data) {
                        $("#uuid-" + data.UUID).remove();
                        if (data.message) {
                            var toInsert = "<div class=\"row justify-content-center h3 no-saved-payments\"><p>" +
                            data.message +
                            "</p></div>";
                            $(".paymentInstruments").empty().append(toInsert);
                        }
                    },
                    error: function (err) {
                        if (err.responseJSON.redirectUrl) {
                            window.location.href = err.responseJSON.redirectUrl;
                        }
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

            var formData = cleave.serializeData($form);

            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: formData,
                success: function (data) {
                    $.spinner().stop();
                    if (!data.success) {
                        formValidation($form, data);
                    } else {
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
            return false;
        });
    },

    handleCreditCardNumber: function () {
        if ($("#cardNumber").length && $("#cardType").length) {
            cleave.handleCreditCardNumber("#cardNumber", "#cardType");
        }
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

            $(this).closest("form").trigger("invalid");
        });

        $(document).on("click", ".back-to-saved-address", function (e) {
            e.preventDefault();

            $(".payment-address-block").addClass("d-none");
            $(".address-list-block").removeClass("d-none");
            $("#paymentAddressSelector").trigger("change");

            $(this).closest("form").trigger("valid");
        });
    }
};
