"use strict";

var toolTip = require("../components/toolTip");

/**
 * @module components/address
 * @description This module contains the logic for the address form.
 *
 * @requires jquery.spinner
 */

var formValidation = require("../components/formValidation");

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

/**
 * @function rebindEventsForZipcode
 *
 * This function is to re-bind the events for zipcode.
 */
function rebindEventsForZipcode() {
    var inputFields = require("../components/inputFields");
    var clientSideValidation = require("../components/clientSideValidation");
    inputFields.formatPostalCode();
    clientSideValidation.blur();
    clientSideValidation.invalid();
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
            $(".js-add-new-address").show();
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
                    if (!res.valid && res.invalidFields && res.invalidFields.length > 0 && res.invalidavsresponse.length > 0) {
                        formValidation($form, res);
                        $(".save-address-error").html(res.invalidAddressMessage);
                    } else if (!res.valid && res.serviceErrorMessage) {
                        $(".save-address-error").html(res.serviceErrorMessage);
                    } else if (!res.valid && res.invalidAddressMessage) {
                        //handle form validation error scenario
                        $(".invalid-address-err-message").show();
                    } else {
                        $(".invalid-address-err-message").hide();
                        if (res.redirectUrl) {
                            $(".save-address-error").empty();
                            window.location.href = res.redirectUrl;
                        } else {
                            // trigger the valid event to enable the continue button if address is valid
                            $form.find("[name$=\"verified\"]").attr("checked", "checked");
                            $(".save-address-error").empty();
                            $form.trigger("valid");
                            if ($continueBtn.length) {
                                $continueBtn.trigger("click");
                                displayOrHideCheckoutNextButton(true);
                            }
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
                $(".save-address-error").empty();
                $("#billingState").attr("required", "required");
                toolTip.tooltipFunctionality();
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
        } else {
            $("[name=\"shipmentSelector\"]").on("change", function () {
                var optionSelected = $(this).find("option:selected");
                var addressLine = optionSelected.data("address1");
                if (addressLine) {
                    displayOrHideCheckoutNextButton(true);
                }
            });
        }
    },

    /**
     *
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
            const pageAction = $('.page').data('action');

            // Only run on specific pages — skip PDP (Product-Show)
            if (pageAction !== 'Product-Show') {
                $(select_arr.join(",")).trigger("change");
            }
        });
    },

    /**
     * @method loadEFOScripts
     * @memberof module:components/address
     *
     * Load EFO script based on sections, sections can be passed as string
     * These sections to be configured in site custom prefs, under EFO Configs For Auto address population
     * @param {string} section- The current stage/page, where efo script to be loaded
     */
    loadEFOScripts: function (section) {
        var efoHiddenElement = $("input[name=efoScripts]");
        var efoScriptsConfigs = efoHiddenElement.val();
        if (efoHiddenElement && efoScriptsConfigs && efoScriptsConfigs != "null") {
            //If section is not passed, then get from data attribute
            if (!section) {
                section = efoHiddenElement.data("address-form-origin");
            }

            section = efoHiddenElement.data("is-guest-user") ? section + "_guest" : section;
            var scriptForCurrentSection = JSON.parse(efoScriptsConfigs).efoScripts[section];

            if (scriptForCurrentSection) {

                //Below work around is to stop event-bubbling in efo scripts, for zipcode element.
                switch (section) {
                    case "shipping":
                        var zipShippingClone = $("#shippingZipCodedefault").clone();
                        $("#shippingZipCodedefault").remove();
                        $(".shipping-address-block .dwfrm_shipping_shippingAddress_addressFields_postalCode").prepend(zipShippingClone);
                        rebindEventsForZipcode();
                        break;
                    case "payment":
                        var zipBillingClone = $("#billingZipCode").clone();
                        $("#billingZipCode").remove();
                        $(".billing-address-block .dwfrm_billing_addressFields_postalCode").prepend(zipBillingClone);
                        rebindEventsForZipcode();
                        break;
                }
                var scriptElement = document.createElement("script");
                scriptElement.type = "application/javascript";
                scriptElement.src = scriptForCurrentSection;
                document.body.appendChild(scriptElement);
            }
        }
    }
};
