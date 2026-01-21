"use strict";

var search = require("base/search/search");
var wishlistHeart = require("../product/wishlistHeart");
var breakpointUtil = require("../util/breakpoints");
var utils = require("../utils");
var LazyLoad = require("vanilla-lazyload");
var lazyInstance = new LazyLoad({
    use_native: true,
});
var throttle = require("lodash/throttle");

/**
 * Extracts the parameters from a given URL
 * @param {string} url - the URL to extract parameters from
 * @returns {string} - the parameters from the given URL
 */
function urlParams(url) {
    var params = url.substring(url.indexOf("&") + 1);
    return params;
}

/**
 * Update DOM elements with Ajax results
 *
 * @param {Object} $results - jQuery DOM element
 * @param {string} selector - DOM element to look up in the $results
 * @return {undefined}
 */
function updateDom($results, selector) {
    $results = $results.length > 1 ? $("<div></div>").append($results) : $results;
    var $updates = $results.find(selector);
    if (selector == ".show-more") {
        $(selector).each(function (i) {
            // Set HTML content for each .show-more div based on its index
            $(this).empty().html($updates[i].innerHTML);
        });
    } else {
        $(selector).empty().html($updates.html());
    }
}

/**
 * Keep refinement panes expanded/collapsed after Ajax refresh
 *
 * @param {Object} $results - jQuery DOM element
 * @return {undefined}
 */
function handleRefinements($results) {
    $(".refinement.active").each(function () {
        $(this).removeClass("active");
        var activeDiv = $results.find("." + $(this)[0].className.replace(/ /g, "."));
        activeDiv.addClass("active");
        activeDiv.find("button.title").attr("aria-expanded", "true");
        activeDiv.find(".content.value").addClass("show");
    });

    updateDom($results, ".refinements");
}

/**
 * Parse Ajax results and updated select DOM elements
 *
 * @param {string} response - Ajax response HTML code
 * @param {Boolean} updateRefinementBarOnly - update refinement bar DOM only after ajax call
 * @return {undefined}
 */
function parseResults(response, updateRefinementBarOnly) {
    var $results = $(response);
    var specialHandlers = {
        ".refinements": handleRefinements,
    };

    if (!updateRefinementBarOnly) {
        // Update DOM elements that do not require special handling
        var updateDomElements = [
            ".grid-header",
            ".applied-filters-chips",
            ".header-bar",
            ".sort-container",
            ".header.page-title",
            ".product-grid",
            ".show-more",
            ".matching-result-count",
            ".search-applied-container",
        ];
        updateDomElements.forEach(function (selector) {
            updateDom($results, selector);
        });
    }

    // for mobile refinements, update only refinement bar not product grid
    var $updates = $results.find(".applied-filters-chips");
    $(".mobile-applied-filter-chips").empty().html($updates.html());

    Object.keys(specialHandlers).forEach(function (selector) {
        specialHandlers[selector]($results);
    });

    wishlistHeart.updateWishlistIconPLP();
}

/**
 * Re-renders the reset link button based on the selected url
 *
 * @param {String} selectedUrl - Selected filter url
 */
function showOrHideResetLink(selectedUrl, plpResetLink) {
    var $resetButton = $(".search-results-top button.reset");
    var selectedQueryParams = selectedUrl.split("?")[1];
    var resetLink = $resetButton.data("href");

    $.ajax({
        url: $resetButton.data("reset") + "?" + selectedQueryParams,
        method: "GET",
        success: function (res) {
            //Updates the DOM with new reset button content & sets the original reset link url to the reset button
            var newButton = $(res).filter(".clear-filters").html();
            $(".refinement-bar .clear-filters").empty().html(newButton);
            $(".refinement-bar button.reset").data("href", resetLink);

            if (plpResetLink) {
                $(".no-result-clear-filter .clear-filters").empty().html(newButton);
                $(".no-result-clear-filter button.reset").data("href", resetLink);
            }
        },
    });
}

/**
 * Renders the new products grid content based on the refinement/filter selection
 *
 * @param {Object} jQuery this object/target element
 * @param {Event} event
 */
