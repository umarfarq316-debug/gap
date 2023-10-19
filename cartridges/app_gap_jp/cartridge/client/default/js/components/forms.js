"use strict";

function toggleDropdownClass() {
    //Toggle class on select dropdown
    $("body").off("click", ".custom-select").on("click", ".custom-select", function (e) {
        e.preventDefault();
        $(e.target).toggleClass("custom-select-open");
    })
        .on("click", function (e) {
            if (!$(e.target).is(".custom-select")) {
                $(".custom-select").removeClass("custom-select-open");
            }
        });
}

module.exports = {
    /**
     * adds display message under input type
     * @param {boolean} form - form object
     * @param {boolean} responseSuccess - true or false
     * @param {string} message - validation message to be print
     * @param {Object} button - button that was clicked in form
     */
    displayMessage: function (form, responseSuccess, message, button) {
        $.spinner().stop();

        var $feedbackDiv = form.closest(".site-search").next(".custom-feedback");

        if ($feedbackDiv.length != 0 && $feedbackDiv[0].getInnerHTML().length == 0) {
            $feedbackDiv.append(message);
            form.addClass("error-state");

            if (responseSuccess) {
                form.addClass("success-state");
                form.removeClass("error-state");
                button.removeAttr("disabled");
            } else {
                form.removeClass("success-state");
                form.addClass("error-state");
            }

            setTimeout(function () {
                $feedbackDiv.html("");
                if (form.hasClass("success-state")) {
                    form.removeClass("success-state");
                } else if (form.hasClass("error-state")) {
                    form.removeClass("error-state");
                }
                button.removeAttr("disabled");
            }, 5000);
        }
    },
    dropdownToggleFunctionality: toggleDropdownClass
};
