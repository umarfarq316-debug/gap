"use strict";

if (!window.jQuery || !window.$) {
    window.jQuery = window.$ = require("jquery");
}

$(document).ready(function () {
    var paymentType = window.utag_data ? window.utag_data.order_payment_type : "";

    if (paymentType.includes("APPLEPAY")) {
        $(document).trigger("utag:applePayOrderConfirmation");
    }
});
function todaysStoreOpeningHourCart () {
    const days = [
        { class: "sun", label: "日" },
        { class: "mon", label: "月" },
        { class: "tue", label: "火" },
        { class: "wed", label: "水" },
        { class: "thu", label: "木" },
        { class: "fri", label: "金" },
        { class: "sat", label: "土" }
    ];
    const today = new Date();
    const todayIndex = today.getDay();
    const todayInfo = days[todayIndex];
    const todayHoursText = $('.office-hours.' + todayInfo.class).text();
    if(todayHoursText) {
        $('#current-day-opening-time').text(`本日の営業時間: ${todayHoursText}`);
    }
}

require("base/components/spinner");

$(document).ready(function () {
    todaysStoreOpeningHourCart();
    $("form.checkout-registration").on("submit", function (e) {
        var form = $(this);
        e.preventDefault();
        var url = form.attr("action");
        $.spinner().start();
        $.ajax({
            url: url,
            type: "post",
            dataType: "json",
            data: form.serialize(),
            success: function (data) {
                $.spinner().stop();
                location.href = data.redirectUrl;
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
});
