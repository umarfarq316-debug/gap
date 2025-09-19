'use strict';
var breakpointUtil = require("./util/breakpoints");

/**
 * Validates and Return the cquotient namespace provided by the commerce cloud platform
 * @returns {Object} - einsteinUtils or null
 */
function getEinsteinUtils() {
    var einsteinUtils = window.CQuotient;
    if (einsteinUtils && (typeof einsteinUtils.getCQUserId === 'function') && (typeof einsteinUtils.getCQCookieId === 'function')) {
        return einsteinUtils;
    }
    return null;
}

/**
 * Renders the einstein response into a given dom element
 * @param {jQuery} $parentElement parent element where recommendations will show.
 */
function showControls($parentElement) {
    var $liTemplate = $parentElement.find('.hidden-indicators-template li');
    var $carouselItems = $parentElement.find('.carousel-item');

    $carouselItems.each(function (index) {
        var $newIndiator = $liTemplate.clone();
        if (index === 0) {
            $parentElement.find('.pd-carousel-indicators').append($newIndiator);
        } else {
            $newIndiator.removeClass('active');
            $parentElement.find('.pd-carousel-indicators').append($newIndiator);
        }
        $parentElement.find('.pd-carousel-indicators li').last().attr('data-position', index);
        $parentElement.removeClass('hide-indicators');
    });
}

/**
 * fills in the carousel with product tile html objects
 * @param {string} einsteinResponse string html for product tiles
 * @param {jQuery} $parentElement parent element where recommendations will show.
 */
function fillDomElement(einsteinResponse, $parentElement) {
    var recommender = $parentElement.data('recommender');
    var recommendedProducts = einsteinResponse[recommender].recs;
    if (recommendedProducts && recommendedProducts.length > 0) {
        var template = $parentElement.data('template');
        var swatches = $parentElement.data('swatches');
        var productname = $parentElement.data('productname');
        var price = $parentElement.data('price');
        var marketingflag = $parentElement.data('marketingflag');
        var displayRatings = $parentElement.data('displayratings');
        var mlink = $parentElement.data('mlink');
        var components = [];
        components = recommendedProducts.map(function (recommendedProduct) {
            var tiledefinition = {};
            tiledefinition.classxs = $parentElement.data('bsxs');
            tiledefinition.classsm = $parentElement.data('bssm');
            tiledefinition.classmd = $parentElement.data('bsmd');
            tiledefinition.template = template;
            tiledefinition.productname = productname;
            tiledefinition.price = price;
            tiledefinition.marketingflag = marketingflag;
            tiledefinition.swatches = swatches;
            tiledefinition.displayratings = displayRatings;
            tiledefinition.mlink = mlink;
            tiledefinition.model = {
                type: 'product',
                id: recommendedProduct.id
            };
            return tiledefinition;
        });

        var url = new URL($parentElement.data('product-load-url'));
        url.searchParams.append('components', JSON.stringify(components));
        url.searchParams.append('limit', $parentElement.data('limit'));
        url.searchParams.append('recommender', recommender);
        $.ajax({
            url: url.href,
            type: 'get',
            dataType: 'html',
            success: function (html) {
                // Inject the HTML content into the carousel
                $parentElement.find('.carousel-inner').html(html);
                setTimeout(function() {
                    var $carouselInner = $parentElement.find(".carousel-inner.sliderpd");
                    var slideContainer = $carouselInner.find(".einstein-carousel");
        
                    $carouselInner.each(function () {
                        var showArrowssm = $(this).parent().data('displaycontrolssm');
                        var showIndicatorssm = $(this).parent().data('displayindicatorssm');
                        var showIndicatorsmd = $(this).parent().data('displayindicatorsmd');
                        var noOfTilessm = $(this).parent().data('sm');
                        var noOfTilesxs = $(this).parent().data('xs');
                        var noOfTilesmd = $(this).parent().data('md'); 
                        $(this).find("script").remove();
            
                        // Destroy existing slick instance if already initialized
                        if ($(this).hasClass('slick-initialized')) {
                            $(this).slick('unslick');
                        }
            
                        // Initialize slick slider
                        $(this).slick({
                            infinite: true,
                            mobileFirst: true,
                            dots: false,
                            arrows: false,
                            speed: 800,
                            centerMode: false, // Turn off centerMode to avoid layout breaks
                            initialSlide: 0,   // Always start from the first tile
                            slidesToShow: noOfTilesxs ? noOfTilesxs : 2.5,
                            slidesToScroll: 1,
                            swipeToSlide: true,
                            variableWidth: false, // optional, set true if you want different widths
                            responsive: [
                                {
                                    breakpoint: breakpointUtil.breakpoints.lg,
                                    settings: {
                                        infinite: true,
                                        slidesToShow: noOfTilesmd ? noOfTilesmd : 5.1,
                                        slidesToScroll: Math.floor(noOfTilesmd || 5.1),
                                        dots: showIndicatorsmd == "indicators-md" ? true : false,
                                        arrows: true,
                                        swipeToSlide: true,
                                        initialSlide: 0,
                                        centerMode: false
                                    }
                                },
                                {
                                    breakpoint: breakpointUtil.breakpoints.sm,
                                    settings: {
                                        infinite: true,
                                        slidesToShow: noOfTilessm ? noOfTilessm : 3.1,
                                        slidesToScroll: 1,
                                        dots: showIndicatorssm == "indicators-sm" ? true : false,
                                        arrows: showArrowssm == "controls-sm" ? true : false,
                                        swipeToSlide: true,
                                        centerMode: false
                                    }
                                }
                            ]
                        });

                        // Add class to slick-track ONLY when xs = 2.5 (bind BEFORE init)
                        $(".einstein-carousel").each(function () {
                            var $carouselWrapper = $(this);
                            // read xs value from data attribute
                            var xsVal = parseFloat($carouselWrapper.data("xs") || 2.5);
                            // count slick slides inside THIS carousel
                            var totalSlides = $carouselWrapper.find(".slick-slide").length;
                            if (xsVal === 2.5 && totalSlides > 2) {
                                $carouselWrapper.addClass("twoslides");
                            } else {
                                $carouselWrapper.removeClass("twoslides");
                            }
                        });                        
                    });

                    slideContainer.removeClass("d-none");
        
                    $("[class^=carousel-control-]").remove();
                }, 2000);
            },
            error: function () {
                $parentElement.spinner().stop();
            }
        });
        
    } else {
        $('.pd-einsteincarousel').addClass('d-none');
    }
}

 /**
 * Processes a recommendation tile, with an already initialized category specific anchors array
 * @param {jQuery} $parentElement parent element where recommendations will show.
 * @param {Object} einsteinUtils cquotient object
 * @param {Array} anchorsArray array of objects representing anchors
 */
