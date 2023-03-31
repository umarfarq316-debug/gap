"use strict";

/**
 * @module inputFields
 * Helper module provides additional functionality for input fields.
 */


module.exports = {
    formatPostalCode: function () {
        // Postal code format
        [".shippingZipCode", ".billingZipCode", ".addressZipCode", ".registration-postalCode"].forEach(function ($el) {
            if ($($el).length) {
                $($el).attr("autocomplete", "off");
                $($el).on("keyup keypress keydown change input　focus", function () {
                    var newVal = $(this).val().normalize("NFKC").replace("-", "");

                    if (newVal.length > 3) {
                        newVal = newVal.slice(0, 3) + "-" + newVal.slice(3, 7);
                    }

                    $(this).val(newVal);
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
