"use strict";
const action = $('.page').attr('data-action');

/**
 * @module checkout/customer.js
 * @description This module contains the functions for manipulation checkout customer section
 */

// updates email subscription checkboxes
function updateEmailSubcriptions(elem) {
    const triggeredElem = $(elem);
    const triggeredElemValue = triggeredElem.data("mail-subscription");

    $(".news-label input[type=checkbox]").each(function () {
        let $this = $(this);
        let isChecked = triggeredElem.is(":checked");
        let isDisabled = triggeredElem.is(":disabled");

        if (!isDisabled && triggeredElemValue.indexOf($this.val()) > -1) {
            $this.attr("checked", isChecked);
            $this.prop("disabled", !isChecked);
            updateSubscriptionHtml();
            //to hide the email subscription options if brand is not selected
            $this.parent().removeClass("d-none");

            if (!isChecked) {
                $(this).parent().addClass("d-none");
            }
        }
    });
}

function updateSubscriptionHtml() {
    var emailpreference = "";
    $(".email-subscription input:checked").each(function (i, el) { // eslint-disable-line
        $(el).attr("checked", true);
        emailpreference += $(el).val() + ",";
    });

    $("[name$=\"_customer_emailsubscription\"]").val(emailpreference);
}


module.exports = {
    /**
     * @method switchView
     * @memberof module:checkout/customer
     *
     * @description This function is used to switch between customer and guest checkout
     */
    switchView: function () {
        $(document).on("click", ".js-btn-switch-card", function (e) {
            e.preventDefault();
            $.spinner().start();
            var target = $(this).attr("data-card");
            $(this).parents(".customer-card").addClass("d-none");
            $("#" + target).removeClass("d-none");
            $.spinner().stop();
            // Get the offset top position of the div to scroll to
            var scrollPos = $(".checkout-container .customer-section").offset().top;

            // Animate the scroll to the div's position over 500 milliseconds
            $("html, body").animate({ scrollTop: scrollPos }, 500);
        });
    },

    switchForm: function () {
        $("input[name=\"create-account\"], input[name=\"upgrade-account\"]").on("change", function () {
            $(".create-account-container").addClass("d-none");
            $("#" + $(this).data("id")).removeClass("d-none");
        });
    },

    updateDMSubscription: function () {
        $("[name=\"dm-subscription\"]").on("change", function () {
            var dmAddressFields = $(".customer-prefecture, .customer-city, .customer-address-1, .customer-address-2");
            if ($(this).is(":checked")) {
                $("[name$=\"_customer_dmsubscription\"]").val($(this).val());

                if ($(this).attr("id") == "dm-subscribed") {
                    dmAddressFields.removeClass("d-none");
                    $(".customer-city, .customer-address-1").find("input").attr("required", "required");
                } else {
                    dmAddressFields.find("input").removeAttr("required");
                    dmAddressFields.addClass("d-none");
                }
            }

        });
    },

    selectOptions: function () {
        if (!$("[name$=\"customer_address_city\"]").val() && $(".customerZipCode").val()) {

            $(window).on("load", function () {
                if ($efo != "undefined") { //eslint-disable-line
                    $efo(".customerZipCode").trigger("keyup"); // eslint-disable-line
                }
            });
        }

        $(".customer-lives-with input").on("change", function () {
            var livesWith = "";
            var isChecked =$(this).prop("checked");
            if (isChecked) {
                var checkedVal = $(this).val();
                // uncheck all other checkboxes if "alone" selected or
                //uncheck alone if any other box is checked
                if (checkedVal == "alone") {
                    $(".lives-with-family").prop("checked", false);
                    $("#livewith-alone").prop("checked", true);
                } else {
                    $("#livewith-alone").prop("checked", false);
                }
            }
            var $livewithCheckbx = $(".customer-lives-with input:checked");

            if (!$livewithCheckbx.length) {
                $(".customer-lives-with input").attr("disabled", false);
            }
            for (var i = 0; i < $livewithCheckbx.length; i++) {
                var selectedVal = $($livewithCheckbx[i]).val();
                livesWith += selectedVal + (i !== $livewithCheckbx.length - 1 ? "," : "");

            }

            $("[name$=\"_customer_livewith\"]").val(livesWith);
        });

        $(".brand-preference input[type=\"checkbox\"]").on("change", function () {
            var brandpreference = "";
            $(".brand-preference input:checked").each(function (i, el) { // eslint-disable-line
                brandpreference += $(el).val() + ",";
            });
            //atleast 1 brand should be selected only in the registration form
            if (!$(this).parent().data("editform")) {
                var preferences = brandpreference.split(",");
                if (preferences.length == 2) {
                    $(".brand-preference input:checked").each(function (i, el) {
                        // eslint-disable-line
                        $(el).attr("disabled", "disabled");
                    });
                } else {
                    $(".brand-preference input:checked").each(function (i, el) { // eslint-disable-line
                        $(el).attr("disabled", false);
                    });
                }
            }

            updateEmailSubcriptions(this);

            $("[name$=\"_customer_brandpreference\"]").val(brandpreference);
        });
        
        if ($(".email-subscription input[type='checkbox']").is(":checked")) {
            updateSubscriptionHtml();
        }

        $(".email-subscription input[type=\"checkbox\"]").on("change", function () {
            updateSubscriptionHtml();
        });
    },

    couponDetail: function () {
        var modal = require("../components/modal");

        $(document).on("modal:shown", function (e, data) { // eslint-disable-line
            var $sqrcBtn = $(".modal." + data).find(".sqrc-link-btn");
            if ($sqrcBtn.length) {
                var couponId = $sqrcBtn.data("coupon-id");
                var isScanned = $(".coupons-block-container [data-coupon-id=" + couponId + "]").data("scanned");
                if (isScanned) {
                    $sqrcBtn.find(".available").addClass("d-none");
                    $sqrcBtn.find(".applied").removeClass("d-none");
                    $sqrcBtn.addClass("disabled");
                }
            }
        });

        $(document).on("click", ".coupon-detail-link", function (e) {
            if (['Account-Rewards', 'rewards', 'Account-Show', 'profileinfo'].includes(action)) {
                return;
            }

            e.preventDefault();
            var _this = $(this);
            modal.open({
                url: _this.attr("href"),
                id: "coupon-detail",
                title: _this.data("title"),
                doNotCloseOnOverlayClick: _this.hasClass("overlay-click-disabled")
            });
        });

        $(document).off("click", "a.sqrc-link-btn").on("click", "a.sqrc-link-btn", function (e) {
            e.preventDefault();
            var $this = $(this);
            var couponId = $this.data("coupon-id");
            var $couponsContainer = $('.coupons-block-container');

            if ($(".sqrc-error").length) {
                $(".sqrc-error").removeClass("d-none");
                return;
            }

            // inStore coupon redemption call
            $.ajax({
                url: $this.attr("href"),
                method: "POST",
                dataType: "json",
                success: function (res) {
                    if (res.success) {
                        $("a.sqrc-link-btn, .single-code-msg, .coupon-redemption-guideline").addClass("d-none");
                        if ($(".coupon-qrc-img").length === 0) {
                            var $qrImage = `<div class="coupon-qrc-img text-center">
                                <p class="sqrc-help mb-2">
                                    ${res.sqrcHint}
                                </p>
                                <img src="${res.sqrcImageUrl}" alt="">
                            </div>`;
                            $(".coupon-detail .sqrc-img").append($qrImage);
                        }
                        if ($(".single-code-msg").length) {
                            $couponsContainer.find("[data-coupon-id=" + couponId + "]").data("scanned", true);
                        }
                        return;
                    } else {
                        var sqrcErrorText = `<div class="sqrc-error mt-2">
                            ${res.sqrcErrorText}
                        </div>`;
                        $(".coupon-detail .sqrc-img").append(sqrcErrorText);
                    }
                },
                error: function (err) {
                    var sqrcErrorText = `<div class="sqrc-error mt-2">
                        ${err.responseJSON.message}
                    </div>`;
                    $(".coupon-detail .sqrc-img").append(sqrcErrorText);
                }
            });

        });

        $(document).off("click", ".apply-reward-btn").on("click", ".apply-reward-btn", function (e) {
            e.preventDefault();
            e.stopPropagation();
            if ($(this).hasClass("applied")) {
                $(".delete-coupon-confirmation-btn[data-code='" + $(this).data("code") + "']").trigger("click");
                return;
            }

            if (!$(this).hasClass("applicable")) {
                var $container = $(this).parents(".coupon-info-card");
                var $errorContainer = $container.find(".coupon-error");
                var errorMessage = $(".rewards-main").attr("data-error-" + $(this).data("brand"));

                $errorContainer.empty();
                $errorContainer.append(errorMessage);

                if ($container.parents(".modal").length) {
                    $container.parent().animate({
                        scrollTop: $errorContainer.position().top
                    }, 100);
                }
                return;
            }

            $("[name=\"couponCode\"]").val($(this).data("code"));
            $("form.promo-code-form").eq(0).trigger("submit", {$target: $(this)});
        });
    },

    membership: function () {
        $(".crm-profile-link").on("click", function (e) {
            e.preventDefault();
            var _this = $(this);

            $.ajax({
                url: _this.attr("href"),
                dataType: "json",
                success: function (response) {
                    if (response && response != null && response.markup != null) {
                        var modal = require("../components/modal");
                        modal.open({
                            content: response.markup,
                            id: "member-detail",
                            title: _this.data("title")
                        });
                    }
                },
                error: function () {
                    $("#member-detail").remove();
                }
            }).done(function (response) {
                var JsBarcode = require("jsbarcode");
                JsBarcode("#member-barcode", response.membershipID, {
                    displayValue: false,
                    width: 1.5,
                    height: 30,
                    margin: 0
                });
            });
        });
    }

};

$(document).ready(function () {
    if ($(".checkout-container .customer-section").length > 0) {
        var scrollPos = $(".checkout-container .customer-section").offset().top;
        // Animate the scroll to the div's position over 500 milliseconds
        $("html, body").animate({ scrollTop: scrollPos }, 500);
    }
});