function updateProductGrids($this, event, updateRefinementBarOnly, plpResetLink) {
    event.preventDefault();
    event.stopPropagation();

    $.spinner().start();

    //1 step fliter clear for filter chips and clear filter link on PLP mobile(on plp filter popup, it is still 2 step operation ie. 1st select or unselect filter and then 2n is click on apply filter button)
    if (
        $this.parents(".search-applied-container").length == 1 ||
        $this.parents(".no-result-clear-filter").length == 1
    ) {
        updateRefinementBarOnly = false;
    }

    $this.trigger("search:filter", event);
    var attributeId = "#" + $this.find("span").last().attr("id");
    var $url = $this.data("href");
    $.ajax({
        url: $url,
        data: {
            page: $(".grid-footer").data("page-number"),
            selectedUrl: $url,
        },
        method: "GET",
        success: function (response) {
            showOrHideResetLink($url, plpResetLink);
            parseResults(response, updateRefinementBarOnly);
            initPriceFilterSlider();
            var params = urlParams($url);
            var persistenceurl = $(".persistence-link").data("persistenceurl");
            if (persistenceurl != null) {
                window.router.update({ url: persistenceurl + "?" + params });
            }
            $(attributeId).parent("button").focus();
            $(".search-results-top").addClass("updated-position");
            if (updateRefinementBarOnly) {
                $(".apply-filter-button").removeAttr("disabled");
            }
            lazyInstance.update();
            $(document).trigger("utag:afterRefinementsSelected");

            var containerAction = $(response).find(".product-grid").length ? "removeClass" : "addClass";
            $("#maincontent")[containerAction]("no-result-container");
            $(document).trigger("refresh:wishlistIcon");
            removeEmptySizeFilters();
            applyCustomSelectSort();
            $.spinner().stop();
            function scroll_view(IconFilterPLP) {
                if (IconFilterPLP && $(".resetClicked").length > 0) {
                    var element = document.getElementById(IconFilterPLP);
                    if ($(element).length > 0) {
                        element.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                            inline: "nearest",
                        });
                    }
                }
            }
            var IconFilterPLP = sessionStorage.getItem("IconFilterPLP");
            var element1 = document.getElementById(IconFilterPLP);
            if (element1 != null) {
                scroll_view(IconFilterPLP);
                $("button.reset").removeClass("resetClicked");
                sessionStorage.removeItem(IconFilterPLP);
            }
            swatchesSlider();
            checkArrowsVisibility();
        },
        error: function () {
            $.spinner().stop();
            $(attributeId).parent("button").focus();
        },
    });
}

/**
 * Initializes the slider for price filter with start and end range values
 */
function initPriceFilterSlider() {
    var sliderSections = $(".range-slider");

    for (var x = 0; x < sliderSections.length; x++) {
        var sliders = sliderSections[x].getElementsByClassName("slider-bar");

        for (var y = 0; y < sliders.length; y++) {
            if (sliders[y].type === "range") {
                sliders[y].oninput = getRangeValue;
                sliders[y].oninput();
            }
        }
    }
}

/**
 * Updates the range values of price filter range in the price slider
 * and stores the updated values in HTML hidden input field
 */
function getRangeValue() {
    var parent = this.parentNode;
    var slides = parent.getElementsByClassName("slider-bar");

    if (slides.length >= 2) {
        var slide1 = parseFloat(slides[0].value);
        var slide2 = parseFloat(slides[1].value);

        if (slide1 > slide2) {
            var tmp = slide2;
            slide2 = slide1;
            slide1 = tmp;
        }

        var minRange = parent.getElementsByClassName("range-values-min")[0];
        var maxRange = parent.getElementsByClassName("range-values-max")[0];

        var customrefinementpricemin = parent.getElementsByClassName("customrefinementpricemin")[0];
        var customrefinementpricemax = parent.getElementsByClassName("customrefinementpricemax")[0];

        var currencysymbol = parent.getElementsByClassName("currencysymbol")[0].value;

        minRange.innerHTML = currencysymbol + parseFloat(slide1).toFixed();
        maxRange.innerHTML = currencysymbol + parseFloat(slide2).toFixed();

        customrefinementpricemin.value = slide1;
        customrefinementpricemax.value = slide2;

        var maxValue = $(".range-min").attr("max");
        var minValue = $(".range-min").attr("min");

        var minRangeValue = parseFloat(slides[0].value);
        var maxRangeValue = parseFloat(slides[1].value);

        const range1 = document.querySelector(".slider .progress");
        range1.style.left = ((minRangeValue - minValue) * 100) / (maxValue - minValue) + "%";
        range1.style.right = ((maxRangeValue - maxValue) * 100) / (minValue - maxValue) + "%";
    }
}

