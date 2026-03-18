var RESTResponseMgr = require("dw/system/RESTResponseMgr");
var Site = require('dw/system/Site');
var Logger = dw.system.Logger;


exports.setPriceAdjustment = function () {
    var AmountDiscount = require('dw/campaign/AmountDiscount');
    var PercentageDiscount = require('dw/campaign/PercentageDiscount');
    var FixedPriceDiscount = require('dw/campaign/FixedPriceDiscount')
    var BasketMgr = require("dw/order/BasketMgr");
    var Transaction = require("dw/system/Transaction");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");

    try {
        // Get basketId from path parameters
        var basketIdParam = request.getSCAPIPathParameters().get('basketId');
        // Get the current basket
        var currentBasket = BasketMgr.getCurrentBasket();
        if (!currentBasket) {
            RESTResponseMgr
                .createError(404, "basket-not-found", "Basket Not Found", "No current basket found for this customer.")
                .render();
            return;
        }

        // Validate basketId matches current basket
        if (currentBasket.getUUID() !== basketIdParam) {
            RESTResponseMgr
                .createError(400, "basket-mismatch", "Basket Mismatch", "Provided basketId does not match the current basket.")
                .render();
            return;
        }

        // Parse request body
        var requestJSON = JSON.parse(request.httpParameterMap.requestBodyAsString);
        if (!Array.isArray(requestJSON) || requestJSON.length === 0) {
            RESTResponseMgr
                .createError(400, "invalid-request", "Invalid Request", "Request must be a non-empty array.")
                .render();
            return;
        }
        var allLineItems = currentBasket.allLineItems.toArray();
        requestJSON.forEach(function (adj) {
            var discountType = adj.discount.type.toLowerCase();
            var discountValue = adj.discount.value;
            var promoID = adj.promotionId;

            // PRODUCT LEVEL
            if (adj.level === 'product') {
                if (!adj.itemId) throw new Error('itemId required for product level');

                var foundPLI = allLineItems.find(function (li) {
                    return li.getUUID() === adj.itemId && li instanceof dw.order.ProductLineItem;
                });

                if (!foundPLI) throw new Error('ProductLineItem not found for itemId: ' + adj.itemId);

                Transaction.wrap(function () {
                    // Create the price adjustment and store the returned object
                    var priceAdjustment;
                    if (discountType === 'amount') {
                        priceAdjustment = foundPLI.createPriceAdjustment(promoID, new AmountDiscount(discountValue));
                    } else if (discountType === 'percentage') {
                        priceAdjustment = foundPLI.createPriceAdjustment(promoID, new PercentageDiscount(discountValue));
                    } else if (discountType === 'fixed_price') {
                        priceAdjustment = foundPLI.createPriceAdjustment(promoID, new FixedPriceDiscount(discountValue));
                    } else {
                        throw new Error('Invalid discount type: ' + discountType);
                    }

                    if (priceAdjustment) {
                        // To set reason code 
                        priceAdjustment.setReasonCode(adj.reasonCode || 'product price Adjustment');
                        // To set line item text
                        priceAdjustment.setLineItemText(adj.itemText || 'product price Adjustment');
                        // To mark it as manual
                        priceAdjustment.setManual(true);
                    }
                    // Calculating basket totals
                    basketCalculationHelpers.calculateTotals(currentBasket);
                });
            } else if (adj.level === 'shipping') {
                if (!adj.itemId) throw new Error('itemId required for shipping level');

                var foundSLI = allLineItems.find(function (li) {
                    return li.getUUID() === adj.itemId && li instanceof dw.order.ShippingLineItem;
                });

                if (!foundSLI) throw new Error('ShippingLineItem not found for itemId: ' + adj.itemId);

                Transaction.wrap(function () {
                    var priceAdjustment;

                    if (discountType === 'amount') {
                        priceAdjustment = foundSLI.createShippingPriceAdjustment(promoID,new AmountDiscount(discountValue));
                    } else if (discountType === 'percentage') {
                        priceAdjustment = foundSLI.createShippingPriceAdjustment(promoID,new PercentageDiscount(discountValue));
                    } else if (discountType === 'fixed_price') {
                        priceAdjustment = foundSLI.createShippingPriceAdjustment(promoID,new FixedPriceDiscount(discountValue));
                    }else {
                        throw new Error('Invalid discount type: ' + discountType);
                    }

                    if (priceAdjustment) {
                        priceAdjustment.setReasonCode(adj.reasonCode || 'Shipping Adjustment');
                        priceAdjustment.setLineItemText(adj.itemText || 'Shipping Adjustment');
                        priceAdjustment.setManual(true);
                    }
                    // Calculating basket totals
                    basketCalculationHelpers.calculateTotals(currentBasket);
                });
            } else if (adj.level === 'order') {
                if (adj.itemId) throw new Error('itemId is not allowed for order level');

                Transaction.wrap(function () {
                    var priceAdjustment;

                    if (discountType === 'amount') {
                        priceAdjustment = currentBasket.createPriceAdjustment(promoID, new AmountDiscount(discountValue));
                    } else if (discountType === 'percentage') {
                        priceAdjustment = currentBasket.createPriceAdjustment(promoID, new PercentageDiscount(discountValue));
                    } else {
                        throw new Error('Invalid discount type: ' + discountType);
                    }

                    if (priceAdjustment) {
                        priceAdjustment.setReasonCode(adj.reasonCode || 'Order Adjustment');
                        priceAdjustment.setLineItemText(adj.ItemText || 'Order Adjustment');
                        priceAdjustment.setManual(true);
                    }
                    // Calculating basket totals
                    basketCalculationHelpers.calculateTotals(currentBasket);
                });

            } else {
                throw new Error('Invalid level: ' + adj.level);
            }

        });
        var basketResponseHelper = require("*/cartridge/scripts/scapi/basketResponse.js");
        var basketResponse = basketResponseHelper.buildBasketResponse(currentBasket);

        response.setContentType('application/json');
        response.writer.print(JSON.stringify(basketResponse));

    } catch (e) {
        Logger.error(e);
        RESTResponseMgr
            .createError(400, "invalid-request", "Error Applying Price Adjustments", e.message)
            .render();
    }
}

