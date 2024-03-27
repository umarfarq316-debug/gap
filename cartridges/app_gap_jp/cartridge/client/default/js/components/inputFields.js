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

        function containsForbiddenCombination(str) {
            return str.includes('&#');
        }
        
        // Function to remove the combination '&#' from a string
        function removeForbiddenCombination(str) {
            return str.replace('&#', '');
        }
        
        // Function to check if a string contains emojis
        function containsEmojis(str) {
            return /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{20D0}-\u{20FF}\u{FE0F}-\u{FE0F}\u{1F9B0}-\u{1F9B3}\u{1F9B5}\u{1F9B6}\u{1F9B8}-\u{1F9BA}\u{1F9BC}-\u{1F9BF}\u{1F9C1}-\u{1F9C2}\u{1F9E0}-\u{1F9FF}]/gu.test(str);
        }
        
        // Function to remove emojis from a string
        function removeEmojis(str) {
            return str.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{20D0}-\u{20FF}\u{FE0F}-\u{FE0F}\u{1F9B0}-\u{1F9B3}\u{1F9B5}\u{1F9B6}\u{1F9B8}-\u{1F9BA}\u{1F9BC}-\u{1F9BF}\u{1F9C1}-\u{1F9C2}\u{1F9E0}-\u{1F9FF}]/gu, '');
        }
        
        function removeForbiddenCombinationAndEmojis(str) {
            return removeEmojis(removeForbiddenCombination(str));
        }

        $('.shippingZipCode').on('input', function() {
            var value = $(this).val();
      
            if (containsForbiddenCombination(value) || containsEmojis(value)) {
              $(this).val(removeForbiddenCombinationAndEmojis(value));
            }
        });
      
        $('.shippingZipCode').on('paste', function(event) {
            var pastedText = (event.originalEvent || event).clipboardData.getData('text/plain');
      
            if (containsForbiddenCombination(pastedText) || containsEmojis(pastedText)) {
              event.preventDefault();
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

        $('#currentPassword').on('input', function(event) {
            // Get the current value of the input field
            let currentValue = event.target.value;
            // Replace special character “ with "
            let newValue = currentValue.replace(/”/g, '"');
            // Only update the value of the input field if it has changed
            if (newValue !== currentValue) {
                event.target.value = newValue;
            }
        });

        $('#newPassword').on('input', function(event) {
            // Get the current value of the input field
            let currentValue = event.target.value;
            // Replace special character “ with "
            let newValue = currentValue.replace(/”/g, '"');
            // Only update the value of the input field if it has changed
            if (newValue !== currentValue) {
                event.target.value = newValue;
            }
        });

        $('#newPasswordConfirm').on('input', function(event) {
            // Get the current value of the input field
            let currentValue = event.target.value;
            // Replace special character “ with "
            let newValue = currentValue.replace(/”/g, '"');
            // Only update the value of the input field if it has changed
            if (newValue !== currentValue) {
                event.target.value = newValue;
            }
        });
    }
};
