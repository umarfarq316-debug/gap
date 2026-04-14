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
    $(".promo-drawer-slot")[action]("state-expanded");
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
        
        var collapsiblePromo = document.querySelector("#promoDrawerContent");
        //Remove class on promo closed state
        collapsiblePromo.addEventListener("hidden.bs.collapse", function () {
            $(".promo-drawer-slot").removeClass("state-expanded");
        });

        //Adding class when promo drawer is opened
        collapsiblePromo.addEventListener("show.bs.collapse", function () {
            $(".promo-drawer-slot").addClass("state-expanded");
        });

        $(document).on("click", ".promo-overlay", function (event) {
            event.preventDefault();
            $.spinner().start();
            var contentUrl = $(this).parent().data("url");
            if (typeof (contentUrl) != "undefined") {
                modal.open({
                    id: "promotion-overlay",
                    url: contentUrl
                });
                $.spinner().stop();
            }

            $("#promotion-overlay").on("shown.bs.modal", function () {
                $("#promotion-overlay .modal-dialog").addClass("modal-dialog-centered");
                $(".promo-backdrop").addClass("d-none");
            }).on("hidden.bs.modal", function () {
                afterModelClose();
            });  
        });

        $(".promo-overlay-promo").click(function () {
            $("#myModalPromo").modal("show");
            var  promoContent = $(this).parent().find(".promo-content").clone();
            $("#myModalPromo .modal-body").empty();
            $("#myModalPromo").appendTo("body");  
            $("#myModalPromo .modal-body").html(promoContent);
            $("#myModalPromo").on("shown.bs.modal", function () {
                $(".promo-backdrop").addClass("d-none");
            }).on("hidden.bs.modal", function () {
                afterModelClose();
                
            }); 
        });
        $("#myModalPromo .close").click(function () {
            $("#myModalPromo").modal("hide");
        });

        $(document).ready(function () {
            var $drawer = $('.promotion-tiles-drawer');
            if (!$drawer.length) return;
            var tileCount = parseInt($drawer.data('tile-count'), 10);
            if (tileCount > 4) {
                $drawer.slick({
                    slidesToShow: 4,
                    slidesToScroll: 1,
                    infinite: false,
                    arrows: true,
                    dots: false
                });
            }
        });
    }
};
