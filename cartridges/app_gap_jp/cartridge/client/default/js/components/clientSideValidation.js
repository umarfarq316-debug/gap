"use strict";

var forms = require("./forms");
var account = require("../account/account");

/**
 * Validate whole form. Requires `this` to be set to form object
 * @param {jQuery.event} event - Event to be canceled if form is invalid.
 * @returns {boolean} - Flag to indicate if form is valid
 */
function validateForm(event) {
    var valid = true;
    if (this.checkValidity && !this.checkValidity()) {
        // safari
        valid = false;
        if (event) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
        }
        $(this).find("input, select, textarea").each(function () {
            if (!this.validity.valid) {
                $(this).trigger("invalid", this.validity);
                valid = false;
            }
        });

        if (!valid) {
            $(this).trigger("validated");
        }
    }
    return valid;
}

/**
 * Remove all validation. Should be called every time before revalidating form
 * @param {element} form - Form to be cleared
 * @returns {void}
 */
function clearForm(form) {
    $(form).find(".form-control.is-invalid").removeClass("is-invalid");
}

function loadInputErrorHandler($form) {
    var formElements = $form.find("input, select, textarea");
    $.each(formElements, function (i, $el) {
        if ($($el).hasClass("is-invalid") && !$($el).siblings(".clear-control").length) {
            if ($($el).parents(".field-standard").length) {
                $($el).siblings("label").after("<span class=\"clear-control clear-control-half\"></span>");
            } else {
                $($el).siblings("label").after("<span class=\"clear-control clear-control-full clear-control-full-md\"></span>");
            }
        }
    });
}

/**
 * checkout if form is valid or not
 * @param {element} form
 */
function checkValid(form) {
    var valid = true;
    form.find("input, select, textarea").each(function () {
        if (!this.validity.valid) {
            valid = false;
        }
    });

    if (valid) {
        form.trigger("valid");
    } else {
        form.trigger("invalid");
    }

    return valid;
}


// validates the phone number and truncates the hyphens if there is nay
function formatPhoneNumber(el) {
    if ($(el).val().indexOf("-") != -1) {
        var phoneNumber = $(el).val().replace(/-/g, "");
        $(el).val(phoneNumber);
    }
}

// validates the invalid form fields and removes the invalid class and error message if the field is valid
// @param {element} form
function validateInvalidFields($form) {
    $form.find("input.is-invalid, select.is-invalid, textarea.is-invalid").each(function () {
        if (this.validity.valid) {
            $(this).removeClass("is-invalid");
            $(this).parents(".form-group").removeClass("is-invalid");
            $(this).siblings(".invalid-feedback").text("");
        }
    });
}

// validates whether the user has selected the gender
function checkGenderInput() {
    var $genderRadioButton = $(".form-group.customer-gender input[name='gender']");
    var $genderHiddenInput = $(".form-group.customer-gender input[name$=\"_customer_gender\"]");

    if (!$genderRadioButton.hasClass("efo_valid")) {
        $genderHiddenInput.val("");
    } else {
        $genderHiddenInput.removeClass("is-invalid");
        $genderHiddenInput.closest(".form-group").removeClass("is-invalid");
    }
}

// validate the input length
// @param {element} field
// @returns {void}
function validateInputLength(field) {
    if (field.hasAttribute("maxlength")) {
        $(field).attr("data-maxlength", field.maxLength);
        $(field).removeAttr("maxlength");
    }

    if (field.hasAttribute("minlength")) {
        $(field).attr("data-minlength", field.minLength);
        $(field).removeAttr("minlength");
    }

    if (($(field).data("maxlength") && $(field).data("maxlength") < $(field).val().length)
        || ($(field).data("minlength") && $(field).data("minlength") > $(field).val().length)
        || field.hasAttribute("required") && $(field).val() == "") {
        field.setCustomValueError($(field).data("range-error"));
        $(field).trigger("invalid");
    } else {
        field.removeCustomValueError();
        $(field).removeClass("is-invalid");
    }
}

