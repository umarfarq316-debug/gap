"use strict";
/**
 * @module cart.js
 * module contains UI logic for cart pages
 */
var base = require("../product/base");
var focusHelper = require("base/components/focus");
var toggleElement = require("../components/toggleElement");
var frontendUtils = require("../util/frontendUtils");

/**
 * appends params to a url
 * @param {string} url - Original url
 * @param {Object} params - Parameters to append
 * @returns {string} result url with appended parameters
 */
function appendToUrl(url, params) {
    var newUrl = url;

    newUrl += (newUrl.indexOf("?") !== -1 ? "&" : "?") + Object.keys(params).map(function (key) {
        return key + "=" + encodeURIComponent(params[key]);
    }).join("&");

    return newUrl;
}

/**
 * Shows or hides the store Lookup section based on the number of items in the basket.
 * If the number of items exceeds the maximum allowed BOPIS quantity, displays an error message.
 *
 * @param {number|string} numOfItems - The number of items currently in the basket
 */
function toggleStoreSection(numOfItems) {
        numOfItems = parseInt(numOfItems, 10) || 0;
        // Get max BOPIS qty from hidden input
        var bopisMaxInput = document.getElementById('bopisMaxQty');
        var maxBopisQty = bopisMaxInput ? parseInt(bopisMaxInput.value, 10) : 20;
        var $bopisStoreSelectorContainer = $('.bopisTabCartTop');
        var $selectedStoreDetails = $('.js-bopis-selected-store-details');
        var $bopisSections = $('.bopisTabCartTop, .bopis-selected-store-details');
        var $errorText = $('.errorqty-text');
        if ($bopisSections.length && $errorText.length) {
            if (numOfItems <= maxBopisQty) {
                $errorText.addClass('d-none');
                $bopisStoreSelectorContainer.removeClass('d-none');
                $selectedStoreDetails.removeClass('d-none');
            } else {
                $errorText.removeClass('d-none');
                $bopisStoreSelectorContainer.addClass('d-none');
                $selectedStoreDetails.addClass('d-none');
            }
        }
    }

/*
* Returns the effective available stock for a product, using max(BOPIS, delivery)
*/
function getEffectiveStock($element) {
    var bopisStock = parseInt($element.data("item-bopis-stock-level"));
    var deliveryStock = parseInt($element.data("item-stock-level"));

    var hasBopis = !isNaN(bopisStock);
    var hasDelivery = !isNaN(deliveryStock);

    if (hasBopis && hasDelivery) {
        return Math.max(bopisStock, deliveryStock);
    }
    if (hasBopis) {
        return bopisStock;
    }
    if (hasDelivery) {
        return deliveryStock;
    }

    return 0;
}

function addBopisStockForLineItems(bopisData) {
    if (!bopisData || !bopisData.lineItems) return;

    const storeId = bopisData.storeId;
    const storeKey = `data-item-bopis-stock-level`;
    const storeIdKey = `data-bopis-store-id`;

    Object.keys(bopisData.lineItems).forEach(uuid => {
        const lineItem = bopisData.lineItems[uuid];

        // Desktop + mobile: minus/plus buttons and input/select
        const minusBtns = document.querySelectorAll(`.minus-btn[data-uuid='${uuid}']`);
        const plusBtns = document.querySelectorAll(`.plus-btn[data-uuid='${uuid}']`);
        const qtyInputs = document.querySelectorAll(`.q-input[data-uuid='${uuid}']`);
        const qtySelects = document.querySelectorAll(`select[data-uuid='${uuid}']`);

        [...minusBtns, ...plusBtns, ...qtyInputs, ...qtySelects].forEach(el => {
            el.setAttribute(storeKey, lineItem.availableQty);
            el.setAttribute(storeIdKey, storeId);
        });
    });
}

/**
 * Checks whether the basket is valid. if invalid displays error message and disables
 * checkout button
 * @param {Object} data - AJAX response from the server
 */
function validateBasket(data) {
    if (data.valid.error) {
        if (data.valid.message) {
            var errorHtml = "<div class='alert alert-danger alert-dismissible valid-cart-error " +
                "fade show' role='alert'>" +
                "<button type='button' class='close' data-dismiss='alert' aria-label='Close'>" +
                "<span aria-hidden='true'>&times;</span>" +
                "</button>" + data.valid.message + "</div>";
            $(".cart-error").append(errorHtml);
        } else {
            $(".cart").empty().append("<div class='row'> " +
                "<div class='col-12 text-center'> " +
                "<h1>" + data.resources.emptyCartMsg + "</h1> " +
                "</div> " +
                "</div>"
            );
            $(".number-of-items").empty().append(data.resources.numberOfItems);
            $(".minicart-quantity").empty().append(data.numItems);
            $(".minicart-link").attr({
                "aria-label": data.resources.minicartCountOfItems,
                title: data.resources.minicartCountOfItems
            });
            $(".minicart .popover").empty();
            $(".minicart .popover").removeClass("show");
        }

        $(".checkout-btn").addClass("disabled");
    } else {
        $(".checkout-btn").removeClass("disabled");
    }
    // To show / hide the Store Lookup modal in cart page.
    var numOfItems = data?.numItems ?? data?.basket?.numItems;
    if (numOfItems !== undefined && numOfItems !== null) {
        toggleStoreSection(numOfItems);
    }
}

/**
 * re-renders the order totals and the number of items in the cart
 * @param {Object} data - AJAX response from the server
 */
function updateCartTotals(data) {
    $(".number-of-items").empty().append(data.resources.numberOfItems);
    $(".shipping-cost").empty().append(data.totals.totalShippingCost);
    $(".tax-total").empty().append(data.totals.totalTax);
    $(".grand-total, .grand-total-top .total-value , .total-amount").empty().append(data.totals.grandTotal);
    $(".sub-total").empty().append(data.totals.subTotal);
    $(".grand-total-price .merchant-total").empty().append(data.totals.grandTotal);
    $(".minicart-quantity").empty().append(data.numItems);
    $(".minicart-link").attr({
        "aria-label": data.resources.minicartCountOfItems,
        title: data.resources.minicartCountOfItems
    });
    if (data.totals.orderLevelDiscountTotal.value > 0) {
        $(".order-discount").removeClass("d-none");
        $(".order-discount-total").empty()
            .append("- " + data.totals.orderLevelDiscountTotal.formatted);
        $(".order-level-callout").empty().append(data.totals.orderLevelPromoCallout);
    } else {
        $(".order-discount").addClass("d-none");
    }

    if (data.totals && data.totals.giftCardAmount !== undefined) {
        var giftCardAmountValue = parseInt(data.totals.giftCardAmount.replace(/[^\d]/g, ''), 10) || 0;
        if (giftCardAmountValue > 0) {
            $(".giftcard-summary-total").removeClass("d-none");
        } else {
            $(".giftcard-summary-total").addClass("d-none");
        }
        
        $(".giftcard-amount").empty().append(data.totals.giftCardAmount);
        if (data.totals.differencePayment !== undefined) {
            $(".difference-payment-amount").empty().append(data.totals.differencePayment);
            var remainingBalanceValue = parseInt(data.totals.differencePayment.replace(/[^\d]/g, ''), 10) || 0;
            $(".checkout-gift-card-section").attr("data-remainingamountaftergiftcard", remainingBalanceValue);
        }
    }

    if (data.giftDetails && Array.isArray(data.giftDetails)) {
        data.giftDetails.forEach(function (giftCard) {
            $(".gift-card-details[data-uuid='" + giftCard.uuid + "'] .gift-card-value").empty().append(giftCard.amount);
        });
    }

    var shippingTotal = parseInt(data.totals.totalShippingCost.substring(1).split(",").join("").trim(), 10);

    var $shippingTotalCtnr = $(".shipping-discount");
    var $shippingDiscountInfo = $(".shipping-discount .info");

    $(".free-shipping-qualified").addClass("d-none");
    $(".shipping-discount-total").empty();
    $shippingDiscountInfo.removeClass("d-none");
    $shippingDiscountInfo.empty().html(
        "<p class=\"text-right label-value\">" +
            data.totals.totalShippingCost +
        "</p>"
    );

    if (data.totals.shippingLevelDiscountTotal.value > 0 && shippingTotal > 0) {
        $shippingTotalCtnr.removeClass("hide-shipping-discount");
        $(".shipping-discount-total").append("- " +
            data.totals.shippingLevelDiscountTotal.formatted);
    } else {
        $shippingTotalCtnr.addClass("hide-shipping-discount");
        if (shippingTotal == 0) {
            $(".free-shipping-qualified").removeClass("d-none");
            $shippingDiscountInfo.addClass("d-none");
        }
    }
    data.items.forEach(function (item) {
        if (data.totals.orderLevelDiscountTotal.value > 0) {
            $(".coupons-and-promos").empty().append(data.totals.discountsHtml);
        }
        if (item.renderedPromotions) {
            $(".item-" + item.UUID).empty().append(item.renderedPromotions);
        } else {
            $(".item-" + item.UUID).empty();
        }
        $(".uuid-" + item.UUID + " .unit-price").empty().append(item.renderedPrice);
        $(".line-item-price-" + item.UUID + " .unit-price").empty().append(item.renderedPrice);
        $(".item-total-" + item.UUID).empty().append(item.priceTotal.renderedPrice);
        $(".newquantity-" + item.UUID + " input").val(item.quantity);
        if (item.quantity <= item.quantityOptions.maxOrderQuantity) {
            $(".checkout-submit a, .sticky-footer .proceed-checkout a, .dw-apple-pay-button").removeClass("disabled");
            $(".newquantity-" + item.UUID).parent().find(".q-error-message").hide();
        }
        if (item.quantity <= item.lowStockWarning.itemStockLevel) {
            $(".checkout-submit a, .sticky-footer .proceed-checkout a, .dw-apple-pay-button").removeClass("disabled");
            $(".newquantity-" + item.UUID).parent().find(".no-quantity-message").hide();
        }
        if (item.priceTotal.grossPromotionPrice) {
            $(".total-promotion-price-" + item.UUID).removeClass("d-none");
            $(".label-saving-cart-" + item.UUID).empty().append(item.priceTotal.savingLabel);
            $(".gross-saving-cart-" + item.UUID).empty().append("- " +item.priceTotal.grossPromotionPrice);
            if ($(".item-total-" + item.UUID).data("ischeckout")) {
                $(".promo-main-" + item.UUID).removeClass("d-none");
                $(".label-saving-" + item.UUID).empty().append(item.priceTotal.savingLabel);
                $(".gross-saving-" + item.UUID).empty().append("- "+item.priceTotal.grossPromotionPrice);
                $(".total-promotion-price-" + item.UUID).empty();
            }
        } else {
            $(".total-promotion-price-" + item.UUID).addClass("d-none");
            $(".promo-main-" + item.UUID).addClass("d-none");
        }
    });

    // Add ellipsis to promo message if promo message exceeds 17 full width letters
    $(".call-out-message, .coupon-promotion-relationship li, .order-level-callout p").each(function () {
        let trimLength = $(".cart-page").data("promo-callout-length");
        console.log(trimLength);
        let normalized = trimNormalizeSlice($(this).html(), trimLength ? trimLength : 34);

        if (trimLength) {
            $(this).html(normalized.length == trimLength ? normalized + "..." : normalized);
        } else {
            $(this).html(normalized.length > 32 ? normalized + "..." : normalized);
        }
    });

    // on cart page loads
    var InerrorMessageOne = $(".q-error-message");
    var InerrorMessageTwo = $(".no-quantity-message");
    if ((InerrorMessageOne).is(":visible") || (InerrorMessageTwo).is(":visible")) {
        $(".checkout-submit a, .sticky-footer .proceed-checkout a, .dw-apple-pay-button").addClass("disabled");
    }
}

