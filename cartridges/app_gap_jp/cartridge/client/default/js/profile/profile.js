"use strict";

var formValidation = require("../components/formValidation");
var scrollAnimate = require("base/components/scrollAnimate");

module.exports = {
    submitProfile: function () {
        $("form.edit-profile-form").submit(function (e) {
            e.preventDefault();

            var $form = $(this);
            var url = $form.attr("action");
            $form.spinner().start();
            $("form.edit-profile-form").trigger("profile:edit", e);
            var $errorEl = $(this).find(".save-profile-error");

            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: $form.serialize(),
                success: function (data) {
                    //removing errors from EFO
                    $(".erme").remove();
                    $form.spinner().stop();

                    if (!data.success && data.invalidFields && data.invalidFields.length > 0) {
                        formValidation($form, data);
                    } else if (!data.success && data.serviceErrorMessage) {
                        var errorHtml = "<div class=\"alert alert-danger alert-dismissible " +
                            "fade show\" role=\"alert\">" +
                            "</button>" + data.serviceErrorMessage + "</div>";

                        $errorEl.empty().append(errorHtml);
                        scrollAnimate($errorEl);
                    } else if (data.redirectUrl) {
                        window.location.href = data.redirectUrl;
                    }
                },
                error: function (err) {
                    if (err.responseJSON.redirectUrl) {
                        window.location.href = err.responseJSON.redirectUrl;
                    }
                    $form.spinner().stop();
                }
            });
            return false;
        });
    },

    submitPassword: function () {
        $("form.change-password-form").submit(function (e) {
            e.preventDefault();
            var $form = $(this);
            var url = $form.attr("action");
            $form.spinner().start();
            $("form.change-password-form").trigger("password:edit", e);
            $.ajax({

                url: url,
                type: "post",
                dataType: "json",
                data: $form.serialize(),
                success: function (data) {
                    $form.spinner().stop();

                    if (!data.success) {
                        formValidation($form, data);
                    } else {
                        location.href = data.redirectUrl;
                    }
                },
                error: function (err) {
                    if (err.responseJSON.redirectUrl) {
                        window.location.href = err.responseJSON.redirectUrl;
                    }
                    $form.spinner().stop();
                }
            });
            return false;
        });
    },

    validateConfirmPassword : function () {
        $("form.change-password-form input").on("blur", function () {
            var confirmPassword = $("#newPasswordConfirm");
            if ($(confirmPassword).val() && $(confirmPassword).val() !== $("#newPassword").val()) {
                $(confirmPassword).addClass("is-invalid");
                $(confirmPassword).siblings(".invalid-feedback").text($(confirmPassword).data("mismatch-error"));
                $("form.change-password-form").trigger("invalid");
            }
        });
    },
};
