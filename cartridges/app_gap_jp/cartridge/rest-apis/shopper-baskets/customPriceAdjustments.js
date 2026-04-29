var RESTResponseMgr = require("dw/system/RESTResponseMgr");
var Logger = require("dw/system/Logger");
var FixedPriceDiscount = require('dw/campaign/FixedPriceDiscount');
var FixedPriceShippingDiscount = require('dw/campaign/FixedPriceShippingDiscount');
var BasketMgr = require("dw/order/BasketMgr");
var Transaction = require("dw/system/Transaction");
var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");

/**
 * Remove all existing fixed price adjustments from a line item
 */
function removeExistingFixedPrice(lineItem) {
    var adjustments;

    if (lineItem instanceof dw.order.ProductLineItem) {
        adjustments = lineItem.getPriceAdjustments().toArray();
        adjustments.forEach(function(pa) {
            var discount = pa.getAppliedDiscount();
            if (discount instanceof dw.campaign.FixedPriceDiscount) {
                lineItem.removePriceAdjustment(pa);
            }
        });
    } else if (lineItem instanceof dw.order.ShippingLineItem) {
        adjustments = lineItem.getShippingPriceAdjustments().toArray();
        adjustments.forEach(function(pa) {
            var discount = pa.getAppliedDiscount();
            if (discount instanceof dw.campaign.FixedPriceShippingDiscount) {
                lineItem.removeShippingPriceAdjustment(pa);
            }
        });
    }
}

/**
 * Apply fixed price to Product Line Item
 */
function applyProductFixedPrice(adj, allLineItems) {
    if (!adj.itemId) throw new Error('itemId required for product level');

    var pli = allLineItems.find(function(li) {
        return li.getUUID() === adj.itemId &&
            li instanceof dw.order.ProductLineItem;
    });

    if (!pli) throw new Error('ProductLineItem not found: ' + adj.itemId);

    removeExistingFixedPrice(pli);

    var priceAdjustment = pli.createPriceAdjustment(
        adj.promotionId,
        new FixedPriceDiscount(adj.discount.value)
    );

    if (priceAdjustment) {
        priceAdjustment.setReasonCode(adj.reasonCode || 'Product Fixed Price');
        priceAdjustment.setLineItemText(adj.itemText || 'Product Fixed Price');
        priceAdjustment.setManual(true);
    }
}

/**
 * Apply fixed price to Shipping Line Item
 */
function applyShippingFixedPrice(adj, allLineItems) {
    if (!adj.itemId) throw new Error('itemId required for shipping level');

    var sli = allLineItems.find(function(li) {
        return li.getUUID() === adj.itemId &&
            li instanceof dw.order.ShippingLineItem;
    });

    if (!sli) throw new Error('ShippingLineItem not found: ' + adj.itemId);

    removeExistingFixedPrice(sli);

    var priceAdjustment = sli.createShippingPriceAdjustment(
        adj.promotionId,
        new FixedPriceShippingDiscount(adj.discount.value)
    );

    if (priceAdjustment) {
        priceAdjustment.setReasonCode(adj.reasonCode || 'Shipping Fixed Price');
        priceAdjustment.setLineItemText(adj.itemText || 'Shipping Fixed Price');
        priceAdjustment.setManual(true);
    }
}

/**
 * Process each adjustment
 */
function processAdjustment(adj, allLineItems) {

    // Enforce fixed_price only
    if (!adj.discount || adj.discount.type !== 'fixed_price') {
        throw new Error('Only fixed_price is supported');
    }

    if (typeof adj.discount.value !== 'number') {
        throw new Error('fixed_price value must be a number');
    }

    if (adj.level === 'shipping') {
        if (adj.discount.value < 0) {
            throw new Error('Shipping fixed_price cannot be less than 0');
        }
    }

    if (adj.level === 'product') {
        if (adj.discount.value <= 0) {
            throw new Error('Product fixed_price must be greater than 0');
        }
    }

    if (!adj.promotionId) {
        throw new Error('promotionId is required');
    }

    if (adj.level === 'product') {
        applyProductFixedPrice(adj, allLineItems);
    } else if (adj.level === 'shipping') {
        applyShippingFixedPrice(adj, allLineItems);
    } else {
        throw new Error('Invalid level: ' + adj.level);
    }
}

/**
 * Custom API main function
 */
exports.setPriceAdjustment = function () {
    try {
        var basketResponseHelper = require("*/cartridge/scripts/scapi/buildScapiBasketResponse.js");
        var basketIdParam = request.getSCAPIPathParameters().get('basketId');
        var currentBasket = BasketMgr.getCurrentBasket();

        if (!currentBasket) {
            RESTResponseMgr
                .createError(404, "basket-not-found", "Basket Not Found", "No current basket found.")
                .render();
            return;
        }

        if (currentBasket.getUUID() !== basketIdParam) {
            RESTResponseMgr
                .createError(400, "basket-mismatch", "Basket Mismatch", "basketId does not match current basket.")
                .render();
            return;
        }

        var requestJSON = JSON.parse(request.httpParameterMap.requestBodyAsString);

        if (!Array.isArray(requestJSON) || requestJSON.length === 0) {
            RESTResponseMgr
                .createError(400, "invalid-request", "Invalid Request", "Request must be a non-empty array.")
                .render();
            return;
        }

        var allLineItems = currentBasket.allLineItems.toArray();

        Transaction.wrap(function () {
            requestJSON.forEach(function(adj) {
                processAdjustment(adj, allLineItems);
            });
            basketCalculationHelpers.calculateTotals(currentBasket);
        });

        var basketResponse = basketResponseHelper.buildBasketResponse(currentBasket);

        response.setContentType('application/json');
        response.writer.print(JSON.stringify(basketResponse));

    } catch (e) {
        Logger.error(e);

        RESTResponseMgr
            .createError(400, "invalid-request", "Error Applying Fixed Price", e.message)
            .render();
    }
};

exports.setPriceAdjustment.public = true;