"use strict";
var focusHelper = require("base/components/focus");
var utils = require("../utils");
require("slick-carousel/slick/slick");
var Promise = require("promise");
var pageLanguage = $('html').attr('lang');
var variantPid;
var variantResponsePid;

function checkSelectedQuickView() {
    if($("#quickViewModal").is(":visible")) {
        var visibleElements = $('#quickViewModal').find('button.js-attribute-selector.attribute-selector-button.selected:visible');
        if(visibleElements.length > 0) {
            if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                $("#quickViewModal button.add-to-cart").text("Add to cart");
            } else {
                $("#quickViewModal button.add-to-cart").text("カートに追加");
            }
        } else {
            if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                $("#quickViewModal button.add-to-cart").text("Select size");
            } else {
                $("#quickViewModal button.add-to-cart").text("サイズを選択");
            }
        }
    }
}

function checkSelectedPDP() {
    if(!$("#quickViewModal").is(":visible")) {
        var visibleElements = $('.is-sticky').find('button.js-attribute-selector.attribute-selector-button.selected:visible');
         
        if(visibleElements.length > 0) {
            if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                $(".is-sticky button.add-to-cart").text("Add to cart");
            } else {
                $(".is-sticky button.add-to-cart").text("カートに追加");
            }
        } else {
            if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                $(".is-sticky button.add-to-cart").text("Select size");
                getComingSoonValue();
            } else {
                $(".is-sticky button.add-to-cart").text("サイズを選択");
                getComingSoonValue();
            }
        }
    }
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
 * Retrieves the relevant pid value
 * @return {string} - value to be used when adding product to cart
 */
function getComingSoonValue() {
    if ($(".pdp-wishlist-section").hasClass("coming-soon-pdp")) {
        $("button.add-to-cart").text("COMING SOON");
    }
}


/**
 * Retrieves the relevant pid value
 * @param {jquery} $el - DOM container for a given add to cart button
 * @return {string} - value to be used when adding product to cart
 */
function getPidValue($el) {
    var pid;

    if ($("#quickViewModal").hasClass("show") && !$(".product-set").length) {
        pid = $($el).closest(".modal-content").find(".js-quickview-popup").attr("data-pid");
    } else if ($(".product-set-detail").length || $(".product-set").length) {
        pid = $($el).closest(".product-detail").find(".product-id").text();
    } else {
        pid = $($el).closest(".product-detail:not(\".bundle-item\")").data("pid");
    }

    return pid ? pid : $el.data("pid");
}

/**
 * Retrieves the relevant pid value
 * @param {jquery} $el - DOM container for a given add to cart button
 * @return {string} - value to be used when adding product to cart
 */
function generatePDF() {
    // Get the content from the specified HTML element
    const pdfContent = document.getElementById("totalpagePdfTop").innerHTML;

    // Create a new window to open the print dialog
    const printWindow = window.open("", "_blank", "height=600,width=800");

    // Write the content to the new window
    printWindow.document.write("<html><head><title>PDF Export</title></head><body>");
    printWindow.document.write(pdfContent);
    printWindow.document.write("</body></html>");

    // Close the document write so the document is ready for printing
    printWindow.document.close();

    // Use the window.print() function to trigger the print dialog
    printWindow.print();
}
// document.getElementById("generate-pdf").addEventListener("click", generatePDF);
$("#generate-pdf").on("click", function () { generatePDF(); });

function generatePDFGuest() {
    // Get the content from the specified HTML element
    const pdfContent = document.getElementById("totalpagePdfTop").innerHTML;

    // Create a new window to open the print dialog
    const printWindow = window.open("", "_blank", "height=600,width=800");

    // Write the content to the new window
    printWindow.document.write("<html><head><title>PDF Export</title></head><body>");
    printWindow.document.write(pdfContent);
    printWindow.document.write("</body></html>");

    // Close the document write so the document is ready for printing
    printWindow.document.close();

    // Use the window.print() function to trigger the print dialog
    printWindow.print();
}
// document.getElementById("generate-pdf").addEventListener("click", generatePDF);
$("#generate-pdfguest").on("click", function () { generatePDFGuest(); });

/**
 * Retrieve contextual quantity selector
 * @param {jquery} $el - DOM container for the relevant quantity
 * @return {jquery} - quantity selector DOM container
 */
function getQuantitySelector($el) {
    var quantitySelected;
    if ($el && $(".set-items").length) {
        quantitySelected = $($el).closest(".product-detail").find(".quantity-select");
    } else if ($el && $(".product-bundle").length) {
        var quantitySelectedModal = $($el).closest(".modal-footer").find(".quantity-select");
        var quantitySelectedPDP = $($el).closest(".bundle-footer").find(".quantity-select");
        if (quantitySelectedModal.val() === undefined) {
            quantitySelected = quantitySelectedPDP;
        } else {
            quantitySelected = quantitySelectedModal;
        }
    } else {
        quantitySelected = $(".quantity-select");
    }
    return quantitySelected;
}

/**
 * Retrieves the value associated with the Quantity pull-down menu
 * @param {jquery} $el - DOM container for the relevant quantity
 * @return {string} - value found in the quantity input
 */
function getQuantitySelected($el) {
    return getQuantitySelector($el).val();
}

function checkInventoryClass() {
    $(".swatches__color").each(function () {
        if ($(this).find(".swatch-circle.selected").length > 0) {
            $(this).addClass("has-selected");
        } else {
            $(this).removeClass("has-selected"); // Optional: remove if not selected
        }
    });
}

/**
 * Process the attribute values for an attribute that has image swatches
 *
 * @param {Object} attr - Attribute
 * @param {string} attr.id - Attribute ID
 * @param {Object[]} attr.values - Array of attribute value objects
 * @param {string} attr.values.value - Attribute coded value
 * @param {string} attr.values.url - URL to de/select an attribute value of the product
 * @param {boolean} attr.values.isSelectable - Flag as to whether an attribute value can be
 *     selected.  If there is no variant that corresponds to a specific combination of attribute
 *     values, an attribute may be disabled in the Product Detail Page
 * @param {jQuery} $productContainer - DOM container for a given product
 * @param {Object} msgs - object containing resource messages
 */
function processSwatchValues(attr, $productContainer, msgs, shopTheLook) {
    attr.values.forEach(function (attrValue) {
        var $attrValue = $productContainer.find("[data-attr=\"" + attr.id + "\"] [data-attr-value=\"" +
            attrValue.value + "\"]");
        var $swatchButton = $attrValue.parent();
        var $slashLine = $attrValue.find(".slash-line");

        if (attrValue.selected) {
            variantResponsePid = attrValue.id;
            $attrValue.addClass("selected");
            $attrValue.siblings(".selected-assistive-text").text(msgs.assistiveSelectedText);
        } else {
            $attrValue.removeClass("selected");
            $attrValue.siblings(".selected-assistive-text").empty();
        }

        if (attrValue.url) {
            if (shopTheLook) {
                $swatchButton.attr("data-url", attrValue.url+"&shopTheLook=true");
            } else {
                $swatchButton.attr("data-url", attrValue.url);
            }
        } else {
            $swatchButton.removeAttr("data-url");
        }

        // Disable if not selectable
        $attrValue.removeClass("selectable unselectable");
        $slashLine.removeClass("d-none");

        if (attrValue.selectable) {
            $attrValue.addClass("selectable");
            $slashLine.addClass("d-none");
        } else {
            $attrValue.addClass("unselectable");
        }

        if (attrValue.clientSelectable) {
            $attrValue.addClass("client-selectable");
        } else {
            $attrValue.removeClass("client-selectable");
        }

        // Disable if selected
        if (attrValue.selected) {
            $attrValue.removeClass("selectable");
            $attrValue.addClass("unselectable");
        }
        checkInventoryClass();
    });
}
checkSelectedQuickView();
checkSelectedPDP();
/**
 * Process attribute values associated with an attribute that does not have image swatches
 *
 * @param {Object} attr - Attribute
 * @param {string} attr.id - Attribute ID
 * @param {Object[]} attr.values - Array of attribute value objects
 * @param {string} attr.values.value - Attribute coded value
 * @param {string} attr.values.url - URL to de/select an attribute value of the product
 * @param {boolean} attr.values.isSelectable - Flag as to whether an attribute value can be
 *     selected.  If there is no variant that corresponds to a specific combination of attribute
 *     values, an attribute may be disabled in the Product Detail Page
 * @param {jQuery} $productContainer - DOM container for a given product
 */