function processRecommendationsTile($parentElement, einsteinUtils, anchorsArray) {
    var recommender = $parentElement.data('recommender');

    var params = {
        userId: einsteinUtils.getCQUserId(),
        cookieId: einsteinUtils.getCQCookieId(),
        ccver: '1.01'
    };

    if (anchorsArray) {
        params.anchors = anchorsArray;
    }

    /**
    * Processes a recommendation responses
    * @param {Object} einsteinResponse cquotient object
    */
    function recommendationsReceived(einsteinResponse) {
        fillDomElement(einsteinResponse, $parentElement);
        $(".experience-einstein-carousel .carousel-inner.sliderpd").slick("refresh");
        $parentElement.spinner().stop();
    }

    if (einsteinUtils.getRecs) {
        einsteinUtils.getRecs(einsteinUtils.clientId, recommender, params, recommendationsReceived);
    } else {
        einsteinUtils.widgets = einsteinUtils.widgets || []; // eslint-disable-line no-param-reassign
        einsteinUtils.widgets.push({
            recommenderName: recommender,
            parameters: params,
            callback: recommendationsReceived
        });
    }
}

/**
 * Processes a recommendation tile, with an already initialized product specific anchors array
 * @param {jQuery} $parentElement parent element where recommendations will show.
 * @returns {Array} - containing an anchor object
 */
function createProductAnchor($parentElement) {
    return [{
        id: $parentElement.data('primaryProductId'),
        sku: $parentElement.data('secondaryProductId'),
        type: $parentElement.data('alternativeGroupType'),
        alt_id: $parentElement.data('alternativeGroupId')
    }];
}

/**
 * Rerieves data attributes from parent element and converts to gretel compatible recommenders array
 * @param {jQuery} $parentElement parent element where recommendations will show.
 * @returns {Array} - containing an anchor object
 */
function createCategoryAnchor($parentElement) {
    return [{ id: $parentElement.data('categoryId') }];
}

/**
 * Gets all placeholder elements, which hold einstein recommendations queries the details from the
 * einstein engine and feeds them back to the dom element
 */
