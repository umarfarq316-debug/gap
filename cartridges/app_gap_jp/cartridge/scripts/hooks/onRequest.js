'use strict';
var BasketMgr = require('dw/order/BasketMgr');
var Transaction = require("dw/system/Transaction");

exports.onRequest = function () {
     var userAgent = request.httpUserAgent;
    if (!isSafari(userAgent)) {
        // This means it's Chrome or any non-Safari browser
        var basket = BasketMgr.getCurrentBasket();
        if (basket && basket.custom.applePaySession == "yes") {
            Transaction.wrap(function () {
                basket.custom.applePaySession = "";
            });
        }
    }
};

function isSafari(userAgent) {
    return /Safari/.test(userAgent) && !/Chrome/.test(userAgent);
}

