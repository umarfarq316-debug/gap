"use strict";

/**
 * @module inputFields
 * Helper module provides additional functionality for input fields.
 */

var Cleave  = require("cleave.js/src/Cleave");

/***
 * formats the input value with the given configurations
 *
 * @param {string} $inputEl - input element selector
 * @param {object} config - config for how the input field should be formatted
 * @returns {object} - Cleave object
 */
function formatInput($inputEl, config) {
    return new Cleave($inputEl, config);
}

module.exports = {
    formatPostalCode: function () {
        // Postal code format
        [".shippingZipCode", ".billingZipCode", ".addressZipCode", ".registration-postalCode"].forEach(function ($el) {
            if ($($el).length) {
                formatInput($el, {
                    delimiter: "-",
                    blocks: [3, 4]
                });
            }
        });
    },

    customSelect: function () {
        $(".form-custom-select").each(function () {
            $(this).wrap("<span class='custom-select-wrapper'></span>");
            $(this).after("<span class='selected'></span>");
        });
    
        $(".form-custom-select").on("change", function () {
            var selectedOption = $(this).find(":selected").text();
            $(this).next(".selected").text(selectedOption);
        }).trigger("change");
    }
};