function loadRecommendations() {
    var einsteinUtils = getEinsteinUtils();
    if (einsteinUtils) {
        var $recommendationTiles = $('.einstein-carousel');
        $recommendationTiles.each(function () {
            var $parentElement = $(this);
            $parentElement.spinner().start();
            if ($(this).closest('.experience-einstein-einsteinCarouselProduct').length) {
                return processRecommendationsTile($parentElement, einsteinUtils, createProductAnchor($parentElement));
            } else if ($(this).closest('.experience-einstein-einsteinCarouselCategory').length) {
                return processRecommendationsTile($parentElement, einsteinUtils, createCategoryAnchor($parentElement));
            }
            return processRecommendationsTile($parentElement, einsteinUtils);
        });
    }
}

$(document).ready(function () {
    loadRecommendations();
});

// update tile pricing and marketing flag according to changes in color variation 
function updateTileData(response, self) {
    if (response.product && response.product.price) {
        var salesPrice = response.product.price.sales;
        var listPrice = response.product.price.list;
        var $productTile = $(self).closest(".product-tile");
        var $priceBlock = $productTile.find(".price-block");
        var $priceValue = $priceBlock.find("span.price-value");
        var $listValue = $priceBlock.find("span.value");
        var $nowLabel = $priceBlock.find(".now-label");
        var $saleText = $priceBlock.find(".sale-text");

        if (response.product.price.promotionPriceAvailable) {
            if ($nowLabel.length) {
                $nowLabel.text("今なら");
            } else {
                $priceBlock.append("<span class=\"text-color-red now-label\" style=\"float: left; margin-right: 5px;\">今なら</span>");
            }
        } else {
            $nowLabel.text("");
        }

        if (!listPrice) {
            $listValue.addClass("d-none");
            if (salesPrice) {
                $priceValue.text(salesPrice.formatted).attr("content", salesPrice.formatted).removeClass("text-color-red").parent().removeClass("text-color-red");
            }
            $saleText.text("");
        } else {
            if (salesPrice) {
                $priceValue.text(salesPrice.formatted).attr("content", salesPrice.formatted).addClass("text-color-red");
            }
            if (response.EnableWasPriceMarkdown) {
                if ($listValue.length) {
                    $listValue.removeClass("d-none").text(listPrice.formatted).attr("content", listPrice.formatted);
                } else {
                    var $listPriceDiv = $("<span class=\"list-price strike-through\"></span>").append($("<span class=\"value\"></span>").text(listPrice.formatted).attr("content", listPrice.formatted));
                    $priceBlock.append($listPriceDiv);
                }
            }    
            if (response.product.price.markdownPriceAvailable) {
                if ($saleText.length) {
                    $saleText.text("セール");
                } else {
                    $priceBlock.append("<span class=\"sale-text\">セール</span>");
                }
            } else {
                $saleText.text("");
            }
        
        }
    }
    var marketingFlags = "";
    if (Array.isArray(response.product.marketingFlags)) {
        $.each(response.product.marketingFlags.slice(0, 3), function (index, flag) {
            var flagHTML = "<span class='marketing-flag";
            if (!response.isGAPBrand) {
                flagHTML += " flag-no-borders";
            }
            flagHTML += "' style='color: " + flag.color + ";";
            if (response.isGAPBrand && flag.borderColor != "transparent" && flag.borderColor != "none") {
                flagHTML += " border: 1px solid " + flag.borderColor + ";";
            }
            flagHTML += "'>" + flag.value + "</span><br>";
            marketingFlags=marketingFlags+flagHTML;
        });
    }
    $(self).closest(".product-tile").find(".marketing-flags").html(marketingFlags);
}

$("body").on("click touchstart", ".plp-swatches-slider a", function (e) {
    e.stopPropagation();
    e.stopImmediatePropagation();
    e.preventDefault();
    var newImage = $(this).data("prodimgsrc");
    var newpdpurl = $(this).attr("href");
    var pdplink = $(this).attr("href");
    var quickViewUrl = $(this).data("quickviewurl");
    var tileShowUrl = $(this).data("tileshowurl");
    $(this).parents(".swatches").find("a").removeClass("selected-color");
    $(this).closest(".product-tile").find(".image-container a .tile-image").attr("src", newImage);
    // $(this).closest(".product-tile").find(".image-container img").attr("data-srcset", newImage);
    $(this).closest(".product-tile").find(".image-container a").attr("href", newpdpurl);
    $(this).closest(".product-tile").find(".pdp-link a").attr("href", pdplink);
    $(this).closest(".product-tile").find(".image-container .quickview").attr("data-src", quickViewUrl);
    $(this).addClass("selected-color");
    if ($(this).data("enabledynamicmarketingflag")) {
        var self = this;
        $.ajax({
            url: tileShowUrl,
            dataType: "json",
            method: "GET",
            success: function (response) {
                updateTileData(response, self);
            },
            error: function () {
            }
        });
    }
});
