"use strict";

/**
 * @module profile/profile.js
 * @description This module contains the logic for the customer profile related functionalities.
 */

module.exports = {
    /**
     * @method saveProfile
     * @description Save customer profile after editing
     * @param {Object} $ - jQuery
     */
    saveProfile: function () {
        $("form.edit-profile-form").on("submit", function (e) {
            var form = $(this);
            e.preventDefault();
            var url = form.attr("action");
            $.spinner().start();

            var $errorEl = $(this).find(".save-profile-error");

            $.ajax({
                url: url,
                type: "post",
                dataType: "json",
                data: form.serialize(),
                success: function (data) {
                    $.spinner().stop();
                    if (data.redirectUrl) {
                        window.location.href = data.redirectUrl;
                    } else if (data.error) {
                        $errorEl.html(data.serviceErrorMessage);
                    }
                },
                error: function (err) {
                    if (err.responseJSON.redirectUrl) {
                        window.location.href = err.responseJSON.redirectUrl;
                    }
                    $.spinner().stop();
                }
            });
            return false;
        });
    }
};
