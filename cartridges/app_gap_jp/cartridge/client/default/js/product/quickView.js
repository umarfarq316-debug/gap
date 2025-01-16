"use strict";
var base = require("./base");
var focusHelper = require("../components/focus");
var breakpointUtil = require("../util/breakpoints");

/**
 * Generates the modal window on the first call.
 *
 */
function getModalHtmlElement() {
    if ($("#quickViewModal").length !== 0) {
        $("#quickViewModal").remove();
    }
    var htmlString = '<!-- Modal -->'
        + '<div class="modal fade" id="quickViewModal" role="dialog">'
        + '<span class="enter-message sr-only" ></span>'
        + '<div class="modal-dialog quick-view-dialog">'
        + '<!-- Modal content-->'
        + '<div class="modal-content">'
        + '<div class="modal-header">'
        + '    <a class="full-pdp-link" href=""></a>'
        + '    <button type="button" class="btn-close btn-closed-modal" data-bs-dismiss="modal" data-dismiss="modal">'
        + '    </button>'
        + '</div>'
        + '<div class="modal-body pb-0"></div>'
        + '<div class="modal-footer"></div>'
        + '</div>'
        + '</div>'
        + '</div>';
    $("#maincontent").append(htmlString);
}

/**
 * @typedef {Object} QuickViewHtml
 * @property {string} body - Main Quick View body
 * @property {string} footer - Quick View footer content
 */

/**
 * Parse HTML code in Ajax response
 *
 * @param {string} html - Rendered HTML from quickview template
 * @return {QuickViewHtml} - QuickView content components
 */
function parseHtml(html) {
    var $html = $('<div>').append($.parseHTML(html));

    var body = $html.find('.product-quickview');
    var footer = $html.find('.modal-footer').children();

    return { body: body, footer: footer };
}

/**
 * replaces the content in the modal window on for the selected product variation.
 * @param {string} selectedValueUrl - url to be used to retrieve a new product model
 */
