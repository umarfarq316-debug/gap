/* version: SFCC_JP_08_18_2023 */

$.urlParam = function (name) {
    var results = new RegExp('[\?&]' + name + '=([^&#]*)').exec(window.location.search);
    return (results !== null) ? results[1] || 0 : false;
}

function checkFromValid (form) {
    var valid = true;
    form.find("input").each(function () {
        if (!this.validity.valid) {
            valid = false;
        }
    });

    if (valid) {
        form.trigger("form-valid");
    } else {
        form.trigger("form-invalid");
    }
}

$(document).ready(function() {
    var brand = $.urlParam("brand");
    if (brand) {
        $("body").addClass(brand);
        if ($("form").length) {
            var url = $("form").attr("action") + "?brand=" + brand;
            $("form").attr("action", url);
        }
    }

    $(".ping-button").on("click", function () {
        var form = $(this).closest(".ping-login-form");
        var valid = true;
        form.find("input").each(function () {
            if (!this.validity.valid) {
                valid = false;
                $(this).trigger("invalid");
            } else {
                $(this).trigger("valid");
            }
        });

        if (valid) {
            postOk();
        }
    });

    $("form input").on("blur", function () {
        if (!this.validity.valid) {
            $(this).trigger("invalid");
        } else {
            $(this).trigger("valid");
        }

        checkFromValid($(this).closest("form"));
    });

    $("form input").on("focus", function () {
        if ($(".ping-error").length) {
            $(".ping-error").hide();
        }
    });

    $("form").on("form-valid", function () {
        $(this).find(".ping-button").removeAttr("disabled");
    });

    $("form").on("form-invalid", function () {
        $(this).find(".ping-button").attr("disabled", true);
    });

    $("form input").on("valid", function () {
        $(this).addClass("is-valid");
        $(this).removeClass("is-invalid"); 
        $(this).closest(".field-wrapper").find(".error-message").hide();
    });

    $("form input").on("invalid", function () {
        $(this).addClass("is-invalid");
        $(this).removeClass("is-valid");
        $(this).closest(".field-wrapper").find(".error-message").show();
    });

    $('.password-eye-icon').click(function () {
        var passwordField = $(this).parent().find('input');
        var passwordFieldType = passwordField.attr('type');

        if (passwordFieldType === 'password') {
          passwordField.attr('type', 'text');
          $(this).addClass('strike');
        } else {
          passwordField.attr('type', 'password');
          $(this).removeClass('strike');
        }
    });
});
