"use strict";
var base = require("./base");
var breakpointUtil = require("../util/breakpoints");
var debounce = require("lodash/debounce");

require("../thirdParty/jquery.jqZoom");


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
    if (url != undefined) {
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
                $(".add-to-wishlist-icon").append($(data).filter(".add-to-wishlist-icon").html());
                $.spinner().stop();
            },
            error: function () {
                $.spinner().stop();
            }
        });
    }
}

function zoomEvents() {
    var breakpointSize  = breakpointUtil.breakpoints.lg;
    var windowWidth = $(window).width();
    var IsMobile = windowWidth < breakpointSize;

    if (!IsMobile) {
        var zoomConfig = {
            selectorWidth: 236,
            selectorHeight: 339,
            viewerWidth: 518,
            viewerHeight: 873
        };
        if ($(".br-carousel").length) {
            zoomConfig = {
                selectorWidth: 181,
                selectorHeight: 339,
                viewerWidth: 527,
                viewerHeight: 1058
            };
        }
        $(".zoom-box img").jqZoom(zoomConfig);
    }
}

function initPdpImageEvents() {
    var breakpointSize  = breakpointUtil.breakpoints.lg;
    var windowWidth = $(window).width();
    var IsMobile = windowWidth < breakpointSize;

    // remove the previously attached event, if any
    $(".main-images").off("click");

    if (IsMobile) {
        var modal = require("../components/modal");

        // mobile slider image modal
        var touchtime = 0;
        $(".main-images").on("click", "img", function () {
            if (touchtime == 0) {
                touchtime = new Date().getTime();
            } else {
                if (((new Date().getTime()) - touchtime) < 800) {
                    $(".product-detail").trigger("slick:ClearPDPImageSlides");
                    modal.open({
                        id: "pdp-carousel-modal",
                        content: $("[id^=\"pdpCarousel-\"]").clone()
                    });
                    $(".product-detail").trigger("slick:InitPDPImageSlides", {isModal: true});
                    touchtime = 0;
                } else {
                    touchtime = new Date().getTime();
                }
            }
        });

        $(document).on("click", "#pdp-carousel-modal button.close", function () {
            // destroy modal carousel before closes and init pdp carousel
            $(".product-detail").trigger("slick:ClearPDPImageSlides");
            $(".product-detail").trigger("slick:InitPDPImageSlides", {isModal: false});

            // remove modal content
            $("#pdp-carousel-modal").remove();
        });
    }
}