/**
 * re-renders the order totals and the number of items in the cart
 * @param {Object} message - Error message to display
 */
function createErrorNotification(message) {
    var errorHtml = "<div class='alert alert-danger alert-dismissible valid-cart-error " +
        "fade show' role='alert'>" +
        "<button type='button' class='close' data-dismiss='alert' aria-label='Close'>" +
        "<span aria-hidden='true'>&times;</span>" +
        "</button>" + message + "</div>";

    $(".cart-error").append(errorHtml);
}

/**
 * re-renders the approaching discount messages
 * @param {Object} approachingDiscounts - updated approaching discounts for the cart
 */
function updateApproachingDiscounts(approachingDiscounts) {
    var html = "";
    $(".approaching-discounts").empty();
    if (approachingDiscounts.length > 0) {
        approachingDiscounts.forEach(function (item) {
            html += "<div class='single-approaching-discount text-center'>"
                + item.discountMsg + "</div>";
        });
    }
    $(".approaching-discounts").append(html);
}

/**
 * Updates the availability of a product line item
 * @param {Object} data - AJAX response from the server
 * @param {string} uuid - The uuid of the product line item to update
 */
function updateAvailability(data, uuid) {
    var lineItem;
    var messages = "";

    for (var i = 0; i < data.items.length; i++) {
        if (data.items[i].UUID === uuid) {
            lineItem = data.items[i];
            break;
        }
    }

    if (lineItem != null) {
        $(".availability-" + lineItem.UUID).empty();

        if (lineItem.availability) {
            if (lineItem.availability.messages) {
                lineItem.availability.messages.forEach(function (message) {
                    messages += "<p class='line-item-attributes'>" + message + "</p>";
                });
            }

            if (lineItem.availability.inStockDate) {
                messages += "<p class='line-item-attributes line-item-instock-date'>"
                    + lineItem.availability.inStockDate
                    + "</p>";
            }
        }

        $(".availability-" + lineItem.UUID).html(messages);
    }
}

/**
 * Finds an element in the array that matches search parameter
 * @param {array} array - array of items to search
 * @param {function} match - function that takes an element and returns a boolean indicating if the match is made
 * @returns {Object|null} - returns an element of the array that matched the query.
 */
function findItem(array, match) { // eslint-disable-line no-unused-vars
    for (var i = 0, l = array.length; i < l; i++) {
        if (match.call(this, array[i])) {
            return array[i];
        }
    }
    return null;
}

/**
 * Updates details of a product line item
 * @param {Object} data - AJAX response from the server
 * @param {string} uuid - The uuid of the product line item to update
 */
function updateProductDetails(data, uuid) {
    $(".card.product-info.uuid-" + uuid).replaceWith(data.renderedTemplate);
}

/**
 * Generates the modal window on the first call.
 *
 */
function getModalHtmlElement() {
    if ($("#editProductModal").length !== 0) {
        $("#editProductModal").remove();
    }
    var htmlString = "<!-- Modal -->"
        + "<div class='modal fade' id='editProductModal' tabindex='-1' role='dialog'>"
        + "<span class='enter-message sr-only' ></span>"
        + "<div class='modal-dialog quick-view-dialog'>"
        + "<!-- Modal content-->"
        + "<div class='modal-content'>"
        + "<div class='modal-header'>"
        + "    <button type='button' class='close pull-right' data-dismiss='modal'>"
        + "        <span aria-hidden='true'>&times;</span>"
        + "        <span class='sr-only'> </span>"
        + "    </button>"
        + "</div>"
        + "<div class='modal-body'></div>"
        + "<div class='modal-footer'></div>"
        + "</div>"
        + "</div>"
        + "</div>";
    $("body").append(htmlString);
}

/**
 * Parses the html for a modal window
 * @param {string} html - representing the body and footer of the modal window
 *
 * @return {Object} - Object with properties body and footer.
 */
function parseHtml(html) {
    var $html = $("<div>").append($.parseHTML(html));

    var body = $html.find(".product-quickview");
    var footer = $html.find(".modal-footer").children();

    return { body: body, footer: footer };
}

/**
 * replaces the content in the modal window for product variation to be edited.
 * @param {string} editProductUrl - url to be used to retrieve a new product model
 */
function fillModalElement(editProductUrl) {
    $(".modal-body").spinner().start();
    $.ajax({
        url: editProductUrl,
        method: "GET",
        dataType: "json",
        success: function (data) {
            var parsedHtml = parseHtml(data.renderedTemplate);

            $("#editProductModal .modal-body").empty();
            $("#editProductModal .modal-body").html(parsedHtml.body);
            $("#editProductModal .modal-footer").html(parsedHtml.footer);
            $("#editProductModal .modal-header .close .sr-only").text(data.closeButtonText);
            $("#editProductModal .enter-message").text(data.enterDialogMessage);
            $("#editProductModal").modal("show");
            $("body").trigger("editproductmodal:ready");
            $.spinner().stop();
        },
        error: function () {
            $.spinner().stop();
        }
    });
}

/**
 * replace content of modal
 * @param {string} actionUrl - url to be used to remove product
 * @param {string} productID - pid
 * @param {string} productName - product name
 * @param {string} uuid - uuid
 */
function confirmDelete(actionUrl, productID, productName, uuid) {
    $(".cart-delete-confirmation-btn").each(function () {
        var $deleteConfirmBtn = $(this);
        var $productToRemoveSpan = $(".product-to-remove");

        if (!$deleteConfirmBtn.data("savelater")) {
            $deleteConfirmBtn.data("pid", productID);
            $deleteConfirmBtn.data("action", actionUrl);
            $deleteConfirmBtn.data("uuid", uuid);
        }
        $productToRemoveSpan.empty().append(productName);
    });

    $(document).trigger("utag:removeCartItem", {productID: productID});
}

/**
 * Trims, normalizes and slices a given text
 * @param {string} text - the text to be trimmed, normalized and sliced
 * @param {number} length - the desired length of the sliced text
 * @returns {string} - the trimmed, normalized and sliced text
 */
function trimNormalizeSlice(text, length) {
    return text.trim().replace(/\.\.\.$/, "").normalize("NFKC").slice(0, length);
}

/**
 * Update promo of callout message
 * @param {Object} data - AJAX response from the server
 */
function updatePromoCallOutMessage(data) {
    data.items.forEach(function (item) {
        var $container = $(".promo-message-container-" + item.UUID + " .promo-main");
        var $callOutBlock = $container.find(".promotion-callout");

        $callOutBlock.empty();
        $container.removeClass("d-none");

        if (item.appliedPromotions && item.appliedPromotions.length) {
            var htmlContent = "";
            item.appliedPromotions.forEach(function (promotion) {
                htmlContent += "<p class='call-out-message attribute-value'>"
                               + promotion.callOutMsg
                               + "</p>";
            });

            $callOutBlock.append(htmlContent);
        } else {
            $container.addClass("d-none");
        }
    });
}

// updates the coupon list container
function updateCouponsList(data) {
    if (data && data.renderedCoupons) {
        $(".rewards-main").empty();

        if (data.renderedCoupons.length) {
            $(".rewards-main").append(
                $(data.renderedCoupons).html()
            );
        }
    }
}

function selectedStoreButtonLabelAsSelected(storeId) {
    $('.bopis-selectstore').each(function () {
        var $store = $(this);
        var $storeContainer = $(this).closest('.bopis-selectstore-container');
        var $invMessageContainer = $storeContainer.find('.js-inventory-available-message');
        var $inventoryInfo = $('.stock-availability-message').text();
        var $inventoryHtml = `<div class="bopis-inv-summary">
                                <span class="d-flex">
                                    <span class="d-inline-flex align-self-center success-box-round">
                                        <svg width="12" height="12" viewBox="0 0 13 13" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M8.88894 3.11133L4.00005 8.00022L1.77783 5.77799"
                                                stroke="white"
                                                stroke-width="0.933333"
                                                stroke-linejoin="round"></path>
                                        </svg>
                                    </span>
                                    <span class="text-black-100"></span>
                                </span>
                            </div>`;
        if ($store.data('store-id').toString() === storeId.toString()) {
            var $inventoryButton = $store.find('.js-bopis-check-inventory');
            var $selectButton = $store.find('.js-bopis-select-store');
            $inventoryButton.addClass('d-none');
            $selectButton.removeClass('d-none').addClass('currently-selected').html(`<span class="d-inline-flex align-self-center success-box-round">
                <svg width="12" height="12" viewBox="0 0 13 13" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M8.88894 3.11133L4.00005 8.00022L1.77783 5.77799"
                        stroke="white"
                        stroke-width="0.933333"
                        stroke-linejoin="round">
                    </path>
                </svg></span><span class="selected-txt">選択中</span>
            `);
            $invMessageContainer.html($inventoryHtml);
            $invMessageContainer.find('.text-black-100').text($inventoryInfo);
        }
    });
}

