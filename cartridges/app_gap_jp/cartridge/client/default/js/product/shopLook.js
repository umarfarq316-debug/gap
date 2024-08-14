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
    var htmlString = '<!-- Modal -->'
        + '<div class="modal fade" id="shopLookModal" role="dialog">'
        + '<span class="enter-message sr-only" ></span>'
        + '<div class="modal-dialog shop-Look-Modal-dialog">'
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

    var footer = $html.find('.modal-footer').children();

    return { body: body, footer: footer };
}

/**
 * replaces the content in the modal window on for the selected product variation.
 * @param {string} selectedValueUrl - url to be used to retrieve a new product model
 */

function fillModalElement(selectedValueUrl, dataIDs) {
    $('.modal-body').spinner().start();
    
    $.ajax({
        url: selectedValueUrl.split('?')[0],
        method: 'GET',
        dataType: 'json',
        data: dataIDs,
        success: function (data) {
            var parsedHtml = parseHtml(data.renderedTemplate);

            $('.modal-body').empty();
            $('.modal-body').html(parsedHtml.body); 
            $('.modal-footer').html(parsedHtml.footer);
            $('#shopLookModal').modal('show');
            
            
            $.spinner().stop();
            
        },
        error: function () {
            $.spinner().stop();
        }
    });
}


function shopLookMainSlider() {
    var $mainSlider = $(".shoplook-mainslider");
    if (($mainSlider).find(".carousel-item").length > 2) {
        $mainSlider.not('.slick-initialized').slick({
            dots: false,
            infinite: false,
            speed: 300,
            slidesToShow: 1,
            slidesToScroll: 1,
            asNavFor: ".carousel-indicators",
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
    var $thumbnailsSlider = $(".thumbnails .carousel-indicators");
    $thumbnailsSlider.not('.slick-initialized').slick({
        dots: false,
        infinite: false,
        speed: 300,
        slidesToShow: 5,
        slidesToScroll: 1,
        asNavFor: ".shoplook-mainslider",
        focusOnSelect: true,
        verticalSwiping: true,
        vertical: true,
        responsive: [
            {
                breakpoint: 1024,
                settings: {
                    slidesToShow: 3,
                    slidesToScroll: 1,
                    infinite: false,
                    vertical: true,
                }
            },
            {
                breakpoint: 768,
                settings: {
                    slidesToShow: 3,
                    slidesToScroll: 1,
                    infinite: false,
                    vertical: false,
                    arrows: false
                }
            }
        ]
    });
}


module.exports = {
    showQuickview: function () {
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
        });
        $('body').on('click', '.add-to-cart', function () {
             // $('body').addClass('removeFstModal');
            // $('#quickViewModal').removeClass('modal fade');
        });
        $('body').on('click', '.btn-closed-modal', function () {
            $('body').removeClass('removeFstModal');
            $('#shopLookModal').addClass('modal fade');
        });
        $('body').on('click', '.continue-shopping', function () {
            $('body').removeClass('removeFstModal');
            $('#shopLookModal').addClass('modal fade');
        });
    },
    focusQuickview: function () {
        $('body').on('shown.bs.modal', '#shopLookModal', function () {
            $('#quickViewModal .close').focus();
            shopLookMainSlider();
            thumbnailsSlider();
            var oneSize = $('.quick-view-dialog div.swatch[data-attr="size"]');
            if (oneSize.find(".attribute button.js-attribute-selector").length == 2) {
                oneSize.find(".js-attribute-selector").trigger("click");
            }
            if (oneSize.find(".attribute button.selectable").length == 1) {
                oneSize.find(".attribute button.selectable").trigger("click");
            }
        });

    },
     
    hideDialog: function () {
        $('body').on('product:afterAddToCart', function () {
            $('#shopLookModal').modal('hide');
        });
    },
     
};
