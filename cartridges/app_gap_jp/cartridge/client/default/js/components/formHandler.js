"use strict";

/**
 * Helper module for handling the form
 */

module.exports = {
    /**
     * Clears form field on click of 'X' icon
     */
    clearField: function () {
        $(document).on("click", ".clear-control", function () {
            var formInput = $(this).parent(".form-group, .card-number-wrapper, .security-container").find("input.form-control");
            var formSelect = $(this).parent(".form-group").find("select.form-control");
            var formInputParent = $(this).parent(".form-group");
            // clears the field  only if field is invalid or has errors
            if (formInput.hasClass("is-invalid") || formSelect.hasClass("is-invalid")) {
                formInput.removeClass("is-invalid");
                formSelect.removeClass("is-invalid");
                formInputParent.removeClass("is-invalid");
                formInput.val("");
                formInput.siblings(".clear-control").remove();
                formSelect.siblings(".clear-control").remove();
            }
            if (formInput.hasClass("has-password-rules")) {
                var $pwdRuleContainer = $(".pwd-rule-container");
                if ($pwdRuleContainer.length) {
                    $pwdRuleContainer.find("span").addClass("show-warning");
                }
            }
        });
    }
};
