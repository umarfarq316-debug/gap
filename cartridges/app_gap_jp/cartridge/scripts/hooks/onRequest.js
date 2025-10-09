'use strict';
var BasketMgr = require('dw/order/BasketMgr');
var Transaction = require("dw/system/Transaction");

exports.onRequest = function () {
    var userAgent = request.httpUserAgent;
    if (!isSafari(userAgent)) {
        // This means it's Chrome or any non-Safari browser
        var basket = BasketMgr.getCurrentOrNewBasket();
        if (basket && basket.custom.applePayOrder == "yes") {
            Transaction.wrap(function () {
                basket.custom.applePayOrder = "no";
            });
        }
    }
};

function isSafari(userAgent) {
    return /Safari/.test(userAgent) && !/Chrome/.test(userAgent);
}