function processNonSwatchValues(attr, $productContainer, shopTheLook) {
    var $attr = "[data-attr=\"" + attr.id + "\"]";
    var $defaultOption = $productContainer.find($attr + " .select-" + attr.id + " option:first");
    $defaultOption.attr("value", attr.resetUrl);

    attr.values.forEach(function (attrValue) {
        var $attrValue = $productContainer
            .find($attr + " [data-attr-value=\"" + attrValue.value + "\"]");
        if (shopTheLook) {
            $attrValue.attr("value", attrValue.url+"&shopTheLook=true")
            .removeAttr("disabled");
        } else {
            $attrValue.attr("value", attrValue.url)
            .removeAttr("disabled");
        }
        $attrValue.removeClass("not-available");

        if (attrValue.selectable) {
            $attrValue.addClass('selectable');
            $attrValue.find('svg').length ? $attrValue.find('svg').addClass('d-none') : '';
        }

        if (!attrValue.selectable) {
            $attrValue.attr("disabled", true);
            $attrValue.addClass("not-available");
            $attrValue.find('svg').length ? $attrValue.find('svg').removeClass('d-none') : '';
            $attrValue.removeClass('selectable');
        }

        $attrValue.removeClass("selected");

        if (attrValue.selected) {
            $attrValue.addClass("selected");
        }

        $attrValue.removeClass("client-selectable");

        if (attrValue.clientSelectable) {
            $attrValue.addClass("client-selectable");
        }
    });
}

/**
 * Routes the handling of attribute processing depending on whether the attribute has image
 *     swatches or not
 *
 * @param {Object} attrs - Attribute
 * @param {string} attr.id - Attribute ID
 * @param {jQuery} $productContainer - DOM element for a given product
 * @param {Object} msgs - object containing resource messages
 */
function updateAttrs(attrs, $productContainer, msgs, shopTheLook) {
    // Currently, the only attribute type that has image swatches is Color.
    var attrsWithSwatches = ["color"];

    attrs.forEach(function (attr) {
        if (attrsWithSwatches.indexOf(attr.id) > -1) {
            processSwatchValues(attr, $productContainer, msgs, shopTheLook);
        } else {
            processNonSwatchValues(attr, $productContainer, shopTheLook);
        }
    });
}

/**
 * Updates the availability status in the Product Detail Page
 *
 * @param {Object} response - Ajax response object after an
 *                            attribute value has been [de]selected
 * @param {jQuery} $productContainer - DOM element for a given product
 */
function updateAvailability(response, $productContainer) {
    var availabilityValue = "";
    var availabilityMessages = response.product.availability.messages;

    if (response.product.lowStockWarning && response.product.lowStockWarning.show) {
        availabilityValue += "<li class=\"low-stock-warning\"><div>" + response.product.lowStockWarning.message + "</div></li>";
    }

    if (!response.product.readyToOrder) {
        availabilityValue = "<li><div>" + response.resources.info_selectforstock + "</div></li>";
    } else {
        availabilityMessages.forEach(function (message, index) {
            availabilityValue += (index == 0 ? "<li class=\"d-none\">" : "<li>")+ "<div>" + message + "</div></li>";
        });
    }

    $($productContainer).trigger("product:updateAvailability", {
        product: response.product,
        $productContainer: $productContainer,
        message: availabilityValue,
        resources: response.resources
    });
}

/**
 * Generates html for product attributes section
 *
 * @param {array} attributes - list of attributes
 * @return {string} - Compiled HTML
 */
function getAttributesHtml(attributes) {
    if (!attributes) {
        return "";
    }

    var html = "";

    Array.from(attributes).forEach(function (attributeGroup) {
        if (attributeGroup.ID === "mainAttributes") {
            attributeGroup.attributes.forEach(function (attribute) {
                html += "<div class=\"attribute-values\">" + attribute.label + ": "
                    + attribute.value + "</div>";
            });
        }
    });

    return html;
}

/**
 * @typedef UpdatedOptionValue
 * @type Object
 * @property {string} id - Option value ID for look up
 * @property {string} url - Updated option value selection URL
 */

/**
 * @typedef OptionSelectionResponse
 * @type Object
 * @property {string} priceHtml - Updated price HTML code
 * @property {Object} options - Updated Options
 * @property {string} options.id - Option ID
 * @property {UpdatedOptionValue[]} options.values - Option values
 */

/**
 * Updates DOM using post-option selection Ajax response
 *
 * @param {OptionSelectionResponse} optionsHtml - Ajax response optionsHtml from selecting a product option
 * @param {jQuery} $productContainer - DOM element for current product
 */
function updateOptions(optionsHtml, $productContainer) {
    // Update options
    $productContainer.find(".product-options").empty().html(optionsHtml);
}

/**
 * Dynamically creates Bootstrap carousel from response containing images
 * @param {Object[]} imgs - Array of hi-res product images,along with related information
 * @param {jQuery} $productContainer - DOM element for a given product
 */
