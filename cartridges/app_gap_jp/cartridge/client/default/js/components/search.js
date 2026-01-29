"use strict";

var debounce = require("lodash/debounce");
var SkeletonLoader = require("../util/skeletonLoader");
var breakpointUtil = require("../util/breakpoints");
var suggestionsLoader = new SkeletonLoader(SkeletonLoader.SEARCH_SUGGESTION);
var LazyLoad = require("vanilla-lazyload");
var lazyInstance = new LazyLoad({
    use_native: true
});
var endpoint = $(".suggestions-wrapper").data("url");
var minChars = 1;
var UP_KEY = 38;
var DOWN_KEY = 40;
var DIRECTION_DOWN = 1;
var DIRECTION_UP = -1;
var breakpointSize = breakpointUtil.breakpoints.lg;
var windowWidth = $(window).width();
// IsMobile is used to handle the apply filter button where only refinement bar DOM is updated and product grid is not updated
var IsMobile = windowWidth < breakpointSize;

/**
 * Retrieves Suggestions element relative to scope
 *
 * @param {Object} scope - Search input field DOM element
 * @return {JQuery} - .suggestions-wrapper element
 */
function getSuggestionsWrapper(scope) {
    return $(scope).siblings(".suggestions-wrapper");
}

/**
 * Determines whether DOM element is inside the .search-mobile class
 *
 * @param {Object} scope - DOM element, usually the input.search-field element
 * @return {boolean} - Whether DOM element is inside  div.search-mobile
 */
function isMobileSearch(scope) {
    return !!$(scope).closest(".search-mobile").length;
}

/**
 * Remove modal classes needed for mobile suggestions
 *
 */
function clearModals() {
    $("body").removeClass("modal-open");
    $("header").siblings().attr("aria-hidden", "false");
    $(".suggestions").removeClass("modal");
}

/**
 * Apply modal classes needed for mobile suggestions
 *
 * @param {Object} scope - Search input field DOM element
 */
function applyModals(scope) {
    if (isMobileSearch(scope)) {
        $("body").addClass("modal-open");
        $("header").siblings().attr("aria-hidden", "true");
        getSuggestionsWrapper(scope).find(".suggestions").addClass("modal");
    }
}

/**
 * Tear down Suggestions panel
 */
function tearDownSuggestions() {
    $("input.search-field").val("");
    clearModals();
    $(".search-mobile .suggestions").unbind("scroll");
    $(".suggestions-wrapper").empty();
}

/**
 * Toggle search field icon from search to close and vice-versa
 *
 * @param {string} action - Action to toggle to
 */
function toggleSuggestionsIcon(action) {
    var mobileSearchIcon = ".search-mobile button.";
    var iconSearch = "fa-search";
    var iconSearchClose = "fa-close";

    if (action === "close") {
        $(mobileSearchIcon + iconSearch).removeClass(iconSearch).addClass(iconSearchClose).attr("type", "button");
    } else {
        $(mobileSearchIcon + iconSearchClose).removeClass(iconSearchClose).addClass(iconSearch).attr("type", "submit");
    }
}

/**
 * Determines whether the "More Content Below" icon should be displayed
 *
 * @param {Object} scope - DOM element, usually the input.search-field element
 */
function handleMoreContentBelowIcon(scope) {
    if (($(scope).scrollTop() + $(scope).innerHeight()) >= $(scope)[0].scrollHeight) {
        $(".more-below").fadeOut();
    } else {
        $(".more-below").fadeIn();
    }
}

/**
 * Positions Suggestions panel on page
 *
 * @param {Object} scope - DOM element, usually the input.search-field element
 */
function positionSuggestions(scope) {
    var outerHeight;
    var $scope;
    var $suggestions;
    var top;

    if (isMobileSearch(scope)) {
        $scope = $(scope);
        top = $scope.offset().top;
        outerHeight = $scope.outerHeight();
        $suggestions = getSuggestionsWrapper(scope).find(".suggestions");
        $suggestions.css("top", top + outerHeight);

        handleMoreContentBelowIcon(scope);

        // Unfortunately, we have to bind this dynamically, as the live scroll event was not
        // properly detecting dynamic suggestions element's scroll event
        $suggestions.scroll(function () {
            handleMoreContentBelowIcon(this);
        });
    }
}

/**
 * Process Ajax response for SearchServices-GetSuggestions
 *
 * @param {Object|string} response - Empty object literal if null response or string with rendered
 *                                   suggestions template contents
 */