//checks if cart is having mixed brand product and shows/hide multibrand store selection dropdown
function showMultiBrandStoreSelectOption() {
    var gapProductCount = $('.card-product-info-wrapper').find('.has-gap').length;
    var brProductCount = $('.card-product-info-wrapper').find('.has-br').length;
    var brfsProductCount = $('.card-product-info-wrapper').find('.has-brfs').length;

    var brandCount = 0;
    if (gapProductCount > 0) brandCount++;
    if (brProductCount > 0) brandCount++;
    if (brfsProductCount > 0) brandCount++;

    if (brandCount <= 1) {
        $('#bopis-brand-select-container').addClass('d-none');
        $('#use-my-currnet-lolcation').removeClass('d-none');
    } else {
        $('#bopis-brand-select-container').removeClass('d-none');
        $('#use-my-currnet-lolcation').addClass('d-none');

        $('#regionSelectBopis option').each(function () {
            var val = $(this).val();
            if (
                (val === 'GAP' && gapProductCount === 0) ||
                (val === 'BR' && brProductCount === 0) ||
                (val === 'BRF' && brfsProductCount === 0)
            ) {
                $(this).remove();
            }
        });
    }
}

function todaysStoreOpeningHourCart () {
    const days = [
        { class: "sun", label: "日" },
        { class: "mon", label: "月" },
        { class: "tue", label: "火" },
        { class: "wed", label: "水" },
        { class: "thu", label: "木" },
        { class: "fri", label: "金" },
        { class: "sat", label: "土" }
    ];
    const today = new Date();
    const todayIndex = today.getDay();
    const todayInfo = days[todayIndex];
    const todayHoursText = $('.office-hours.' + todayInfo.class).text();
    if(todayHoursText) {
        $('#current-day-opening-time').text(`本日の営業時間: ${todayHoursText}`);
    }
}

function handleSpinnerWithNoGeolocationPermission() {
    navigator.permissions.query({ name: 'geolocation' })
        .then(function (p) {
            if(p.state !== 'granted') {
                $.spinner().stop();
            }
        }
    );
}

function getBopisStoreList (url) {
    $.ajax({
        url: url,
        type: 'GET',
        dataType: 'html',
        success: function (response) {
            $('#bopis-storelocation-list-container').empty().append(response);
            var storeId = $('#selected-store-name').data('storeid');
            if (storeId) {
                selectedStoreButtonLabelAsSelected(storeId);
            }
        },
        error: function () {
            console.error('Failed to fetch store locations.');
        },
        complete: function () {
            $.spinner().stop();
        }
    });
}

function getBopisStoresWithoutLocation () {
    var $url = $('#bopis-collapse').data('action');
    var $gapProductCount = $('.card-product-info-wrapper').find('.has-gap').length;
    var $brProductCount = $('.card-product-info-wrapper').find('.has-br').length;
    var $brfsProductCount = $('.card-product-info-wrapper').find('.has-brfs').length;
    var $brand;
    if ($gapProductCount === 0 && $brfsProductCount === 0) {
        $brand = "BR";
    } else if ($brProductCount === 0 && $brfsProductCount === 0) {
        $brand = "GAP";
    } else if ($gapProductCount === 0 && $brProductCount === 0) {
        $brand = "BRF";
    } else if ($gapProductCount > 0 && $brProductCount > 0 || $gapProductCount >0 && $brfsProductCount > 0 || $brProductCount > 0 && $brfsProductCount > 0) {
        $brand = $("#regionSelectBopis").find(":selected").val();
    }    
    var $urlParams = {
        brand: $brand
    };
    if($brand) {
        $url = appendToUrl($url, $urlParams);
        getBopisStoreList($url);
    }
}

function getBopisStoreWithLocation () {
    var gapProductCount = $('.card-product-info-wrapper').find('.has-gap').length;
    var brProductCount = $('.card-product-info-wrapper').find('.has-br').length;
    var brfsProductCount = $('.card-product-info-wrapper').find('.has-brfs').length;
    var brand;
    if (gapProductCount === 0 && brfsProductCount === 0) {
        brand = "BR";
    } else if (brProductCount === 0 && brfsProductCount === 0) {
        brand = "GAP";
    } else if (brProductCount === 0 && gapProductCount === 0) {
        brand = "BRF";
    } else if (gapProductCount > 0 && brProductCount > 0 || gapProductCount >0 && brfsProductCount > 0 || brProductCount > 0 && brfsProductCount > 0) {
        brand = $("#regionSelectBopis").find(":selected").val();
    }
    if (brand) {
        navigator.geolocation.getCurrentPosition(function (position) {
            var url = $('#bopis-collapse').data('action');
            var urlParams;
            urlParams = {
                lat: position.coords.latitude,
                long: position.coords.longitude,
                brand: brand
            };
            url = appendToUrl(url, urlParams);
            getBopisStoreList(url);
        });
    }
}

function checkIfBopisSelectedandHideApplepay() {
    var $applePayButton = $('.dw-apple-pay-cart.dw-apple-pay-button');
    var $mobileApplePayRenderedBlock = $('.applePay-rendered .btn-block');
    if ($('input[name^="cart-delivery-type-"][value="pickup"]:checked').length > 0) {
        $applePayButton.addClass('d-none');
        $(".sticky-footer .proceed-checkout").removeClass('applePay-rendered');
    } else {
        $applePayButton.removeClass('d-none');
        $(".sticky-footer .proceed-checkout").addClass('applePay-rendered');
    }
}