function createCarousel(imgs, $productContainer) {
    var thumbnails = $productContainer.find(".thumbnails");
    var gapCarousel = $productContainer.find(".gap-carousel");
    var brCarousel = $productContainer.find(".br-carousel");
    var $fmContainer = gapCarousel.find(".fm-container").clone();
    var $fmContainerBr = brCarousel.find(".fm-container").clone();
    var $overlayBadge = gapCarousel.find(".overlay-badge").clone();

    var thumbImgSize = "?q=h&w=105";
    var mainImgSize = "?q=h&w=655";

    if (brCarousel.hasClass("slick-initialized")) {
        brCarousel.slick("unslick");
    }

    if (brCarousel.prev('.product-image-tile') && brCarousel.prev('.product-image-tile').hasClass("slick-initialized")) {
        brCarousel.prev('.product-image-tile').slick("unslick");
    }

    thumbnails.empty().append("<ol class=\"carousel-indicators\"></ol>");
    gapCarousel.empty().append("<div class=\"carousel-inner pdp-main-carousel js-carousel-init\"></div>");
    brCarousel.empty();
    brCarousel.prev('.product-image-tile').empty();
    if($productContainer.hasClass("js-shoplook-popup")) {
        gapCarousel.find(".pdp-main-carousel").append("<div class=\" item  \"><img src=\"" + imgs[0].url + mainImgSize + "\" ref=\"" + imgs[0].url + "\" class=\"d-block img-fluid\" alt=\"" + imgs[0].alt + "-" + parseInt(imgs[0].index, 10) + "\" title=\"" + imgs[0].title + "\" itemprop=\"image\" /><div class=\" soldout-plp  \">SOLD OUT</div></div>");
    } else {
        if (($(".PDP-page").length > 0) || $(".search-results").length > 0) {
            for (var i = 0; i < imgs.length; i++) {
                if (imgs[i].isVideo && i==1) {
                    thumbnails.find(".carousel-indicators").append("<li><div class=\"carousel-item\"><video class=\"d-block thumbnail-video\"><source src=\"" + imgs[i].url + "\" type=\"video/mp4\"></video><div class=\"thumbnail-video-play-button\"><div class=\"thumbnail-video-play-icon\"><i class=\"svg-icon svg-bg-icon-play\"></i></div></div></div></li>");
                    gapCarousel.find(".pdp-main-carousel").append("<div class=\"carousel-item image-video-section\"><video class=\"product-video\" autoplay muted loop playsinline><source src=\"" + imgs[i].url + "\" type=\"video/mp4\"></video><div class=\"video-play-button\"><div class=\"video-play-icon\"><i class=\"svg-icon svg-bg-icon-play\"></i></div></div></div>");
                    brCarousel.append("<div class=\"product-image image-video-section\"><video class=\"product-video w-100\" autoplay muted loop playsinline><source src=\"" + imgs[i].url + "\" type=\"video/mp4\"></video><div class=\"video-play-button\"><div class=\"video-play-icon\"><i class=\"svg-icon svg-bg-icon-play\"></i></div></div></div>");
                    brCarousel.prev('.product-image-tile').append("<div class=\"product-image image-video-section\"><video class=\"product-video w-100\" autoplay muted loop playsinline><source src=\"" + imgs[i].url + "\" type=\"video/mp4\"></video><div class=\"video-play-button d-none\"><div class=\"video-play-icon\"><i class=\"svg-icon svg-bg-icon-play\"></i></div></div></div>");
                }
                else {
                    thumbnails.find(".carousel-indicators").append("<li><img src=\"" + imgs[i].url + thumbImgSize + "\" class=\"d-block img-fluid\" alt=\"" + imgs[i].alt + "-" + parseInt(imgs[i].index, 10) + "\" title=\"" + imgs[i].title + "\" itemprop=\"image\" /></li>");
                    gapCarousel.find(".pdp-main-carousel").append("<div class=\"carousel-item zoom-box\"><img src=\"" + imgs[i].url + mainImgSize + "\" ref=\"" + imgs[i].url + "\" class=\"d-block img-fluid\" alt=\"" + imgs[i].alt + "-" + parseInt(imgs[i].index, 10) + "\" title=\"" + imgs[i].title + "\" itemprop=\"image\" /></div>");
                    brCarousel.append("<div class=\"product-image zoom-box col-12\"><img src=\"" + imgs[i].url + mainImgSize + "\" ref=\"" + imgs[i].url + "\" class=\"d-block img-fluid\" alt=\"" + imgs[i].alt + "-" + parseInt(imgs[i].index, 10) + "\" title=\"" + imgs[i].title + "\" itemprop=\"image\" /></div>");
                    brCarousel.prev('.product-image-tile').append("<div class=\"product-image col-12\"><img src=\"" + imgs[i].url + mainImgSize + "\" ref=\"" + imgs[i].url + "\" class=\"d-block img-fluid\" alt=\"" + imgs[i].alt + "-" + parseInt(imgs[i].index, 10) + "\" title=\"" + imgs[i].title + "\" itemprop=\"image\" /></div>");
                }
            }
        } else {
            thumbnails.find(".carousel-indicators").append("<li><img src=\"" + imgs[0].url + thumbImgSize + "\" class=\"d-block img-fluid\" alt=\"" + imgs[0].alt + "-" + parseInt(imgs[0].index, 10) + "\" title=\"" + imgs[0].title + "\" itemprop=\"image\" /></li>");
            gapCarousel.find(".pdp-main-carousel").append("<div class=\"carousel-item\"><img src=\"" + imgs[0].url + mainImgSize + "\" ref=\"" + imgs[0].url + "\" class=\"d-block img-fluid\" alt=\"" + imgs[0].alt + "-" + parseInt(imgs[0].index, 10) + "\" title=\"" + imgs[0].title + "\" itemprop=\"image\" /></div>");
            brCarousel.append("<div class=\"product-image zoom-box col-12\"><img src=\"" + imgs[0].url + mainImgSize + "\" ref=\"" + imgs[0].url + "\" class=\"d-block img-fluid\" alt=\"" + imgs[0].alt + "-" + parseInt(imgs[0].index, 10) + "\" title=\"" + imgs[0].title + "\" itemprop=\"image\" /></div>");
            brCarousel.prev('.product-image-tile').append("<div class=\"product-image zoom-box col-12\"><img src=\"" + imgs[0].url + mainImgSize + "\" ref=\"" + imgs[0].url + "\" class=\"d-block img-fluid\" alt=\"" + imgs[0].alt + "-" + parseInt(imgs[0].index, 10) + "\" title=\"" + imgs[0].title + "\" itemprop=\"image\" /></div>");
        }    
    }

    gapCarousel.append($fmContainer);
    gapCarousel.append($overlayBadge);
    var bgColor = $(".overlayBadgeColorConfigBgColor").html();
    var fontColor =  $(".overlayBadgeColorConfigFontColor").html();
    if (gapCarousel.find(".overlay-badge").length === 0) {
        gapCarousel.append(`<div class="overlay-badge" style="background: ${bgColor}; color: ${fontColor};"></div>`);
    }
    brCarousel.find(".product-image").first().append($fmContainerBr);

    var findMinecontent = $("#findmine-app-container section div");
    if ($("#findmine-app-container").length && findMinecontent.length > 0 && findMinecontent.text().trim()) {
        $(".fm-container").removeClass("d-none");
    }

    if (imgs.length > 1) {
        thumbnails.show();
        // brCarousel.find(".product-image").addClass("col-lg-6");
        gapCarousel.addClass("js-carousel-init");
    } else {
        thumbnails.hide();
        // brCarousel.find(".product-image").removeClass("col-lg-6");
        gapCarousel.removeClass("js-carousel-init");
    }

    var products = $(".br-carousel").find(".product-image"); // Select the products in the first container
    // Check if it's desktop or mobile
    var isDesktop = $(window).width() >= 991;
    $(".product-container-grid").empty();
    if (products.length > 8 && isDesktop) {
        if (products.length % 2 === 0) {
            // Even number of products
            var splitIndex = 2;
            var remainingProducts = products.slice(splitIndex);
            $(".product-container-grid").append(remainingProducts);
        } else {
            // Odd number of products
            var firstProduct = products.eq(0);
            var remainingProducts1 = products.slice(1);
            $(".product-container-grid").append(remainingProducts1);
            $(".br-carousel").empty().append(firstProduct);
        }
    }

    $("body").trigger("pdpUpdated");
}

/**
 * Parses JSON from Ajax call made whenever an attribute value is [de]selected
 * @param {Object} response - response from Ajax call
 * @param {Object} response.product - Product object
 * @param {string} response.product.id - Product ID
 * @param {Object[]} response.product.variationAttributes - Product attributes
 * @param {Object[]} response.product.images - Product images
 * @param {boolean} response.product.hasRequiredAttrsSelected - Flag as to whether all required
 *     attributes have been selected.  Used partially to
 *     determine whether the Add to Cart button can be enabled
 * @param {jQuery} $productContainer - DOM element for a given product.
 */
function handleVariantResponse(response, $productContainer) {
    var isChoiceOfBonusProducts =
        $productContainer.parents(".choose-bonus-product-dialog").length > 0;
    var isVaraint;
    if (response.product.variationAttributes) {
        if (response.shopTheLook) {
            updateAttrs(response.product.variationAttributes, $productContainer, response.resources, response.shopTheLook);
        } else {
            updateAttrs(response.product.variationAttributes, $productContainer, response.resources, false);
        }
        isVaraint = response.product.productType === "variant";
        if (isChoiceOfBonusProducts && isVaraint) {
            $productContainer.parent(".bonus-product-item")
                .data("pid", response.product.id);

            $productContainer.parent(".bonus-product-item")
                .data("ready-to-order", response.product.readyToOrder);
        }
    }

    // Update primary images
    if (response.shopTheLook && response.mainImage) {
        var shopImageUrls = [];
        shopImageUrls[0] = response.mainImage;
        createCarousel(shopImageUrls, $productContainer);
    } else {
        var primaryImageUrls = response.product.carouselObjects ? response.product.carouselObjects : response.carouselObjects;
        createCarousel(primaryImageUrls, $productContainer);
    }

    // Update promotions
    $productContainer.find(".promotions").empty().html(response.product.promotionsHtml);

    updateAvailability(response, $productContainer);

    if (isChoiceOfBonusProducts) {
        var $selectButton = $productContainer.find(".select-bonus-product");
        $selectButton.trigger("bonusproduct:updateSelectButton", {
            product: response.product, $productContainer: $productContainer
        });
    } else {
        // Enable "Add to Cart" button if all required attributes have been selected
        $("button.add-to-cart, button.add-to-cart-global, button.update-cart-product-global").trigger("product:updateAddToCart", {
            product: response.product, $productContainer: $productContainer
        }).trigger("product:statusUpdate", response.product);
    }

    // Update attributes
    $productContainer.find(".main-attributes").empty()
        .html(getAttributesHtml(response.product.attributes));

    // Update marketing flags
    if ($(".PDP-page").length > 0 || $(".product-quickview").find(".pdp-flag").length > 0) {
        if ((response.product.marketingFlagsHtml.trim() !== "" && variantResponsePid === variantPid) && !response.isComingSoon) {
            $(".pdp-flag").html(response.product.marketingFlagsHtml);
        }
        var flags = response.product.marketingFlags;
            var valueAtPosition10 = null;

            $.each(flags, function(index, flag) {
                if (flag.position === "10" && flag.value && flag.value.trim() !== "") {
                    valueAtPosition10 = flag.value;
                    return false; // break the loop
                }
            });

            $productContainer.find(".overlay-badge").text(valueAtPosition10);
    }
    if (response.productUrl) {
        $(".view-fullDetails-link").attr("href", response.productUrl);
    }
}

/**
 * @typespec UpdatedQuantity
 * @type Object
 * @property {boolean} selected - Whether the quantity has been selected
 * @property {string} value - The number of products to purchase
 * @property {string} url - Compiled URL that specifies variation attributes, product ID, options,
 *     etc.
 */

/**
 * Updates the quantity DOM elements post Ajax call
 * @param {UpdatedQuantity[]} quantities -
 * @param {jQuery} $productContainer - DOM container for a given product
 */
function updateQuantities(maxLimit, quantities, $productContainer, shopTheLook) {
    if ($productContainer.parent(".bonus-product-item").length <= 0) {
        var optionsHtml = quantities.map(function (quantity) {
            if (shopTheLook) {
                quantity.url = quantity.url+"&shopTheLook=true";
            }
            if(quantity.value <= maxLimit) {
                var selected = quantity.selected ? " selected " : "";
                return "<option value=\"" + quantity.value + "\"  data-url=\"" + quantity.url + "\"" +
                    selected + ">" + quantity.value + "</option>";
            }
        }).join("");
        getQuantitySelector($productContainer).empty().html(optionsHtml);
    }
    $(".qty_error_msg").addClass("d-none");
}

