'use strict';

var Logger = require('dw/system/Logger');

/**
 * Builds a full SCAPI-style basket response including products, shipping, and order adjustments
 * @param {dw.order.Basket} currentBasket
 * @returns {Object} Response JSON
 */
function buildBasketResponse(currentBasket) {
    if (!currentBasket) return {};

    try {
        function getValue(obj) {
            return obj ? obj.value || 0 : 0;
        }

        function appendCustomAttributes(targetObj, sourceObj) {
            if (sourceObj && sourceObj.custom) {
                Object.keys(sourceObj.custom).forEach(function (attr) {
                    var val = sourceObj.custom[attr];
                    if (val !== undefined && val !== null && val !== '') {
                        targetObj['c_' + attr] = val;
                    }
                });
            }
        }

        function enrichProductItem(pli, pliObj) {
            var ProductMgr = require('dw/catalog/ProductMgr');
            var productHelper = require("*/cartridge/scripts/helpers/productHelpers");

            var product = ProductMgr.getProduct(pli.productID);
            if (!product) return;

            var colorValue = productHelper.getProductVariationValue(product, "color");
            var sizeValue = productHelper.getProductVariationValue(product, "size");
            var size2Value = productHelper.getProductVariationValue(product, "size2");

            var itemDesc = [sizeValue, size2Value].filter(Boolean).join(' ');

            pliObj.c_colorName = colorValue || '';
            pliObj.c_sizeName = itemDesc || '';
            pliObj.c_brand = product.brand || '';
        }

        var response = {
            basketId: currentBasket.getUUID(),
            currency: currentBasket.getCurrencyCode(),
            agentBasket: currentBasket.isAgentBasket(),
            channelType: currentBasket.getChannelType().displayValue,
            creationDate: currentBasket.creationDate ? currentBasket.creationDate.toISOString() : null,
            lastModified: currentBasket.lastModified ? currentBasket.lastModified.toISOString() : null,
            merchandizeTotalTax: getValue(currentBasket.getMerchandizeTotalTax()),

            customerInfo: currentBasket.customer && currentBasket.customer.profile ? {
                customerId: currentBasket.customer.ID,
                customerNo: currentBasket.customer.profile.customerNo,
                email: currentBasket.customer.profile.email || ''
            } : {},

            paymentInstruments: [],
            orderPriceAdjustments: [],
            productItems: [],
            shippingItems: [],
            shipments: [],

            productSubTotal: getValue(currentBasket.getAdjustedMerchandizeTotalGrossPrice()),
            productTotal: getValue(currentBasket.getAdjustedMerchandizeTotalPrice()),
            orderTotal: getValue(currentBasket.getTotalGrossPrice()),
            shippingTotal: getValue(currentBasket.getShippingTotalPrice()),
            shippingTotalTax: getValue(currentBasket.getShippingTotalTax()),
            taxTotal: getValue(currentBasket.getTotalTax()),
            adjustedMerchandizeTotalTax: getValue(currentBasket.getAdjustedMerchandizeTotalTax()),
            adjustedShippingTotalTax: getValue(currentBasket.getAdjustedShippingTotalTax())
        };

        appendCustomAttributes(response, currentBasket);

        if (currentBasket.billingAddress) {
            response.billingAddress = {
                id: currentBasket.billingAddress.UUID,
                firstName: currentBasket.billingAddress.firstName,
                lastName: currentBasket.billingAddress.lastName,
                fullName: currentBasket.billingAddress.fullName,
                address1: currentBasket.billingAddress.address1,
                city: currentBasket.billingAddress.city,
                stateCode: currentBasket.billingAddress.stateCode,
                postalCode: currentBasket.billingAddress.postalCode,
                countryCode: currentBasket.billingAddress.countryCode.value
            };
        }

        // --- Payment instruments ---
        if (currentBasket.paymentInstruments) {
            currentBasket.paymentInstruments.toArray().forEach(function (pi) {
                var paymentObj = {
                    paymentInstrumentId: pi.UUID,
                    paymentMethodId: pi.paymentMethod,
                    amount: pi.paymentTransaction ? getValue(pi.paymentTransaction.amount) : 0
                };

                if (pi.paymentMethod === 'CREDIT_CARD') {
                    paymentObj.lastFour = pi.creditCardNumberLastDigits;
                    paymentObj.owner = pi.creditCardHolder;
                    paymentObj.expirationYear = pi.creditCardExpirationYear;
                    paymentObj.expirationMonth = pi.creditCardExpirationMonth;
                    paymentObj.type = pi.creditCardType;
                    paymentObj.maskedCreditCardNumber = pi.maskedCreditCardNumber;
                } else if (pi.paymentMethod === 'GIFT_CERTIFICATE') {
                    paymentObj.giftCertificateCode = pi.giftCertificateCode;
                    paymentObj.maskedGiftCertificateCode = pi.maskedGiftCertificateCode;
                }

                appendCustomAttributes(paymentObj, pi);
                response.paymentInstruments.push(paymentObj);
            });
        }

        // --- Order-level adjustments ---
        currentBasket.priceAdjustments.toArray().forEach(function (pa) {
            var discount = pa.getAppliedDiscount();
            var type = null, amount = null, percentage = null;
            if (discount) {
                type = discount.getType().toLowerCase();
                if (type === 'amount') amount = discount.getAmount();
                if (type === 'percentage') percentage = discount.getPercentage();
            }

            var paObj = {
                priceAdjustmentId: pa.UUID,
                promotionId: pa.promotionID,
                reasonCode: pa.reasonCode.value,
                itemText: pa.lineItemText,
                manual: pa.manual,
                appliedDiscount: type === 'amount' ? { type: 'amount', amount: amount } : { type: 'percentage', percentage: percentage },
                price: getValue(pa.priceValue),
                createdBy: pa.getCreatedBy() ? pa.getCreatedBy() : '',
                creationDate: pa.getCreationDate() ?  pa.getCreationDate().toISOString() : null,
                lastModified: pa.getLastModified() ? pa.getLastModified().toISOString() : null,
                custom: pa.isCustom() 
            };
            appendCustomAttributes(paObj, pa);
            response.orderPriceAdjustments.push(paObj);
        });

        // --- Product items ---
        currentBasket.allProductLineItems.toArray().forEach(function (pli) {
            var pliObj = {
                itemId: pli.UUID,
                itemText: pli.productName,
                productId: pli.productID,
                productName: pli.productName,
                quantity: getValue(pli.quantity),
                price: getValue(pli.price),
                priceAfterItemDiscount: getValue(pli.getAdjustedPrice()),
                priceAfterOrderDiscount: getValue(pli.getProratedPrice()), 
                tax: getValue(pli.tax),
                taxBasis: getValue(pli.taxBasis),
                taxRate: pli.taxRate,
                gift: pli.isGift(),
                bonusProductLineItem: pli.isBonusProductLineItem(),
                basePrice: getValue(pli.getBasePrice()),
                adjustedTax: getValue(pli.getAdjustedTax()),
                shipmentId: pli.getShipment().ID,
                taxClassId: pli.getTaxClassID(), 
                priceAdjustments: []
            };

            appendCustomAttributes(pliObj, pli);
            enrichProductItem(pli, pliObj);

            pli.getPriceAdjustments().toArray().forEach(function (pa) {
                var discount = pa.getAppliedDiscount();
                var type = null, amount = null, percentage = null;
                if (discount) {
                    type = discount.getType().toLowerCase();
                    if (type === 'amount') amount = discount.getAmount();
                    if (type === 'percentage') percentage = discount.getPercentage();
                }

                var paObj = {
                    priceAdjustmentId: pa.UUID,
                    promotionId: pa.promotionID,
                    reasonCode: pa.reasonCode.value,
                    itemText: pa.lineItemText,
                    manual: pa.manual,
                    appliedDiscount: type === 'amount' ? { type: 'amount', amount: amount } : { type: 'percentage', percentage: percentage },
                    price: getValue(pa.price),
                    createdBy: pa.getCreatedBy() ? pa.getCreatedBy() : '',
                    creationDate: pa.getCreationDate() ? pa.getCreationDate().toISOString() : null,
                    lastModified: pa.getLastModified() ? pa.getLastModified().toISOString() : null,
                    custom: pa.isCustom()
                };
                appendCustomAttributes(paObj, pa);
                pliObj.priceAdjustments.push(paObj);
            });

            response.productItems.push(pliObj);
        });

        // --- Shipping items ---
        // --- Shipping items and shipments ---
        currentBasket.getShipments().toArray().forEach(function (shipment) {
            // shipping line items
            shipment.getShippingLineItems().toArray().forEach(function (sli) {
                var shippingItem = {
                    itemId: sli.UUID,
                    itemText: sli.lineItemText,
                    price: getValue(sli.price),
                    priceAfterItemDiscount: getValue(sli.adjustedPrice),
                    basePrice: getValue(sli.basePrice),
                    adjustedTax: getValue(sli.adjustedTax),
                    shipmentId: shipment.ID,
                    tax: getValue(sli.tax),
                    taxBasis: getValue(sli.taxBasis),
                    taxClassId: sli.taxClassID || null,
                    taxRate: sli.taxRate,
                    priceAdjustments: []
                };

                sli.getShippingPriceAdjustments().toArray().forEach(function (pa) {
                    var discount = pa.getAppliedDiscount();
                    var type = null, amount = null, percentage = null;
                    if (discount) {
                        type = discount.getType().toLowerCase();
                        if (type === 'amount') amount = discount.getAmount();
                        if (type === 'percentage') percentage = discount.getPercentage();
                    }

                    shippingItem.priceAdjustments.push({
                        priceAdjustmentId: pa.UUID,
                        promotionId: pa.promotionID,
                        reasonCode: pa.reasonCode.value || null,
                        itemText: pa.lineItemText,
                        manual: pa.manual,
                        appliedDiscount: type === 'amount' ? { type: 'amount', amount: amount } : { type: 'percentage', percentage: percentage },
                        price: getValue(pa.priceValue),
                        createdBy: pa.createdBy || null,
                        creationDate: pa.creationDate ? pa.creationDate.toISOString() : null,
                        lastModified: pa.lastModified ? pa.lastModified.toISOString() : null,
                        custom: pa.isCustom() || null
                    });
                });
                response.shippingItems.push(shippingItem);
            });

            // shipments summary
            var shipmentObj = {
                        shipmentId: shipment.ID,
                        productSubTotal: getValue(shipment.getAdjustedMerchandizeTotalPrice()),
                        productTotal: getValue(shipment.getProratedMerchandizeTotalPrice()),
                        gift: shipment.isGift(),
                        shipmentTotal: getValue(shipment.getAdjustedMerchandizeTotalPrice()),
                        shippingStatus: shipment.getShippingStatus().displayValue,
                        taxTotal: getValue(shipment.getAdjustedMerchandizeTotalTax()),
                        merchandizeTotalTax: getValue(shipment.getMerchandizeTotalTax()),
                        shippingTotal: getValue(shipment.getShippingTotalPrice()),
                        shippingTotalTax: getValue(shipment.getShippingTotalTax()),
                        adjustedMerchandizeTotalTax: getValue(shipment.getAdjustedMerchandizeTotalTax()),
                        adjustedShippingTotalTax: getValue(shipment.getAdjustedShippingTotalTax()),
                        shippingAddress: shipment.shippingAddress ? {
                            id: shipment.shippingAddress.UUID,
                            firstName: shipment.shippingAddress.firstName,
                            lastName: shipment.shippingAddress.lastName,
                            fullName: shipment.shippingAddress.fullName,
                            address1: shipment.shippingAddress.address1,
                            city: shipment.shippingAddress.city,
                            stateCode: shipment.shippingAddress.stateCode,
                            postalCode: shipment.shippingAddress.postalCode,
                            countryCode: shipment.shippingAddress.countryCode ? shipment.shippingAddress.countryCode.value : null
                        } : {},
                        shippingMethod: (function () {
                            if (!shipment.shippingMethod) return {};

                            var shippingMethodObj = {
                                id: shipment.shippingMethod.ID,
                                name: shipment.shippingMethod.displayName,
                                description: shipment.shippingMethod.description,
                                price: getValue(shipment.getShippingTotalPrice()),
                                shippingPromotions: []
                            };

                            appendCustomAttributes(shippingMethodObj, shipment.shippingMethod);

                            // shipment.getShippingLineItems().toArray().forEach(function (sli) {
                            //     sli.getShippingPriceAdjustments().toArray().forEach(function (pa) {
                            //         if (pa.promotionID) {
                            //             shippingMethodObj.shippingPromotions.push({
                            //                 calloutMsg: pa.lineItemText,
                            //                 promotionId: pa.promotionID,
                            //                 promotionName: pa.promotionID
                            //             });
                            //         }
                            //     });
                            // });

                            return shippingMethodObj;
                        })()
                    };
            appendCustomAttributes(shipmentObj, shipment);
            response.shipments.push(shipmentObj);

        });

        return response;

    } catch (e) {
        Logger.error('Error building basket response: {0}', e);
        return {};
    }
}

module.exports = {
    buildBasketResponse: buildBasketResponse
};