/**
 * Updates the price refinement url with new values of pmin and pmax
 */
function updatePriceRefinementUrl($this, event, IsMobile) {
    var url = $this.data("href");
    var pMin = $(".range-slider .customrefinementpricemin").val();
    var pMax = $(".range-slider .customrefinementpricemax").val();

    var params = utils.getQueryStringParams(url); // fetching params array from url

    //updating the params of pmin and pmax
    params.pmin = pMin;
    params.pmax = pMax;

    url = url.split("?")[0]; // fetch url without querystring
    var newUrl = utils.appendParamsToUrl(url, params); // adding the params back with updated values of pmin and pmax
    $this.data("href", newUrl);

    return updateProductGrids($this, event, IsMobile, false);
}

/**
 * Update sort option URLs from Ajax response
 *
 * @param {string} response - Ajax response HTML code
 * @return {undefined}
 */
function updateSortOptions(response) {
    var $tempDom = $("<div>").append($(response));
    var sortOptions = $tempDom.find(".grid-footer").data("sort-options").options;
    sortOptions.forEach(function (option) {
        $("option." + option.id).val(option.url);
    });
}

// load more results on the search page
function loadMore($target, async, event, trackSessionClick) {
    var showMoreUrl = $target.data("url");
    var containerRef = $target.closest(".grid-footer");
    if (trackSessionClick) {
        $.spinner().start();
    }

    $target.trigger("search:showMore", event);

    var options = {
        url: showMoreUrl,
        async: async,
        method: "GET",
        success: function (response) {
            if (trackSessionClick) {
                window.session.clickStream.current.addClick({
                    url: showMoreUrl,
                    selector: $target && $target[0] ? "." + $target[0].classList[$target[0].classList.length - 1] : "",
                    page: "search",
                    action: "loadMore",
                });
            }
            $(".persistence-link").remove();
            containerRef.replaceWith($(response).find(".product-grid").children());
            updateSortOptions($(response).find(".product-grid"));
            lazyInstance.update();
            $(document).trigger("refresh:wishlistIcon");

            if (trackSessionClick) {
                $.spinner().stop();
            }
            swatchesSlider();
            checkArrowsVisibility();
        },
        error: function () {
            if (trackSessionClick) {
                $.spinner().stop();
            }
        },
    };

    $.ajax(options);

    return true;
}

// process the clcik stream to load more results on the search page
function processClicks() {
    window.session.clickStream.current.processClicks(function (click) {
        if (click.page !== "search") {
            return false;
        }

        if (click.action === "loadMore") {
            var url = click.url;
            var $loadMoreBtn = $(click.selector + "[data-url='" + url + "']");

            if ($loadMoreBtn.length === 0) {
                return true;
            }

            loadMore($loadMoreBtn, false, null);
        }
    });
}