module.exports = function () {
    // Add ellipsis to promo message if promo message exceeds 17 full width letters
    $(".call-out-message, .coupon-promotion-relationship li, .order-level-callout p").each(function () {
        let trimLength = $(".cart-page").data("promo-callout-length");
        console.log(trimLength);
        let normalized = trimNormalizeSlice($(this).html(), trimLength ? trimLength : 34);

        if (trimLength) {
            $(this).html(normalized.length == trimLength ? normalized + "..." : normalized);
        } else {
            $(this).html(normalized.length > 32 ? normalized + "..." : normalized);
        }
    });

    
    

    $("body").on("click", ".remove-product", function (e) {
        e.preventDefault();

        var actionUrl = $(this).data("action");
        var productID = $(this).data("pid");
        var productName = $(this).data("name");
        var uuid = $(this).data("uuid");
        confirmDelete(actionUrl, productID, productName, uuid);
    });

    $("body").on("afterRemoveFromCart", function (e, data) {
        e.preventDefault();
        confirmDelete(data.actionUrl, data.productID, data.productName, data.uuid);
    });

    $(".optional-promo").click(function (e) {
        e.preventDefault();
        $(".promo-code-form").toggle();
    });

    $("body").on("click", ".cart-delete-confirmation-btn", function (e) {
        e.preventDefault();

        var productID = $(this).data("pid");
        var url = $(this).data("action");
        var uuid = $(this).data("uuid");
        var urlParams = {
            pid: productID,
            uuid: uuid
        };

        url = appendToUrl(url, urlParams);

        $("body > .modal-backdrop").remove();

        $.spinner().start();

        $("body").trigger("cart:beforeUpdate");
        var freeShippingVal1;
        $.ajax({
            url: url,
            type: "get",
            dataType: "json",
            success: function (data) {
                if (data.basket.items.length === 0) {
                    $(".cart").empty().append("<div class='row'> " +
                        "<div class='col-12 text-center'> " +
                        "<h1>" + data.basket.resources.emptyCartMsg + "</h1> " +
                        "</div> " +
                        "</div>"
                    );
                    $(".number-of-items").empty().append(data.basket.resources.numberOfItems);
                    $(".minicart-quantity").empty().append(data.basket.numItems);
                    $(".minicart-link").attr({
                        "aria-label": data.basket.resources.minicartCountOfItems,
                        title: data.basket.resources.minicartCountOfItems
                    });
                    $(".minicart .popover").empty();
                    $(".minicart .popover").removeClass("show");
                    $("body").removeClass("modal-open");
                    $("html").removeClass("veiled");
                } else {
                    if (data.toBeDeletedUUIDs && data.toBeDeletedUUIDs.length > 0) {
                        for (var i = 0; i < data.toBeDeletedUUIDs.length; i++) {
                            $(".uuid-" + data.toBeDeletedUUIDs[i]).remove();
                        }
                    }
                    $(".uuid-" + uuid).remove();
                    if (!data.basket.hasBonusProduct) {
                        $(".bonus-product").remove();
                    }
                    $(".coupons-and-promos").empty().append(data.basket.totals.discountsHtml);
                    $(".free_shipping_value").empty().append(data.freeShippingAmountFormatted);
                    $(".free_shipping_value_popup").empty().append(data.freeShippingAmountFormatted);
                    $(".free_shipping_thershold").empty().append(data.freeShippingAmount);
                    freeShippingVal1= data.freeShippingAmount;
                    updateCartTotals(data.basket);
                    updateApproachingDiscounts(data.basket.approachingDiscounts);
                    updatePromoCallOutMessage(data.basket);
                    $("body").trigger("setShippingMethodSelection", data.basket);
                    validateBasket(data.basket);
                    var grandTotal = data.basket.totals.grandTotal;
                    var grandTotalNum = grandTotal.replace(/[^0-9]/g, "");
                    var shippingCost = data.basket.totals.totalShippingCost.replace(/[^0-9]/g, "");
                    changeSliderBar(freeShippingVal1, grandTotalNum, shippingCost);
                }

                $("body").trigger("cart:update", data);

                $.spinner().stop();
            },
            error: function (err) {
                if (err.responseJSON.redirectUrl) {
                    window.location.href = err.responseJSON.redirectUrl;
                } else {
                    createErrorNotification(err.responseJSON.errorMessage);
                    $.spinner().stop();
                }
            }
        });
    });

    $("body").on("change", ".quantity-form > .quantity", function () {
        var preSelectQty = $(this).data("pre-select-qty");
        var quantity = $(this).val();
        var productID = $(this).data("pid");
        var url = $(this).data("action");
        var uuid = $(this).data("uuid");

        var urlParams = {
            pid: productID,
            quantity: quantity,
            uuid: uuid
        };
        url = appendToUrl(url, urlParams);

        $(this).parents(".card").spinner().start();

        $("body").trigger("cart:beforeUpdate");
        var freeShippingVal1;
        $.ajax({
            url: url,
            type: "get",
            context: this,
            dataType: "json",
            success: function (data) {
                $(".quantity[data-uuid='" + uuid + "']").val(quantity);
                $(".coupons-and-promos").empty().append(data.totals.discountsHtml);
                $(".free_shipping_value").empty().append(data.freeShippingAmountFormatted);
                $(".free_shipping_value_popup").empty().append(data.freeShippingAmountFormatted);
                $(".free_shipping_thershold").empty().append(data.freeShippingAmount);
                freeShippingVal1= data.freeShippingAmount;
                updateCartTotals(data);
                updateApproachingDiscounts(data.approachingDiscounts);
                updateAvailability(data, uuid);
                validateBasket(data);
                updatePromoCallOutMessage(data);
                $(this).data("pre-select-qty", quantity);

                $("body").trigger("cart:update", data);

                $.spinner().stop();
                if ($(this).parents(".product-info").hasClass("bonus-product-line-item") && $(".cart-page").length) {
                    location.reload();
                }
                
                $(".total_price").text(data.totals.grandTotal);
                 
                var UpdatedfreeShippingThreshold =  freeShippingVal1;
                var grandTotal = data.totals.grandTotal;
                var grandTotalNum = grandTotal.replace(/[^0-9]/g, "");
                var shippingCost = data.totals.totalShippingCost.replace(/[^0-9]/g, "");
                changeSliderBar(UpdatedfreeShippingThreshold, grandTotalNum, shippingCost);
            },
            error: function (err) {
                if (err.responseJSON.redirectUrl) {
                    window.location.href = err.responseJSON.redirectUrl;
                } else {
                    createErrorNotification(err.responseJSON.errorMessage);
                    $(this).val(parseInt(preSelectQty, 10));
                    $.spinner().stop();
                }
            }
        });
    });

    $(".shippingMethods").change(function () {
        var url = $(this).attr("data-actionUrl");
        var urlParams = {
            methodID: $(this).find(":selected").attr("data-shipping-id")
        };
        // url = appendToUrl(url, urlParams);

        $(".totals").spinner().start();
        $("body").trigger("cart:beforeShippingMethodSelected");
        $.ajax({
            url: url,
            type: "post",
            dataType: "json",
            data: urlParams,
            success: function (data) {
                if (data.error) {
                    window.location.href = data.redirectUrl;
                } else {
                    $(".coupons-and-promos").empty().append(data.totals.discountsHtml);
                    updateCartTotals(data);
                    updateApproachingDiscounts(data.approachingDiscounts);
                    validateBasket(data);
                }

                $("body").trigger("cart:shippingMethodSelected", data);
                $.spinner().stop();
            },
            error: function (err) {
                if (err.redirectUrl) {
                    window.location.href = err.redirectUrl;
                } else {
                    createErrorNotification(err.responseJSON.errorMessage);
                    $.spinner().stop();
                }
            }
        });
    });

    $("body").on("submit", ".promo-code-form", function (e, $data) {
        e.preventDefault();
        $.spinner().start();
        $(".coupon-missing-error").hide();
        $(".coupon-error-message").empty();
        if ($(".coupon-expire-error-message").length) {
            $(".coupon-expire-error-message").hide();
        }
        var $eventTarget = $data ? $data.$target : $(this);
        $eventTarget.parents(".coupon-info-card").find(".coupon-error").empty();

        if (!$(this).find(".coupon-code-field").val()) {
            $(this).find(".form-control").addClass("is-invalid");
            $(this).find(".form-control").attr("aria-describedby", "missingCouponCode");
            $(this).find(".coupon-missing-error").show();
            $.spinner().stop();
        }
        else {
            var $form = $(this);
            $(this).find(".form-control").removeClass("is-invalid");
            $(this).find(".coupon-error-message").empty();
            $("body").trigger("promotion:beforeUpdate");
            var freeShippingVal1;
            $.ajax({
                url: $form.attr("action"),
                type: "GET",
                dataType: "json",
                data: $form.serialize(),
                success: function (data) {
                    if (data.error) {
                        $(this).find(".form-control").addClass("is-invalid");
                        $(this).find(".form-control").attr("aria-describedby", "invalidCouponCode");
                        $(".coupon-error-message").empty().append(data.errorMessage);
                        if ($eventTarget.parents(".coupon-info-card").length) {
                            $eventTarget.parents(".coupon-info-card")
                                .find(".coupon-error").append(data.errorMessage);
                        }

                        $("body").trigger("promotion:error", data);
                    } else {
                        $(".coupons-and-promos").empty().append(data.totals.discountsHtml);
                        $(".free_shipping_value").empty().append(data.freeShippingAmountFormatted);
                        $(".free_shipping_value_popup").empty().append(data.freeShippingAmountFormatted);
                        $(".free_shipping_thershold").empty().append(data.freeShippingAmount);
                        freeShippingVal1= data.freeShippingAmount;
                        updateCartTotals(data);
                        updateApproachingDiscounts(data.approachingDiscounts);
                        validateBasket(data);
                        updatePromoCallOutMessage(data);
                        updateCouponsList(data);
                        $("body").trigger("promotion:success", data);
                        $(".total_price").text(data.totals.grandTotal);
                        if ($(".coupon-expire-error-message").length) {
                            $(".coupon-expire-error-message").hide();
                        }
                        var UpdatedfreeShippingThreshold =  freeShippingVal1;
                        var grandTotal = data.totals.grandTotal;
                        var grandTotalNum = grandTotal.replace(/[^0-9]/g, "");
                        var shippingCost = data.totals.totalShippingCost.replace(/[^0-9]/g, "");
                        changeSliderBar(UpdatedfreeShippingThreshold, grandTotalNum, shippingCost);
                    }
                    $(".coupon-code-field").val("");
                    $.spinner().stop();
                },
                error: function (err) {
                    $("body").trigger("promotion:error", err);
                    if (err.responseJSON.redirectUrl) {
                        window.location.href = err.responseJSON.redirectUrl;
                    } else {
                        createErrorNotification(err.errorMessage);
                        $.spinner().stop();
                    }
                }
            });
        }
        return false;
    });

    $("body").on("click", ".remove-coupon", function (e) {
        e.preventDefault();

        var couponCode = $(this).data("code");
        var uuid = $(this).data("uuid");
        var $deleteConfirmBtn = $(".delete-coupon-confirmation-btn");
        var $productToRemoveSpan = $(".coupon-to-remove");

        $deleteConfirmBtn.data("uuid", uuid);
        $deleteConfirmBtn.data("code", couponCode);

        $productToRemoveSpan.empty().append(couponCode);
    });

    $("body").on("click", ".delete-coupon-confirmation-btn", function (e) {
        e.preventDefault();

        var url = $(this).data("action");
        var uuid = $(this).data("uuid");
        var couponCode = $(this).data("code");
        var urlParams = {
            code: couponCode,
            uuid: uuid
        };

        url = appendToUrl(url, urlParams);

        $("body > .modal-backdrop").remove();

        $.spinner().start();
        $("body").trigger("promotion:beforeUpdate");
        var freeShippingVal1;
        $.ajax({
            url: url,
            type: "get",
            dataType: "json",
            success: function (data) {
                $(".coupon-uuid-" + uuid).remove();
                $(".free_shipping_value").empty().append(data.freeShippingAmountFormatted);
                $(".free_shipping_value_popup").empty().append(data.freeShippingAmountFormatted);
                $(".free_shipping_thershold").empty().append(data.freeShippingAmount);
                freeShippingVal1= data.freeShippingAmount;
                updateCartTotals(data);
                updateApproachingDiscounts(data.approachingDiscounts);
                validateBasket(data);
                updatePromoCallOutMessage(data);
                updateCouponsList(data);
                $.spinner().stop();
                $("body").trigger("promotion:success", data);
                 
                $(".total_price").text(data.totals.grandTotal);
                var UpdatedfreeShippingThreshold =  freeShippingVal1;
                var grandTotal = data.totals.grandTotal;
                var grandTotalNum = grandTotal.replace(/[^0-9]/g, "");
                var shippingCost = data.totals.totalShippingCost.replace(/[^0-9]/g, "");
                changeSliderBar(UpdatedfreeShippingThreshold, grandTotalNum, shippingCost);
            },
            error: function (err) {
                $("body").trigger("promotion:error", err);
                if (err.responseJSON.redirectUrl) {
                    window.location.href = err.responseJSON.redirectUrl;
                } else {
                    createErrorNotification(err.responseJSON.errorMessage);
                    $.spinner().stop();
                }
            }
        });
    });
    $("body").on("click", ".cart-page .bonus-product-button", function () {
        $.spinner().start();
        $(this).addClass("launched-modal");
        $.ajax({
            url: $(this).data("url"),
            method: "GET",
            dataType: "json",
            success: function (data) {
                base.methods.editBonusProducts(data);
                $.spinner().stop();
            },
            error: function () {
                $.spinner().stop();
            }
        });
    });

    $("body").on("hidden.bs.modal", "#chooseBonusProductModal", function () {
        $("#chooseBonusProductModal").remove();
        $(".modal-backdrop").remove();
        $("body").removeClass("modal-open");

        if ($(".cart-page").length) {
            $(".launched-modal .btn-outline-primary").trigger("focus");
            $(".launched-modal").removeClass("launched-modal");
        } else {
            $(".product-detail .add-to-cart").focus();
        }
    });

    $("body").on("click", ".cart-page .product-edit .edit, .cart-page .bundle-edit .edit", function (e) {
        e.preventDefault();

        var editProductUrl = $(this).attr("href");
        getModalHtmlElement();
        fillModalElement(editProductUrl);
    });

    $("body").on("shown.bs.modal", "#editProductModal", function () {
        $("#editProductModal").siblings().attr("aria-hidden", "true");
        $("#editProductModal .close").focus();
    });

    $("body").on("hidden.bs.modal", "#editProductModal", function () {
        $("#editProductModal").siblings().attr("aria-hidden", "false");
    });

    $("body").on("keydown", "#editProductModal", function (e) {
        var focusParams = {
            event: e,
            containerSelector: "#editProductModal",
            firstElementSelector: ".close",
            lastElementSelector: ".update-cart-product-global",
            nextToLastElementSelector: ".modal-footer .quantity-select"
        };
        focusHelper.setTabNextFocus(focusParams);
    });

    $("body").on("product:updateAddToCart", function (e, response) {
        // update global add to cart (single products, bundles)
        var dialog = $(response.$productContainer)
            .closest(".quick-view-dialog");

        $(".update-cart-product-global", dialog).attr("disabled",
            !$(".global-availability", dialog).data("ready-to-order")
            || !$(".global-availability", dialog).data("available")
        );
    });

    $("body").on("product:updateAvailability", function (e, response) {
        // bundle individual products
        $(".product-availability", response.$productContainer)
            .data("ready-to-order", response.product.readyToOrder)
            .data("available", response.product.available)
            .find(".availability-msg")
            .empty()
            .html(response.message);


        var dialog = $(response.$productContainer)
            .closest(".quick-view-dialog");

        if ($(".product-availability", dialog).length) {
            // bundle all products
            var allAvailable = $(".product-availability", dialog).toArray()
                .every(function (item) { return $(item).data("available"); });

            var allReady = $(".product-availability", dialog).toArray()
                .every(function (item) { return $(item).data("ready-to-order"); });

            $(".global-availability", dialog)
                .data("ready-to-order", allReady)
                .data("available", allAvailable);

            $(".global-availability .availability-msg", dialog).empty()
                .html(allReady ? response.message : response.resources.info_selectforstock);
        } else {
            // single product
            $(".global-availability", dialog)
                .data("ready-to-order", response.product.readyToOrder)
                .data("available", response.product.available)
                .find(".availability-msg")
                .empty()
                .html(response.message);
        }
    });

    $("body").on("product:afterAttributeSelect", function (e, response) {
        if ($(".modal.show .product-quickview .bundle-items").length) {
            $(".modal.show").find(response.container).data("pid", response.data.product.id);
            $(".modal.show").find(response.container).find(".product-id").text(response.data.product.id);
        } else {
            if (response.data.product.productType !== "variationGroup") {
                $(".js-quickview-popup").each(function () {
                    $(this).attr("data-pid", response.data.product.id);
                });                
            }
        }
    });

    $("body").on("change", ".quantity-select", function () {
        var selectedQuantity = $(this).val();
        $(".modal.show .update-cart-url").data("selected-quantity", selectedQuantity);
    });

    $("body").on("change", ".options-select", function () {
        var selectedOptionValueId = $(this).children("option:selected").data("value-id");
        $(".modal.show .update-cart-url").data("selected-option", selectedOptionValueId);
    });

    $("body").on("click", ".update-cart-product-global", function (e) {
        e.preventDefault();

        var updateProductUrl = $(this).closest(".cart-and-ipay").find(".update-cart-url").val();
        var selectedQuantity = $(this).closest(".cart-and-ipay").find(".update-cart-url").data("selected-quantity");
        var selectedOptionValueId = $(this).closest(".cart-and-ipay").find(".update-cart-url").data("selected-option");
        var uuid = $(this).closest(".cart-and-ipay").find(".update-cart-url").data("uuid");

        var form = {
            uuid: uuid,
            pid: base.getPidValue($(this)),
            quantity: selectedQuantity,
            selectedOptionValueId: selectedOptionValueId
        };

        $(this).parents(".card").spinner().start();

        $("body").trigger("cart:beforeUpdate");

        if (updateProductUrl) {
            $.ajax({
                url: updateProductUrl,
                type: "post",
                context: this,
                data: form,
                dataType: "json",
                success: function (data) {
                    $("#editProductModal").modal("hide");

                    $(".coupons-and-promos").empty().append(data.cartModel.totals.discountsHtml);
                    updateCartTotals(data.cartModel);
                    updateApproachingDiscounts(data.cartModel.approachingDiscounts);
                    updateAvailability(data.cartModel, uuid);
                    updateProductDetails(data, uuid);
                    updatePromoCallOutMessage(data.cartModel);

                    if (data.uuidToBeDeleted) {
                        $(".uuid-" + data.uuidToBeDeleted).remove();
                    }

                    validateBasket(data.cartModel);

                    $("body").trigger("cart:update", data);

                    $.spinner().stop();
                },
                error: function (err) {
                    if (err.responseJSON.redirectUrl) {
                        window.location.href = err.responseJSON.redirectUrl;
                    } else {
                        createErrorNotification(err.responseJSON.errorMessage);
                        $.spinner().stop();
                    }
                }
            });
        }
    });

    //show modal
    toggleElement.toggleElement("click", "show", ".remove-product-line", "#removeProductModalMiniCart");

    //closes modal if clicked on cancel or X
    toggleElement.toggleElement("click", "hide", "button[data-dismiss]", "#removeProductModalMiniCart, #removeProductModalCart");

    $("body").on("cart:beforeUpdate", function (e) {
        e.preventDefault();

        $("#removeProductModalMiniCart, #removeProductModalCart").modal("hide");
    });

    //Scrolls the user to focus the promo code input field
    $(".sticky-footer .sticky-promo-code").on("click", function (e) {
        e.preventDefault();
        $(".promo-code-input input").trigger("focus");
    });

    //show toast message after promo code is removed
    $("body").off("promotion:success").on("promotion:success", function (e, data) {
        e.preventDefault();

        if ($(".remove-coupon-toast-message").length === 0) {
            $("body").append(
                "<div class='remove-coupon-toast-message'></div>"
            );
        }

        if ($(".modal#coupon-detail").length) {
            $(".modal#coupon-detail").modal("hide");
        }

        if (data.toastMessage) {
            $(".remove-coupon-toast-message").append(
                "<div class='alert alert-remove add-to-basket-alert text-center' role='alert'>"
                + data.toastMessage
                + "</div>"
            );
        }

        setTimeout(function () {
            $(".remove-coupon-toast-message").remove();
        }, 5000);
        $.spinner().stop();
    });

    //show toast message after product is removed
    $("body").off("cart:update").on("cart:update", function (e, data) {
        e.preventDefault();

        if ($(".add-to-cart-messages").length === 0) {
            $("body").append(
                "<div class=\"add-to-cart-messages\"></div>"
            );
        }

        if (data.message && data.isSaveLater != "true") {
            $(".add-to-cart-messages").append(
                "<div class=\"alert " + "alert-remove" + " add-to-basket-alert text-center\" role=\"alert\">"
                + data.message
                + "</div>"
            );
        }
        else if (data.saveLaterToast && data.isSaveLater == "true") {
            $(".add-to-cart-messages").append(
                "<div class=\"alert " + "alert-remove" + " add-to-basket-alert text-center\" role=\"alert\">"
                + data.saveLaterToast
                + "</div>"
            );
        }

        setTimeout(function () {
            $(".add-to-cart-messages").remove();
        }, 5000);
        $.spinner().stop();

        //Update cart quantity
        var numOfItems = data.numItems || data.basket.numItems;
        $(".item-quantity").text(numOfItems);

        //update shippingCost and FREE if available
        $(".free-shipping-qualified").addClass("d-none");
        $(".shipping-discount-total, .info").empty();
        var shippingCost = data.totals ? data.totals.totalShippingCost : data.basket.totals.totalShippingCost;
        var parseShippingCost = parseInt(shippingCost.substring(1).split(",").join("").trim(), 10);

        if (parseShippingCost !== 0) {
            $(".shipping-discount-total").removeClass('d-none');
            $(".shipping-discount-total").text(shippingCost);
        } else {
            $(".free-shipping-qualified").removeClass("d-none");
        }

        //To handle Free Shipping countdown after user changes quantity
        var subTotal = data.totals ? data.totals.subTotal.substring(1).split(",").join("") : data.basket.totals.subTotal.substring(1).split(",").join("");
        var subTotalTrim = subTotal.trim();
        var shippingValue = $(".shipping-qualified").attr("shippingCost");
        var parseShippingValue = parseInt(shippingValue, 10);
        var formatedValue;

        $(".result-error").empty();
        $(".result-error, .result-error-show").addClass("d-none");

        if (subTotal < parseShippingValue) {
            $(".result-error-show, .result-error").removeClass("d-none");
            formatedValue = (parseShippingValue - subTotalTrim).toLocaleString();
            $(".result-error").text(formatedValue);
        }
    });

    // remove save later item
    $("body").on("click", ".savelater-delete-item", function (e) {
        e.preventDefault();
        var pid =  $(this).data("pid");
        var form = {pid : pid};
        var url = $(this).data("url");

        if ($(".add-to-cart-messages").length === 0) {
            $("body").append(
                "<div class=\"add-to-cart-messages\"></div>"
            );
        }

        if (pid) {
            $.ajax({
                url: url,
                method: "POST",
                context: this,
                data: form,
                dataType: "json",
                success: function (data) {
                    if (data.toastMessage) {
                        $(".add-to-cart-messages").append(
                            "<div class=\"alert " + "alert-remove" + " add-to-basket-alert text-center\" role=\"alert\">"
                            + data.toastMessage
                            + "</div>"
                        );
                    }

                    setTimeout(function () {
                        $(".add-to-cart-messages").remove();
                    }, 5000);
                    $(".save-for-later-wrapper").empty().append(data.saveLaterHtml);
                    $(".empty-cart-wrapper").removeClass("d-none");
                },
                error: function (data) {
                    if (data.toastMessage) {
                        $(".add-to-cart-messages").append(
                            "<div class=\"alert " + "alert-remove" + " add-to-basket-alert text-center\" role=\"alert\">"
                            + data.toastMessage
                            + "</div>"
                        );
                    }

                    setTimeout(function () {
                        $(".add-to-cart-messages").remove();
                    }, 5000);
                }
            });
        }
    });

    base.selectAttribute();
    base.colorAttribute();
    base.removeBonusProduct();
    base.selectBonusProduct();
    base.enableBonusProductSelection();
    base.showMoreBonusProducts();
    base.addBonusProductsToCart();
    base.focusChooseBonusProductModal();
    base.trapChooseBonusProductModalFocus();
    base.onClosingChooseBonusProductModal();

    $("body").off("click", ".btn-cart-save-all-for-later").on("click", ".btn-cart-save-all-for-later", function (e, params) {
        var url, isAllSaveLater;
        var urlParams = {};
        if (params) {
            if ($(this).data("allsavelater") != undefined) {
                isAllSaveLater = $(this).data("allsavelater");
                urlParams.isAllSaveLater = isAllSaveLater;
            }
            url = appendToUrl(params.url, urlParams);
        }
        $.spinner().start();
        $.ajax({
            url: url,
            type: "get",
            dataType: "json",
            success: function (data) {
                if (isAllSaveLater) {
                    $(".save-for-later-wrapper").empty().append(data.saveLaterHtml);
                }
                $.spinner().stop();
            },
            error: function (err) {
                if (err.responseJSON.redirectUrl) {
                    window.location.href = err.responseJSON.redirectUrl;
                } else {
                    createErrorNotification(err.responseJSON.errorMessage);
                    $.spinner().stop();
                }
            }
        });
    });

    $("body").off("click", ".cart-delete-confirmation-btn").on("click", ".cart-delete-confirmation-btn", function (e) {
        e.preventDefault();

        var productID = $(this).data("pid");
        var url = $(this).data("action");
        var uuid = $(this).data("uuid");
        var brand = $('#selected-store-name').data('storebrand');
        var storeId = $('#selected-store-name').data('storeid');

        var urlParams = {
            pid: productID,
            uuid: uuid,
            brand: brand,
            storeId: storeId
        };

        if ($(this).data("savelater") != undefined) {
            var isSaveLater = $(this).data("savelater");
            urlParams.isSaveLater = isSaveLater;
        }

        url = appendToUrl(url, urlParams);
        $("body > .modal-backdrop").remove();
        $.spinner().start();
        $("body").trigger("cart:beforeUpdate");
        var freeShippingVal1;
        $.ajax({
            url: url,
            type: "get",
            dataType: "json",
            success: function (data) {
                if (data.basket.items.length === 0) {
                    if (!data.saveLaterHtml) {
                        $(".cart").empty().append("<div class='col-12 text-center empty-cart-wrapper'> " +
                        "<div class='empty-cart'> " +
                        "<div class='heading-message'>" + data.basket.resources.emptyCartMsg + "</div> " +
                        "</div> " +
                        "</div>"
                        );
                    }
                    $(".number-of-items").empty().append(data.basket.resources.numberOfItems);
                    $(".minicart-quantity").empty().append(data.basket.numItems);
                    $(".cart-components .grand-total-top").remove();
                    $(".minicart-link").attr({
                        "aria-label": data.basket.resources.minicartCountOfItems,
                        title: data.basket.resources.minicartCountOfItems
                    });
                    $(".minicart .popover").empty();
                    $(".minicart .popover").removeClass("show");
                    $("body").removeClass("modal-open");
                    $("html").removeClass("veiled");
                    $('#cart-bopis-option, .bopis-selected-store-details').addClass('d-none');
                    if (isSaveLater) {
                        $(".card-product-info-wrapper").empty().append(data.productLineItemHtml);
                        $(".js-cart-summary").empty().append(data.cartSummaryHtml);
                        $(".empty-cart-wrapper").addClass("d-none");
                        $(".totals").addClass("d-none");
                        $(".card-product-info-wrapper").append(data.emptyCartMessageHtml);
                        $(".cart-wrapper").addClass("justify-content-md-center");
                    } else {
                        //If item is not removed as part of 'save for later', then reload the page.
                        location.reload();
                    }
                } else {
                    $(".free_shipping_value").empty().append(data.freeShippingAmountFormatted);
                    $(".free_shipping_value_popup").empty().append(data.freeShippingAmountFormatted);
                    $(".free_shipping_thershold").empty().append(data.freeShippingAmount);
                    freeShippingVal1= data.freeShippingAmount;
                    if (data.toBeDeletedUUIDs && data.toBeDeletedUUIDs.length > 0) {
                        for (var i = 0; i < data.toBeDeletedUUIDs.length; i++) {
                            $(".uuid-" + data.toBeDeletedUUIDs[i]).remove();
                        }
                    }
                    $(".uuid-" + uuid).remove();
                    if (!data.basket.hasBonusProduct) {
                        $(".bonus-product").remove();
                    }
                    $(".coupons-and-promos").empty().append(data.basket.totals.discountsHtml);
                    updateCartTotals(data.basket);
                    updateApproachingDiscounts(data.basket.approachingDiscounts);
                    $("body").trigger("setShippingMethodSelection", data.basket);
                    validateBasket(data.basket);
                    updatePromoCallOutMessage(data.basket);
                    $(".total_price").text(data.basket.totals.grandTotal);
                    var UpdatedfreeShippingThreshold =  freeShippingVal1;
                    var grandTotal = data.basket.totals.grandTotal;
                    var grandTotalNum = grandTotal.replace(/[^0-9]/g, "");
                    var shippingCost = data.basket.totals.totalShippingCost.replace(/[^0-9]/g, "");
                    changeSliderBar(UpdatedfreeShippingThreshold, grandTotalNum, shippingCost);
                }

                if (isSaveLater) {
                    $(".save-for-later-wrapper").empty().append(data.saveLaterHtml);
                    $(document).trigger("utag:savedForLater", productID);
                    $(document).trigger("utag:afterSavedForLater", productID);
                }
                $('.stock-availability-message').text(`${data.summary.totalSkus} 点中 ${data.summary.inStockCount} 点 店舗受け取り可能`);
                updateBopisAvailability(data.summary);

                $("body").trigger("cart:update", data);
                showMultiBrandStoreSelectOption();
                checkIfBopisSelectedandHideApplepay();

                var $gapProductCount = $('.card-product-info-wrapper').find('.has-gap').length;
                var $brProductCount = $('.card-product-info-wrapper').find('.has-br').length;
                var $brfsProductCount = $('.card-product-info-wrapper').find('.has-brfs').length;
                var $storeBrand;
                if ($gapProductCount === 0 && $brfsProductCount === 0) {
                    $storeBrand = 'BR';
                } else if ($brProductCount === 0 && $brfsProductCount === 0) {
                    $storeBrand = 'GAP';
                } else if ($gapProductCount === 0 && $brProductCount === 0) {
                    $storeBrand = 'BRF';
                } else if ($gapProductCount > 0 && $brProductCount > 0 || $gapProductCount >0 && $brfsProductCount > 0 || $brProductCount > 0 && $brfsProductCount > 0) {
                    $storeBrand = $("#regionSelectBopis").find(":selected").val();
                }

                if($storeBrand && ($storeBrand === 'GAP' || $storeBrand === 'BR' || $storeBrand === 'BRF')) {
                    var $url = $('#bopis-collapse').data('action');
                    var $urlParams;
                    if (!navigator.geolocation) {
                        $.spinner().stop();
                        return;
                    }

                    navigator.permissions.query({ name: 'geolocation' })
                    .then(function (p) {
                        if(p.state !== 'granted') {
                            $urlParams = {
                                brand: $storeBrand
                            };
                            $url = appendToUrl($url, $urlParams);
                            getBopisStoreList($url);
                        }
                    });

                    navigator.geolocation.getCurrentPosition(function (position) {
                        $urlParams = {
                            lat: position.coords.latitude,
                            long: position.coords.longitude,
                            brand: $storeBrand
                        };
                        $url = appendToUrl($url, $urlParams);
                        getBopisStoreList($url);
                    });
	            }

                $.spinner().stop();
            },
            error: function (err) {
                if (err.responseJSON.redirectUrl) {
                    window.location.href = err.responseJSON.redirectUrl;
                } else {
                    createErrorNotification(err.responseJSON.errorMessage);
                    $.spinner().stop();
                }
            }
        });
    });

    //  new quantity code change with - and + 

    // Add input event handler to quantity input
    $(document).on("input", "input[name='quantity']", function () {
        var errorMessage = $(this).parents(".new-quantity").find(".q-error-message");
        var errorMessageTwo = $(this).parents(".new-quantity").find(".no-quantity-message");
        // var stock = $(this).data("item-stock-level");  
        var stock = getEffectiveStock($(this));
        var quantity = parseInt($(this).val());
        var maxValue = parseInt($(this).data("max-quantity"));
        var minValue = parseInt($(this).data("min-quantity"));
         
        if (quantity > stock) {
            $(".checkout-submit a, .sticky-footer .proceed-checkout a, .dw-apple-pay-button").addClass("disabled");
            errorMessageTwo.show();
            errorMessage.hide();
            $(this).closest(".card.product-info").find(".product-card-footer").addClass("add-space");
        } else {
            $(".checkout-submit a, .sticky-footer .proceed-checkout a, .dw-apple-pay-button").removeClass("disabled");
            errorMessageTwo.hide();
            $(this).closest(".card.product-info").find(".product-card-footer").removeClass("add-space");
        }

        if (quantity > maxValue) {
            if ((errorMessageTwo).is(":visible")) {
                errorMessage.hide();
            } else {
                errorMessage.show();
                $(".checkout-submit a, .sticky-footer .proceed-checkout a, .dw-apple-pay-button").addClass("disabled");
                $(this).closest(".card.product-info").find(".product-card-footer").addClass("add-space");
                $(this).parent().find(".plus-btn").addClass("disabled");
            }
            // $(this).parent().find(".plus-btn").removeClass("disabled");
        } else {
            errorMessage.hide();
        }
        
        

        if (quantity == minValue) {
            $(this).parent().find(".minus-btn").addClass("disabled");
            $(this).parent().find(".plus-btn").removeClass("disabled");
        } else if (quantity>minValue) {
            $(this).parent().find(".minus-btn").removeClass("disabled");
        }

        if (quantity == maxValue || quantity > stock || quantity > maxValue) {
            $(this).parent().find(".plus-btn").addClass("disabled");
            $(this).parent().find(".minus-btn").removeClass("disabled");
        } else if (quantity < maxValue) {
            $(this).parent().find(".plus-btn").removeClass("disabled");
        }
         
    });

    $(document).on("change", ".minus-btn, .plus-btn, input[name='quantity']", function () {
        var quantity = parseInt($(this).parent().find("input[name='quantity']").val());
       // var stock = $(this).data("item-stock-level");
       var stock = getEffectiveStock($(this));
        var maxValue = parseInt($(this).data("max-quantity"));

        var preSelectQty = $(this).data("pre-select-qty");

        var productID = $(this).data("pid");
        var url = $(this).data("action");
        var uuid = $(this).data("uuid");
        var brand = $('#selected-store-name').data('storebrand');
        var storeId = $('#selected-store-name').data('storeid');
        var urlParams = {
            pid: productID,
            quantity: quantity,
            uuid: uuid,
            storeId: storeId,
            brand: brand
        };
        url = appendToUrl(url, urlParams);
        if (quantity <= stock) {
            if (quantity <= maxValue) {
                $(this).parents(".card").spinner().start();

                $("body").trigger("cart:beforeUpdate");
                var freeShippingVal1;
                $.ajax({
                    url: url,
                    type: "get",
                    context: this,
                    dataType: "json",
                    success: function (data) {
                        $(".quantity[data-uuid='" + uuid + "']").val(quantity);
                        $(".coupons-and-promos").empty().append(data.totals.discountsHtml);
                        $(".free_shipping_value").empty().append(data.freeShippingAmountFormatted);
                        $(".free_shipping_value_popup").empty().append(data.freeShippingAmountFormatted);
                        $(".free_shipping_thershold").empty().append(data.freeShippingAmount);
                        freeShippingVal1= data.freeShippingAmount;
                        updateCartTotals(data);
                        updateBopisAvailability(data.summary);
                        updateApproachingDiscounts(data.approachingDiscounts);
                        updateAvailability(data, uuid);
                        validateBasket(data);
                        updatePromoCallOutMessage(data);
                        checkIfBopisSelectedandHideApplepay();
                        $(this).data("pre-select-qty", quantity);

                        $("body").trigger("cart:update", data);

                        $.spinner().stop();
                        if ($(this).parents(".product-info").hasClass("bonus-product-line-item") && $(".cart-page").length) {
                            location.reload();
                        }
                        var grandTotal = data.totals.grandTotal;
                        var grandTotalNum = grandTotal.replace(/[^0-9]/g, "");
                        var shippingCost = data.totals.totalShippingCost.replace(/[^0-9]/g, "");
                        changeSliderBar(freeShippingVal1, grandTotalNum, shippingCost);
                    },
                    error: function (err) {
                        if (err.responseJSON.redirectUrl) {
                            window.location.href = err.responseJSON.redirectUrl;
                        } else {
                            createErrorNotification(err.responseJSON.errorMessage);
                            $(this).val(parseInt(preSelectQty, 10));
                            $.spinner().stop();
                        }
                    }
                });
            }
        }
        var InerrorMessageOne = $(".q-error-message");
        var InerrorMessageTwo = $(".no-quantity-message");
        if ((InerrorMessageOne).is(":visible") || (InerrorMessageTwo).is(":visible")) {
            $(".checkout-submit a, .sticky-footer .proceed-checkout a").addClass("disabled");
        }
    });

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

        const totalRequestedQty = Object.values(bopisSummary.lineItems)
            .reduce((total, item) => total + (item.requestedQty || 0), 0);

        const bopisMaxInput = $('#bopisMaxQty');
        const maxBopisQtyAlllowed = bopisMaxInput.length
            ? parseInt(bopisMaxInput.val(), 10)
            : 20;

        const overMaxQty = totalRequestedQty > maxBopisQtyAlllowed;

        Object.entries(bopisSummary.lineItems).forEach(([uuid, item]) => {
            const { requestedQty, availableQty, inStock, suggestedFulfillment } = item;

            const $pliSection = $(`.pli-fulfillment[data-puuid='${uuid}']`);
            const $pickupOption = $pliSection.find('input[value="pickup"]');
            const $shipOption = $pliSection.find('input[value="ship"]');
            const $pickupLabel = $pickupOption.closest('label');
            const $errorText = $(`.uuid-${uuid} .bopiserrortext`);

            const canPickup = inStock && availableQty >= requestedQty;
            const desiredValue = suggestedFulfillment === 'pickup' && canPickup ? 'pickup' : 'ship';

            const currentValue = $pliSection.find('input:checked').val();

            // Over max BOPIS quantity
            if (overMaxQty) {
                $pickupOption.prop('disabled', true);
                $pickupLabel.addClass('disabled');
                $errorText.addClass('d-none');

                if (currentValue !== 'ship') {
                    $shipOption.prop('checked', true).trigger('change');
                    $pickupOption.prop('checked', false);
                }
                return;
            }

            // Normal availability handling
            if (canPickup) {
                $pickupOption.prop('disabled', false);
                $pickupLabel.removeClass('disabled');
                $errorText.addClass('d-none');
            } else {
                $pickupOption.prop('disabled', true);
                $pickupLabel.addClass('disabled');
                $errorText.removeClass('d-none');
            }

            // Auto-switch to pickup
            if (currentValue !== desiredValue) {
                if (desiredValue === 'pickup') {
                    $pickupOption.prop('checked', true).trigger('change');
                    $shipOption.prop('checked', false);
                } else {
                    $shipOption.prop('checked', true).trigger('change');
                    $pickupOption.prop('checked', false);
                }
            }
        });
    }

    $(document).on("click", ".minus-btn", function () {
        var errorMessage =  $(this).parents(".new-quantity").find(".q-error-message");
        var quantity = parseInt($(this).parent().find("input[name='quantity']").val());
        var minValue = parseInt($(this).data("min-quantity"));
        // var stock = $(this).data("item-stock-level");  
        var stock = getEffectiveStock($(this));
        var maxValue = parseInt($(this).data("max-quantity"));
        var errorMessageTwo = $(this).parents(".new-quantity").find(".no-quantity-message");
        
        
        if (quantity > minValue) {
            $(this).parent().find("input[name='quantity']").val(quantity - 1);
            $(this).parent().find("input[name='quantity']").change();
            $(this).parent().find(".plus-btn").removeClass("disabled");
            var newQuantityInminus = parseInt($(this).parent().find("input[name='quantity']").val());
            if (newQuantityInminus ==  minValue) {
                $(this).addClass("disabled");
            }
        }
        
        var newQuantity = parseInt($(this).parent().find("input[name='quantity']").val());
        if (newQuantity <= maxValue) {
            $(".checkout-submit a, .sticky-footer .proceed-checkout a, .dw-apple-pay-button").removeClass("disabled");
            errorMessage.hide();
            errorMessageTwo.hide();
            $(this).closest(".card.product-info").find(".product-card-footer").removeClass("add-space");
        }
        if (newQuantity > stock) {
            errorMessageTwo.show();
            $(".checkout-submit a, .sticky-footer .proceed-checkout a, .dw-apple-pay-button").addClass("disabled");
            $(this).closest(".card.product-info").find(".product-card-footer").addClass("add-space");
        }

        if (newQuantity >= maxValue) {
            $(this).parent().find(".plus-btn").addClass("disabled");
        }
        
        var InerrorMessageOne = $(".q-error-message");
        var InerrorMessageTwo = $(".no-quantity-message");
        if ((InerrorMessageOne).is(":visible") || (InerrorMessageTwo).is(":visible")) {
            $(".checkout-submit a, .sticky-footer .proceed-checkout a").addClass("disabled");
        }
 
    });

    $(document).on("click", ".plus-btn", function () {
        var errorMessage = $(this).parents(".new-quantity").find(".q-error-message");
        var quantity = parseInt($(this).parent().find("input[name='quantity']").val());
       // var stock = $(this).data("item-stock-level");  
       var stock = getEffectiveStock($(this));
        var maxValue = parseInt($(this).data("max-quantity"));

        if (quantity < stock) {
            if (quantity < maxValue) {
                $(this).parent().find("input[name='quantity']").val(quantity + 1);
                $(this).parent().find("input[name='quantity']").change();
                $(this).parent().find(".minus-btn").removeClass("disabled");
                errorMessage.hide();
                var newQuantity = parseInt($(this).parent().find("input[name='quantity']").val());
                if (newQuantity == maxValue) {
                    $(this).addClass("disabled");
                } else {
                    $(this).removeClass("disabled");
                }
            }
        }  
        
        var InerrorMessageOne = $(".q-error-message");
        var InerrorMessageTwo = $(".no-quantity-message");
        if ((InerrorMessageOne).is(":visible") || (InerrorMessageTwo).is(":visible")) {
            $(".checkout-submit a, .sticky-footer .proceed-checkout a").addClass("disabled");
        }
    });
    
    //  code for freeshipping thershold slider bar -PTJE-843
    var changeSliderBar = function (freeShippingThreshold, totalPrice, totalShippingCost) {
        $(".free-shippping").find(".slider-bar").css("width", "0");
        $(".free-shippping").find(".slider-bar").css("transition", "none");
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
            $(".after-qualified-text-color-text").removeClass('d-none');
            $(".after-qualified-text-color-shipping").addClass('d-none');
        } else {
            setTimeout( function () {
                $(".free-shippping").find(".slider-bar").css("width", sliderBarWidth.toFixed(0) + "%");
                $(".free-shippping").find(".slider-bar").css("transition", "width 1.5s ease-in-out");
            },500);
            $(".qualified-text").show();
            $(".after-qualified-text-color-text").addClass('d-none');
            $(".after-qualified-text-color-shipping").removeClass('d-none');
            $(".remaining_value").text(remainingAmount.toLocaleString());
            $(".remaining_amount").show();
        }
    };
    var shippingCost = 0;
    var freeShippingThreshold = parseInt($(".free_shipping_thershold").attr("data-val"));
    var totalPrice = parseInt($(".total_price").attr("data-val"));
    $(".free_shipping_value_popup").empty().append($(".free_shipping_value").text());
    changeSliderBar(freeShippingThreshold, totalPrice, shippingCost);

    $(".slider-info .icon").click (function () {
        $(".icon-hover-info").show();
    });

    $(".icon-hover-info").click (function () {
        $(this).hide();
    });

    base.addToCart();

    $(document).on("click", ".apple-pay-section", function () {
        $(document).trigger("utag:applePayProceedCheckout");
    });


    function removeBrandSelectSafariPlaceholder () {
        var $bopisBrandSelect = $('#regionSelectBopis');
        if (!$bopisBrandSelect.length) return;
        var isWebKit = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
        if (isWebKit) {
            var $placeholder = $bopisBrandSelect.find('option[disabled].disabled-option');
            if ($placeholder.length) {
                $bopisBrandSelect.prop('selectedIndex', -1);
                $placeholder.remove();
                $bopisBrandSelect.prop('selectedIndex', -1);
            }
        }
    }

    $(document).ready(function () {
        removeBrandSelectSafariPlaceholder();
        showMultiBrandStoreSelectOption();
        $(document).on('change', '#regionSelectBopis', function () {
            var url = $('#bopis-collapse').data('action');
            var brand = $(this).find(':selected').val();
            if (!navigator.geolocation) {
                $.spinner().stop();
                return;
            }
            if (brand === 'GAP' || brand === 'BR' || brand === 'BRF') {
                $.spinner().start();
                handleSpinnerWithNoGeolocationPermission();
                navigator.permissions.query({ name: 'geolocation' })
                    .then(function (p) {
                        if (p.state === 'granted') {
                            navigator.geolocation.getCurrentPosition(function (position) {
                                var urlParams = {
                                    lat: position.coords.latitude,
                                    long: position.coords.longitude,
                                    brand: brand
                                };
                                url = appendToUrl(url, urlParams);
                                getBopisStoreList(url);
                            });
                        }
                        else {
                            var urlParams = { brand: brand };
                            url = appendToUrl(url, urlParams);
                            getBopisStoreList(url);
                        }
                        $('#use-my-currnet-lolcation').removeClass('d-none');
                    });
            }
        });

        $(document).on('click','#use-my-currnet-lolcation', function (e) {
            e.preventDefault();
            var url = $('#bopis-collapse').data('action');
            var gapProductCount = $('.card-product-info-wrapper').find('.has-gap').length;
            var brProductCount = $('.card-product-info-wrapper').find('.has-br').length;
            var brfsProductCount = $('.card-product-info-wrapper').find('.has-brfs').length;
            var storeBrand;
            if (gapProductCount === 0 && brfsProductCount === 0) {
                storeBrand = 'BR';
            } else if (brProductCount === 0 && brfsProductCount === 0) {
                storeBrand = 'GAP';
            } else if (gapProductCount === 0 && brProductCount === 0) {
                storeBrand = 'BRF';
            } else if (gapProductCount !== 0 && brProductCount !== 0 || gapProductCount !== 0 && brfsProductCount !== 0 || brProductCount !== 0 && brfsProductCount !== 0) {
                storeBrand = $('#regionSelectBopis').find(':selected').val();
            }
            var urlParams;
            $.spinner().start();
            if (!navigator.geolocation) {
                $.spinner().stop();
                return;
            }
            handleSpinnerWithNoGeolocationPermission();
            navigator.geolocation.getCurrentPosition(function (position) {
                urlParams = {
                    lat: position.coords.latitude,
                    long: position.coords.longitude,
                    brand: storeBrand
                };
                url = appendToUrl(url, urlParams);
                if (storeBrand && (storeBrand === 'GAP' || storeBrand === 'BR')) {
                    getBopisStoreList(url);
                }
                $.spinner().stop();
            });
        });
    });

    $(document).on('click', '.js-bopis-check-inventory', function () {
        var selecteStore = $(this).closest('.bopis-selectstore');
        var storeId = selecteStore.data('store-id');
        var brand = selecteStore.data('store-brandname');
        var url = $('#bopis-storelocation-list-container').data('check-inventory');

        var urlParams = {
            storeId: storeId,
            brand: brand
        };

        url = appendToUrl(url, urlParams);
        $.spinner().start();
        $.ajax({
            url: url,
            type: 'GET',
            dataType: 'html',
            success: function (response) {
                var selectedStoreInventoryInfo = selecteStore.parent().find('.js-inventory-available-message');
                selectedStoreInventoryInfo.html(response);
                if(!selectedStoreInventoryInfo.find('.js-bopis-inventory-error').length > 0) {
                    selecteStore.find('.js-bopis-check-inventory').addClass('d-none');
                    selecteStore.find('.js-bopis-select-store').removeClass('d-none');
                } else {
                    selecteStore.find('.js-bopis-check-inventory').attr('disabled', true);
                }
            },
            complete: function () {
                $.spinner().stop();
            }
        });
    });

    $(document).on('click', '.js-bopis-select-store', function () {
        var selecteStore = $(this).closest('.bopis-selectstore');
        var storeId = selecteStore.data('store-id');
        var storeBrand = selecteStore.data('store-brandname');
        var url = $('#bopis-storelocation-list-container').data('select-store');
        var cartProductCard = $('.card.product-info');
        var selecteStoreContainer = $(this).closest('.bopis-selectstore-container');
        var storeAddressContainer = $('#selected-store-address');
        var brand = $(this).closest('.bopis-selectstore').data('store-brandname');

        var urlParams = {
            storeId: storeId,
            brand: storeBrand
        };

        url = appendToUrl(url, urlParams);
        $.spinner().start();
        $.ajax({
            url: url,
            type: 'GET',
            dataType: 'html',
            success: function (response) {
                frontendUtils.setCookie('bopisSelectedStoreandBrand',
                    JSON.stringify(urlParams)
                );
                localStorage.setItem('bopisSelectedStoreId', storeId);
                location.reload();
            },
            complete: function () {
                $.spinner().stop();
            }
        });
    });

    $(document).ready(function () {
        var $selectedStoreId = $('#selected-store-name').data('storeid');
        var $urlParams;
        if($selectedStoreId) {
            navigator.geolocation.getCurrentPosition(function (position) {
                var $url = $('#selected-store-distance').data('action');
                $urlParams = {
                    lat: position.coords.latitude,
                    long: position.coords.longitude,
                    storeId: $selectedStoreId
                }
                $url = appendToUrl($url, $urlParams);

                $.ajax({
                    url: $url,
                    type: 'GET',
                    dataType: 'json',
                    success: function (response) {
                        if(response.success) {
                            $('#selected-store-distance').html(response.distance + ' km');
                        }
                    }
                });
            });
        }
    });

    $(document).ready(function () {
        var $selectedStoreId = $('#selected-store-name').data('storeid');
        // If no store selected → fall back immediately
        if (!$selectedStoreId) {
            getBopisStoresWithoutLocation();
            return;
        }
        // Check if Permissions API supports geolocation
        if (navigator.permissions) {
            navigator.permissions.query({ name: "geolocation" })
                .then(result => {
                    if (result.state === "granted") {
                        getBopisStoreWithLocation();
                    } else {
                        // Permission is denied or prompt → do fallback
                        getBopisStoresWithoutLocation();
                    }
                })
                .catch(() => {
                    // If permissions API fails, fall back
                    getBopisStoresWithoutLocation();
                });
        } else {
            // Safari fallback: try requesting location
            navigator.geolocation.getCurrentPosition(
                () => getBopisStoreWithLocation(),
                () => getBopisStoresWithoutLocation()
            );
        }
    });

    $(document).on('click','.mobile-store-detail-collapsible', function () {
        $(this).hasClass('collapsed') ? $('#selected-store-address').addClass('d-none') : $('#selected-store-address').removeClass('d-none');
    });

    $(document).on('change', 'input[name^="cart-delivery-type-"]', function () {
        var url = $('.pli-fulfillment').data('action');
        var selectedProductPli = $(this).closest('.pli-fulfillment').data('puuid');
        var selectedDeliveryType = $(this).val();
        var selectedProductCard = $(this).closest('.product-info');
        var brand = selectedProductCard.hasClass('has-gap') ? 'GAP' : 'BR';
        var storeId = localStorage.getItem('bopisSelectedStoreId');
        var selectedStoreIdBrand = frontendUtils.getCookie('bopisSelectedStoreandBrand');
        if (selectedStoreIdBrand) {
            var parseselectedStoreIdBrand = JSON.parse(selectedStoreIdBrand);
            var selectedStoreBrand = parseselectedStoreIdBrand.brand;
        }
        var urlParams = {
            pliUUID: selectedProductPli,
            type: selectedDeliveryType,
            storeId: storeId,
            brand: brand
        };
        url = appendToUrl(url, urlParams);
        $.spinner().start();
        $.ajax({
            url: url,
            type: 'GET',
            dataType: 'JSON',
            success: function (response) {
                selectedProductCard.find(".no-quantity-message").hide();
                var InerrorMessageOne = $(".q-error-message");
                var InerrorMessageTwo = $(".no-quantity-message");
                if (!(InerrorMessageOne).is(":visible") && !(InerrorMessageTwo).is(":visible")) {
                    $(".checkout-submit a, .sticky-footer .proceed-checkout a").removeClass("disabled");
                }
                checkIfBopisSelectedandHideApplepay();
                var $decodedURI = decodeURIComponent(response.summary);
                var $decodedURIJson = JSON.parse($decodedURI);
                var $shippingDiscountInfo = $(".shipping-discount .info");
                $shippingDiscountInfo.empty().addClass('d-none');
                $(".free-shipping-qualified").addClass('d-none');
                $(".shipping-discount-total").addClass('d-none');

                if (response.shippingPrice) {
                    $shippingDiscountInfo.removeClass('d-none').html(
                        "<p class=\"text-right label-value\">¥ " +
                            response.shippingPrice +
                        "</p>"
                    );
                } else {
                    $(".shipping-discount .free-shipping-qualified")
                        .removeClass('d-none')
                        .text('無料');
                }
                if (selectedDeliveryType === 'pickup') {
                    $(document).trigger('utag:bopisSelected');
                }
                $('.cart-total .grand-total').text(`¥ ${response.totalPrice}`);
            },
            complete: function () {
                $.spinner().stop();
            }
        });
    });
};