function initCarousel() {

    if ($(".pdp-carousels").length) {

        $(".product-detail").trigger("slick:ClearPDPImageSlides");
        $(".product-detail").trigger("slick:InitPDPImageSlides", {isModal: false});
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

    $(window).on("orientationchange resize", function () {
        // remove zoom
        $(".zoom-viewer").empty();
        $(".zoom-box .zoom-selector").remove();

        if ($(".br-carousel").hasClass("slick-initialized")) {
            $(".br-carousel").slick("resize");
        }

        if ($(window).width() < (breakpointUtil.breakpoints.lg + 1) &&  !$(".br-carousel").hasClass("slick-initialized")) {
            $(".br-carousel").slick();
        }
    });

    var $addToCartBtn = "";
    if ($(".br-pdp").length > 0) {
        $addToCartBtn = $(".product-details-section .br-pdp .quantity-cart-btn");
    } else {
        $addToCartBtn = $(".product-details-section .cart-and-ipay");
    }
   
    var $promoDrawerSlot = $(".promo-drawer-slot"); 
    
    function debounceScroll() {
        var top_of_element = $addToCartBtn.offset().top;
        var bottom_of_element = $addToCartBtn.offset().top + $addToCartBtn.outerHeight();
        var bottom_of_screen = $(window).scrollTop() + $(window).innerHeight();
        var top_of_screen = $(window).scrollTop();

        if ($("header").hasClass("br")) {
            if ((bottom_of_screen > top_of_element) && (top_of_screen < bottom_of_element)) {
                $promoDrawerSlot.removeClass("d-none").addClass("position-fixed bottom-0");
                $addToCartBtn.removeClass("sticky-bottom");
            } else {
                $promoDrawerSlot.addClass("d-none").removeClass("position-fixed bottom-0");
                $addToCartBtn.addClass("sticky-bottom");
            }
        } else {
            if (top_of_screen < bottom_of_element) {
                $promoDrawerSlot.removeClass("d-none").addClass("position-fixed bottom-0");
                $addToCartBtn.removeClass("sticky-bottom");
            } else {
                $promoDrawerSlot.addClass("d-none").removeClass("position-fixed bottom-0");
                $addToCartBtn.addClass("sticky-bottom");
            }
        }
    }
    if ($(".product-details-section .add-to-cart").hasClass("sticky-add-to-cart")) {
        debounceScroll();
    }
    
    $(window).scroll(function () {
        if ($(".product-details-section .add-to-cart").hasClass("sticky-add-to-cart")) {
            debounceScroll();
        }
    });

    if ($(".sfcc-recom-prods").length > 0) {
        $(".slick-track div.glide-slide").each(function () {
            if ($(this).children().length === 0) {
                $(this).closest(".slick-slide").remove();
            } 
        });
    }
    
    setTimeout(function () {
        $(".sfcc-recom-prods .glide-slides").slick("refresh");
        var customRecomProds = $(".js-custom-reccom-prods").find(".slick-slide"); 
        var sfccEnsetinRecomm = $(".sfcc-recom-prods .glide-slides");
        var atIndex = 0; 
        if (sfccEnsetinRecomm.length) {
            $(".sfcc-recom-prods .glide-slides").slick("slickAdd", customRecomProds, atIndex);            
        }
        if ($(".js-custom-reccom-prods").length > 0) {
            $(".sfcc-recom-prods .glide-slide .product .wishlist-link").addClass("d-none");
        }
    }, 3000);

    setTimeout(function () {
        var uniqueItems = [];
        var isDuplicate = false;
        $(".sfcc-recom-prods .glide-slides .glide-slide .product").each(function (index, element) {
            var prodId = $(element).attr("data-pid");
            
            // Check if the slide's text is already in the uniqueItems array
            if (uniqueItems.indexOf(prodId) === -1) {
                uniqueItems.push(prodId);
            } else {
                isDuplicate = true;
                $(element).parent().remove(); // Remove the duplicate slide
            }
        });
        if (isDuplicate) {
            $(".sfcc-recom-prods .glide-slides").addClass("hasDuplicate");
        }
        $(".sfcc-recom-prods .glide-slides").slick("refresh");
    }, 5000);
    $(".js-custom-reccom-prods").remove("hidden");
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
            // $("button.add-to-cart", response.$productContainer).attr("disabled", (!response.product.readyToOrder || !response.product.available));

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
        $(window).on("orientationchange", debounce(function () {
            initPdpImageEvents();
            initCarousel();
            zoomEvents();
        }, 500));

        $("body").on("pdpUpdated", debounce(function () {
            initPdpImageEvents();
            initCarousel();
            zoomEvents();
        }, 500));

        window.addEventListener("load", function () {
            if ($(".pdp-main-carousel .slick-slide:first").find("img").hasClass("lazy")) {
                $(this).removeClass("lazy");
            }
            zoomEvents();
            initPdpImageEvents();
        });
    },

    powerReviews: function () {
        window.addEventListener("load", function () {
            if ($(".product-details-block .pr-snippet-rating-decimal").text().trim() == 0.0) {
                $(".pr-snippet-review-count").hide();
                $(".pr-snippet-write-review-link").show();
            }
        });
        
        $("body").on("click", ".pr-snippet-write-review-link", function () {
            $(".is-sticky").addClass("is-sticky-hidden");
            var observer = new MutationObserver(function (e) {
                if (e[0].removedNodes.length > 0) {
                    for (var i = 0; i < e[0].removedNodes.length; i++) {
                        if (e[0].removedNodes[i].className == "pr-content-collection-form") {
                            $(".is-sticky").removeClass("is-sticky-hidden");
                            observer.disconnect();
                        }
                    }
                }
            });
              
            observer.observe(document.querySelector('.pr-snippet'), { childList: true });
        });
    },
    findMineScroll: function () {
        $("body").on("click", ".fm-container button", function () {
            $('html, body').animate({
                scrollTop: $("#findmine-app-container").offset().top
            });
        });
    }
};
$(window).on("load", function () {
    $(".pr-rating-stars").each(function () {
        if ($(this).find(".pr-star-v4-100-filled").length > 0) {
            $(this).addClass("hide-class-stars"); // Replace with your actual class name
        }
    });
});
var $slider = $(".add-to-cart-modal-carousel .glide-slides");
$("#addToCartSuccess").on("shown.bs.modal", function () {
    $slider.slick("setPosition");
    $(window).on("resize");
    $slider.slick({
        dots: true,
        infinite: false,
        speed: 300,
        slidesToShow: 4,
        slidesToScroll: 1,
        responsive: [
            {
                breakpoint: 768,
                settings: {
                    slidesToShow: 2,
                    slidesToScroll: 1,
                    infinite: false,
                    dots: true
                }
            }
        ]
    });
    $slider.slick("refresh");
    var breakpointSize  = breakpointUtil.breakpoints.lg;
    var windowWidth = $(window).width();
    var IsMobile = windowWidth < breakpointSize;
    if (IsMobile) { 
        $(".add-to-cart-modal-carousel .glide-slides").find(".slick-dots > li button").trigger("click");
    }
});

var breakpointSize  = breakpointUtil.breakpoints.lg;
    var windowWidth = $(window).width();
    var IsMobile = windowWidth < breakpointSize;
    if (IsMobile) { 
        $(".first-size-link #productDetailSizeModal").remove();
    }


    // virtusize js for kids 
    window.addEventListener("load", function () {
        setTimeout( function(){
            if ($('#vs-kid').is(':visible')) {
                if($(".collapse-expand-vs-kids-container").hasClass('kids-accordion-true')) {
                    // Append the content of #vs-kid to the collapsible div    
                    $('#collapsibleDiv').append($("#vs-kid"));
                    $(".collapse-expand-vs-kids-container").show();
                } else {
                    $(".collapse-expand-vs-kids-container").hide();
                    $('#vs-kid').hide();
                    $("#vs-inpage").show()
                }
            }
        },3000);

        $(document).on('click', '.collapsibleButton', function() {
            $('#collapsibleDiv').slideToggle();
            $(this).toggleClass('expand');
        });

    });
    