function removeEmptySizeFilters() {
    $(".size-input-filter").each(function (i, el) {
        if ($(el).attr("disabled")) {
            $(el).parent().parent().remove();
        }
    });
    //remove the size label
    $(".size-category").each(function (i, el) {
        if ($(el).find(".swatches").find(".size-list").length == 0) {
            $(el).remove();
        }
    });
    //remove the size variant description
    $(".size-attribute").each(function (i, el) {
        if ($(el).find(".size-category").length == 0) {
            $(el).remove();
        }
    });
}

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
Object.assign(search, {
    initPage: function () {
        // prevent auto scroll position on page load
        if (history.scrollRestoration) {
            history.scrollRestoration = "manual";
        }

        if ($('.top-category-content .content-asset-slot ~ .breadcrumbs-container .breadcrumbs-title').length > 0 && $('.seoCategoryname').length > 0) {
            var ab = $('.gapheadertop h1:last-of-type').html().trim().replace(/\s+/g, '');
            $('.content-asset-slot .breadcrumbs-item').html(ab);
            $('.content-asset-slot .breadcrumbs-title').html(ab);
        }

        var scrollTop = window.session && window.session.current.get("scrollTop");
        var previousSelectedProductID = window.session && window.session.current.get("selectedProduct");

        if (scrollTop || (window.session && window.session.clickStream && window.session.clickStream.current.size())) {
            $.spinner().start();
        }

        if (window.router) {
            if (window.router.routeStatus == "route:popped" && scrollTop && previousSelectedProductID) {
                document.addEventListener("clickStream:processing", function () {
                    $.spinner().start();
                });

                document.addEventListener("clickStream:processed", function () {
                    $.onRendered(".product[data-pid='" + previousSelectedProductID + "']", function (el) {
                        scrollTop =
                            window.session.isMobile() && $(window).width() < breakpointUtil.breakpoints.lg
                                ? $(el).position().top
                                : scrollTop;
                        $(window).scrollTop(scrollTop - 50);
                        setTimeout(function () {
                            $.spinner().stop();
                        }, 1000);
                    });
                });

                document.addEventListener("clickStream:processFailed", function () {
                    $.spinner().stop();
                });

                processClicks();
            } else {
                if (window.session && window.session.clickStream) {
                    window.session.clickStream.current.clear();
                }

                $.spinner().stop();
            }
        }

        window.addEventListener(
            "scroll",
            throttle(function () {
                if (window.session && window.session.current) {
                    window.session.current.set("scrollTop", $(window).scrollTop());
                }
            }, 500)
        );

        $(document).on("click", ".product", function () {
            window.session.current.set("selectedProduct", $(this).data("pid"));
            $.spinner().start();
        });
    },

    filter: function () {
        var inputFields = require("../components/inputFields");
        inputFields.customSelect();

        // Display refinements bar when Menu icon clicked
        $(".container").on("click", "button.filter-results", function () {
            var appliedFiltersChips = $(".applied-filters-container");

            if ($(".refinement-bar .reset").length == 0) {
                $(".refinements").before($(".search-results-top .clear-filters").html());
            }

            if (appliedFiltersChips.length > 1) {
                $(".mobile-applied-filter-chips").html(appliedFiltersChips.html());
                $(".search-results-top").removeClass("updated-position");
            }

            $(".refinement-bar, .modal-background").show();
            $(".refinement-bar").siblings().attr("aria-hidden", true);
            $(".refinement-bar").closest(".row").siblings().attr("aria-hidden", true);
            $(".refinement-bar").closest(".tab-pane.active").siblings().attr("aria-hidden", true);
            $(".refinement-bar").closest(".container.search-results").siblings().attr("aria-hidden", true);
            $(".refinement-bar .close").focus();
            if ($(window).width() >= 991) {
                $("body").addClass("no-scroll");
            }
        });
    },
    applyFilter: function () {
        var breakpointSize = breakpointUtil.breakpoints.lg;
        var windowWidth = $(window).width();
        // IsMobile is used to handle the apply filter button where only refinement bar DOM is updated and product grid is not updated
        var IsMobile = windowWidth < breakpointSize;

        // Handle refinement value selection and reset click
        $(".container")
            .on("click", ".refinements li button,.filter-value button, .swatch-filter button", function (e) {
                return updateProductGrids($(this), e, IsMobile, false);
            })
            .on("click", ".selected-refinement", function (e) {
                return updateProductGrids($(this), e, IsMobile, true);
            })
            .on("click", ".tab-content button.reset", function (e) {
                $(".mobile-applied-filter-chips").empty();
                return updateProductGrids($(this), e, IsMobile, true);
            })
            // Handle checkbox and radio refinement selection
            .on("change", '.refinements [type="checkbox"], .refinements [type="radio"]', function (e) {
                if ($(window).width() > 767) {
                    $('html, body').scrollTop($(".heghtWidth").offset().top - 95);
                } else {
                    $('html, body').scrollTop($(".heghtWidth").offset().top -35);
                }
                $('body').removeClass('no-scroll');
                return updateProductGrids($(this), e, IsMobile, false);
            })
            // Handle price refinement selection
            .on("change", '.refinements [type="range"]', function (e) {
                if ($(window).width() > 767) {
                    $('html, body').scrollTop($(".heghtWidth").offset().top - 95);
                } else {
                    $('html, body').scrollTop($(".heghtWidth").offset().top -35);
                }
                $('body').removeClass('no-scroll');
                return updatePriceRefinementUrl($(this), e, IsMobile);
            })
            .on("click", ".selected-refinement, .reset-container span", function () {
                if ($(window).width() > 767) {
                    $('html, body').scrollTop($(".heghtWidth").offset().top - 95);
                } else {
                    $('html, body').scrollTop($(".heghtWidth").offset().top -35);
                }
                $('body').removeClass('no-scroll');
            })
            // Handle apply filter refinement selection for mobile
            .on("click", ".refinements .apply-filter-button", function (e) {
                e.preventDefault();
                $("body").removeClass("no-scroll");
                if ($(window).width() > 767) {
                    $('html, body').scrollTop($(".heghtWidth").offset().top - 95);
                } else {
                    $('html, body').scrollTop($(".heghtWidth").offset().top -35);
                }
                if ($(window).width() > 767 && $('.apply-filter-button').hasClass('br-closebtn')) {
                    var targetPosition = $(".heghtWidth").offset().top;
                    $('html, body').scrollTop(targetPosition += 2);
                }
                if ($(this).data("href")) {
                    return updateProductGrids($(this), e, false, true);
                }
            })
            // on close of filters
            .on("click", ".refinement-bar .overlay-close-button", function () {
                $("body").removeClass("no-scroll");
            });

        // Initializes the slider for price filter
        initPriceFilterSlider();
    },

    sort: function () {
        // Handle sort order menu selection
        $(".container").on("change", "[name=sort-order]", function (e) {
            e.preventDefault();
            e.stopPropagation();
            $.spinner().start();
            $(this).trigger("search:sort", this.value);
            var updateUrl = this.value;
            $.ajax({
                url: this.value,
                data: { selectedUrl: this.value },
                method: "GET",
                success: function (response) {
                    showOrHideResetLink(updateUrl, true);
                    parseResults(response, false);
                    initPriceFilterSlider();
                    var params = urlParams(updateUrl);
                    var persistenceUrl = $(".persistence-link").data("persistenceurl");
                    if (persistenceUrl != null) {
                        window.router.update({ url: persistenceUrl + "?" + params });
                    }
                    var containerAction = $(response).find(".product-grid").length ? "removeClass" : "addClass";
                    $("#maincontent")[containerAction]("no-result-container");
                    lazyInstance.update();
                    $(document).trigger("refresh:wishlistIcon");
                    removeEmptySizeFilters();
                    applyCustomSelectSort();
                    $.spinner().stop();
                    swatchesSlider();
                    checkArrowsVisibility();
                },
                error: function () {
                    $.spinner().stop();
                },
            });
        });
        $(".sort-options").each(function (i, el) {
            // eslint-disable-line
            if ($(el).attr("selected")) {
                var sortSelected = $(el).parent().parent().find(".selected");
                $(sortSelected).html($(el).html());
            }
        });

        if ($('header').attr('class') === 'br') {
            $('.container').on('click', '#sortByBtn ul a', function (e) {
                e.preventDefault();
                e.stopPropagation();
                $.spinner().start();
                $(this).trigger("search:sort", this.href);
                var updateUrl = this.href;
                $.ajax({
                    url: updateUrl,
                    data: { selectedUrl: updateUrl },
                    method: "GET",
                    success: function (response) {
                        showOrHideResetLink(updateUrl, true);
                        parseResults(response, false);
                        initPriceFilterSlider();
                        var params = urlParams(updateUrl);
                        var persistenceUrl = $(".persistence-link").data("persistenceurl");
                        if (persistenceUrl != null) {
                            window.router.update({ url: persistenceUrl + "?" + params });
                        }
                        var containerAction = $(response).find(".product-grid").length ? "removeClass" : "addClass";
                        $("#maincontent")[containerAction]("no-result-container");
                        lazyInstance.update();
                        $(document).trigger("refresh:wishlistIcon");
                        removeEmptySizeFilters();
                        applyCustomSelectSort();
                        $.spinner().stop();
                        swatchesSlider();
                        checkArrowsVisibility();
                    },
                    error: function () {
                        $.spinner().stop();
                    },
                });
            });

            $('.container').on('click', '.sort-by', function (e) {
                e.stopPropagation();
                var $sortByBtn = $(this).find('#sortByBtn')
                $sortByBtn.toggleClass('is-open');
                $sortByBtn.attr(
                    'aria-expanded',
                    $sortByBtn.hasClass('is-open')
                );
            });

            $(document).on('click', function () {
                $('#sortByBtn')
                    .removeClass('is-open')
                    .attr('aria-expanded', 'false');
            });
        }
    }
,

    showMore: function () {
        // Show more products
        $(".container").on("click", ".show-more button", function (e) {
            e.stopPropagation();
            e.preventDefault();

            var $this = $(this);
            loadMore($this, true, e, true);
        });
    },

    //show the reset link even when there is noajax call and have preferences
    reloadOnNavigation: function () {
        window.onpopstate = function () {
            location.reload();
        };
        showOrHideResetLink(window.location.href);
    },
    // remove the filter that are disabled
    hideDisabledSizeFilter: function () {
        removeEmptySizeFilters();
    },
});
function swatchesSlider() {
    var breakpointSize = breakpointUtil.breakpoints.lg;
    var windowWidth = $(window).width();
    var IsMobile = windowWidth < breakpointSize;
    var swatchesLimit = 0;
    var maxSwatchesInATile = 5;
    var initializeSlick = true;
    var swatchWidth, space, totalSwatches, obj;
    var isBR = $('.page').find('header').hasClass('br');
    if(IsMobile){
        swatchesLimit = 4;
    } else {
        swatchesLimit = 5;
    }
    $(".swatches-slider").each(function(){
        if(isBR){
            IsMobile = windowWidth < breakpointUtil.breakpoints.sm;
            swatchWidth = 30;
            space = 3;
            totalSwatches = $(this).find('.swatch-item').length;
            maxSwatchesInATile = IsMobile ? 5 : Math.floor($(this).width() / (swatchWidth + space));
            initializeSlick = totalSwatches > maxSwatchesInATile;
        }

        if (initializeSlick && $(this).parent().hasClass("enable-swatch-true")) {
            if ($(this).children().length > swatchesLimit) {
                obj = {
                  dots: false,
                  infinite: false,
                  speed: 300,
                  slidesToShow: maxSwatchesInATile,
                  slidesToScroll: maxSwatchesInATile
                }
                if(!isBR){
                    obj.responsive = [
                      {
                          breakpoint: 768,
                          settings: {
                              slidesToShow: 5,
                              slidesToScroll: 5,
                              infinite: false,
                              dots: false,
                          },
                      },
                  ]
                }
                $(this).slick(obj);
            }
        }
    });
}