function getQueryParam(name) {
    var params = new URLSearchParams(window.location.search);
    return params.get(name);
}

function removeQueryParam(name) {
    var url = new URL(window.location.href);
    url.searchParams.delete(name);
    window.history.replaceState({}, document.title, url.toString());
}

$(window).on('load', function() {
    if (getQueryParam('bopis_selected') === '1') {
        // Fire Tealium event via tealium.js listener
        $(document).trigger('utag:bopisSelected');
        removeQueryParam('bopis_selected');
    }
    
    var cookieValue = getCookie("showApplePay"); 
    if ($("button.dw-apple-pay-button").length > 0) {
        $(".apple-pay-section").show();  // Show button if it exists
        if($('.enable-applepay').text() == 'true' || cookieValue == 'true' ) { 
            $(".apple-pay-section").show(); 
        } else {
            $(".apple-pay-section").hide(); 
        }
        $(".proceed-checkout").addClass('applePay-rendered');
    } else {
        $(".apple-pay-section").hide();
        $(".disableapplepayinchrome").hide();
        $('.sticky-footer .proceed-checkout .showAppleDevice').removeClass("enalbeApple")
    }

    //  this code is for browser cookie showApplePay
    function getCookie(name) {
        var match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
        return match ? match[2] : null;
    }
    todaysStoreOpeningHourCart();
    checkIfBopisSelectedandHideApplepay();
});