exports.deletePriceAdjustment = function () {
    var BasketMgr = require("dw/order/BasketMgr");
    var Transaction = require("dw/system/Transaction");
    var PriceAdjustment = require("dw/order/PriceAdjustment");

    var priceAdjustmentId = request.httpParameterMap.c_priceAdjustmentId.stringValue;
    var basketIdParam = request.getSCAPIPathParameters().get('basketId');
    if (!priceAdjustmentId) {
        RESTResponseMgr.createError( 400,"invalid-request","Missing required parameter","priceAdjustmentId is required").render();
        return;
    }

    var currentBasket = BasketMgr.getCurrentBasket();
    if (!currentBasket) {
        RESTResponseMgr.createError(404, "basket-not-found", "Basket not found").render();
        return;
    }

    // Validate basketId matches current basket
    if (currentBasket.getUUID() !== basketIdParam) {
        RESTResponseMgr
            .createError(400, "basket-mismatch", "Basket Mismatch", "Provided basketId does not match the current basket.")
            .render();
        return;
    }

    var deleted = false;
    var allLineItems = currentBasket.allLineItems.toArray();

    // Iterate all line items including price adjustments
    currentBasket.getAllLineItems().toArray().forEach(function (lineItem) {
        if (lineItem.getUUID() === priceAdjustmentId && lineItem instanceof dw.order.PriceAdjustment) {
            Transaction.wrap(function () {
                // Remove price adjustment line Item from the Basket (order, product line item, or shipping line item)
                currentBasket.removePriceAdjustment(lineItem);
                deleted = true;
            });
        }
    });

    if (deleted) {
        var basketResponseHelper = require("*/cartridge/scripts/scapi/basketResponse.js");
        var basketResponse = basketResponseHelper.buildBasketResponse(currentBasket);
        response.setContentType('application/json');
        response.writer.print(JSON.stringify(basketResponse));
    } else {
        RESTResponseMgr.createError(404, "not-found", "Price adjustment not found").render();
    }
};

