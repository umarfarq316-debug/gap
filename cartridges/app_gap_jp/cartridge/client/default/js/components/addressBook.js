"use strict";

require("base/components/spinner");

var url;
var forms = require("../components/forms");

module.exports = {
    getDefaultAddress: function () {
        $(".btn-get-default-address").on("click", function () {
            url = $(".btn-get-default-address").data("action");

            var $defaultAddressHeader = $(this);

            if ($defaultAddressHeader.data("async") && $(".default-address-error").is(":visible")) {
                if ($(".address-list-button").hasClass("d-none")) {
                    $(".address-list-button").removeClass("d-none");
                } else {
                    $(".address-list-button").addClass("d-none");
                }
            }

            // checks if ajax call is already made
            // if not, make ajax call and set the flag to true
            if (!$defaultAddressHeader.data("async")) {
                $.spinner().start();
                $.ajax({
                    url: url,
                    type: "get",
                    success: function (res) {
                        $.spinner().stop();

                        var defaultAddressInfo = $(res).filter(".default-address-info");

                        if (defaultAddressInfo.length) {
                            $(".default-address").html(res).removeClass("collapse");
                        } else {
                            var defaultAddressError = $(res).filter(".default-address-error");

                            if (defaultAddressError.length) {
                                $(".address-list-button").addClass("d-none");
                                $(".default-address").html(res).removeClass("collapse");
                            }
                        }

                        $defaultAddressHeader.data("async", "true");
                    },

                    error: function () {
                        $(".default-address-error").removeClass("d-none");
                        $(".address-list-button").addClass("d-none");

                        $defaultAddressHeader.data("async", "true");
                        $.spinner().stop();
                    }
                });
                return false;
            }
        });
    },

    setDefaultAddress: function () {
        $(".btn-set-default-address").on("click", function () {
            url = $(this).data("action");
            var $errorEl = $(this).siblings(".set-default-error");

            $.spinner().start();
            $.ajax({
                url: url,
                type: "post",
                success: function (data) {
                    $.spinner().stop();
                    if (data.redirectUrl) {
                        window.location.href = data.redirectUrl;
                    } else if (data.error) {
                        $errorEl.html(data.serviceErrorMessage);
                    }
                }
            });
            return false;
        });
    },

    removeAddress: function () {
        $(".remove-address").on("click", function (e) {
            e.preventDefault();

            var $addressCard = $(this).parents(".address-info-card");
            var addressInfo = $addressCard.find(".address-info");

            if (addressInfo.length) {
                $(".address-to-remove").empty().addClass("address-card").append(addressInfo.html());
            }

            url = $(this).data("url") + "?addressId=" + $(this).data("id");
            $(".address-delete-confirmation-btn").data("id", $(this).data("id"));
        });
    },

    removeAddressConfirmation: function () {
        $(".address-delete-confirmation-btn").click(function (e) {
            e.preventDefault();

            var id = $(this).data("id");
            var $errorEl = $(".delete-address-error-" + id);
            $.spinner().start();

            $.ajax({
                url: url,
                type: "get",
                dataType: "json",
                success: function (data) {
                    $.spinner().stop();

                    if (data.redirectUrl) {
                        window.location.href = data.redirectUrl;
                    } else if (data.error) {
                        $errorEl.html(data.serviceErrorMessage);
                    }
                }
            });
        });
    },

    initialize: function () {
        forms.dropdownToggleFunctionality();
    }
};
