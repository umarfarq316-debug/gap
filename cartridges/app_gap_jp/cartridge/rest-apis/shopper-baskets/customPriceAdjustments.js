var RESTResponseMgr = require("dw/system/RESTResponseMgr");
var Site = require('dw/system/Site');
var Logger = require("dw/system/Logger");

exports.setPriceAdjustment = function () {
    var AmountDiscount = require('dw/campaign/AmountDiscount');
    var PercentageDiscount = require('dw/campaign/PercentageDiscount');
    var FixedPriceDiscount = require('dw/campaign/FixedPriceDiscount');
    var FixedPriceShippingDiscount = require('dw/campaign/FixedPriceShippingDiscount');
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
                        priceAdjustment = foundSLI.createShippingPriceAdjustment(promoID,new FixedPriceShippingDiscount(discountValue));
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
        var basketResponseHelper = require("*/cartridge/scripts/scapi/buildScapiBasketResponse.js");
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

exports.updatePriceAdjustment = function () {
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var BasketMgr = require("dw/order/BasketMgr");
    var Transaction = require("dw/system/Transaction");
    var Logger = require('dw/system/Logger');
    var AmountDiscount = require('dw/campaign/AmountDiscount');
    var PercentageDiscount = require('dw/campaign/PercentageDiscount');
    var FixedPriceDiscount = require('dw/campaign/FixedPriceDiscount');
    var FixedPriceShippingDiscount = require('dw/campaign/FixedPriceShippingDiscount');

    try {
        // Get basketId and priceAdjustmentId from path
        var basketId = request.getSCAPIPathParameters().get('basketId');
        var priceAdjustmentId = request.getSCAPIPathParameters().get('priceAdjustmentId');

        var currentBasket = BasketMgr.getCurrentBasket();
        if (!currentBasket) {
            RESTResponseMgr.createError(404, "basket-not-found", "Basket Not Found", "No current basket found.").render();
            return;
        }

        if (currentBasket.getUUID() !== basketId) {
            RESTResponseMgr.createError(400, "basket-mismatch", "Basket Mismatch", "Provided basketId does not match the current basket.").render();
            return;
        }

        // Parse request body
        var adj = JSON.parse(request.httpParameterMap.requestBodyAsString || '{}');

        // Find the price adjustment and its parent
        var existingPA = null;
        var parent = null;

        // Order-level adjustments
        currentBasket.getPriceAdjustments().toArray().forEach(function (pa) {
            if (pa.getUUID() === priceAdjustmentId) {
                existingPA = pa;
                parent = currentBasket;
            }
        });

        // Product-level adjustments
        if (!existingPA) {
            currentBasket.getAllProductLineItems().toArray().forEach(function (item) {
                item.getPriceAdjustments().toArray().forEach(function (pa) {
                    if (pa.getUUID() === priceAdjustmentId) {
                        existingPA = pa;
                        parent = item;
                    }
                });
            });
        }

        // Shipping-level adjustments
        if (!existingPA) {
            currentBasket.getShipments().toArray().forEach(function (shipment) {
                shipment.getShippingLineItems().toArray().forEach(function (shippingItem) {
                    shippingItem.getShippingPriceAdjustments().toArray().forEach(function (pa) {
                        if (pa.getUUID() === priceAdjustmentId) {
                            existingPA = pa;
                            parent = shippingItem;
                        }
                    });
                });
            });
        }

        if (!existingPA) {
            RESTResponseMgr.createError(404, "price-adjustment-not-found", "Price Adjustment Not Found", "No price adjustment found in the basket.").render();
            return;
        }

        // Get existing discount details
        var existingDiscount = existingPA.getAppliedDiscount();
        var oldType = existingDiscount ? existingDiscount.getType().toLowerCase() : null;
        var oldValue = null;
        if (existingDiscount) {
            switch (oldType) {
                case 'amount':
                    oldValue = existingDiscount.getAmount();
                    break;
                case 'percentage':
                    oldValue = existingDiscount.getPercentage();
                    break;
                case 'fixed_price':
                case 'fixed_price_shipping':
                    oldValue = existingDiscount.getFixedPrice();
                    break;
            }
        }
        var oldPromo = existingPA.getPromotionID ? existingPA.getPromotionID() : null;

        // New values from request (fall back to old values if not provided)
        var newType = adj.discount && adj.discount.type ? adj.discount.type.toLowerCase() : oldType;
        var newValue = adj.discount && adj.discount.value !== undefined ? Number(adj.discount.value) : oldValue;
        var newPromo = adj.promotionId || oldPromo;
        var newItemText = adj.itemText || null;
        var newReasonCode = adj.reasonCode || null;

        Transaction.wrap(function () {
            var isDiscountChanged = (oldType !== newType) || (oldValue !== newValue) || (oldPromo !== newPromo);

            if (isDiscountChanged) {
                // Remove existing PA
                if (parent instanceof dw.order.ShippingLineItem) {
                    parent.removeShippingPriceAdjustment(existingPA);
                } else if (parent instanceof dw.order.ProductLineItem) {
                    parent.removePriceAdjustment(existingPA);
                } else {
                    parent.removePriceAdjustment(existingPA);
                }

                // Create new PA based on type
                var newPA = null;
                if (parent instanceof dw.order.ShippingLineItem) {
                    if (newType === 'amount') {
                        newPA = parent.createShippingPriceAdjustment(newPromo, new dw.campaign.AmountDiscount(newValue));
                    } else if (newType === 'percentage') {
                        newPA = parent.createShippingPriceAdjustment(newPromo, new dw.campaign.PercentageDiscount(newValue));
                    } else if (newType === 'fixed_price') {
                        newPA = parent.createShippingPriceAdjustment(newPromo, new dw.campaign.FixedPriceShippingDiscount(newValue));
                    }
                } else {
                    if (newType === 'amount') {
                        newPA = parent.createPriceAdjustment(newPromo, new dw.campaign.AmountDiscount(newValue));
                    } else if (newType === 'percentage') {
                        newPA = parent.createPriceAdjustment(newPromo, new dw.campaign.PercentageDiscount(newValue));
                    } else if (newType === 'fixed_price') {
                        newPA = parent.createPriceAdjustment(newPromo, new dw.campaign.FixedPriceDiscount(newValue));
                    }
                }

                // Update metadata
                if (newItemText) newPA.setLineItemText(newItemText);
                if (newReasonCode) newPA.setReasonCode(newReasonCode);
                newPA.setManual(true);
            } else {
                // Only metadata changed: update existing PA
                if (newItemText) existingPA.setLineItemText(newItemText);
                if (newReasonCode) existingPA.setReasonCode(newReasonCode);
            }

            // Recalculate basket totals
            basketCalculationHelpers.calculateTotals(currentBasket);
        });

        // Build and return updated basket response
        var basketResponseHelper = require("*/cartridge/scripts/scapi/buildScapiBasketResponse.js");
        var basketResponse = basketResponseHelper.buildBasketResponse(currentBasket);
        response.setContentType('application/json');
        response.writer.print(JSON.stringify(basketResponse));

    } catch (e) {
        Logger.error("Error updating price adjustment: {0}", e);
        RESTResponseMgr.createError(400, "invalid-request", "Error Updating Price Adjustment", e.message).render();
    }
};

exports.setPriceAdjustment.public = true;
exports.updatePriceAdjustment.public = true;