function processResponse(response) {
    var $suggestionsWrapper = getSuggestionsWrapper(this).empty();

    suggestionsLoader($suggestionsWrapper).stop();

    if (typeof (response) !== "object") {
        $suggestionsWrapper.append(response).removeClass("d-none");
        $(this).siblings(".reset-button").addClass("d-sm-block");
        positionSuggestions(this);

        if (isMobileSearch(this)) {
            toggleSuggestionsIcon("close");
            applyModals(this);
        }

        // Trigger screen reader by setting aria-describedby with the new suggestion message.
        var suggestionsList = $(".suggestions .item");
        if ($(suggestionsList).length) {
            $("input.search-field").attr("aria-describedby", "search-result-count");
        } else {
            $("input.search-field").removeAttr("aria-describedby");
        }
        lazyInstance.update();
    } else {
        $suggestionsWrapper.addClass("d-none");
    }
}

/**
 * Retrieve suggestions
 *
 * @param {Object} scope - Search field DOM element
 */
function getSuggestions(scope) {
    if ($(scope).val().length >= minChars) {
        $(".suggestions-wrapper-static").addClass("d-none");
        var $suggestionsWrapper = getSuggestionsWrapper(scope);
        var mobileSearch = isMobileSearch(scope);
        var searchURL = endpoint + encodeURIComponent($(scope).val()) + "&mobile=" + mobileSearch;
        suggestionsLoader($suggestionsWrapper).start();

        $.ajax({
            context: scope,
            url: searchURL,
            method: "GET",
            success: processResponse,
            error: function () {
                suggestionsLoader($suggestionsWrapper).stop();
            }
        });
    } else {
        toggleSuggestionsIcon("search");
        $(scope).siblings(".reset-button").removeClass("d-sm-block");
        clearModals();
        getSuggestionsWrapper(scope).empty();
        if ($(scope).val().length == 0) {
            $(".suggestions-wrapper-static").removeClass("d-none");
        }
    } 
    setTimeout(function () {
        swatchesSlider();
        checkArrowsVisibility();
    }, 1500);

}

function containsForbiddenCombination(str) {
    return str.includes('&#');
}

// Function to remove the combination '&#' from a string
function removeForbiddenCombination(str) {
    return str.replace('&#', '');
}

// Function to check if a string contains emojis
function containsEmojis(str) {
    return /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{20D0}-\u{20FF}\u{FE0F}-\u{FE0F}\u{1F9B0}-\u{1F9B3}\u{1F9B5}\u{1F9B6}\u{1F9B8}-\u{1F9BA}\u{1F9BC}-\u{1F9BF}\u{1F9C1}-\u{1F9C2}\u{1F9E0}-\u{1F9FF}]/gu.test(str);
}

// Function to remove emojis from a string
function removeEmojis(str) {
    return str.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{20D0}-\u{20FF}\u{FE0F}-\u{FE0F}\u{1F9B0}-\u{1F9B3}\u{1F9B5}\u{1F9B6}\u{1F9B8}-\u{1F9BA}\u{1F9BC}-\u{1F9BF}\u{1F9C1}-\u{1F9C2}\u{1F9E0}-\u{1F9FF}]/gu, '');
}

function removeForbiddenCombinationAndEmojis(str) {
    return removeEmojis(removeForbiddenCombination(str));
}

/**
 * Handle Search Suggestion Keyboard Arrow Keys
 *
 * @param {Integer} direction takes positive or negative number constant, DIRECTION_UP (-1) or DIRECTION_DOWN (+1)
 */
function handleArrow(direction) {
    // get all li elements in the suggestions list
    var suggestionsList = $(".suggestions .item");
    if (suggestionsList.filter(".selected").length === 0) {
        suggestionsList.first().addClass("selected");
        $("input.search-field").each(function () {
            $(this).attr("aria-activedescendant", suggestionsList.first()[0].id);
        });
    } else {
        suggestionsList.each(function (index) {
            var idx = index + direction;
            if ($(this).hasClass("selected")) {
                $(this).removeClass("selected");
                $(this).removeAttr("aria-selected");
                if (suggestionsList.eq(idx).length !== 0) {
                    suggestionsList.eq(idx).addClass("selected");
                    suggestionsList.eq(idx).attr("aria-selected", true);
                    $(this).removeProp("aria-selected");
                    $("input.search-field").each(function () {
                        $(this).attr("aria-activedescendant", suggestionsList.eq(idx)[0].id);
                    });
                } else {
                    suggestionsList.first().addClass("selected");
                    suggestionsList.first().attr("aria-selected", true);
                    $("input.search-field").each(function () {
                        $(this).attr("aria-activedescendant", suggestionsList.first()[0].id);
                    });
                }
                return false;
            }
            return true;
        });
    }
}

