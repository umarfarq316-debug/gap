"use strict";

var formValidation = require("base/components/formValidation");
var createErrorNotification = require("base/components/errorNotification");
var scrollAnimate = require("base/components/scrollAnimate");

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
        $("form.registration").submit(function (e) {
            var form = $(this);
            e.preventDefault();
            var url = form.attr("action");
            form.spinner().start();
            $("form.registration").trigger("login:register", e);
            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: form.serialize(),
                success: function (data) {
                    form.spinner().stop();
                    if (!data.success) {
                        $("form.registration").trigger("login:register:error", data);
                        formValidation(form, data);
                    } else {
                        $("form.registration").trigger("login:register:success", data);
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
            serviceError.empty();

            if (data && !Object.keys(data.fields).length) {
                var errorHtml = "<div class=\"alert alert-danger alert-dismissible " +
                    "fade show\" role=\"alert\">" +
                    "</button>" + data.serviceErrorMessage + "</div>";

                serviceError.append(errorHtml);
                scrollAnimate($(".account-register"));
            }
        });
    },

    resetPassword: function () {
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
        $("form.registration input").on("blur", function () {
            var confirmPassword = $("#registration-form-password-confirm");
            if ($(confirmPassword).val() && $(confirmPassword).val() !== $("#registration-form-password").val()) {
                $(confirmPassword).addClass("is-invalid");
                $(confirmPassword).siblings(".invalid-feedback").text($(confirmPassword).data("mismatch-error"));
                $("form.registration").trigger("invalid");
            }
        });
    }
};
