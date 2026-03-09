var ProductMgr = require("dw/catalog/ProductMgr");
var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');

// dw.ocapi.shop.basket.modifyGETResponse
exports.modifyGETResponse = function (basket, basketResponse) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in  dw.ocapi.shop.basket.modifyGETResponse hook: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.items.modifyPOSTResponse
exports.modifyPOSTResponse = function (basket, basketResponse, productItems) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.items.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.customer.baskets.modifyGETResponse_v2
exports.modifyGETResponse_v2 = function (customer, customerBasketsResultResponse) {
    if (request.isSCAPI()) {
        try {
            if (!customerBasketsResultResponse.baskets || customerBasketsResultResponse.baskets.length === 0) {
                return new Status(Status.OK);
            }
            var baskets = customerBasketsResultResponse.baskets.toArray();

            baskets.forEach(function (basket) {
                if (basket.productItems && !basket.productItems.isEmpty()) {
                    var lineItems = basket.productItems.toArray();

                    lineItems.forEach(function (item) {
                        enrichLineItem(item);
                    });
                }
            });

            return new Status(Status.OK);
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.customer.baskets.modifyGETResponse_v2 hook: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.item.modifyPATCHResponse
exports.modifyPATCHResponse = function (basket, basketResponse, productItemId) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in  dw.ocapi.shop.basket.modifyGETResponse hook: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.item.modifyDELETEResponse
exports.modifyDELETEResponse = function (basket, basketResponse, productItemId) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.item.modifyDELETEResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.billing_address.modifyPUTResponse
exports.modifyPUTResponse = function (basket, basketResponse, addressRequest) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.billing_address.modifyPUTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.shipment.shipping_address.modifyPUTResponse
exports.modifyPUTResponse = function (basket, basketResponse, orderAddressRequest) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.shipment.shipping_address.modifyPUTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.payment_instrument.modifyPOSTResponse
exports.modifyPOSTResponse = function(basket, basketResponse, paymentInstrumentRequest){
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.payment_instrument.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.payment_instrument.modifyDELETEResponse
exports.modifyDELETEResponse = function(basket, basketResponse, paymentInstrumentId) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.payment_instrument.modifyDELETEResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.payment_instrument.modifyPATCHResponse
exports.modifyPATCHResponse = function(basket, basketResponse, paymentInstrumentId) {
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.payment_instrument.modifyPATCHResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.basket.coupon.modifyPOSTResponse
exports.modifyPOSTResponse = function(basket, basketResponse, couponRequest, addressRequest){
    if (request.isSCAPI()) {
        try {
            var pli = basketResponse.productItems ? basketResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.basket.coupon.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

// dw.ocapi.shop.order.modifyPOSTResponse
exports.modifyPOSTResponse = function(order, orderResponse){
     if (request.isSCAPI()) {
        try {
            var pli = orderResponse.productItems ? orderResponse.productItems.toArray() : [];
            pli.forEach(function (item) {
                enrichLineItem(item);
            });
        } catch (error) {
            Logger.error('Error in dw.ocapi.shop.order.modifyPOSTResponse: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}

function enrichLineItem(pli) {
    var product = pli.productId;
    var product = ProductMgr.getProduct(pli.productId);
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var colorValue = productHelper.getProductVariationValue(product, "color");
    var sizeValue = productHelper.getProductVariationValue(product, "size");
    var size2Value = productHelper.getProductVariationValue(product, "size2");
    var itemDesc = [sizeValue, size2Value].filter(Boolean).join(' ');

    pli.c_colorName = colorValue;
    pli.c_sizeName = itemDesc;
    pli.c_brand = product.brand ? product.brand : '';
}