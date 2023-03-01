"use strict";

/**
 * @module bluefin
 * @overview Helper module to initializes the bluefin iframe and handle the tokenization
 */

exports.init = function () {
    var bluefinConfig = {};

    $.spinner().start();

    // checks if bluefin container available, and inits the iframe
    if ($("[name=\"bluefin-data\"]").length) {
        bluefinConfig = JSON.parse($("[name=\"bluefin-data\"]").val());
    } else {
        $(document).on("get:dataToken", function () {
            $(document).trigger("after:tokenize");
        });

        $.spinner().stop();
        return;
    }

    // configure shieldconex iframe
    var config = {
        baseUrl: bluefinConfig.baseUrl,
        templateId: bluefinConfig.templateID,
        parent: "bluefin-frame",
        attributes: bluefinConfig.iframeStyle
    };

    var ShieldconexIFrame = window.ShieldconexIFrame;
    var scfr = new ShieldconexIFrame(config);

    scfr.onRendered = function () {
        $(".cardNumber, label[for=\"cardNumber\"]").each(function () {
            $(this).addClass("d-none");
        });

        document.querySelector(".cardNumber").required = false;

        if ($(".credit-card-form:visible, .payment-form:visible").length) {
            setTimeout(function () { // delay spinner until input feild appear to the user
                $.spinner().stop();
            }, 500);
        }
        else {
            $.spinner().stop();
        }
    };

    scfr.onError = function (echo, err) { // eslint-disable-line
        $(".service-error-message").removeClass("d-none");
        $.spinner().stop();
    };

    scfr.onToken = function (echo, token, state) { // eslint-disable-line

        if ($("[name=\"bfid\"]").length) {
            $("[name=\"bfid\"]").val(token);
        } else {
            var dataTokenElement = document.createElement("input");
            dataTokenElement.setAttribute("type", "hidden");
            dataTokenElement.setAttribute("name", "bfid");
            dataTokenElement.setAttribute("value", token);

            $(".credit-card-form, .payment-form").append(dataTokenElement);
        }

        // token read service call
        $.ajax({
            url: bluefinConfig.tokenUrl,
            method: "POST",
            data: {
                token: token
            },
            success: function (res) {
                $(document).trigger("after:tokenize", res.result);
            },
            error: function () {
                $(".service-error-message").removeClass("d-none");
            }
        });
    };

    scfr.onValidating = function (echo, validation) { // eslint-disable-line
        $.spinner().stop();

        if (validation.errors && validation.errors.length) {

            validation.errors.forEach(function (error) {
                var errorMsg = bluefinConfig.errors[error.code] || bluefinConfig.genericError + error.code;
                $(".cardNumber").addClass("is-invalid");
                $(".cardNumber ~ .invalid-feedback").removeClass("d-none").text(errorMsg);
            });
            return;
        }
    };

    scfr.render();

    $(document).on("get:dataToken", function () {
        $(".service-error-message, .cardNumber ~ .invalid-feedback").text("");

        // tokenize card only if it is new payment card opted on checkout or add payment page
        if ($(".payment-information").data("is-new-payment")
            || $(".add-payment-page").length) {
            scfr.tokenize();
            return;
        }

        $(document).trigger("after:tokenize");
    });
};
