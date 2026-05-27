"use strict";

function toggleError(show) {
    var $error = $(".return-error-message");
    if (show) {
        $error.removeClass("d-none").addClass("d-flex");
        return;
    }
    $error.removeClass("d-flex").addClass("d-none");
}

function toggleVendorError(show) {
    var $error = $(".error-msg-vendor");
    if (show) {
        $error.removeClass("d-none");
        return;
    }
    $error.addClass("d-none");
}

function resetToDefaultState() {
    var $form = $("form.return-form");

    $form.find('input[name="vendor"]').prop("checked", false);
    $(".smari-orders").addClass("d-none");
    $form.find('input[name="orderNo"]').prop("checked", false).prop("disabled", false);
    $form.find(".custom-order-no").addClass("d-none").val("");
    window.scrollTo(0, 0);
    $(".form-options").removeClass("form-options-loading");
}

function loadSmariOrders() {
    var $container = $(".smari-orders");
    var $list = $container.find(".orders-container");
    var url = $(".js-get-orders-url").val();
    var noOrdersMsg = $list.data("no-orders-msg");
    var errorMsg = $list.data("error-msg");

    $container.removeClass("d-none");
    $list.html('<div class="spinner-border"></div>');

    $.ajax({
        url: url,
        type: "GET",
        success: function (response) {
            if (response && response.success && response.orders && response.orders.length) {
                renderOrders(response, $list);
                return;
            }

            $list.html(noOrdersMsg);
        },
        error: function () {
            $list.html(errorMsg);
        },
    });
}

function renderOrders(response, $container) {
    var html = "";
    var orders = response.orders;
    var preSelectedOrderNo = response.preSelectOrderNo || null;

    for (var i = 0; i < orders.length; i++) {
        var orderNo = orders[i];
        var id = "order-" + orderNo;

        var isChecked = false;

        if (preSelectedOrderNo && preSelectedOrderNo === orderNo) {
            isChecked = true;
        } else if (!preSelectedOrderNo && i === 0) {
            isChecked = true;
        }

        html += [
            '<div class="info">',
            '<input type="radio" name="orderNo" id="',
            id,
            '" value="',
            orderNo,
            '" ',
            isChecked ? "checked" : "",
            ' class="radio_btn" />',
            '<span class="label">',
            orderNo,
            "</span>",
            "</div>",
        ].join("");
    }

    html += [
        '<div class="info">',
        '<input type="radio" name="orderNo" id="order-other" value="other" class="radio_btn" />',
        '<span class="label">Other</span>',
        "</div>",
    ].join("");

    $container.html(html);
    $('.section-title').removeClass('d-none');
}

$(document).ready(function () {
    resetToDefaultState();

    $(document).on("input", ".custom-order-no", function () {
        toggleError(false);

        var value = $(this)
            .val()
            .replace(/[^a-zA-Z0-9]/g, "");

        if (value.length > 8) {
            value = value.substring(0, 8);
        }

        $(this).val(value);
    });

    $(document).on("paste", ".custom-order-no", function (event) {
        var clipboard = (event.originalEvent || event).clipboardData.getData("text");

        if (/[^a-zA-Z0-9]/.test(clipboard)) {
            event.preventDefault();
        }
    });

    $('input[name="vendor"]').on("change", function () {
        toggleError(false);
        toggleVendorError(false);

        var selectedVendor = $(this).val();

        if (selectedVendor === "smari") {
            loadSmariOrders();
            return;
        }

        $(".smari-orders").addClass("d-none");
        $('.section-title').addClass('d-none');
        $('input[name="orderNo"]').prop("checked", false);
        $(".custom-order-no").removeClass('error').addClass("d-none").val("");
        $('.custom-order-no-error-msg').addClass('d-none');
    });

    $(document).on("change", 'input[name="orderNo"]', function () {
        toggleError(false);

        var selected = $('input[name="orderNo"]:checked').val();

        if (selected === "other") {
            $(".custom-order-no").removeClass("d-none");
            return;
        }

        $(".custom-order-no").removeClass('error').addClass("d-none").val("");
        $('.custom-order-no-error-msg').addClass('d-none');
    });

    $("form.return-form").on("submit", function (event) {
        event.preventDefault();

        toggleError(false);
        toggleVendorError(false);

        var $form = $(this);
        var actionUrl = $form.attr("action");

        var selectedVendor = $form.find('input[name="vendor"]:checked').val();
        var selectedOrder = $form.find('input[name="orderNo"]:checked').val();

        if (!selectedVendor) {
            toggleVendorError(true);
            toggleError(true);
            return;
        }

        toggleVendorError(false);

        if (selectedVendor === "smari" && !selectedOrder) {
            toggleError(true);
            return;
        }

        var finalOrderNo = selectedOrder;

        if (selectedVendor === "smari" && selectedOrder === "other") {
            var customOrder = $form.find(".custom-order-no").val();

            if (!customOrder || customOrder.length < 7 || customOrder.length > 8) {
                toggleError(true);
                $(".custom-order-no").addClass('error');
                $('.custom-order-no-error-msg').removeClass('d-none');
                return;
            }

            finalOrderNo = customOrder;
        }

        $form.find('input[name="orderNo"]').prop("disabled", true);
        $form.append('<input type="hidden" name="orderNo" value="' + finalOrderNo + '" />');

        var $btn = $form.find(".return-process-btn");
        $btn.prop("disabled", true);

        $.ajax({
            url: actionUrl,
            type: "POST",
            data: $form.serialize(),
            success: function (response) {
                if (response && response.success && response.redirectUrl) {
                    window.location.href = response.redirectUrl;
                }
            },
            complete: function () {
                $form.find('input[name="orderNo"]').prop("disabled", false);
                $btn.prop("disabled", false);
            },
        });
    });
});
