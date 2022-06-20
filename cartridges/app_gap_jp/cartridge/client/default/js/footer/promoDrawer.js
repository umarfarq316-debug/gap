"use strict";

var modal = require("../components/modal");

var drawerPosition = window.localStorage.getItem("drawerPosition");
var promotionLid = $(".promotion-lid");
var drawerContent = $(".drawer-collapse");

function updateOverlay(expanded) {
    var overlay = $(".promo-backdrop");
    var action = expanded ? "removeClass" : "addClass";
    overlay = overlay.length ? overlay : $("<div class=\"modal-backdrop promo-backdrop show d-none\"></div>").appendTo("body");
    overlay[action]("d-none");
    $(".back-to-top")[action]("show");
    showOrHideScroll(expanded);
}

function expandOrCollapseDrawer(expand) {
    var action = expand ? "addClass" : "removeClass";
    promotionLid.attr("aria-expanded", expand);
    drawerContent[action]("show");
    updateOverlay(expand);
}

function afterModelClose() {
    var promoDrawerOpened = promotionLid.attr("aria-expanded") == "true";
    updateOverlay(promoDrawerOpened);
}

function showOrHideScroll(expand) {
    var overflowClass = expand ? "overflow-y-hidden" : "overflow-y-scroll";
    $("body").removeClass("overflow-y-scroll overflow-y-hidden").addClass(overflowClass);
}

module.exports = function () {
    if ($(".promotion-lid").length) {
        if (!drawerPosition || drawerPosition == "up") {
            expandOrCollapseDrawer(true);

            if (!drawerPosition) {
                window.addEventListener("load", function () {
                    setTimeout(function () {
                        expandOrCollapseDrawer(false);
                        window.localStorage.setItem("drawerPosition", "down");
                        showOrHideScroll($("#consent-tracking").length);
                    }, 5000);
                });
            }
        }

        $("body #consent-tracking").on("hidden.bs.modal", function () {
            afterModelClose();
        });

        $("body").on("click", ".promo-backdrop", function () {
            expandOrCollapseDrawer(false);
        });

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
            
            $("#promotion-overlay").on("shown.bs.modal", function () {
                $("#promotion-overlay .modal-dialog").addClass("modal-dialog-centered");
                $(".promo-backdrop").addClass("d-none");
            }).on("hidden.bs.modal", function () {
                afterModelClose();
            });
        });
    }
};
