"use strict";
var base = require("./base");
var focusHelper = require("../components/focus");
var breakpointUtil = require("../util/breakpoints");


/**
 * Generates the modal window on the first call.
 *
 */
function getModalHtmlElement() {
    if ($("#shopLookModal").length !== 0) {
        $("#shopLookModal").remove();
    }
    var htmlString = ` <div class="modal fade" id="shopLookModal" role="dialog">
    <span class="enter-message sr-only" ></span>
    <div class="modal-dialog shop-Look-Modal-dialog">
    <div class="modal-content">
    <div class="modal-header">
        <button type="button" class="btn-close btn-closed-modal" data-bs-dismiss="modal" data-dismiss="modal">
        </button>
    </div>
    <div class="modal-body">
          <div class="product-quickview js-shoplook-popup  col product-wrapper product-detail" id="quickViewModal">
                 <div class="row details-row">
                     <!-- Product Images Carousel -->
                     <div class="col-md-7">
                         <div class="row prod-imgs-section g-0">
                               <div class="col-12 col-md-9 order-md-2 gap-carousel"></div>
                               <div class="col-12 col-md-3 order-md-1 thumbnail-slider-wrap"></div>
                        </div>
                 </div>
                 <div class="col-md-5 product-details-block"></div>
          </div>
          <div class="mlink-code d-none"> </div>
    </div>
    </div>
   </div> 
    </div>`
    $("#maincontent").append(htmlString);
}


/**
 * @typedef {Object} shop look details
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
    var body = $html.find('.product-detail');
    var productDetails =  $html.find('.full-product-details');
    var thunmbnailImages =  $html.find('.shoplook-thumbnail-slider');
    var mainImage =  $html.find('.pdp-main-carousel');
    return { body: body, productDetails: productDetails,thunmbnailImages:thunmbnailImages,mainImage:mainImage };
}

function checkUnselectableButtons() {
    $("#shopLookModal .size-block .attributeslengthJS").each(function () {
        var allButtons = $(this).find("button"); // Get all buttons inside the div
        var allUnselectable = allButtons.length > 0 && allButtons.filter(":disabled").length === allButtons.length;

        if (allUnselectable) {
            $(".showerrorbtn").removeClass("d-none");
            $(".quantity-cart-wrap").addClass("d-none");
            $(".view-prod-details").addClass("d-none");
            $(".js-carousel-init .item").addClass("OOS");
        } else {
            $(".showerrorbtn").addClass("d-none");
            $(".nonooserrormsg").addClass("d-none");
            $(".quantity-cart-wrap").removeClass("d-none");
            $(".view-prod-details").removeClass("d-none");
            $(".js-carousel-init .item").removeClass("OOS");
        }
    });
}

/**
 * replaces the content in the modal window on for the selected product variation.
 * @param {string} selectedValueUrl - url to be used to retrieve a new product model
 */
var isThumbnailUpdated = false;
function fillModalElement(selectedValueUrl, dataIDs) {
    $('.modal-body').spinner().start();
    
    $.ajax({
        url: selectedValueUrl.split('?')[0],
        method: 'GET',
        dataType: 'json',
        data: dataIDs,
        success: function (data) {
            var parsedHtml = parseHtml(data.renderedTemplate);
            $('#shopLookModal .product-details-block').html(parsedHtml.productDetails);
            if (!isThumbnailUpdated) {
                $('#shopLookModal .thumbnail-slider-wrap').html(parsedHtml.thunmbnailImages);
                isThumbnailUpdated = true; // Set the flag to true after the first update
            }
            $('#shopLookModal .gap-carousel').html(parsedHtml.mainImage);
            $('#shopLookModal').modal('show');
            if($("#shopLookModal .thumbnail-slider-wrap .carousel-item").length < 1) {
                $(".gap-carousel").addClass("col-md-12 one-style").removeClass("col-md-9");
            }
            var mlinkCode = $("#shopLookModal .mlink-code").text();
            var $viewDetailsLink = $("#shopLookModal .view-fullDetails-link");
            if ($viewDetailsLink.length > 0) {
                var originalUrl = $viewDetailsLink.attr("href");
            }
            var mlinkParam = 'mlink=' + mlinkCode; // The mlink parameter you want to add
            checkUnselectableButtons();
            // Check if the URL already has query parameters
            if ((originalUrl)) {
                if (originalUrl.indexOf("?") === -1) {
                // No query parameters, so add the mlink parameter
                    originalUrl += "?" + mlinkParam;
                } else {
                    // Query parameters exist, so append the mlink parameter
                    originalUrl += "&" + mlinkParam;
                }
                $viewDetailsLink.attr("href", originalUrl);
            }
            $.spinner().stop();
        },
        error: function () {
            $.spinner().stop();
        }
    });
}
 

