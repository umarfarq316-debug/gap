"use strict";

var server = require("server");

server.extend(module.superModule);

server.append("RemoveProductLineItem", function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var toastMessage = Resource.msg("product.removed.toast", "cart", null);

    res.json({
        message:toastMessage,
        success: true
    });

    return next();
});

server.append("Show", function (req, res, next) {
    var BasketMgr = require("dw/order/BasketMgr");
    var viewData = res.getViewData();
    var currentBasket = BasketMgr.getCurrentBasket();
    var ShippingMgr = require("dw/order/ShippingMgr");
    var freeShippingAmount;

    if (currentBasket) {
        if (currentBasket.merchandizeTotalPrice.available) {
            viewData.merchandizeTotalPrice = parseInt(currentBasket.merchandizeTotalPrice.value, 10);
            freeShippingAmount = ShippingMgr.getDefaultShippingMethod().custom.freeShippingAmount;
            viewData.freeShippingAmount = freeShippingAmount;
        }
        res.setViewData(viewData);
    }

    return next();
});

module.exports = server.exports();
