"use strict";

var modal = require("../components/modal");

function updateOverlay(expanded) {
    var overlay = $(".modal-backdrop");
    var action = expanded ? "removeClass" : "addClass";
    overlay = overlay.length ? overlay : $("<div class=\"modal-backdrop show d-none\"></div>").appendTo("body");
    overlay[action]("d-none");
}

module.exports = function () {
    var drawerPosition = window.localStorage.getItem("drawerPosition");
    if (!drawerPosition || drawerPosition == "up") {
        $(".promotion-lid").attr("aria-expanded", true);
        $(".drawer-collapse").addClass("show");
        updateOverlay(true);
    }

    $("body").on("click", ".promotion-lid", function () {
        var expanded = $(this).attr("aria-expanded") == "true";
        var drawerState = expanded ? "up" : "down";
        updateOverlay(expanded);
        window.localStorage.setItem("drawerPosition", drawerState);
    });

    $(document).on("click", ".promo-overlay", function (event) {
        event.preventDefault();
        $.spinner().start();
        if ($("body").find("#promotion-overlay").length !== 0) {
            $("#promotion-overlay").modal("show");
            $.spinner().stop();
        } else {
            var contentUrl = $(this).parent().data("url");
            if (typeof (contentUrl) != "undefined") {
                modal.open({
                    id: "promotion-overlay",
                    url: contentUrl
                });
                $.spinner().stop();
            }
        }
    });
};
