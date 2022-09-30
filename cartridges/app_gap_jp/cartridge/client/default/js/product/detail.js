"use strict";
var base = require("./base");

require("../thirdParty/moo-zoom");


/**
 * Enable/disable UI elements
 * @param {boolean} enableOrDisable - true or false
 */
function updateAddToCartEnableDisableOtherElements(enableOrDisable) {
    $("button.add-to-cart-global").attr("disabled", enableOrDisable);
}


function updateWishlistIcon(response) {
    var url = $(".add-to-wishlist-icon").attr("data-url");
    var pid = response.data.product.id;

    $.spinner().start();
    $.ajax({
        url: url,
        type: "get",
        dataType: "html",
        data: {
            pid: pid,
            isPDP:true
        },
        success: function (data) {
            $(".add-to-wishlist-icon").empty();
            $(".add-to-wishlist-icon").append(data);
            $.spinner().stop();
        },
        error: function () {
            $.spinner().stop();
        }
    });
}


function initPdpImageEvents() {
    var breakpointUtil = require("../util/breakpoints");
    var breakpointSize  = breakpointUtil.breakpoints.md;
    var windowWidth = $(window).width();
    var IsMobile = windowWidth < breakpointSize;

    // remove the previously attached event, if any
    $(".main-images").off("click");

    if (!IsMobile) {
        var options = {
            zoom: {
                width: 235,
                height: 340,
                zIndex: 0
            },
            overlay: {
                opacity: 0.65,
                zIndex: 0,
                backgroundColor: "transparent",
                fade: true
            },
            detail: {
                zIndex: 600,
                margin: {
                    top: 0,
                    left: 30
                },
                fade: true
            }
        };

        // PDP image hover zoom effect
        $(".main-images").on("click", "img", function () {
            $(this).addClass("moo-zoom").mooZoom(options).trigger("mouseenter");
        });

        // Remove hover zoom effect
        $("body").on("click", ".mooZoom-detail", function () {
            $("img.moo-zoom").off("mouseenter").removeClass("moo-zoom");
            $(window).off("mousemove");
            $(this).remove();
            $(".mooZoom-big-detail, .mooZoom-overlay").remove();
        });
    }

    if (IsMobile) {
        var modal = require("../components/modal");

        // mobile slider image modal
        var touchtime = 0;
        $(".main-images").on("click", "img", function () {
            if (touchtime == 0) {
                touchtime = new Date().getTime();
            } else {
                if (((new Date().getTime()) - touchtime) < 800) {
                    $(".product-detail").trigger("slide:beforeSliderModalOpen");
                    modal.open({
                        id: "pdp-carousel-modal",
                        content: $("[id^=\"pdpCarousel-\"]").clone()
                    });
                    $(".product-detail").trigger("slide:afterSliderModalOpen");
                    touchtime = 0;
                } else {
                    touchtime = new Date().getTime();
                }
            }
        });

        $(document).on("click", "#pdp-carousel-modal button.close", function () {
            // destroy modal carousel before closes and init pdp carousel
            $(".product-detail").trigger("slide:sliderModalClose");

            // remove modal content
            $("#pdp-carousel-modal").remove();
        });
    }
}

$(document).ready(function () {
    $(".gap-carousel, .br-carousel").on("click", ".product-video, .video-play-button", function (e) {
        e.preventDefault();

        var video = $(this).closest(".product-video");
        if (video.get(0).paused) {
            video.get(0).play();
            $(".video-play-button").hide();
        } else {
            video.get(0).pause();
            $(".video-play-button").show();
        }
    });
});

