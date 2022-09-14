"use strict";
var scrollAnimate = require("base/components/scrollAnimate");

module.exports = function () {
    //filters the order history result
    $("body").on("change", ".order-history-select", function (e) {
        var $ordersContainer = $(".order-list-container");
        $ordersContainer.empty();
        $.spinner().start();
        $(".order-history-select").trigger("orderHistory:sort", e);

        $.ajax({
            url: e.currentTarget.value,
            method: "GET",
            success: function (data) {
                $ordersContainer.html(data);
                $.spinner().stop();
            },
            error: function (err) {

                if (err.responseJSON.redirectUrl) {
                    window.location.href = err.responseJSON.redirectUrl;
                }
                $.spinner().stop();
            }
        });
    });

    //loads next set of orders on click of load more link
    $("body").on("click", ".next-page-link", function (e) {
        e.preventDefault();

        var $orderDataContainer = $(".order-attributes");
        var $ordersContainer = $(".container.order-list-container");
        var hasnextpage = $orderDataContainer.data("hasnextpage");
        var nextpagelink = $orderDataContainer.data("nextpagelink");
        var $apiErrorMessage = $(".api-error-message");

        if (hasnextpage && nextpagelink) {
            $.spinner().start();
            $apiErrorMessage.empty();

            $.ajax({
                url: nextpagelink,
                method: "GET",
                success: function (data) {
                    $orderDataContainer.remove();
                    $ordersContainer.append(data);
                    $orderDataContainer = $(".order-attributes");

                    if (!$orderDataContainer.data("hasnextpage")) {
                        $(".next-page-link").remove();
                    }

                    if ($orderDataContainer.data("api-error-message")) {
                        $apiErrorMessage.append($orderDataContainer.data("api-error-message"));
                        scrollAnimate($(".order-history-head"));//scroll up to show error message
                    }

                    $.spinner().stop();
                },
                error: function (err) {

                    if (err.responseJSON.redirectUrl) {
                        window.location.href = err.responseJSON.redirectUrl;
                    }

                    $.spinner().stop();
                }
            });
        }
    });
};