module.exports = {
    invalid: function () {
        $("form input, form select, form textarea").on("invalid", function (e) {
            e.preventDefault();

            if (!e.originalEvent && !this.validity.valueError) {
                this.setCustomValidity("");
                $(this).siblings(".invalid-feedback").text("");
            }

            if ($(this).is("[name$=\"_phone\"]")) {
                formatPhoneNumber(this);
            }

            if (!this.validity.valid) {
                var validationMessage = this.validationMessage;
                $(this).addClass("is-invalid");
                $(this).parents(".form-group").addClass("is-invalid");
                if (this.validity.patternMismatch && $(this).data("pattern-mismatch")) {
                    validationMessage = $(this).data("pattern-mismatch");
                }
                if ((this.validity.rangeOverflow || this.validity.rangeUnderflow)
                    && $(this).data("range-error")) {
                    validationMessage = $(this).data("range-error");
                }
                if ((this.validity.tooLong || this.validity.tooShort)
                    && $(this).data("range-error")) {
                    validationMessage = $(this).data("range-error");
                }
                if (this.validity.valueMissing && $(this).data("missing-error")) {
                    validationMessage = $(this).data("missing-error");
                    if($(this).attr('id') ==='giftCardNumber' || $(this).attr('id') ==='giftCardPin') {
                        $('#balance__lookup__error').removeClass('d-none').find('.error-text').empty().text('番号を入力して下さい。');
                    }
                }
                if (this.validity.valueError && $(this).data("invalid-number")) {
                    validationMessage = $(this).data("invalid-number");
                }
                if ($(this).hasClass("is-custom-feedback")) {
                    var form = $(this).closest("form");
                    forms.displayMessage(form, false, validationMessage, form.find("button"));
                }
                if (account && $(this).hasClass("has-password-rules")) {

                    account.validatePasswordRules(this);
                }
                $(this).parents(".form-group").find(".invalid-feedback").text(validationMessage);
            }
        });

        $("form input, form select, form textarea").on("valid", function (e) {
            e.preventDefault();
            this.setCustomValidity("");
            if (this.validity.valid) {
                $(this).removeClass("is-invalid");
                $(this).parents(".form-group").removeClass("is-invalid");
                $(this).parents(".form-group").find(".invalid-feedback").text("");
            }

            if ($(this).is("[name$=\"_phone\"]")) {
                formatPhoneNumber(this);
            }

            if (account && $(this).hasClass("has-password-rules")) {

                account.validatePasswordRules(this);
            }

            validateInputLength(this);
        });
    },

     
    blur: function () {
        
        $("form").find("input, select, textarea").on("blur", function () {
            var element = $(this);
            var $form = element.closest("form");
            this.removeCustomValueError();

            if (!this.validity.valid) {
                element.trigger("invalid", this.validity);
            } else {
                element.trigger("valid", this.validity);
                validateInvalidFields($form);
            }

            checkValid($form);
        });

        
        $("#saved-payment-security-code").on("blur", function () {
            var element = $(this);
            var $form = element.closest("form");

            if (!this.validity.valid) {
                element.trigger("invalid", this.validity);
            } else {
                element.trigger("valid", this.validity);
                validateInvalidFields($form);
            }

            checkValid($form);
        });

        $("body").find(".submitpaymentvalidate").prop("disabled", false);
        $(".submit-shipping").removeAttr("disabled");

        $(".submitpaymentvalidate").on("click", function () {
            var form = $("#dwfrm_billing");
            var validelement = true;
            form.find("input, select, textarea ").each(function () {
                if (!this.validity.valid) {
                    validelement = false;
                    $(this).trigger("invalid");
                } else {
                    $(this).trigger("valid");
                }
            }); 
            checkValid(form);
        });

        $("body").on("blur", ".saved-payment-security-code", function () {
            var form = $("#dwfrm_billing");
            var validelement = true;
            form.find("input, select, textarea ").each(function () {
                if (!this.validity.valid) {
                    validelement = false;
                    $(this).trigger("invalid");
                } else {
                    $(this).trigger("valid");
                }
            }); 
            checkValid(form);
        });

        $("form").find("input, textarea").on("keyup", function () {
            var element = $(this);
            var $form = element.closest("form");

            if (!this.validity.valid) {
                element.trigger("invalid", this.validity);
            } else {
                element.trigger("valid", this.validity);
                validateInvalidFields($form);
            }

            checkValid($form);
        });

        $("form").on("change", function () {
            checkValid($(this));
        });

        $("form").find(".shippingZipCode").on("change", function () {
            var $shippingForm = $(".shipping-form");
            var validateField = setInterval(function () {
                if ($shippingForm.length && $shippingForm.find(".shippingAddressCity").val().length) {
                    $shippingForm.find(".shippingAddressCity, .shippingState").trigger("invalid");
                    $shippingForm.find(".shippingAddressCity, .shippingState").parent().removeClass("is-invalid");
                    clearInterval(validateField);
                }
            }, 50);
        });
    },

    input: function () {
        $("form input, form textarea").on("input valid", function () {
            validateInputLength(this);
        });
    },

    submit: function () {
        $("form").on("submit", function (e) {
            return validateForm.call(this, e);
        });
    },

    buttonClick: function () {
        $("form button[type=\"submit\"], form input[type=\"submit\"]").on("click", function (e) {
            // clear all errors when trying to submit the form
            clearForm($(this).parents("form"));
            validateForm.call($(this).closest("form")[0], e);
            setTimeout(function () {
                checkGenderInput();
            }, 50);
        });
    },

    initialize: function () {
        $("form").on("valid", function () {
            $(this).find("[type='submit']").removeAttr("disabled");
            if ($(this).attr("id") === "dwfrm_shipping") {
                $(".submit-shipping").removeAttr("disabled");
                $(".submitpaymentvalidate").removeAttr("disabled");
            } else if ($(this).attr("id") === "dwfrm_billing") {
                $(".submit-payment").removeAttr("disabled");
                $(".submitpaymentvalidate").removeAttr("disabled");
            }
            $(".submitpaymentvalidate").removeAttr("disabled");
        });
        $("form").on("invalid", function () {
            
            if ($(this).attr("id") === "dwfrm_shipping") {
                $(".submitpaymentvalidate").removeAttr("disabled");
            } else if ($(this).attr("id") === "dwfrm_billing") {
                $(".submit-payment").attr("disabled", true);
                $(".submitpaymentvalidate").removeAttr("disabled");
            }
            $(".submitpaymentvalidate").removeAttr("disabled");
            loadInputErrorHandler($(this));
        });

        $("body").on("checkout:newstage", function () {
            checkValid($("#checkout-main").find("form:visible"));
        });

        $("body").find(".submitpaymentvalidate").prop("disabled", false);

        //Efo customization
        $(".payment-form .card-number-wrapper .crm-profile-submit").on("click", function () {
            $(this).find("p.erme").remove();
        });

        $(".form-group.customer-gender input[name='gender']").on("click", function () {
            $(this).closest(".form-group").find("[name$='_customer_gender']").val($(this).val());
            setTimeout(function () {
                checkGenderInput();
            }, 50);
        });

        $(".form-group.privacy-policy-wrapper input[name='privacy-policy']").on("click", function () {
            var $this = $(this);
            var $privacyWrapper = $this.closest(".form-group");

            if (!$this.prop("checked")) {
                if (!$privacyWrapper.hasClass("is-invalid")) {
                    $privacyWrapper.addClass("is-invalid");
                }
            } else {
                $privacyWrapper.removeClass("is-invalid");
            }
        });

        $(document).on("click", ".validate-shipping-address .submit-shipping", function (e) {
            $(".shipping-form").find("input, select, textarea").each(function () {
                if (!this.validity.valid && !$(this).val()) {
                    $(this).trigger("invalid", this.validity);
                }
            });

            setTimeout(function () {
                if ($(".shipping-address-block :visible").length) {
                    $(".js-address-validate").removeClass("d-none");
                    $(".next-step-button").addClass("d-none");
                }
            }, 1000);
        });

        $(document).on('keydown', '#giftCardNumber, #giftCardPin', function (e) {
            let isPin = this.id === 'giftCardPin';
            let MAX_LENGTH = isPin ? 4 : 19;
            let value = this.value.replace(/\D/g, '');

            let allowedKeys = [
                'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight',
                'Tab', 'Home', 'End'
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
            if (value.length >= MAX_LENGTH) {
                e.preventDefault();
            }
        });

        $(document).on('input', '#giftCardNumber, #giftCardPin', function () {
            let isPin = this.id === 'giftCardPin';
            let MAX_LENGTH = isPin ? 4 : 19;
            let value = this.value.replace(/\D/g, '');
            this.value = value.substring(0, MAX_LENGTH);
        });

        require("./formHandler").clearField();
    },

    functions: {
        validateForm: function (form, event) {
            validateForm.call($(form), event || null);
        },
        clearForm: clearForm
    }
};