function applyCustomSelectSort() {
    $(".sort-by .form-custom-select").each(function () {
        $(this).wrap("<span class='custom-select-wrapper'></span>");
        $(this).after("<span class='selected'></span>");
        var selectedOption = $(this).find(":selected").text();
        $(this).next(".selected").text(selectedOption);
    });
}

function checkArrowsVisibility() {
    $(".swatches-slider").each(function () {
        var slider = $(this);
        var arrowsVisible = slider.find(".slick-prev").is(":visible") || slider.find(".slick-next").is(":visible");
        if (arrowsVisible) {
            slider.addClass("arrows-visible");
        } else {
            slider.removeClass("arrows-visible");
        }
    });
}

$(document).ready(function () {
    swatchesSlider();
    checkArrowsVisibility();
    $(window).on("resize", checkArrowsVisibility);

    // to fix spinner loading issue on product tile white space
    $(document).on("click", ".product", function () {
        setTimeout(function () {
            $(".veil").hide();
        }, 0);
    });

    // TODO: Taken else part for GAP from develop, after merging with develop in to release branch BR related code should be included in IF ELSE
    // code to show alternative image on hover of PLP product tile

    if ($(".br-img").length > 0) {
        $(".product").on("mouseover", ".image-container", function () {
            var tileImage = $(this).find(".tile-image");
            if (tileImage.attr("data-secsrc") !== "null") {
                tileImage.attr("src", tileImage.attr("data-secsrc"));
                tileImage.attr("data-src", tileImage.attr("data-secsrc"));
                tileImage.parent().find("source").attr("data-srcset", tileImage.attr("data-secsrc"));
                tileImage.parent().find("source").attr("srcset", tileImage.attr("data-secsrc"));
            }
        });

        $(".product").on("mouseout", ".image-container", function () {
            var tileImage = $(this).find(".tile-image");
            if (tileImage.attr("data-secsrc") !== "null") {
                tileImage.attr("src", tileImage.attr("data-firstsrc"));
                tileImage.attr("data-src", tileImage.attr("data-firstsrc"));
                tileImage.parent().find("source").attr("data-srcset", tileImage.attr("data-firstsrc"));
                tileImage.parent().find("source").attr("srcset", tileImage.attr("data-firstsrc"));
            }
        });
    }

    // BR stick filter
    var breakpointSize = breakpointUtil.breakpoints.lg;
    var windowWidth = $(window).width();
    // IsMobile is used to handle the apply filter button where only refinement bar DOM is updated and product grid is not updated
    var IsMobile = windowWidth < breakpointSize;
    if ($("header.br").length) {
        var lastScrollTopSearchBr = 0;
        
        $(window).on("scroll", function () {
            var position = $(window).scrollTop();
            var searchResultsTopContainer = $(".search-refinements-with-results");
            var searchAppliedContainer = $(".search-applied-container");
            var topValue = 0;
            
            if (searchResultsTopContainer && searchResultsTopContainer.length) {
                topValue = searchResultsTopContainer.offset().top;
                if (IsMobile) {
                    topValue = searchResultsTopContainer.offset().top + 2000;
                }
            }

            if (position > topValue) {
                var navBarOuterHeight = $(".navbar-header").outerHeight();
                //searchAppliedContainer.addClass("py-lg-1");
                
                if (position < lastScrollTopSearchBr) {
                    searchAppliedContainer.css("top", navBarOuterHeight);
                    searchAppliedContainer.css("position", "sticky");
                    searchAppliedContainer.removeClass("moveUp");
                    
                } else {
                    searchAppliedContainer.css("top", "0");
                    searchAppliedContainer.addClass("moveUp");
                }
            }

            if (position > $(".tab-content").offset().top) {
                searchAppliedContainer.addClass("sticky");
            } else {
                searchAppliedContainer.removeClass("sticky");
                if(!IsMobile){
                    searchAppliedContainer.css("top", "0");
                }
            } 

            lastScrollTopSearchBr = position;

        });
    } else {
        var lastScrollTopSearch = 0;
        $(window).on("scroll", function () {
            var position = $(window).scrollTop();
            var searchResultsTopContainer = $(".search-refinements-with-results");
            var searchAppliedContainer = $(".search-applied-container");
            var refinementBar = searchResultsTopContainer.parent().find(".refinement-bar");
            var topValue = 0;
            
            if (searchResultsTopContainer && searchResultsTopContainer.length) {
                topValue = searchResultsTopContainer.offset().top;
                if (IsMobile) {
                    topValue = searchResultsTopContainer.offset().top + 2000;
                }
            }
            if (position > topValue) {
                var stickySearchOuterHeight = searchAppliedContainer.outerHeight();
                var navBarOuterHeight = $(".navbar-header").outerHeight();
                searchAppliedContainer.addClass("py-lg-1");

                if (position < lastScrollTopSearch) {
                    searchAppliedContainer.css("top", navBarOuterHeight);
                    refinementBar.css("top", stickySearchOuterHeight + navBarOuterHeight);
                    searchAppliedContainer.css("position", "sticky");
                    searchAppliedContainer.removeClass("desktop-sticky");
                } else {
                    // searchAppliedContainer.css("top", "0");
                    searchAppliedContainer.css("position", "static");
                    refinementBar.css("top", stickySearchOuterHeight + navBarOuterHeight);
                    searchAppliedContainer.addClass("desktop-sticky");
                }
            } else {
                searchAppliedContainer.removeClass("py-lg-1");
            }

            lastScrollTopSearch = position;
        });
    }

    // to remove the second EBB banner if search page has the same content asset 

    var $stickyElement = $(".search-applied-container"); 
    if ($stickyElement.length > 0) { 
        var stickyTop = $stickyElement.offset().top; 
        $(window).on('scroll', function () {
            if($stickyElement.length > 0) {
                if ($(window).scrollTop() >= stickyTop) {
                    $stickyElement.addClass('scrolled-sticky');  
                } else {
                    $stickyElement.removeClass('scrolled-sticky');  
                }
            }
        });
    }
});
module.exports = search;