module.exports = function () {
    $("form[name=\"simpleSearch\"]").submit(function (e) {
        var suggestionsList = $(".suggestions .item");
        if (suggestionsList.filter(".selected").length !== 0) {
            e.preventDefault();
            suggestionsList.filter(".selected").find("a")[0].click();
        }
    });

    var metaTag = $('meta[data-n-head="1"]');
    // Add or update the content attribute
    metaTag.attr('content', 'width=device-width, initial-scale=1, user-scalable=no, maximum-scale=1');


    $(document).on("click", ".search-link", function () {
        // show default suggestions on focus of search field
        $(".modal-body-search .header-search-input").trigger("input");
    });

    $(document).on("click", ".header-search-input", function () {
        setTimeout(function () {
            if ($(".header-desktop-search .swatches-slider").length || $(".mobile-search-modal .swatches-slider").length) {
                swatchesSlider();
            }
        }, 1500);
        swatchesSlider();
    });

    $(".header-search-input").on("keyup", function(event) {
        // Get the value of the input field
        var inputValue = $(this).val();
        
        // Check if the input length is greater than 1
        if (inputValue.length > 0) {
            // If input length is greater than 1, hide the class
            $(".default-suggestions").hide();
        } else {
            // If input length is not greater than 1, show the class
            $(".default-suggestions").show();
        }
    });

    $(".search-link").on("touchstart", function(event) {
        $(".header-search-input").blur();
    });

    $(document).on("click", ".pausebutton", function () {
        $('.playbutton').removeClass('d-none');
        $('.pausebutton').addClass('d-none');
        $('.sitewide-cvtzy').addClass('paused');
    });

    $(document).on("click", ".playbutton", function () {
        $('.playbutton').addClass('d-none');
        $('.pausebutton').removeClass('d-none');
        $('.sitewide-cvtzy').removeClass('paused');
    });



    $('#contact-topic, #state, #shippingStatedefault, #billingState, #expirationMonth, #expirationYear, #customerdefault, #birthyear, #birthmonth, #birthdate').focus(function() {
        $(this).find('option:first').hide();
    });

    $('.form-control').on('input', function() {
        var value = $(this).val();
  
        if (containsForbiddenCombination(value) || containsEmojis(value)) {
          $(this).val(removeForbiddenCombinationAndEmojis(value));
        }
    });
  
    $('.form-control').on('paste', function (event) {
        var pastedText = (event.originalEvent || event).clipboardData.getData('text/plain');
  
        if (containsForbiddenCombination(pastedText) || containsEmojis(pastedText)) {
          event.preventDefault();
        }
    });

    $(document).click(function (event) { 
        var $flyout = $('.suggestions-wrapper-static');
        if (!IsMobile) {
            if (!$flyout.is(event.target) && $flyout.has(event.target).length === 0 && !$(event.target).is(".header-search-input")) {
                $flyout.addClass('d-none');
            }
        }
    });

    var searchInput = $(".modal-search.header-search-input");
    // Adding backspace-icon for mobile search on key press
    searchInput.on("keyup , focus ", function () {
        if (searchInput.val().length > 0) {
             
            $(".backspace-icon").removeClass("d-none");
        } else {
            
            $(".backspace-icon").addClass("d-none");
        }
    });

    //Display default suggestions on cancel icon click
    $(".header-search-input").on("click input", function () {
        var japaneseRegex = /[\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;

        if (japaneseRegex.test($(this).val())) {
            $(".suggestions-wrapper-static").addClass("d-none");
        }
        
        if (!$(this).val()) {
            $(".suggestions-wrapper-static").removeClass("d-none");
        }
    });

    $(".svg-icon-search").on("click", function (e) {
        // submit the search form on click of search icon
        e.preventDefault();
        $(this).closest("form[name='simpleSearch']").find("button[type='submit']").click();
    });

    $("#productSearch").on("shown.bs.modal", function () {
        var $modalInput = $(this).find("input[type='search']");

        $("body").addClass("search-modal-open");
        $("#productSearch.modal.show").addClass("mobile-search-modal");

        if ($modalInput.length) {
            setTimeout(function () {
                $modalInput.click();
                $modalInput.select();
            }, 100);
        }
    }).on("hidden.bs.modal", function () {
        $("body").removeClass("search-modal-open");
        $("#productSearch.modal.show").removeClass("mobile-search-modal");
    });

    $(".navbar-header input.search-field").each(function () {
        /**
         * Use debounce to avoid making an Ajax call on every single key press by waiting a few
         * hundred milliseconds before making the request. Without debounce, the user sees the
         * browser blink with every key press.
         */
        var debounceSuggestions = debounce(getSuggestions, 300);
        $(this).on("keyup", function (e) {
            // Capture Down/Up Arrow Key Events
            switch (e.which) {
                case DOWN_KEY:
                    handleArrow(DIRECTION_DOWN);
                    e.preventDefault(); // prevent moving the cursor
                    break;
                case UP_KEY:
                    handleArrow(DIRECTION_UP);
                    e.preventDefault(); // prevent moving the cursor
                    break;
                default:
                    debounceSuggestions(this, e);
            }
        });
    });

    $("body").on("click", function (e) {
        if (!$(".suggestions").has(e.target).length && !$(e.target).hasClass("search-field")) {
            $(".suggestions").hide();
        }
    });

    $("body").on("click touchend", ".search-mobile button.fa-close", function (e) {
        e.preventDefault();
        $(".suggestions").hide();
        toggleSuggestionsIcon("search");
        tearDownSuggestions();
    });

    $(".site-search .reset-button").on("click", function () {
        $(this).removeClass("d-sm-block");
    });

    $(".icon-svg-close").on("click", function () {
        $(".inline-search-field").removeAttr("value");
    });

    $(".sort-by .sort-by-list").mousedown(function () {
        // event listener for mousedown to change the arrow icons of sort-by dropdown
        var arrows = $(".sort-by-arrows");
        var triangleUp = arrows.hasClass("triangle-up");

        if (!triangleUp) {
            arrows.removeClass("triangle-down");
            arrows.addClass("triangle-up");
        } else {
            arrows.removeClass("triangle-up");
            arrows.addClass("triangle-down");
        }
    }).on("blur change", function () {
        var arrows = $(".sort-by-arrows");
        arrows.removeClass("triangle-down");
        arrows.addClass("triangle-up");
    });

    $(document).on("click", ".backspace-icon", function (e) {
        var textInput = document.querySelector("input.modal-search");
        var cursorPosition = textInput.selectionEnd;
        var inputString = textInput.value;

        if (inputString.length && cursorPosition > 0) {
            var newPosition = cursorPosition - 1;
            var inputChunks = [inputString.slice(0, newPosition), inputString.slice(cursorPosition)];
            var newValue = inputChunks.join("");

            $(textInput).val(newValue);
            $(textInput).setCursorPosition(newPosition);

            if (newValue.length == 0) {
                $(this).addClass("d-none");
            }

            var debounceSuggestions = debounce(getSuggestions, 300);
            debounceSuggestions($("input.modal-search"), e);
        }
    });
    // PTJE-2033 ticket
    $("body").on("click",".br-plp-search-icon", function () {
        $(this).hide(); $(".search-show-long").show();
        $(".search-show-long .header-search-input").focus();
        $(".search-show-long .header-br-search").focus();
    });

    if ($(".br-section .search-box-section").length > 0) {
        $(".br-plp-search-icon").hide(); $(".search-show-long").show();
    }
};

function swatchesSlider() {
    var breakpointSize = breakpointUtil.breakpoints.lg;
    var windowWidth = $(window).width();
    var IsMobile = windowWidth < breakpointSize;
    var swatchesLimit = 0;
    if(IsMobile){
        swatchesLimit = 3;
    } else {
        swatchesLimit = 4;
    }
    $(".suggestions-wrapper .swatches-slider").each(function(){
        if ($(this).parents("li.suggestion-prod").hasClass("enable-slider-true")) {
            if ($(this).children().length > swatchesLimit) {

                    $(this).slick({
                    dots: false,
                    infinite: false,
                    speed: 300,
                    slidesToShow: 5,
                    slidesToScroll: 5,
                    adaptiveHeight: true,
                    variableWidth: false, 
                    responsive: [
                        {
                            breakpoint: 768,
                            settings: {
                                slidesToShow: 3,
                                slidesToScroll: 3,
                                infinite: false,
                                dots: false,
                            },
                        },
                    ],
                    });

              }
        }
    });
}

function checkArrowsVisibility() {
    $(".suggestions-wrapper .swatches-slider").each(function () {
        var slider = $(this);
        var arrowsVisible = slider.find(".slick-prev").is(":visible") || slider.find(".slick-next").is(":visible");
        if (arrowsVisible) {
            slider.addClass("arrows-visible");
        } else {
            slider.removeClass("arrows-visible");
        }
    });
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
        var filteredFlags = response.product.marketingFlags.filter(function (flag) {
            return flag.position != 10; // Ensure it's not position 10
        }).slice(0, 3); // Take the first 3 valid flags

        var marketingFlags = ""; // Initialize variable to store flags HTML

        $.each(filteredFlags, function (index, flag) {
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

    // Update overlay badge
    var flags = response.product.marketingFlags;
    var valueAtPosition10 = null;

    $.each(flags, function(index, flag) {
        if (flag.position === "10" && flag.value && flag.value.trim() !== "") {
            valueAtPosition10 = flag.value;
            return false; 
        }
    });
    var bgColor = $(".overlayBadgeColorConfigBgColor").html();
    var fontColor =  $(".overlayBadgeColorConfigFontColor").html();
    if ($(self).closest(".product-tile").find(".overlay-badge").length === 0) {
        $(self).closest(".product-tile").find(".image-container").append(`<div class="overlay-badge" style="background: ${bgColor}; color: ${fontColor};"></div>`);
    }
    
    $(self).closest(".product-tile").find(".overlay-badge").text(valueAtPosition10);
}