module.exports = {
    methods: {
        updateAddToCartEnableDisableOtherElements: updateAddToCartEnableDisableOtherElements
    },

    availability: base.availability,

    updateAttributesAndDetails: function () {
        $("body").on("product:statusUpdate", function (e, data) {
            var $productContainer = $(".product-detail[data-pid='" + data.id + "']");

            $productContainer.find(".description-and-detail .product-attributes")
                .empty()
                .html(data.attributesHtml);

            if (data.shortDescription) {
                $productContainer.find(".description-and-detail .description")
                    .removeClass("hidden-xl-down");
                $productContainer.find(".description-and-detail .description .content")
                    .empty()
                    .html(data.shortDescription);
            } else {
                $productContainer.find(".description-and-detail .description")
                    .addClass("hidden-xl-down");
            }

            if (data.longDescription) {
                $productContainer.find(".description-and-detail .details")
                    .removeClass("hidden-xl-down");
                $productContainer.find(".description-and-detail .details .content")
                    .empty()
                    .html(data.longDescription);
            } else {
                $productContainer.find(".description-and-detail .details")
                    .addClass("hidden-xl-down");
            }
        });
    },

    showSpinner: function () {
        $("body").on("product:beforeAddToCart product:beforeAttributeSelect", function () {
            $.spinner().start();
        });
    },
    updateAttribute: function () {
        $("body").on("product:afterAttributeSelect", function (e, response) {
            if ($(".product-detail>.bundle-items").length || $(".product-set-detail").eq(0)) {
                response.container.data("pid", response.data.product.id);
                response.container.find(".product-id").text(response.data.product.id);
            } else {
                $(".product-id").text(response.data.product.id);
                $(".product-detail:not('.bundle-item')").data("pid", response.data.product.id);
            }
            // update wishlist icon on attribute update
            updateWishlistIcon(response);

        });
    },
    updateAddToCart: function () {
        $("body").on("product:updateAddToCart", function (e, response) {
            // update local add to cart (for sets)
            $("button.add-to-cart", response.$productContainer).attr("disabled",
                (!response.product.readyToOrder || !response.product.available));

            var enable = $(".product-availability").toArray().every(function (item) {
                return $(item).data("available") && $(item).data("ready-to-order");
            });
            module.exports.methods.updateAddToCartEnableDisableOtherElements(!enable);
        });
    },
    updateAvailability: function () {
        $("body").on("product:updateAvailability", function (e, response) {
            $("div.availability", response.$productContainer)
                .data("ready-to-order", response.product.readyToOrder)
                .data("available", response.product.available);

            $(".availability-msg", response.$productContainer)
                .empty().html(response.message);

            if ($(".global-availability").length) {
                var allAvailable = $(".product-availability").toArray()
                    .every(function (item) { return $(item).data("available"); });

                var allReady = $(".product-availability").toArray()
                    .every(function (item) { return $(item).data("ready-to-order"); });

                $(".global-availability")
                    .data("ready-to-order", allReady)
                    .data("available", allAvailable);

                $(".global-availability .availability-msg").empty()
                    .html(allReady ? response.message : response.resources.info_selectforstock);
            }
        });
    },
    sizeChart: function () {
        $(".size-chart a").on("click", function (e) {
            e.preventDefault();
            var url = $(this).attr("href");
            var $prodSizeChart = $(this).closest(".size-chart").find(".size-chart-collapsible");
            if ($prodSizeChart.is(":empty")) {
                $.ajax({
                    url: url,
                    type: "get",
                    dataType: "json",
                    success: function (data) {
                        $prodSizeChart.append(data.content);
                    }
                });
            }

            $prodSizeChart.addClass("active");

            $("body").on("hidden.bs.modal", "#testProductSizeModal", function () {
                $prodSizeChart.removeClass("active");
            });
        });

        var $sizeChart = $(".size-chart-collapsible");
        $("body").on("click touchstart", function (e) {
            if ($(".size-chart").has(e.target).length <= 0) {
                $sizeChart.removeClass("active");
            }
        });
    },
    copyProductLink: function () {
        $("body").on("click", "#fa-link", function () {
            event.preventDefault();
            var $temp = $("<input>");
            $("body").append($temp);
            $temp.val($("#shareUrl").val()).select();
            document.execCommand("copy");
            $temp.remove();
            $(".copy-link-message").attr("role", "alert");
            $(".copy-link-message").removeClass("d-none");
            setTimeout(function () {
                $(".copy-link-message").addClass("d-none");
            }, 3000);
        });
    },


    focusChooseBonusProductModal: base.focusChooseBonusProductModal(),

    image: function () {
        $(window).on("resize", function () {
            initPdpImageEvents();
        });

        initPdpImageEvents();
    }
};