/**
 * Updates the color swatches DOM elements post Ajax call
 * @param {Object} selectedColor - selected color
 * @param {jQuery} $productContainer - DOM container for a given product
 */
function updateColorSwatches(selectedColor, $productContainer) {
    if (selectedColor) {
        $productContainer.find(".selected-color").empty().html(selectedColor);
        $productContainer.find(".selected-color-name").removeClass("d-none");
    }
}

function updateQuickViewColorSwatches(quickViewSelectedColor, $productContainer) {
    if (quickViewSelectedColor) {
        $productContainer.find(".quick-view-selected-color").empty().html(quickViewSelectedColor);
        $productContainer.find(".selected-color-name").removeClass("d-none");
    }
}
// Updates default/whitelisted variation values selection
function updateDefaultVariationSelection() {
    return Promise.all([].map.call([document.querySelector(".default-attr.selectable:not(.selected), .client-selectable.selectable:not(.selected)")], function (el) {
        if (!el) {
            return new Promise(function (resolve) {
                $.spinner().stop();
                resolve(1);
            });
        }

        var $productContainer = $(el).closest(".set-item");
        if (!$productContainer.length) {
            $productContainer = $(el).closest(".product-detail");
        }

        return new Promise(function (resolve) {
            resolve(attributeSelect($(el).val(), $productContainer)); // eslint-disable-line
        });
    }));
}

function updateCTAForComingSoonPDP(response, $productContainer) {
    // Check if the response has the isComingSoon attribute
    if (response.isComingSoon) {
        // Disable the add-to-cart button
        $productContainer.find('.add-to-cart').prop('disabled', true);
        $productContainer.find('.quantity-select').prop('disabled', true);
        $productContainer.find('.pdp-wishlist-section').addClass("coming-soon-pdp"); 
        $("button.add-to-cart").text("COMING SOON");
    } else {
        // Enable the add-to-cart button if it's not coming soon
        $productContainer.find('.add-to-cart').prop('disabled', false);
        $productContainer.find('.quantity-select').prop('disabled', false);
        $productContainer.find('.pdp-wishlist-section').removeClass("coming-soon-pdp"); 
        if($productContainer.hasClass('product-quickview')) {
            if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                $productContainer.find("button.add-to-cart").text("Add to cart");
            } else {
                $productContainer.find("button.add-to-cart").text("カートに追加");
            }
        }
    }
}

/**
 * updates the product view when a product attribute is selected or deselected or when
 *         changing quantity
 * @param {string} selectedValueUrl - the Url for the selected variation value
 * @param {jQuery} $productContainer - DOM element for current product
 */
function attributeSelect(selectedValueUrl, $productContainer) {
    if (selectedValueUrl) {
        $("body").trigger("product:beforeAttributeSelect",
            { url: selectedValueUrl, container: $productContainer });

        $('.js-quickview-popup').spinner().start();
        $('.quick-view-dialog').addClass('highlight');
        $.ajax({
            url: selectedValueUrl,
            method: "GET",
            success: function (data) {
                handleVariantResponse(data, $productContainer);
                $('.quick-view-dialog').removeClass('highlight');
                updateOptions(data.product.optionsHtml, $productContainer);
                if (data.shopTheLook) {
                    updateQuantities(data.pdpQuantity, data.product.quantities, $productContainer, data.shopTheLook);
                } else if (data.pdpQuantity) {
                    updateQuantities(data.pdpQuantity, data.product.quantities, $productContainer, '');
                }
                if (data.product && data.product.selectedColor && data.product.selectedColor.displayColorCode) {
                    var colorCode = data.product.selectedColor.displayColorCode;
                    var showColorCode = ($(".storemain").length > 0 ? (colorCode) : (colorCode && colorCode.length >= 3 ? colorCode.substring(colorCode.length-3) : ""));
                    var colorDetails = data.product.selectedColor.displayValue + " <span>(" +  showColorCode  +")</span>";
                    updateColorSwatches(colorDetails, $productContainer);
                    var quickViewColorDetails = data.product.selectedColor.displayValue;
                    updateQuickViewColorSwatches(quickViewColorDetails, $productContainer);
                }
                $("body").trigger("product:afterAttributeSelect",
                    { data: data, container: $productContainer });

                updateDefaultVariationSelection();
                var newProductId =  data.product.id;
                var prodIdInput = document.querySelector(".prodId");
                if (prodIdInput) {
                    prodIdInput.value = newProductId;
                }
                // Loop through each region's option and update the value accordingly
                $(".getStoreList").each(function () {
                    var $option = $(this);

                    // Get the base store value specific to the current region
                    var optionGetStore = $option.attr("value");

                    // Check if the base store value exists
                    if (optionGetStore) {
                        var updatedValue;

                        // Check if productId is already included in the URL
                        if (optionGetStore.includes("productId")) {
                            updatedValue = optionGetStore.substr(0, optionGetStore.indexOf("&productId=")) + "&productId=" + $(".prodId").val();
                        } else {
                            updatedValue = optionGetStore + "&productId=" + $(".prodId").val();
                        }

                        // Set the updated value for the current option element
                        $option.attr("value", updatedValue);
                    }
                });

                var selectedSize = $productContainer.find(".size-block").find("button.selected").length;
                var selectedLength = $productContainer.find(".size2-block").find("button.selected").length;
                var errorMessages = false;
                if (selectedSize == 1) {  
                    errorMessages = true;
                    $(".attr-error-message.size").hide();
                }
                
                if ($("#maincontent .size2-block").is(':visible')) {
                    if ($("#maincontent .size2-block").find("button").length > 1) {
                        if (selectedLength == 1 && selectedSize == 1) {
                            errorMessages = true;
                            $(".attr-error-message.size2").hide();
                        } else {
                            errorMessages = false;
                        }
                    }
                }
                
                // Display the error messages
                if (data.isComingSoon) {
                    $("button.add-to-cart").text("COMING SOON");
                    $.spinner().stop();
                } else {
                    if (data.shopTheLook) {
                        if ($(".product-quickview").hasClass("js-shoplook-popup")) {
                            checkUnselectableButtons();
                        }
                        if (errorMessages) {
                            if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                                $("button.add-to-cart").text("Add to cart");
                            } else {
                                $("button.add-to-cart").text("カートに追加");
                                $(".product-details-block button.add-to-cart").removeClass("added-to-cart");
                            }
                            $.spinner().stop();
                        } else {
                            if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                                $("button.add-to-cart").text("Select size");
                            } else {
                                $("button.add-to-cart").text("サイズを選択");
                            }
                        }
                    } else {
                        setTimeout(function () {
                            if (errorMessages) {
                                if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                                    $("button.add-to-cart").text("Add to cart");
                                } else {
                                    $("button.add-to-cart").text("カートに追加");
                                }
                                $.spinner().stop();
                                checkSelectedQuickView();
                                checkSelectedPDP( );
                            } else {
                                if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                                    $("button.add-to-cart").text("Select size");
                                    getComingSoonValue();
                                } else {
                                    $("button.add-to-cart").text("サイズを選択");
                                    getComingSoonValue();
                                }
                                checkSelectedQuickView();
                                checkSelectedPDP( );
                            }
                        } ,1500);
                    }
                }   
                
                if($("#shopLookModal").length > 0) {
                    var mlinkCode = $("#shopLookModal .mlink-code").text();
                    var originalUrl = $("#shopLookModal .view-fullDetails-link").attr('href');
                    var mlinkParam = 'mlink=' + mlinkCode; // The mlink parameter you want to add

                    // Check if the URL already has query parameters
                    if (originalUrl.indexOf('?') === -1) {
                        // No query parameters, so add the mlink parameter
                        originalUrl += '?' + mlinkParam;
                    } else {
                        // Query parameters exist, so append the mlink parameter
                        originalUrl += '&' + mlinkParam;
                    }
                    $("#shopLookModal .view-fullDetails-link").attr('href', originalUrl);
                }

                checkSelectedQuickView();
                checkSelectedPDP();
                updateCTAForComingSoonPDP(data, $productContainer);
                normalizeAttributeWidths();
            },
            error: function () {
                $.spinner().stop();
                $('.quick-view-dialog').removeClass('highlight');
            }
        });
    }

    return true;
}

/**
 * Retrieves url to use when adding a product to the cart
 *
 * @return {string} - The provided URL to use when adding a product to the cart
 */
function getAddToCartUrl() {
    var _url = $(".add-to-cart-url").val();

    if (typeof URLSearchParams != "undefined") {
        var url = new URLSearchParams(window.location.search);
        var cid = url.get("cid");
        if (cid === null) {
            cid = (($(".categoryID").length > 0) && $(".categoryID").val()) ? $(".categoryID").val() : null;
        }
        if (cid != "undefined") {
            _url = utils.appendParamToURL(_url, "cgid", cid);
        }
    }

    return _url;
}

