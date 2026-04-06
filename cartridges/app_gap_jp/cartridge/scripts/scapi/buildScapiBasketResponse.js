'use strict';

var Logger = require('dw/system/Logger');
var ProductMgr = require('dw/catalog/ProductMgr');

/**
 * Builds a full SCAPI-style basket response including products, shipping, coupons, and order adjustments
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
            var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
            var priceBookUtil = require("*/cartridge/scripts/util/priceBookUtil");

            var product = ProductMgr.getProduct(pli.productID);
            if (!product) return;
            var priceModel = product.getPriceModel();

            var colorValue = productHelper.getProductVariationValue(product, "color");
            var sizeValue = productHelper.getProductVariationValue(product, "size");
            var size2Value = productHelper.getProductVariationValue(product, "size2");
            var itemDesc = [sizeValue, size2Value].filter(Boolean).join(' ');

            var brand = (product.brand || '').toLowerCase();
            var applicablePriceBooks = priceBookUtil.getApplicablePriceBooks(brand);
            var salePricebook = applicablePriceBooks.salePricebook || {};
            var listPricebook = applicablePriceBooks.listPricebook || {};
            var unitSalePrice = priceModel.getPriceBookPrice(salePricebook.ID);
            var unitStandardPrice = priceModel.getPriceBookPrice(listPricebook.ID);

            pliObj.c_colorName = colorValue || '';
            pliObj.c_sizeName = itemDesc || '';
            pliObj.c_brand = product.brand || '';
            pliObj.c_unitSalePrice = unitSalePrice.value;
            pliObj.c_unitStandardPrice = unitStandardPrice.value;
        }

        var response = {
            basketId: currentBasket.getUUID(),
            currency: currentBasket.getCurrencyCode(),
            agentBasket: currentBasket.isAgentBasket(),
            channelType: currentBasket.getChannelType() ? currentBasket.getChannelType().displayValue : null,
            creationDate: currentBasket.creationDate ? currentBasket.creationDate.toISOString() : null,
            lastModified: currentBasket.lastModified ? currentBasket.lastModified.toISOString() : null,
            merchandizeTotalTax: getValue(currentBasket.getMerchandizeTotalTax()),

            customerInfo: currentBasket.customer && currentBasket.customer.profile ? {
                customerId: currentBasket.customer.ID,
                customerNo: currentBasket.customer.profile.customerNo,
                email: currentBasket.customer.profile.email || ''
            } : {},

            productSubTotal: getValue(currentBasket.getAdjustedMerchandizeTotalPrice(false)),
            productTotal: getValue(currentBasket.getAdjustedMerchandizeTotalPrice()),
            orderTotal: getValue(currentBasket.getTotalGrossPrice()),
            shippingTotal: getValue(currentBasket.getShippingTotalPrice()),
            shippingTotalTax: getValue(currentBasket.getShippingTotalTax()),
            taxTotal: getValue(currentBasket.getTotalTax()),
            adjustedMerchandizeTotalTax: getValue(currentBasket.getAdjustedMerchandizeTotalTax()),
            adjustedShippingTotalTax: getValue(currentBasket.getAdjustedShippingTotalTax())
        };

        appendCustomAttributes(response, currentBasket);

        // --- Conditional fields ---
        // Coupon items
        if (currentBasket.couponLineItems && currentBasket.couponLineItems.length > 0) {
            response.couponItems = [];
            currentBasket.couponLineItems.toArray().forEach(function (cli) {
                response.couponItems.push({
                    couponItemId: cli.UUID,
                    code: cli.couponCode,
                    statusCode: cli.statusCode ? cli.statusCode.toLowerCase() : '',
                    valid: cli.valid
                });
            });
        }

        // Billing address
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
                countryCode: getValue(currentBasket.billingAddress.countryCode)
            };
        }

        // Payment instruments
        if (currentBasket.paymentInstruments && currentBasket.paymentInstruments.length > 0) {
            response.paymentInstruments = [];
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

        // Order price adjustments
        var orderPAs = currentBasket.priceAdjustments.toArray();
        if (orderPAs.length > 0) {
            response.orderPriceAdjustments = [];
            orderPAs.forEach(function (pa) {
                var discount = pa.getAppliedDiscount();
                var type = null, amount = null, percentage = null;
                if (discount) {
                    type = discount.getType().toLowerCase();
                    if (type === 'amount') amount = discount.getAmount();
                    else if (type === 'percentage') percentage = discount.getPercentage();
                    else if (type === 'fixed_price') amount = discount.getFixedPrice();
                }

                var paObj = {
                    priceAdjustmentId: pa.UUID,
                    promotionId: pa.promotionID,
                    reasonCode: getValue(pa.reasonCode),
                    itemText: pa.lineItemText,
                    manual: pa.manual,
                    appliedDiscount: type === 'amount' || type === 'fixed_price' ? { type: type, amount: amount } : { type: 'percentage', percentage: percentage },
                    price: pa.priceValue,
                    createdBy: pa.getCreatedBy() ? pa.getCreatedBy() : '',
                    creationDate: pa.getCreationDate() ? pa.getCreationDate().toISOString() : null,
                    lastModified: pa.getLastModified() ? pa.getLastModified().toISOString() : null,
                    custom: pa.isCustom()
                };
                appendCustomAttributes(paObj, pa);
                response.orderPriceAdjustments.push(paObj);
            });
        }

        // Product items
        var plis = currentBasket.allProductLineItems.toArray();
        if (plis.length > 0) {
            response.productItems = [];
            plis.forEach(function (pli) {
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
                    taxClassId: pli.getTaxClassID()
                };

                appendCustomAttributes(pliObj, pli);
                enrichProductItem(pli, pliObj);

                var pliPA = pli.getPriceAdjustments().toArray();
                if (pliPA.length > 0) {
                    pliObj.priceAdjustments = [];
                    pliPA.forEach(function (pa) {
                        var discount = pa.getAppliedDiscount();
                        var type = null, amount = null, percentage = null;
                        if (discount) {
                            type = discount.getType().toLowerCase();
                            if (type === 'amount') amount = discount.getAmount();
                            else if (type === 'percentage') percentage = discount.getPercentage();
                            else if (type === 'fixed_price') amount = discount.getFixedPrice();
                        }

                        var paObj = {
                            priceAdjustmentId: pa.UUID,
                            promotionId: pa.promotionID,
                            reasonCode: getValue(pa.reasonCode),
                            itemText: pa.lineItemText,
                            manual: pa.manual,
                            appliedDiscount: type === 'amount' || type === 'fixed_price' ? { type: type, amount: amount } : { type: 'percentage', percentage: percentage },
                            price: getValue(pa.price),
                            createdBy: pa.getCreatedBy() ? pa.getCreatedBy() : '',
                            creationDate: pa.getCreationDate() ? pa.getCreationDate().toISOString() : null,
                            lastModified: pa.getLastModified() ? pa.getLastModified().toISOString() : null,
                            custom: pa.isCustom()
                        };
                        appendCustomAttributes(paObj, pa);
                        pliObj.priceAdjustments.push(paObj);
                    });
                }

                response.productItems.push(pliObj);
            });
        }

        // Shipping items & shipments
        var shipments = currentBasket.getShipments().toArray();
        if (shipments.length > 0) {
            response.shippingItems = [];
            response.shipments = [];

            shipments.forEach(function (shipment) {
                // Shipping line items
                var slis = shipment.getShippingLineItems().toArray();
                if (slis.length > 0) {
                    slis.forEach(function (sli) {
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
                            taxRate: sli.taxRate
                        };

                        var sliPA = sli.getShippingPriceAdjustments().toArray();
                        if (sliPA.length > 0) {
                            shippingItem.priceAdjustments = [];
                            sliPA.forEach(function (pa) {
                                var discount = pa.getAppliedDiscount();
                                var type = null, amount = null, percentage = null;
                                if (discount) {
                                    type = discount.getType().toLowerCase();
                                    if (type === 'amount') amount = discount.getAmount();
                                    else if (type === 'percentage') percentage = discount.getPercentage();
                                    else if (type === 'fixed_price' || type ==='fixed_price_shipping' ) amount = discount.getFixedPrice();
                                }

                                shippingItem.priceAdjustments.push({
                                    priceAdjustmentId: pa.UUID,
                                    promotionId: pa.promotionID,
                                    reasonCode: getValue(pa.reasonCode) || null,
                                    itemText: pa.lineItemText,
                                    manual: pa.manual,
                                   // appliedDiscount: type === 'amount' || type === 'fixed_price' || type ==='fixed_price_shipping' ? { type: type, amount: amount } : { type: 'percentage', percentage: percentage },
                                   appliedDiscount: type === 'amount' ? { type: 'amount', amount: amount } : type === 'fixed_price' || type === 'fixed_price_shipping'? { type: 'fixed_price', amount: amount }: { type: 'percentage', percentage: percentage },
                                    price: pa.priceValue,
                                    createdBy: pa.createdBy || null,
                                    creationDate: pa.creationDate ? pa.creationDate.toISOString() : null,
                                    lastModified: pa.lastModified ? pa.lastModified.toISOString() : null,
                                    custom: pa.isCustom() || null
                                });
                            });
                        }

                        response.shippingItems.push(shippingItem);
                    });
                }

                // Shipments summary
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
                    adjustedShippingTotalTax: getValue(shipment.getAdjustedShippingTotalTax())
                };

                if (shipment.shippingAddress) {
                    shipmentObj.shippingAddress = {
                        id: shipment.shippingAddress.UUID,
                        firstName: shipment.shippingAddress.firstName,
                        lastName: shipment.shippingAddress.lastName,
                        fullName: shipment.shippingAddress.fullName,
                        address1: shipment.shippingAddress.address1,
                        city: shipment.shippingAddress.city,
                        stateCode: shipment.shippingAddress.stateCode,
                        postalCode: shipment.shippingAddress.postalCode,
                        countryCode: shipment.shippingAddress.countryCode ? shipment.shippingAddress.countryCode.value : null
                    };
                }

                if (shipment.shippingMethod) {
                    var shippingMethodObj = {
                        id: shipment.shippingMethod.ID,
                        name: shipment.shippingMethod.displayName,
                        description: shipment.shippingMethod.description,
                        price: getValue(shipment.getShippingTotalPrice()),
                        shippingPromotions: []
                    };
                    appendCustomAttributes(shippingMethodObj, shipment.shippingMethod);
                    shipmentObj.shippingMethod = shippingMethodObj;
                }

                appendCustomAttributes(shipmentObj, shipment);
                response.shipments.push(shipmentObj);
            });
        }

        return response;

    } catch (e) {
        Logger.error('Error building basket response: {0}', e);
        return {};
    }
}

module.exports = {
    buildBasketResponse: buildBasketResponse
};