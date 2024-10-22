/* version: SFCC_JP_11_15_2023 */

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

    
    $('#openPopup').click(function() {
        $('#popup').fadeIn();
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
});