/**
 * Parses the html for a modal window
 * @param {string} html - representing the body and footer of the modal window
 *
 * @return {Object} - Object with properties body and footer.
 */
function parseHtml(html) {
    var $html = $("<div>").append($.parseHTML(html));

    var body = $html.find(".choice-of-bonus-product");
    var footer = $html.find(".modal-footer").children();

    return { body: body, footer: footer };
}

/**
 * Retrieves url to use when adding a product to the cart
 *
 * @param {Object} data - data object used to fill in dynamic portions of the html
 */
function chooseBonusProducts(data) {
    $(".modal-body").spinner().start();

    if ($("#chooseBonusProductModal").length !== 0) {
        $("#chooseBonusProductModal").remove();
    }
    var bonusUrl;
    if (data.bonusChoiceRuleBased) {
        bonusUrl = data.showProductsUrlRuleBased;
    } else {
        bonusUrl = data.showProductsUrlListBased;
    }

    var htmlString = "<!-- Modal -->"
        + "<div class=\"modal fade\" id=\"chooseBonusProductModal\" tabindex=\"-1\" role=\"dialog\">"
        + "<span class=\"enter-message sr-only\" ></span>"
        + "<div class=\"modal-dialog choose-bonus-product-dialog\" "
        + "data-total-qty=\"" + data.maxBonusItems + "\""
        + "data-UUID=\"" + data.uuid + "\""
        + "data-pliUUID=\"" + data.pliUUID + "\""
        + "data-addToCartUrl=\"" + data.addToCartUrl + "\""
        + "data-pageStart=\"0\""
        + "data-pageSize=\"" + data.pageSize + "\""
        + "data-moreURL=\"" + data.showProductsUrlRuleBased + "\""
        + "data-bonusChoiceRuleBased=\"" + data.bonusChoiceRuleBased + "\">"
        + "<!-- Modal content-->"
        + "<div class=\"modal-content\">"
        + "<div class=\"modal-header\">"
        + "    <span class=\"\">" + data.labels.selectprods + "</span>"
        + "    <button type=\"button\" class=\"close pull-right\" data-dismiss=\"modal\">"
        + "        <span aria-hidden=\"true\">&times;</span>"
        + "        <span class=\"sr-only\"> </span>"
        + "    </button>"
        + "</div>"
        + "<div class=\"modal-body\"></div>"
        + "<div class=\"modal-footer\"></div>"
        + "</div>"
        + "</div>"
        + "</div>";
    $("body").append(htmlString);
    $(".modal-body").spinner().start();

    $.ajax({
        url: bonusUrl,
        method: "GET",
        dataType: "json",
        success: function (response) {
            var parsedHtml = parseHtml(response.renderedTemplate);
            $("#chooseBonusProductModal .modal-body").empty();
            $("#chooseBonusProductModal .enter-message").text(response.enterDialogMessage);
            $("#chooseBonusProductModal .modal-header .close .sr-only").text(response.closeButtonText);
            $("#chooseBonusProductModal .modal-body").html(parsedHtml.body);
            $("#chooseBonusProductModal .modal-footer").html(parsedHtml.footer);
            $("#chooseBonusProductModal").modal("show");
            $.spinner().stop();
        },
        error: function () {
            $.spinner().stop();
        }
    });
}

/**
 * Updates the Mini-Cart quantity value after the customer has pressed the "Add to Cart" button
 * @param {string} response - ajax response from clicking the add to cart button
 */
function handlePostCartAdd(response) {
    $(".minicart").trigger("count:update", response);
    var messageType = response.error ? "alert-danger" : "alert-success";
    // show add to cart toast
    if (response.newBonusDiscountLineItem
        && Object.keys(response.newBonusDiscountLineItem).length !== 0) {
        chooseBonusProducts(response.newBonusDiscountLineItem);
    } else {
        if ($(".add-to-cart-messages").length === 0) {
            $("body").append(
                "<div class=\"add-to-cart-messages\"></div>"
            );
        }

        setTimeout(function () {
            $(".add-to-basket-alert").remove();
        }, 5000);
    }

    $(document).trigger("utag:afterAddToBag", response);
}

/**
 * Retrieves the bundle product item ID's for the Controller to replace bundle master product
 * items with their selected variants
 *
 * @return {string[]} - List of selected bundle product item ID's
 */
function getChildProducts() {
    var childProducts = [];
    $(".bundle-item").each(function () {
        childProducts.push({
            pid: $(this).find(".product-id").text(),
            quantity: parseInt($(this).find("label.quantity").data("quantity"), 10)
        });
    });

    return childProducts.length ? JSON.stringify(childProducts) : [];
}

/**
 * Retrieve product options
 *
 * @param {jQuery} $productContainer - DOM element for current product
 * @return {string} - Product options and their selected values
 */
function getOptions($productContainer) {
    var options = $productContainer
        .find(".product-option")
        .map(function () {
            var $elOption = $(this).find(".options-select");
            var urlValue = $elOption.val();
            var selectedValueId = $elOption.find("option[value=\"" + urlValue + "\"]")
                .data("value-id");
            return {
                optionId: $(this).data("option-id"),
                selectedValueId: selectedValueId
            };
        }).toArray();

    return JSON.stringify(options);
}

/**
 * Makes a call to the server to report the event of adding an item to the cart
 *
 * @param {string | boolean} url - a string representing the end point to hit so that the event can be recorded, or false
 */
function miniCartReportingUrl(url) {
    if (url) {
        $.ajax({
            url: url,
            method: "GET",
            success: function () {
                // reporting urls hit on the server
            },
            error: function () {
                // no reporting urls hit on the server
            }
        });
    }
}

//  code for freeshipping thershold slider bar -PTJE-1057
var changeSliderBar = function (freeShippingThreshold, totalPrice, totalShippingCost) {
    $(".free-shippping").find(".slider-bar").css("width", '0');
    // Calculate the remaining amount and percentage for free shipping
    const remainingAmount = freeShippingThreshold - (totalPrice - totalShippingCost);
    const remainingPercentage = (remainingAmount / freeShippingThreshold) * 100;
    const adjustedPrice = totalPrice - totalShippingCost;
    // Display the remaining percentage
    var sliderBarWidth = parseInt(100 - remainingPercentage);
    if (sliderBarWidth > 100 || adjustedPrice >= freeShippingThreshold) {
        setTimeout( function () {
            $(".free-shippping").find(".slider-bar").css("width", "100%");
            $(".free-shippping").find(".slider-bar").css("transition", "width 1.5s ease-in-out");
        },500);
        $(".qualified-text").hide();
        $(".after-qualified-text").removeClass("d-none");
        $(".shipping-text").hide();
    } else {
        $(".free-shippping").find(".slider-bar").css("width", '0');
        setTimeout( function () {
            $(".free-shippping").find(".slider-bar").css("width", sliderBarWidth.toFixed(0) + "%");
            $(".free-shippping").find(".slider-bar").css("transition", "width 1.5s ease-in-out");
        },500);
        $(".qualified-text").show();
        $(".remaining_value").text(remainingAmount.toLocaleString());
        $(".remaining_amount").show();
    }
};

/**
 * Enables/disables pickup option and toggles error message based on inventory
 */
function updateBopisAvailability(bopisSummary) {
    if (!bopisSummary || !bopisSummary.lineItems) {
        $('.pli-fulfillment').each(function () {
            const $pickupOption = $(this).find('input[value="pickup"]');
            const $pickupLabel = $pickupOption.closest('label');
            $pickupOption.prop('disabled', true);
            $pickupLabel.addClass('disabled');
        });
        return;
    }

    Object.entries(bopisSummary.lineItems).forEach(([uuid, item]) => {
        const { requestedQty, availableQty, inStock, suggestedFulfillment } = item;

        const $pliSection = $(`.pli-fulfillment[data-puuid='${uuid}']`);
        const $pickupOption = $pliSection.find('input[value="pickup"]');
        const $shipOption = $pliSection.find('input[value="ship"]');
        const $pickupLabel = $pickupOption.closest('label');
        const $errorText = $(`.uuid-${uuid} .bopiserrortext`);

        const canPickup = inStock && availableQty >= requestedQty;

        // Identify what fulfillment should be active
        const desiredValue = (suggestedFulfillment === 'pickup' && canPickup)
            ? 'pickup'
            : 'ship';
        const currentValue = $pliSection.find('input:checked').val();

        // Control pickup enable/disable based on both canPickup & desired fulfillment ---
        if (canPickup && desiredValue === 'pickup') {
            $pickupOption.prop('disabled', false);
            $pickupLabel.removeClass('disabled');
            $errorText.addClass('d-none');
        } else {
            $pickupOption.prop('disabled', true);
            $pickupLabel.addClass('disabled');
            if (!canPickup) $errorText.removeClass('d-none');
        }

        //  Only update selection if it differs
        if (currentValue !== desiredValue) {
            if (desiredValue === 'pickup') {
                $pickupOption.prop('checked', true).trigger('change');
                $shipOption.prop('checked', false);
            } else {
                $shipOption.prop('checked', true).trigger('change');
                $pickupOption.prop('checked', false);
                $pickupLabel.addClass('disabled');
                $pickupOption.prop('disabled', true);
            }
        }
    });
}

