"use strict";

var formValidation = require("../components/formValidation");
var createErrorNotification = require("base/components/errorNotification");
var scrollAnimate = require("../components/scrollAnimate");

function reloadOnFormSubmit(dom) {
    $(dom).attr("form-submitted", false);

    location.reload();
}

module.exports = {
    login: function () {
        $("form.login").submit(function (e) {
            var form = $(this);
            e.preventDefault();
            var url = form.attr("action");
            form.spinner().start();
            $("form.login").trigger("login:submit", e);
            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: form.serialize(),
                success: function (data) {
                    form.spinner().stop();
                    if (!data.success) {
                        formValidation(form, data);
                        $("form.login").trigger("login:error", data);
                    } else {
                        $("form.login").trigger("login:success", data);
                        location.href = data.redirectUrl;
                    }
                },
                error: function (data) {
                    if (data.responseJSON.redirectUrl) {
                        window.location.href = data.responseJSON.redirectUrl;
                    } else {
                        $("form.login").trigger("login:error", data);
                        form.spinner().stop();
                    }
                }
            });
            return false;
        });
    },

    register: function () {
        require("../util/dateofbirth");
        $(".birthday-selector").selectYourDateOfBirth({
            minAge: 16,
            minYear: 1900,
            defaultAge: 30
        });

        $("form.registration, form.crm-registration").submit(function (e) {
            var form = $(this);
            e.preventDefault();
            var url = form.attr("action");
            form.spinner().start();
            form.trigger("login:register", e);
            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: form.serialize(),
                success: function (data) {
                    form.spinner().stop();
                    if (!data.success) {
                        form.trigger("login:register:error", data);
                        formValidation(form, data);
                    } else {
                        form.trigger("login:register:success", data);
                        location.href = data.redirectUrl;
                    }
                },
                error: function (err) {
                    if (err.responseJSON.redirectUrl) {
                        window.location.href = err.responseJSON.redirectUrl;
                    } else {
                        createErrorNotification($(".error-messaging"), err.responseJSON.errorMessage);
                    }

                    form.spinner().stop();
                }
            });
            return false;
        }).on("login:register:error", function(e, data) { // eslint-disable-line
            var serviceError = $(".service-error");
            var errorFields = Object.keys(data.fields);
            serviceError.empty();

            if (data && errorFields.length) {
                for (var ef of errorFields) {
                    if ($("[name=\""+ ef +"\"][required]").is(":visible")) {
                        scrollAnimate($("[name=\""+ ef +"\"]"));
                        break;
                    }
                }

            } else if (data && data.serviceErrorMessage) {
                var errorHtml = "<div class=\"alert alert-danger alert-dismissible " +
                    "fade show\" role=\"alert\">" +
                    "</button>" + data.serviceErrorMessage + "</div>";

                serviceError.append(errorHtml);
                scrollAnimate($(".account-register"));
            }

            $(this).find("[type='submit']").prop("disabled", true);
        }).on("validated", function () {
            var errorField = $(".is-invalid:visible .invalid-feedback").first();
            var confirmPasswordFieldError = $(".registration-form-password-confirm.is-invalid");

            if (errorField && errorField.length) {
                $("html, body").animate({
                    scrollTop: errorField.offset().top - (confirmPasswordFieldError.length ? 260 : 170)
                });
            }
        });
    },

    resetPassword: function () {
        $('#birthyear').focus(function() {
            $(this).find('option:first').hide();
        }); 
        $('#birthmonth').focus(function() {
            $(this).find('option:first').hide();
        });
        $('#birthdate').focus(function() {
            $(this).find('option:first').hide();
        });
        $(".reset-password-form").submit(function (e) {
            var form = $(this);
            e.preventDefault();
            var url = form.attr("action");
            form.spinner().start();
            $(".reset-password-form").trigger("login:register", e);
            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: form.serialize(),
                success: function (data) {
                    form.spinner().stop();
                    if (!data.success) {
                        formValidation(form, data);
                    } else {
                        $(".request-password-title").text(data.receivedMsgHeading);
                        $(".request-password-body").empty()
                            .append("<p>" + data.receivedMsgBody + "</p>");
                        $(".close").attr("form-submitted", true);
                        if (!data.mobile) {
                            $("#submitEmailButton").text(data.buttonText)
                                .attr("data-bs-dismiss", "modal").attr("form-submitted", true);
                        } else {
                            $(".send-email-btn").empty()
                                .html("<a href='"
                                + data.returnUrl
                                + "' class='btn btn-primary btn-block'>"
                                + data.buttonText + "</a>"
                                );
                        }
                    }
                },
                error: function () {
                    form.spinner().stop();
                }
            });
            return false;
        });
    },

    clearResetForm: function () {
        $("#login .modal").on("hidden.bs.modal", function () {
            $("#reset-password-email").val("");
            $(".modal-dialog .form-control.is-invalid").removeClass("is-invalid");
        });
    },

    reloadOnClose : function () {
        $(".close").on("click", function () {
            if ($(this).attr("form-submitted")) {
                reloadOnFormSubmit (".close");
            }
        });

        $("#submitEmailButton").on("click", function () {
            if ($(this).attr("form-submitted")) {
                reloadOnFormSubmit (".close");
            }
        });
    },

    validateConfirmPassword : function () {
        $("form.registration input, form.crm-registration input").on("blur input", function () {
            var confirmPassword = $("#registration-form-password-confirm");
            if (confirmPassword.val() && confirmPassword.val() !== $("#registration-form-password").val()) {
                confirmPassword[0].setCustomValueError(confirmPassword.data("mismatch-error"));
                confirmPassword.trigger("invalid");
            } else {
                if (confirmPassword.value) {
                    confirmPassword[0].removeCustomValueError();
                    confirmPassword.removeClass("is-invalid");
                }
            }
        });
    },

    switchForm: function () {
        $("input[name=\"create-account\"], input[name=\"upgrade-account\"]").on("change", function () {
            $(".create-account-container").addClass("d-none");
            $("#" + $(this).data("id")).removeClass("d-none");
        });
    },

    updateDMSubscription: function () {
        $("[name=\"dm-subscription\"]").on("change", function () {
            var dmAddressFields = $(".customer-city, .customer-address-1, .customer-address-2");
            dmAddressFields.find("input").removeAttr("required");
            dmAddressFields.addClass("d-none");

            if ($(this).is(":checked")) {
                $("[name$=\"_customer_dmsubscription\"]").val($(this).val());

                if ($(this).val() == "true") {
                    dmAddressFields.removeClass("d-none");
                    $(".customer-city, .customer-address-1").find("input").attr("required", "required");
                }
            }

        });
    },

    selectOptions: function () {
        $(".customer-gender input").on("change", function () {
            $("[name$=\"_customer_gender\"]").val($(this).val());
        });

        $(".customer-lives-with input").on("change", function () {
            var livesWith = "";
            $(".customer-lives-with input:checked").each(function (i, el) { // eslint-disable-line
                livesWith += $(el).val() + ",";
            });

            $("[name$=\"_customer_livewith\"]").val(livesWith);
        });

        $(".brand-preference input").on("change", function () {
            var brandpreference = "";
            $(".brand-preference input:checked").each(function (i, el) { // eslint-disable-line
                brandpreference += $(el).val() + ",";
            });

            $("[name$=\"_customer_brandpreference\"]").val(brandpreference);
        });

        $(".email-subscription input").on("change", function () {
            var emailpreference = "";
            $(".email-subscription input:checked").each(function (i, el) { // eslint-disable-line
                emailpreference += $(el).val() + ",";
            });

            $("[name$=\"_customer_emailsubscription\"]").val(emailpreference);
        });
    },

};

$(document).ready(function () {
     

    const iframe = document.getElementsByClassName('js-gap-oauth-form');

    // Ensure iframe exists
    if (iframe) {
        // Wait for the iframe to load completely
        $(iframe).on('load', function () {
            // Safely access the iframe's content
            const iframeDocument = iframe.contentDocument;

            if (iframeDocument) {
                // Ensure the button exists before attaching the event listener
                const iframeButton = iframeDocument.querySelector('#openPopup');
                if (iframeButton) {
                    $(iframeButton).on('hover', function () {
                        alert("ad")
                        // Show the popup when button is clicked
                        $('#popup').fadeIn();
                    });
                } else {
                    console.error('Button #iframe-button not found in iframe');
                }
            } else {
                console.error('Unable to access iframe document');
            }
        });
    } else {
        console.error('Iframe with id "my-iframe" not found');
    }
});

// Close the pop-up when the 'X' is clicked
$('.close').click(function() {
    $('#popup').fadeOut();
});

// Close the pop-up when clicking outside the pop-up content
$(window).click(function(event) {
    if ($(event.target).is('#popup')) {
        $('#popup').fadeOut();
    }
});