"use strict";

require("base/components/spinner");

var url;
var forms = require("../components/forms");

module.exports = {
    getDefaultAddress: function () {
        $(".btn-get-default-address").one("click", function () {
            url = $(".btn-get-default-address").data("action");

            $.spinner().start();
            $.ajax({
                url: url,
                type: "get",
                success: function (data) {
                    $.spinner().stop();
                    $(".default-address").html(data).removeClass("collapse");
                }
            });
            return false;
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