// To set max width based on the largest attribute value name.
function normalizeAttributeWidths () {
    var allowedAttrs = ['size', 'size2', 'fit'];

    $('.attributes [data-attr]').each(function () {
        var $attrBlock = $(this);
        var attrType = $attrBlock.data('attr');

        if ($.inArray(attrType, allowedAttrs) === -1) {
            return;
        }

        var $buttons = $attrBlock.find('.attributeslengthJS .attribute-selector-button');

        if (!$buttons.length) {
            return;
        }

        var maxWidth = 0;

        $buttons.css({
            width: 'auto',
            maxWidth: ''
        });

        $buttons.each(function () {
            maxWidth = Math.max(maxWidth, this.getBoundingClientRect().width);
        });

        if (maxWidth > 0) {
            $buttons.css({
                width: maxWidth + 'px',
                maxWidth: '100%'
            });
        }
    });
}
module.exports = {
    attributeSelect: attributeSelect,
    methods: {
        editBonusProducts: function (data) {
            chooseBonusProducts(data);
        }
    },

    focusChooseBonusProductModal: function () {
        $("body").on("shown.bs.modal", "#chooseBonusProductModal", function () {
            $("#chooseBonusProductModal").siblings().attr("aria-hidden", "true");
            $("#chooseBonusProductModal .close").focus();
        });
    },

    onClosingChooseBonusProductModal: function () {
        $("body").on("hidden.bs.modal", "#chooseBonusProductModal", function () {
            $("#chooseBonusProductModal").siblings().attr("aria-hidden", "false");
        });
    },

    trapChooseBonusProductModalFocus: function () {
        $("body").on("keydown", "#chooseBonusProductModal", function (e) {
            var focusParams = {
                event: e,
                containerSelector: "#chooseBonusProductModal",
                firstElementSelector: ".close",
                lastElementSelector: ".add-bonus-products"
            };
            focusHelper.setTabNextFocus(focusParams);
        });
    },

    colorAttribute: function () {
        $(document).on("click", "[data-attr=\"color\"] button", function (e) {
            e.preventDefault();

            if ($(this).attr("disabled") || $(this).find(".swatch-circle").hasClass("unselectable")) {
                return;
            }
            var $productContainer = $(this).closest(".set-item");
            if (!$productContainer.length) {
                $productContainer = $(this).closest(".product-detail");
            }
            $(".pdp-flag").empty();
            variantPid = $(this).attr("data-variantpid");
            attributeSelect($(this).attr("data-url"), $productContainer);
            if ($("#regionSelect").length > 0) {
                $('.stores-container').empty();
                $('#regionSelect').val("");
                $('#district').prop('disabled', true);
                $('#district').val("");
                $('#regionSelect , #district').parent().removeClass("moveup-label");
                $(".store-time , .no-store-msg").hide();
            }
        });

        $(document).on('click', function(event) {
            if ($(event.target).closest('#quickViewModal').length) {
                setTimeout(function () {
                    checkSelectedPDP();
                },1000);
            }
        });
    },

    selectAttribute: function () {
        $(document).on("click", ".js-attribute-selector", function (e) {
            e.preventDefault();

            var $productContainer = $(this).closest(".set-item");
            if (!$productContainer.length) {
                $productContainer = $(this).closest(".product-detail");
            }
            attributeSelect(e.currentTarget.value, $productContainer);
            $(this).parent().find(".attr-error-message").hide();
            if ($(".attributes .attribute").find("button.selected").length == 1) {
                $(".attr-error-message").hide();
            }
            $(".qty_error_msg").addClass("d-none"); 
            if ($("#regionSelect").length > 0) {
                var selectedFromDiv1 = false;
                var selectedFromDiv2 = false;
                var parentDiv = $(this).closest('div').parent().attr('class');

                // Check for size-block div (div1)
                if (parentDiv.includes('size-block')) {
                    $('.size-block .attribute-selector-button').removeClass('selected');
                    $(this).addClass('selected');
                    selectedFromDiv1 = true;
                    if ($(".size2-block").find("button.selected").length){
                        selectedFromDiv2 = true;
                    }
                    $(".size-block .please-select").hide();
                    $('.stores-container').empty();
                    $('#regionSelect').val("");
                    $('#district').prop('disabled', true);
                    $('#district').val(" ");
                    $('#regionSelect , #district').parent().removeClass("moveup-label");
                   $(".store-time , .no-store-msg").hide();
                } 
                // Check for size2-block div (div2)
                else if (parentDiv.includes('size2-block')) {
                    $('.size2-block .attribute-selector-button').removeClass('selected');
                    $(this).addClass('selected');
                    if ($(".size-block").find("button.selected").length){
                        selectedFromDiv1 = true;
                    }
                    selectedFromDiv2 = true;
                    $(".size2-block .please-select").hide();
                }

                // Enable input field only if a button is selected from both div1 and div2
                if ($(".size2-block").is(':visible')) {
                    if ($(".size2-block").find("button").length > 1) {
                        if (selectedFromDiv1 && selectedFromDiv2) {
                            $('#regionSelect').prop('disabled', false);
                        } else {
                            $('#regionSelect').prop('disabled', true);
                        }
                    }
                    else {
                        $('#regionSelect').prop('disabled', false);
                    } 
                } else {
                    $('#regionSelect').prop('disabled', false);
                } 
            }
        });

        $(document).ready(function () {
            $('#regionSelectBopis').on('change', function () {
                var selectedValue = $(this).val();
                 
                if (selectedValue !== null) {
                    $(this).closest('.form-group').addClass('moveup-label-bopis'); // Move label up
                } else {
                    $(this).closest('.form-group').removeClass('moveup-label-bopis'); // Reset label position
                }
            });
            if ($(".selected-refinement").length > 0) {
                $(".search-applied-container").addClass("callinout");
            } else {
                $(".search-applied-container").removeClass("callinout");
            }

            if ($(".search-result-section").length > 0) {
                $(".search-applied-container").addClass("searhcheck");
            } else {
                $(".search-applied-container").removeClass("searhcheck");
            }

            var headingElement = $(".marketing-heading");
            var headingHtml = headingElement.length > 0 ? headingElement.html() : "";
            var headingText = headingHtml ? headingHtml.trim().replace(/\s+/g, "") : "";
            if (headingText.length === 0) {
                $(".search-results > .row").addClass("marketingzero"); 
            } else {
                $(".search-results > .row").removeClass("marketingzero");
            }


            $('.custom-qty-dropdown').each(function () {
                const $wrapper = $(this);
                const $select = $wrapper.find('select');
                const $list = $wrapper.find('.custom-qty-list');
                const $selected = $wrapper.find('.selected-value');
        
                 
                $select.find('option').each(function () {
                    const value = $(this).val();
                    const text = $(this).text();
                    const isSelected = $(this).is(':selected');
        
                    const li = $('<li>').text(text).attr('data-value', value);
        
                    if (isSelected) {
                        li.addClass('active');
                        $selected.text(text);
                    }
        
                    $list.append(li);
                });
            });
        
            // Toggle dropdown
            $(document).on('click', '.custom-qty-selected', function () {
                $(this).parent().toggleClass('open');
            });
        
            
            $(document).on('click', '.custom-qty-list li', function () {
                const $li = $(this);
                const value = $li.data('value');
                const $wrapper = $li.closest('.custom-qty-dropdown');
        
                 
                $wrapper.find('li').removeClass('active');
                $li.addClass('active');
                $wrapper.find('.selected-value').text(value);
        
                
                const $select = $wrapper.find('select');
                $select.val(value).trigger('change');
        
                $wrapper.removeClass('open');
            });
        
             
            $(document).on('click', function (e) {
                if (!$(e.target).closest('.custom-qty-dropdown').length) {
                    $('.custom-qty-dropdown').removeClass('open');
                }
            });
        });

        function appendOverlayBadge() { 
            const $badge = $(".overlay-badge.br-bgcolor");

            const $carouselFirstImage =
                $(".br-img-pdp .br-carousel.main-images .product-image").first();

            const $tileFirstImage =
                $(".br-img-pdp .product-image-tile .product-image").first();

            if ($badge.length) { 
                if ($carouselFirstImage.length) {
                    $badge.prependTo($carouselFirstImage);
                }

                if ($tileFirstImage.length) {
                    $badge.clone(true, true).prependTo($tileFirstImage);
                }
            }
        }
 
        setTimeout(appendOverlayBadge, 3000);
        
                
    

        if ($(window).width() > 768) { 
            $('#showMobileCart').empty(); // Clear the content for desktop
        }
        getComingSoonValue();
        if ($(window).width() < 769) { 
            $('#showDesktopCart').empty(); // Clear the content for desktop
        }
        
        window.addEventListener("load", function () {
            updateDefaultVariationSelection();
        });
        $(document).on("click", ".color-attribute", function () {
            var inventory = $(this).attr("data-inventory-url");
            $(".store-inventory a").attr("href", inventory);
        });
    },

    availability: function () {
        $(document).on("change", ".quantity-select", function (e) {
            e.preventDefault();

            var $productContainer = $(this).closest(".product-detail");
            if (!$productContainer.length) {
                $productContainer = $(this).closest(".modal-content").find(".product-quickview");
            }

            if ($(".bundle-items", $productContainer).length === 0) {
                attributeSelect($(e.currentTarget).find("option:selected").data("url"),
                    $productContainer);
            }
        });

        $('.attributeslengthJS button').each(function() {
            var buttonContent = $(this).html().trim().replace(/\s+/g, '');  // Get and clean up button content
            if (buttonContent.length > 4) {  // If content length is more than 5
              $(this).addClass('longTextJS');  // Add class
            }
        });

        $(document).on("click", ".js-attribute-selector ", function () { 
            if ($(".js-attribute-selector").hasClass("selected")) {
                $(".brPDP .quantity-select, .brPDP .custom-qty-dropdown").show();
            } else {
                $("brPDP .quantity-select, .brPDP .custom-qty-dropdown").hide();
            }
        });
    },

    addToCart: function () {
        $(document).on("click", "button.add-to-cart, button.add-to-cart-global", function () {
            var addToCartUrl;
            var pid;
            var pidsObj;
            var setPids;
            var tokenValue;

            $("body").trigger("product:beforeAddToCart", this);

            if ($(".set-items").length && $(this).hasClass("add-to-cart-global")) {
                setPids = [];

                $(".product-detail").each(function () {
                    if (!$(this).hasClass("product-set-detail")) {
                        setPids.push({
                            pid: $(this).find(".product-id").text(),
                            qty: $(this).find(".quantity-select").val(),
                            options: getOptions($(this))
                        });
                    }
                });
                pidsObj = JSON.stringify(setPids);
            }

            pid = getPidValue($(this));
            var isFavoriteItem = $(this).hasClass("btn-move-to-bag");

            var $productContainer = $(this).closest(".product-detail");
            if (!$productContainer.length) {
                $productContainer = $(this).closest(".quick-view-dialog").find(".product-detail");
            }
            var isSaveLater = $(this).data("savelater") ? $(this).data("savelater") : false;
            addToCartUrl = getAddToCartUrl();
            tokenValue  = $(".api-true.tracking-consent").attr("data-token");
            var selectedProductCard = $(this).closest('.product-info.save-later-product-detail');
            var brand = selectedProductCard.hasClass('has-gap') ? 'GAP' : 'BR';
            var storeId = $('#selected-store-name').data('storeid');
            var isBopisStoreSelected = storeId ? true : false;

            var form = {
                pid: pid,
                pidsObj: pidsObj,
                childProducts: getChildProducts(),
                quantity: getQuantitySelected($(this)),
                isSaveLater : isSaveLater,
                csrf_token: tokenValue,
                storeId: storeId,
                brand: brand
            };

            if (!$(".bundle-item").length) {
                form.options = getOptions($productContainer);
            }

            $(this).trigger("updateAddToCartFormData", form);

            var selectedSize = $productContainer.find(".size-block").find("button.selected").length;
            var selectedLength = $productContainer.find(".size2-block").find("button.selected").length;
            var errorMessages = [];

            if ($productContainer.find(".size-block").length) {
                if (!selectedSize == 1) {
                    if(!$("#quickViewModal").is(":visible")) {
                        $('html,body').animate({scrollTop: $(".attributes").offset().top}, 'slow');
                    }
                    $productContainer.find(".size-block .attr-error-message").show();
                    errorMessages.push('0');
                }
            }
            
            if ($productContainer.find(".size2-block").length) {
                if (!selectedLength == 1) {
                    if(!$("#quickViewModal").is(":visible")) {
                        $('html,body').animate({scrollTop: $(".attributes").offset().top}, 'slow');
                    }
                    $productContainer.find(".size2-block .attr-error-message").show();
                    errorMessages.push('1');
                }
            }

            // Display the error messages
             
            if (errorMessages.length > 0) {
                if (pageLanguage && pageLanguage.toLowerCase() === 'en') {
                    getComingSoonValue();
                    $(".product-details-block button.add-to-cart").text("Select size");
                } else {
                    $(".product-details-block button.add-to-cart").text("サイズを選択");
                    getComingSoonValue();
                }
                $.spinner().stop();
            } else {
                if (addToCartUrl) {
                    $.ajax({
                        url: addToCartUrl,
                        method: "POST",
                        data: form,
                        success: function (data) {
                            if (data.error) {
                                //show quantity error message
                                $.spinner().stop();    
                                $(".qty_error_msg").html(data.message);
                                $(".qty_error_msg").removeClass("d-none");            
                            } else {
                                data.favorite = isFavoriteItem;
                                handlePostCartAdd(data);
                                $("body").trigger("product:afterAddToCart", data);
                                $.spinner().stop();
                                miniCartReportingUrl(data.reportingURL);

                                if (isSaveLater) {
                                    $(".save-for-later-wrapper").empty().append(data.saveLaterHtml);
                                    $(".card-product-info-wrapper").empty().append(data.productLineItemHtml);
                                    $(".js-cart-summary").empty().append(data.cartSummaryHtml);
                                    $(".empty-cart-wrapper").addClass("d-none");
                                    $(".totals").removeClass("d-none");

                                    if ($(".card-product-info-wrapper")) {
                                        $(".card-product-info-wrapper").empty().append(data.productLineItemHtml);
                                        $(".empty-cart-wrapper").addClass("d-none");
                                    }

                                    $("body").trigger("product:afterAddToCart", data);
                                }
                                if (data) {
                                    data.prodName ? $(".prod-name").text(data.prodName) : "";
                                    data.prodColor ? $(".prod-color").text(data.prodColor) : "";
                                    data.prodSize ? $(".prod-size").text(data.prodSize) : "";
                                    data.prodQty ? $(".prod-quantity").text(data.prodQty) : "";
                                    if ($(".hasRange").val() && $(".swatches-group .swatches-pricing").length) {
                                        $(".prod-price").html($(".color-block .swatches-group-items .swatch-circle.selected").closest(".swatches-group").find(".swatches-pricing").html());
                                    }                            
                                    else {
                                        data.prodPrice ? $(".prod-price").html($(".pricing-rating-container .prices").html()) : "";
                                    }
                                    if ($(".hasRange").val() && $(".swatches-group .swatches-pricing").length && $(".color-block").length == 0) {
                                        $(".prod-price").html($(".swatches-group-items .swatch-circle.selected").closest(".swatches-group").find(".swatches-pricing").html());
                                    } else if ($(".pricing-rating-container").length == 0) {
                                        data.prodPrice ? $(".prod-price").html($(".prices .price").html()) : "";
                                    }	
                                    data.prodListPrice ? $(".prod-listPrice").text(data.prodListPrice) : "";
                                    data.cart.totals ? $(".prod-prodGrandTotal").text(data.cart.totals.grandTotal) : "";
                                    data.imageUrl ? $(".prod-url").attr("src", data.imageUrl) : "";
                                    data.quantityTotal ? $(".prod-quantityTotal").text(data.quantityTotal) : "";                        
                                    if (data.prodListPrice) {
                                        $(".prod-details .price").addClass("sale-price");
                                    }
                                    $(".freeShippingAmount").text(data.freeShippingAmount);
                                    $(".balance_amount").text(data.balance_amount);
                                    var shippingCost = 0;
                                    var freeShippingThreshold = data.freeShippingThreshold;
                                    var totalPrice = data.merchandizeTotalPrice;
                                    $(".free_shipping_value_popup").text(data.freeShippingAmount); 
                                    changeSliderBar(freeShippingThreshold, totalPrice, shippingCost);

                                    data.cart.items.forEach(item => {
                                        const grossPromotionPrice = item?.priceTotal?.grossPromotionPrice;
                                        if (grossPromotionPrice) {
                                            const className = `total-promotion-price-${item.UUID}`;
                                            const promoEl = document.querySelector(`.${className}`);
                                            if (promoEl) {
                                                promoEl.classList.remove('d-none');
                                            }
                                        }
                                    });
                                }
                                if ($(".add-to-cart").hasClass("shoplook-add-to-cart")) {
                                    $(".product-details-block button.add-to-cart").text("カートに追加しました").addClass("added-to-cart");
                                } else {
                                    $(".add-to-cart-modal").trigger("click");
                                    $(".add-to-cart-modal-container").appendTo("body");
                                }

                                if(data.summary && data.summary.storeId) {
                                    var maxQuantityErrorMsg = $('.no-quantity-message');
                                    //$('.pli-fulfillment.delivery-options').removeClass('d-none');
                                    $('.stock-availability-message').text(`${data.summary.totalSkus} 点中 ${data.summary.inStockCount} 点 店舗受け取り可能`);
                                    // updateBopisAvailability(data.summary);
                                    $('.pli-radio-pickup-store-name').text(`${data.summary.storeInfo.name} 店で受け取り`);
                                    var currentProduct = Object.values(data.summary.lineItems).find(item => item.productId == pid);
                                    var availableQty = currentProduct ? currentProduct.availableQty : null;
                                    var maxQtyCount = maxQuantityErrorMsg.data('maxqtycount');
                                    if (maxQtyCount <= availableQty) {
                                        maxQuantityErrorMsg.addClass('d-none');
                                    }
                                }
                                if (isSaveLater && isBopisStoreSelected) {
                                    location.reload();
                                }
                            }
                        },
                        error: function (data) {
                            $.spinner().stop();
                            if (data.responseJSON) {
                                window.location.href = data.responseJSON.redirectUrl;
                            }
                        }
                    });
                    var $slider = $(".add-to-cart-modal-carousel-quickview .glide-slides");
                    var recom_slider_content = $("#quickview-recommend-addtocart-modal");
                    $("#addToCartSuccess").on("shown.bs.modal", function () {

                        $("#modal-recomm").append(recom_slider_content);
                        $("#quickview-recommend-addtocart-modal").removeAttr("hidden");
                        $(window).resize();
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
                        $(".prices-add-to-cart-actions").removeClass("sticky-bottom");
                    });
                    $("#addToCartSuccess").on("hidden.bs.modal", function () {
                        $(".recom-return-back").append(recom_slider_content);
                        $(".prices-add-to-cart-actions").addClass("sticky-bottom");
                    });
                }
            }
        });
    },
    selectBonusProduct: function () {
        $(document).on("click", ".select-bonus-product", function () {
            var $choiceOfBonusProduct = $(this).parents(".choice-of-bonus-product");
            var pid = $(this).data("pid");
            var maxPids = $(".choose-bonus-product-dialog").data("total-qty");
            var submittedQty = parseInt($choiceOfBonusProduct.find(".bonus-quantity-select").val(), 10);
            var totalQty = 0;
            $.each($("#chooseBonusProductModal .selected-bonus-products .selected-pid"), function () {
                totalQty += $(this).data("qty");
            });
            totalQty += submittedQty;
            var optionID = $choiceOfBonusProduct.find(".product-option").data("option-id");
            var valueId = $choiceOfBonusProduct.find(".options-select option:selected").data("valueId");
            if (totalQty <= maxPids) {
                var selectedBonusProductHtml = ""
                + "<div class=\"selected-pid row\" "
                + "data-pid=\"" + pid + "\""
                + "data-qty=\"" + submittedQty + "\""
                + "data-optionID=\"" + (optionID || "") + "\""
                + "data-option-selected-value=\"" + (valueId || "") + "\""
                + ">"
                + "<div class=\"col-sm-11 col-9 bonus-product-name\" >"
                + $choiceOfBonusProduct.find(".product-name").html()
                + "</div>"
                + "<div class=\"col-1\"><i class=\"fa fa-times\" aria-hidden=\"true\"></i></div>"
                + "</div>"
                ;
                $("#chooseBonusProductModal .selected-bonus-products").append(selectedBonusProductHtml);
                $(".pre-cart-products").html(totalQty);
                $(".selected-bonus-products .bonus-summary").removeClass("alert-danger");
            } else {
                $(".selected-bonus-products .bonus-summary").addClass("alert-danger");
            }
        });
    },
    removeBonusProduct: function () {
        $(document).on("click", ".selected-pid", function () {
            $(this).remove();
            var $selected = $("#chooseBonusProductModal .selected-bonus-products .selected-pid");
            var count = 0;
            if ($selected.length) {
                $selected.each(function () {
                    count += parseInt($(this).data("qty"), 10);
                });
            }

            $(".pre-cart-products").html(count);
            $(".selected-bonus-products .bonus-summary").removeClass("alert-danger");
        });
    },
    enableBonusProductSelection: function () {
        $("body").on("bonusproduct:updateSelectButton", function (e, response) {
            $("button.select-bonus-product", response.$productContainer).attr("disabled",
                (!response.product.readyToOrder || !response.product.available));
            var pid = response.product.id;
            $("button.select-bonus-product", response.$productContainer).data("pid", pid);
        });
    },
    showMoreBonusProducts: function () {
        $(document).on("click", ".show-more-bonus-products", function () {
            var url = $(this).data("url");
            $(".modal-content").spinner().start();
            $.ajax({
                url: url,
                method: "GET",
                success: function (html) {
                    var parsedHtml = parseHtml(html);
                    $(".modal-body").append(parsedHtml.body);
                    $(".show-more-bonus-products:first").remove();
                    $(".modal-content").spinner().stop();
                },
                error: function () {
                    $(".modal-content").spinner().stop();
                }
            });
        });
    },
    addBonusProductsToCart: function () {
        $(document).on("click", ".add-bonus-products", function () {
            var $readyToOrderBonusProducts = $(".choose-bonus-product-dialog .selected-pid");
            var queryString = "?pids=";
            var url = $(".choose-bonus-product-dialog").data("addtocarturl");
            var pidsObject = {
                bonusProducts: []
            };

            $.each($readyToOrderBonusProducts, function () {
                var qtyOption =
                    parseInt($(this)
                        .data("qty"), 10);

                var option = null;
                if (qtyOption > 0) {
                    if ($(this).data("optionid") && $(this).data("option-selected-value")) {
                        option = {};
                        option.optionId = $(this).data("optionid");
                        option.productId = $(this).data("pid");
                        option.selectedValueId = $(this).data("option-selected-value");
                    }
                    pidsObject.bonusProducts.push({
                        pid: $(this).data("pid"),
                        qty: qtyOption,
                        options: [option]
                    });
                    pidsObject.totalQty = parseInt($(".pre-cart-products").html(), 10);
                }
            });
            queryString += JSON.stringify(pidsObject);
            queryString = queryString + "&uuid=" + $(".choose-bonus-product-dialog").data("uuid");
            queryString = queryString + "&pliuuid=" + $(".choose-bonus-product-dialog").data("pliuuid");
            $.spinner().start();
            $.ajax({
                url: url + queryString,
                method: "POST",
                success: function (data) {
                    $.spinner().stop();
                    if (data.error) {
                        $("#chooseBonusProductModal").modal("hide");
                        if ($(".add-to-cart-messages").length === 0) {
                            $("body").append("<div class=\"add-to-cart-messages\"></div>");
                        }
                        $(".add-to-cart-messages").append(
                            "<div class=\"alert alert-danger add-to-basket-alert text-center\""
                            + " role=\"alert\">"
                            + data.errorMessage + "</div>"
                        );
                        setTimeout(function () {
                            $(".add-to-basket-alert").remove();
                        }, 3000);
                    } else {
                        $(".configure-bonus-product-attributes").html(data);
                        $(".bonus-products-step2").removeClass("hidden-xl-down");
                        $("#chooseBonusProductModal").modal("hide");

                        if ($(".add-to-cart-messages").length === 0) {
                            $("body").append("<div class=\"add-to-cart-messages\"></div>");
                        }
                        $(".minicart-quantity").html(data.totalQty);
                        $(".add-to-cart-messages").append(
                            "<div class=\"alert alert-success add-to-basket-alert text-center\""
                            + " role=\"alert\">"
                            + data.msgSuccess + "</div>"
                        );
                        setTimeout(function () {
                            $(".add-to-basket-alert").remove();
                            if ($(".cart-page").length) {
                                location.reload();
                            }
                        }, 1500);
                    }
                },
                error: function () {
                    $.spinner().stop();
                }
            });
        });
    },
    normalizeAttributeWidths: normalizeAttributeWidths,

    getPidValue: getPidValue,
    getQuantitySelected: getQuantitySelected,
    generatePDF: generatePDF,
    generatePDFGuest: generatePDFGuest,
    miniCartReportingUrl: miniCartReportingUrl
};
