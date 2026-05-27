"use strict";

function resetToDefaultState() {
    var $form = $("form.return-form");

    $form.find('input[name="vendor"][value="yamato"]').prop("checked", true);
    $(".smari-orders").addClass("d-none");
    $form.find('input[name="orderNo"]').prop("checked", false).prop("disabled", false);
    $form.find(".custom-order-no").addClass("d-none").val("");
}

function loadSmariOrders() {
    var $container = $(".smari-orders");
    var $list = $container.find(".orders-container");
    var url = $(".js-get-orders-url").val();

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

            $list.html("<p>No recent orders found.</p>");
        },
        error: function () {
            $list.html("<p>Error loading orders.</p>");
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

    $(window).on("pageshow", function (event) {
        if (event.originalEvent && event.originalEvent.persisted) {
            resetToDefaultState();
        }
    });

    const navEntries = window.performance && performance.getEntriesByType ? performance.getEntriesByType("navigation") : [];
    if (navEntries.length && navEntries[0].type === "back_forward") {
        resetToDefaultState();
    }

    $(document).on("input", ".custom-order-no", function () {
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
        var selectedVendor = $(this).val();

        if (selectedVendor === "smari") {
            loadSmariOrders();
            return;
        }

        $(".smari-orders").addClass("d-none");
        $('.section-title').addClass('d-none');
        $('input[name="orderNo"]').prop("checked", false);
        $(".custom-order-no").addClass("d-none").val("");
    });

    $(document).on("change", 'input[name="orderNo"]', function () {
        var selected = $('input[name="orderNo"]:checked').val();

        if (selected === "other") {
            $(".custom-order-no").removeClass("d-none");
            return;
        }

        $(".custom-order-no").addClass("d-none").val("");
    });

    $("form.return-form").on("submit", function (event) {
        event.preventDefault();

        var $form = $(this);
        var actionUrl = $form.attr("action");

        var selectedVendor = $form.find('input[name="vendor"]:checked').val();
        var selectedOrder = $form.find('input[name="orderNo"]:checked').val();

        if (!selectedVendor) {
            return;
        }

        if (selectedVendor === "smari" && !selectedOrder) {
            return;
        }

        var finalOrderNo = selectedOrder;

        if (selectedVendor === "smari" && selectedOrder === "other") {
            var customOrder = $form.find(".custom-order-no").val();

            if (!customOrder || customOrder.length < 7 || customOrder.length > 8) {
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
