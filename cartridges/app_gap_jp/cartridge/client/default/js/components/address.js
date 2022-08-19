"use strict";

/**
 * @module components/address
 * @description This module contains the logic for the address form.
 *
 * @requires jquery.spinner
 */


/**
 * @function displayOrHideCheckoutNextButton
 *
 * Show or Hides the checkout next step button based on the argument passed.
 * @param {Boolean} show
 */
function displayOrHideCheckoutNextButton(show) {
    if (show) {
        $(".js-address-validate").addClass("d-none");
        $(".next-step-button").removeClass("d-none");
    } else {
        $(".js-address-validate").removeClass("d-none");
        $(".next-step-button").addClass("d-none");
    }
}

module.exports = {
    /**
     * @method validate
     * @memberof module:components/address
     *
     * This method validates the entered address by calling the address validation API.
     * If the address is valid then proceeds with next step.
     * If the address is invalid then displays the error message.
     *
     * @fires module:components/clientSideValidation#invalid
     * @fires module:components/clientSideValidation#valid
     */
    validate: function () {
        $(document).on("click", ".js-address-validate button", function (e) {
            e.preventDefault();

            // Get the form id and the address validation URL
            var _url = $(this).data("href");
            var $form = $("#" + $(this).data("form-id"));

            // Get the continue button to proceed with next step
            var $continueBtn = $(this).parents(".js-address-validate")
                .siblings(".next-step-button")
                .find("button");

            $.spinner().start();

            // HTTP call to sfcc endpoint to validate the address
            $.ajax({
                url: _url,
                method: "POST",
                data: $form.serializeArray(),
                success: function (res) {
                    // checks if address is valid and display error if it is not
                    if (!res.valid && res.invalidFields && res.invalidFields.length > 0) {
                        //remove any previous error messages
                        $form.find(".is-invalid").removeClass("is-invalid");

                        // sets custom validity and error messages for each fields to be fixed
                        for (var field of res.invalidFields) {
                            var $field = $form.find("[name$=\""+ field.name.replace(/\./g, "_") +"\"]");
                            $field[0].setCustomValidity(field.validationError);
                            $field[0].reportValidity();
                        }

                        // trigger invalid event to disable continue button
                        $form.trigger("invalid");
                    } else if (!res.valid && res.serviceErrorMessage) {
                        $(".save-address-error").html(res.serviceErrorMessage);
                    } else {
                        if (res.redirectUrl) {
                            window.location.href = res.redirectUrl;
                        } else {
                            // trigger the valid event to enable the continue button if address is valid
                            $form.find("[name$=\"verified\"]").attr("checked", "checked");
                            $form.trigger("valid");
                            $continueBtn.trigger("click");
                            displayOrHideCheckoutNextButton(true);
                        }
                    }

                    $.spinner().stop();
                },
                error: function () {
                    //stops the spinner if http call back is error
                    $.spinner().stop();
                }
            });
        });
    },

    /**
     * @method selectAddress
     * @memberof module:components/address
     *
     * This method is used to handle the DOM events for selecting an address.
     * When an address is selected, the next step button is shown.
     * If address not available or being edited then the next step button is hidden.
     */
    selectAddress: function () {
        $("[name=\"addressSelector\"]").on("change", function () {
            var optionSelected = $(this).find("option:selected");
            var addressLine = optionSelected.data("address1");

            if (addressLine) {
                displayOrHideCheckoutNextButton(true);
            }
        });

        $(document).on(
            "click",
            ".address-selector-block, .js-add-new-address, .shipping-summary, .edit-button",
            function () {
                displayOrHideCheckoutNextButton(false);
                $("#billingState").attr("required", "required");
            }
        );
    },

    /**
     * @method selectedAddress
     * @memberof module:components/address
     *
     * This method is used to handle the DOM events for already selected address.
     * When an address is selected, the next step button is shown.
     * If address not available or being edited then the next step button is hidden.
     */

    selectedAddress: function () {
        if ($("#shipmentSelector-default").is(":visible") && $("[name=\"addressSelector\"]").find("option:selected")) {
            displayOrHideCheckoutNextButton(true);
            $(document).find(".shipping-address-block").addClass("d-none");
        }
    },

    /**
     * @method triggerFormPopulate
     * @memberof module:components/address
     *
     * This method is used to handle the DOM events for already selected address.
     * When the page is loaded, the address is selected,
     * the form is populated, to not throw validation errors
     */
    triggerFormPopulate: function () {
        const select_arr = [".form-group select", ".form-group input"] ;// and use multiple select

        $(document).ready(function () {
            $(select_arr.join(",")).trigger("change");
        });
    }
};
