'use strict';
var BasketMgr = require('dw/order/BasketMgr');
var Transaction = require("dw/system/Transaction");

exports.onRequest = function () {
    var userAgent = request.httpUserAgent;
    var referer = request.httpReferer ? request.httpReferer : '';

    var isExternalRedirect = (referer && (
        referer.includes("placeOrder") ||
        referer.includes("adyen") ||
        referer.includes("threedsnotification") ||
        referer.includes("challengenotification") ||
        referer.includes("veritrans.co.jp")
    ));
    if (!isSafari(userAgent) && !isExternalRedirect) {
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