exports.updatePriceAdjustment = function () {
    var AmountDiscount = require('dw/campaign/AmountDiscount');
    var PercentageDiscount = require('dw/campaign/PercentageDiscount');
    var FixedPriceDiscount = require('dw/campaign/FixedPriceDiscount')
    var BasketMgr = require("dw/order/BasketMgr");
    var Transaction = require("dw/system/Transaction");
    var ProductLineItem = require("dw/order/ProductLineItem");
    var ShippingLineItem = require("dw/order/ShippingLineItem");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var Logger = require('dw/system/Logger');

    try {
        // Get basket and adjustment
        var basketIdParam = request.getSCAPIPathParameters().get('basketId');
        var priceAdjustmentId = request.httpParameterMap.c_priceAdjustmentId.stringValue;
        var currentBasket = BasketMgr.getCurrentBasket();

        if (!currentBasket) {
            RESTResponseMgr.createError(404, "basket-not-found", "Basket Not Found", "No current basket found.").render();
            return;
        }

        if (currentBasket.getUUID() !== basketIdParam) {
            RESTResponseMgr.createError(400, "basket-mismatch", "Basket Mismatch", "Provided basketId does not match the current basket.").render();
            return;
        }

        var adj = JSON.parse(request.httpParameterMap.requestBodyAsString);

        if (!adj || !adj.level) {
            RESTResponseMgr.createError(400, "invalid-request", "Invalid Request", "level is required.").render();
            return;
        }

        if ((adj.level === 'product' || adj.level === 'shipping') && !adj.itemId) {
            RESTResponseMgr.createError(400, "invalid-request", "Invalid Request", "itemId is required for product or shipping level adjustments.").render();
            return;
        }

        // Find parent container
        var allLineItems = currentBasket.getAllLineItems().toArray();
        var parentContainer = null;
        var pas = [];

        if (adj.level === 'product') {
            parentContainer = allLineItems.find(li => li instanceof ProductLineItem && li.getUUID() === adj.itemId);
            if (!parentContainer) throw new Error('ProductLineItem not found: ' + adj.itemId);
            pas = parentContainer.getPriceAdjustments().toArray();
        } else if (adj.level === 'shipping') {
            parentContainer = allLineItems.find(li => li instanceof ShippingLineItem && li.getUUID() === adj.itemId);
            if (!parentContainer) throw new Error('ShippingLineItem not found: ' + adj.itemId);
            pas = parentContainer.getShippingPriceAdjustments().toArray();
        } else if (adj.level === 'order') {
            parentContainer = currentBasket;
            pas = parentContainer.getPriceAdjustments().toArray();
        } else {
            throw new Error('Invalid level: ' + adj.level);
        }

        var existingPA = pas.find(pa => pa.getUUID() === priceAdjustmentId);
        if (!existingPA) {
            RESTResponseMgr.createError(404, "price-adjustment-not-found", "Price Adjustment Not Found", "No price adjustment found in the specified parent container.").render();
            return;
        }

        // Extract existing discount & metadata
        var existingDiscount = existingPA.getAppliedDiscount();
        var existingType = existingDiscount ? existingDiscount.getType().toLowerCase() : null;
        var existingValue = null;

        if (existingDiscount) {
            if (existingType === 'amount') {
                existingValue = existingDiscount.getAmount();
            } else if (existingType === 'percentage') {
                existingValue = existingDiscount.getPercentage();
            } else if (existingType === 'fixed_price') {
                existingValue = existingDiscount.getFixedPrice();
            }
        }

        var existingItemText = existingPA.getLineItemText();
        var existingReasonCode = existingPA.getReasonCode();
        var existingPromoId = existingPA.getPromotionID();

        // Incoming values (fallback to existing)
        var newType = adj.discount && adj.discount.type ? adj.discount.type.toLowerCase() : existingType;
        var newValue = adj.discount && adj.discount.value !== undefined ? Number(adj.discount.value) : existingValue;
        var newItemText = adj.itemText || existingItemText;
        var newReasonCode = adj.reasonCode || existingReasonCode.value;
        var newPromoId = adj.promotionId || existingPromoId;

        // Single transaction for updates
        Transaction.wrap(function () {
            var discountChanged = (existingType !== newType) || (existingValue !== newValue);

            if (discountChanged) {
                // Remove old PA
                if (adj.level === 'shipping') {
                    parentContainer.removeShippingPriceAdjustment(existingPA);
                } else {
                    parentContainer.removePriceAdjustment(existingPA);
                }

                var newPA = null;
                if (adj.level === 'product') {
                    if (newType === 'amount') {
                        newPA = parentContainer.createPriceAdjustment(newPromoId, new AmountDiscount(newValue));
                    } else if (newType === 'percentage') {
                        newPA = parentContainer.createPriceAdjustment(newPromoId, new PercentageDiscount(newValue));
                    } else if (newType === 'fixed_price') {
                        newPA = parentContainer.createPriceAdjustment(newPromoId, new FixedPriceDiscount(newValue));
                    }
                } else if (adj.level === 'shipping') {
                    if (newType === 'amount') {
                        newPA = parentContainer.createShippingPriceAdjustment(newPromoId, new AmountDiscount(newValue));
                    } else if (newType === 'percentage') {
                        newPA = parentContainer.createShippingPriceAdjustment(newPromoId, new PercentageDiscount(newValue));
                    } else if (newType === 'fixed_price') {
                        newPA = parentContainer.createShippingPriceAdjustment(newPromoId, new FixedPriceDiscount(newValue));
                    }
                } else if (adj.level === 'order') {
                    if (newType === 'amount') {
                        newPA = parentContainer.createPriceAdjustment(newPromoId, new AmountDiscount(newValue));
                    } else if (newType === 'percentage') {
                        newPA = parentContainer.createPriceAdjustment(newPromoId, new PercentageDiscount(newValue));
                    } else if (newType === 'fixed_price') {
                        newPA = parentContainer.createPriceAdjustment(newPromoId, new FixedPriceDiscount(newValue));
                    }
                }

                if (newPA) {
                    newPA.setLineItemText(newItemText);
                    newPA.setReasonCode(newReasonCode);
                    newPA.setManual(true);
                }

            } else {
                // Only metadata changed → update existing
                existingPA.setLineItemText(newItemText);
                existingPA.setReasonCode(newReasonCode);
            }

            basketCalculationHelpers.calculateTotals(currentBasket);
        });

        var basketResponseHelper = require("*/cartridge/scripts/scapi/basketResponse.js");
        var basketResponse = basketResponseHelper.buildBasketResponse(currentBasket);
            response.setContentType('application/json');
        response.writer.print(JSON.stringify(basketResponse));

    } catch (e) {
        Logger.error(e);
        RESTResponseMgr.createError(400, "invalid-request", "Error Updating Price Adjustment", e.message).render();
    }
};

exports.setPriceAdjustment.public = true;
exports.deletePriceAdjustment.public = true;
exports.updatePriceAdjustment.public = true;