function thumbnailsSlider() {
    var $thumbnailsSlider = $(".shoplook-thumbnail-slider .carousel-indicators");
    $thumbnailsSlider.not('.slick-initialized').slick({
        dots: false,
        infinite: false,
        speed: 300,
        slidesToShow: 3,
        slidesToScroll: 1, 
        focusOnSelect: true,
        verticalSwiping: true,
        vertical: true,
        arrows: true,
        responsive: [
            {
                breakpoint: 1024,
                settings: {
                    slidesToShow: 3,
                    slidesToScroll: 1,
                    infinite: false,
                    vertical: true,
                    arrows: true,
                }
            },
            {
                breakpoint: 768,
                settings: {
                    slidesToShow: 3,
                    slidesToScroll: 3,
                    infinite: true,
                    vertical: false,
                    arrows: true
                }
            }
        ]
    });
}


module.exports = {
    showQuickview: function () {

        $("body").on('click', '.showerrorbtn', function () {
            $(".nonooserrormsg").removeClass("d-none");
        });

        $("body").on('click', '.shop-look-btn', function (e) {
            e.stopImmediatePropagation();
            e.preventDefault();

            let selectedValueUrl = $(this).data('src');
        
            // Parse the URL parameters to send them via AJAX
            let params = new URLSearchParams(selectedValueUrl.split('?')[1]);
            let dataIDs = {};
            
            // Convert URLSearchParams to a regular object
            for (let [key, value] of params.entries()) {
                dataIDs[key] = value;
            }
            // var selectedValueUrl = $(this).closest('div.shop-look-btn').attr('data-src');
            // $(e.target).trigger('quickview:show');
            getModalHtmlElement(); 
            fillModalElement(selectedValueUrl, dataIDs);
            isThumbnailUpdated =false;
            $(".swatches-group-items .swatches__color .selected").trigger("click");
            var mlinkCode = $(this).data('mlink');
            $("#shopLookModal .mlink-code").text(mlinkCode);
            checkUnselectableButtons();
        });
        $('body').on('click', '.add-to-cart', function () {
             // $('body').addClass('removeFstModal');
            // $('#quickViewModal').removeClass('modal fade');
        });
        $('body').on('click', '.btn-closed-modal', function () {
            $('body').removeClass('removeFstModal');
            $('#shopLookModal').addClass('modal fade');
            $(".showerrorbtn").addClass("d-none");
            $(".nonooserrormsg").addClass("d-none");
            $(".quantity-cart-wrap").removeClass("d-none");
            $(".view-prod-details").removeClass("d-none");
            $(".js-carousel-init .item").removeClass("OOS");
        });
        $('body').on('click', '.continue-shopping', function () {
            $('body').removeClass('removeFstModal');
            $('#shopLookModal').addClass('modal fade');
        });
    },
    focusQuickview: function () {
        $('body').on('shown.bs.modal', '#shopLookModal', function () {
            $('#shopLookModal .close').focus();
            thumbnailsSlider();
            var oneSize = $('.quick-view-dialog div.swatch[data-attr="size"]');
            if (oneSize.find(".attribute button.js-attribute-selector").length == 2) {
                oneSize.find(".js-attribute-selector").trigger("click");
            }
            if (oneSize.find(".attribute button.selectable").length == 1) {
                oneSize.find(".attribute button.selectable").trigger("click");
            }

            var slider = $(".shoplook-thumbnail-slider");
            var arrowsVisible = slider.find(".slick-prev").is(":visible") || slider.find(".slick-next").is(":visible");
            if (arrowsVisible) {
                slider.addClass("arrows-visible");
            } else {
                slider.removeClass("arrows-visible");
            }
        });
    },
     
    hideDialog: function () {
        $('#shopLookModal').on('hidden.bs.modal', function () {
            isThumbnailUpdated = false;
        });
    },
};

checkUnselectableButtons();
// Attach a click event handler to all images in the left section
$(document).on('click', '.shoplook-thumbnail-slider .img-wrap img, .child-sold-out', function() {

    let selectedValueUrl = $(this).parent().data('src');
        
    // Parse the URL parameters to send them via AJAX
    let params = new URLSearchParams(selectedValueUrl.split('?')[1]);
    let dataIDs = {};
    
    // Convert URLSearchParams to a regular object
    for (let [key, value] of params.entries()) {
        dataIDs[key] = value;
    }
    $(".shoplook-thumbnail-slider .prod-image").removeClass("active-prod");
    $(this).parent().parent().addClass("active-prod");
    fillModalElement(selectedValueUrl, dataIDs);
});
