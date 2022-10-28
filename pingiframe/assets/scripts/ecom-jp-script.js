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
    if ($.urlParam("brand")) {
        $("body").addClass($.urlParam("brand"));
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
});
