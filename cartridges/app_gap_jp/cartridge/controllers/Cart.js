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
            viewData.shippingPrice = parseInt(currentBasket.shippingTotalPrice.value, 10);
        }
        res.setViewData(viewData);
    }

    return next();
});

/**
 * Cart-AddCoupon : The Cart-AddCoupon endpoint is responsible for adding a coupon to a basket
 * @name Base/Cart-AddCoupon
 * @function
 * @memberof Cart
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */

server.append("AddCoupon", function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var BasketMgr = require("dw/order/BasketMgr");
    var Transaction = require("dw/system/Transaction");

    var viewData = res.getViewData();
    var currentBasket = BasketMgr.getCurrentBasket();
    

    if (!viewData.error) {
        var error = false ;
        var errorMessage ;
        currentBasket.couponLineItems.toArray().forEach(couponLineItem => {
            if (!couponLineItem.applied) {
                error = true;
                errorMessage = Resource.msg("error.unable.to.add.coupon", "cart", null); 
                Transaction.wrap(function () {
                    return currentBasket.removeCouponLineItem(couponLineItem);
                });
            }
        });
    
        if (error) {
            res.json({
                error: error,
                errorMessage: errorMessage
            });
            return next();
        }
    }

    return next();
});

server.append("RemoveCouponLineItem", function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var toastMessage = Resource.msg("remove.coupon.toast", "cart", null);
    var viewData = res.getViewData();

    if (!viewData.error && !viewData.errorMessage) {
        viewData.toastMessage = toastMessage;
    }

    return next();
});

module.exports = server.exports();