function fillModalElement(selectedValueUrl, masterID) {
    $('.modal-body').spinner().start();
    var masterPID = masterID;
    $.ajax({
        url: selectedValueUrl,
        method: 'GET',
        dataType: 'json',
        success: function (data) {
            var parsedHtml = parseHtml(data.renderedTemplate);

            $('.modal-body').empty();
            $('.modal-body').html(parsedHtml.body);
            $('.modal-footer').html(parsedHtml.footer);
            $('.full-pdp-link').text(data.quickViewFullDetailMsg);
            $('#quickViewModal .full-pdp-link').attr('href', data.productUrl);
            $('#quickViewModal .size-chart').attr('href', data.productUrl);
            $('#quickViewModal .modal-header .close .sr-only').text(data.closeButtonText);
            $('#quickViewModal .enter-message').text(data.enterDialogMessage);
            $('#quickViewModal').modal('show');
            $('body').trigger('quickview:ready');
            if (typeof PWR_RENDER !== 'undefined' && PWR_RENDER) {
                setTimeout(PWR_RENDER(), 2000);
            }
            $.spinner().stop();
            var pid = data.product.id;
            var url = data.prodUrl;
            var product_Data = {
                pid: pid,
                productName: data.product.productName
            };
            $(document).trigger("utag:quickAddStart", product_Data);
            var wishListItems = $(".wishlist-items").data("wishlistItems") ? $(".wishlist-items").data("wishlistItems") : "";
            if (wishListItems) {
                var elementIndex = wishListItems.findIndex(function (element) {
                    return element === pid;
                });
            }
            if (wishListItems && elementIndex >= 0) {
                $(".wishlist-button.product-id-"+pid).find(".wishlist-add-icon").attr("hidden", true);
                $(".wishlist-button.product-id-"+pid).find(".wishlist-remove-icon").removeAttr("hidden");
                $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").addClass("remove-from-wishlist");
                $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").removeClass("add-to-wish-list");
                var removeURL = url.replace("AddProduct", "RemoveProduct") + "?pid=" +pid;
                $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").attr("data-url", removeURL);
            }
        },
        error: function () {
            $.spinner().stop();
        }
    });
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

function quickViewMainSlider() {
    var $mainSlider = $(".js-quickview-popup .pdp-main-carousel");
    if (($mainSlider).find(".carousel-item").length > 2) {
        $mainSlider.not('.slick-initialized').slick({
            dots: false,
            infinite: false,
            speed: 300,
            slidesToShow: 1,
            slidesToScroll: 1,
            asNavFor: ".js-quickview-popup .carousel-indicators",
            responsive: [
                {
                    breakpoint: 768,
                    settings: {
                        slidesToShow: 1,
                        slidesToScroll: 1,
                        infinite: false,
                    }
                }
            ]
        });
    }
}

function thumbnailsSlider() {
    var $thumbnailsSlider = $(".js-quickview-popup .thumbnails .carousel-indicators");
    $thumbnailsSlider.not('.slick-initialized').slick({
        dots: false,
        infinite: false,
        speed: 300,
        slidesToShow: 5,
        slidesToScroll: 1,
        asNavFor: ".js-quickview-popup .pdp-main-carousel",
        focusOnSelect: true,
        verticalSwiping: true,
        responsive: [
            {
                breakpoint: 1024,
                settings: {
                    slidesToShow: 3,
                    slidesToScroll: 1,
                    infinite: false,
                }
            },
            {
                breakpoint: 768,
                settings: {
                    slidesToShow: 3,
                    slidesToScroll: 1,
                    infinite: false,
                    vertical: true,
                    arrows: false
                }
            }
        ]
    });
}
function updateQuickViewWishlistIcon(response) {
    if (response.data.product.productType !== "variationGroup") {
        var pid = response.data.product.id;
        $(".add-to-wishlist-icon-quick-view").find(".product").attr("data-pid", pid);
        var str = "wishlist-button product-id-"+pid;
        $(".add-to-wishlist-icon-quick-view").find("div.wishlist-button").attr("class", str);
    }
}
function updateWishlistIconModal(url, pid) {
    $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").removeClass("remove-from-wishlist");
    $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").addClass("add-to-wish-list");
    var addURL = url.replace("RemoveProduct", "AddProduct");
    $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").attr("data-href", addURL);
    $(".wishlist-button.product-id-"+pid).find(".wishlist-remove-icon").attr("hidden", true);
    $(".wishlist-button.product-id-"+pid).find(".wishlist-add-icon").removeAttr("hidden");
}
function wishlistItemsInQuickView(url, pid) {
    var wishListItems = $(".wishlist-items").data("wishlistItems") ? $(".wishlist-items").data("wishlistItems") : "";
    if (wishListItems) {
        var elementIndex = wishListItems.findIndex(function (element) {
            return element === pid;
        });
    }
    if (wishListItems && elementIndex >= 0) {
        $(".wishlist-button.product-id-"+pid).find(".wishlist-add-icon").attr("hidden", true);
        $(".wishlist-button.product-id-"+pid).find(".wishlist-remove-icon").removeAttr("hidden");
        $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").addClass("remove-from-wishlist");
        $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").removeClass("add-to-wish-list");
        var removeURL = url.replace("AddProduct", "RemoveProduct") + "?pid=" +pid;
        $(".wishlist-button.product-id-"+pid).find(".pdp-wishlist-add-remove").attr("data-url", removeURL);
    }
}

module.exports = {
    showQuickview: function () {
        const elementPrice = $(".prices-add-to-cart-actions");
        $("body").on('click', '.quickview', function (e) {
            e.stopImmediatePropagation();
            e.preventDefault();
            var selectedValueUrl = $(this).closest('div.quickview').attr('data-src');
            $(e.target).trigger('quickview:show');
            getModalHtmlElement();
            var masterID = $(this).closest('div.product').data('pid');
            fillModalElement(selectedValueUrl, masterID);
            if ($("body").find(".PDP-page").length) {
                if (elementPrice.length) {
                    elementPrice.remove(); // Remove the element from the DOM
                }
            }
        });
        $('body').on("click", "button.add-to-cart", function () {
            // Check if the element is removed, and re-add it
            if (!$(".prices-add-to-cart-actions").length) {
                $('.d-flex.pdp-wishlist-section').append(elementPrice);
            }
        });
        $('body').on("click", '#quickViewModal .btn-closed-modal', function () {
            // When the modal with id 'quickViewModal' is closed (Bootstrap's hidden.bs.modal event)
            if (!$(".prices-add-to-cart-actions").length && $("body").find(".PDP-page").length) {
                $('.d-flex.pdp-wishlist-section').append(elementPrice);
            }
        });
        $('body').on("click", '#quickViewModal', function () {
            if (!$(".prices-add-to-cart-actions").length && $("body").find(".PDP-page").length) {
                $('.d-flex.pdp-wishlist-section').append(elementPrice);
            }
        });
        
        $('body').on('click', '.add-to-cart', function () {
             // $('body').addClass('removeFstModal');
            // $('#quickViewModal').removeClass('modal fade');
        });
        $('body').on('click', '.btn-closed-modal', function () {
            $('body').removeClass('removeFstModal');
            $('#quickViewModal').addClass('modal fade');
        });
        $('body').on('click', '.continue-shopping', function () {
            $('body').removeClass('removeFstModal');
            $('#quickViewModal').addClass('modal fade');
        });
    },
    focusQuickview: function () {
        $('body').on('shown.bs.modal', '#quickViewModal', function () {
            $('#quickViewModal .close').focus();
            quickViewMainSlider();
            thumbnailsSlider();
            var oneSize = $('.quick-view-dialog div.swatch[data-attr="size"]');
            if (oneSize.find(".attribute button.js-attribute-selector").length == 2) {
                oneSize.find(".js-attribute-selector").trigger("click");
            }
            if (oneSize.find(".attribute button.selectable").length == 1) {
                oneSize.find(".attribute button.selectable").trigger("click");
            }
            $('.attributeslengthJS button').each(function() {
                var buttonContent = $(this).html().trim().replace(/\s+/g, '');  // Get and clean up button content
                if (buttonContent.length > 4) {  // If content length is more than 5
                  $(this).addClass('longTextJS');  // Add class
                }
            });
        });

    },
    trapQuickviewFocus: function () {
        $('body').on('keydown', '#quickViewModal', function (e) {
            var focusParams = {
                event: e,
                containerSelector: '#quickViewModal',
                firstElementSelector: '.full-pdp-link',
                lastElementSelector: '.add-to-cart',
                nextToLastElementSelector: '.modal-footer .quantity-select'
            };
            focusHelper.setTabNextFocus(focusParams);
        });
    },

    availability: base.availability,
    // addToCart: base.addToCart,
    showSpinner: function () {
        $('body').on('product:beforeAddToCart', function (e, data) {
            $(data).closest('.modal-content').spinner().start();
        });
    },
    hideDialog: function () {
        $('body').on('product:afterAddToCart', function () {
            $('#quickViewModal').modal('hide');
        });
    },
    updateAttribute: function () {
        $('body').on('product:afterAttributeSelect', function (e, response) {
            if ($('.modal.show .product-quickview.bundle-items').length) {
                $('.modal.show').find(response.container).data('pid', response.data.product.id);
                $('.modal.show').find(response.container)
                    .find('.product-id').text(response.data.product.id);
            } else if ($('.set-items').length) {
                response.container.find('.product-id').text(response.data.product.id);
            } else {
                $('.modal.show .product-quickview').data('pid', response.data.product.id);
                $('.modal.show .full-pdp-link')
                    .attr('href', response.data.product.selectedProductUrl);
            }
            quickViewMainSlider();
            thumbnailsSlider();
            // update wishlist icon on attribute update
            updateQuickViewWishlistIcon(response);
            var registeredClass = $(".product.pdp-wishlist-add-remove.quick-view-wishlist.remove-from-wishlist");
            var removeUrl = response.data.wishListProdUrl;
            var pid = response.data.product.id;
            if (registeredClass.length > 0) {
                updateWishlistIconModal(removeUrl, pid);
            }
            var itemsInQuickViewWishlist = $(".wishlist-items").data("wishlistItems");
            if (itemsInQuickViewWishlist && itemsInQuickViewWishlist.length > 0) {
                wishlistItemsInQuickView(removeUrl, pid);
            }
        });
    },
    updateAddToCart: function () {
        $('body').on('product:updateAddToCart', function (e, response) {
            // update local add to cart (for sets)
            //$('button.add-to-cart', response.$productContainer).attr('disabled',
               // (!response.product.readyToOrder || !response.product.available));

            // update global add to cart (single products, bundles)
            var dialog = $(response.$productContainer)
                .closest('.quick-view-dialog');

            //$('.add-to-cart', dialog).attr('disabled',
               // !$('.global-availability', dialog).data('ready-to-order')
                // || !$('.global-availability', dialog).data('available')
           // );
        });
    },
    updateAvailability: function () {
        $('body').on('product:updateAvailability', function (e, response) {
            // bundle individual products
            $('.product-availability', response.$productContainer)
                .data('ready-to-order', response.product.readyToOrder)
                .data('available', response.product.available)
                .find('.availability-msg')
                .empty()
                .html(response.message);


            var dialog = $(response.$productContainer)
                .closest('.quick-view-dialog');

            if ($('.product-availability', dialog).length) {
                // bundle all products
                var allAvailable = $('.product-availability', dialog).toArray()
                    .every(function (item) { return $(item).data('available'); });

                var allReady = $('.product-availability', dialog).toArray()
                    .every(function (item) { return $(item).data('ready-to-order'); });

                $('.global-availability', dialog)
                    .data('ready-to-order', allReady)
                    .data('available', allAvailable);

                $('.global-availability .availability-msg', dialog).empty()
                    .html(allReady ? response.message : response.resources.info_selectforstock);
            } else {
                // single product
                $('.global-availability', dialog)
                    .data('ready-to-order', response.product.readyToOrder)
                    .data('available', response.product.available)
                    .find('.availability-msg')
                    .empty()
                    .html(response.message);
            }
        });
    },
    focusChooseBonusProductModal: base.focusChooseBonusProductModal()
};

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
