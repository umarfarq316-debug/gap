"use strict";

var URLUtils = require("dw/web/URLUtils");
var Logger = require("dw/system/Logger");
var APIConstants = require("int_gap_jp/cartridge/scripts/APIConstants");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var AuthHelper = require("*/cartridge/scripts/login/auth");
var brandHelper = require("*/cartridge/scripts/helpers/brand");
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
var PaymentApiConst = require("*/cartridge/scripts/PaymentAPIConstants");

function initiateToken(currentBasket) {
    var headers = {
        "Content-Type": APIConstants.CONTENT_TYPE_JSON,
        "Accept": APIConstants.CONTENT_TYPE_JSON
    };

    var accessToken = AuthHelper.getOAuthAccessToken();

    if (!accessToken) {
        var anonymousAccessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
        if (!anonymousAccessToken) {
            Logger.error("Attempted to call {0} without access token", APIConstants.CC_AUTH_FRAUD_SERVICE);
        } else {
            headers.Authorization  = "Bearer " + anonymousAccessToken;
        }
    } else {
        headers.Authorization = "Bearer " + accessToken;
        Logger.info("access Token: {0}", headers.Authorization);
    }

    var paymentApiAttributes = JSON.parse(preferenceHelper.getValue("paymentApiAttributes"));
    var response = GapServicesManager.post(APIConstants.PAYPAY_TOKEN_SERVICE)
        .setHeaders(headers)
        .send({
            body: {
                order_header: {
                    brand: brandHelper.isGAPBrand() ? "GAP" : "BR",
                    channel: PaymentApiConst.CHANNEL,
                    currency: PaymentApiConst.CURRENCY,
                    market_code: paymentApiAttributes.marketCode,
                    payment_mode: currentBasket.paymentInstrument.paymentMethod
                },
                merchant: {
                    redirect_confirm_url: URLUtils.https("PayPay-Callback").toString(),
                    redirect_cancel_url: URLUtils.https("Checkout-Begin", "stage", "payment", "error", "true").toString()  
                },
                order_details: {
                    order_total: currentBasket.totalGrossPrice.value
                },
                customer_details: {
                    id: currentBasket.customer.ID,
                    email_address: currentBasket.customerEmail
                },
                audit_data: {
                    client_app: paymentApiAttributes.clientApp,
                    tracking_id: session.sessionID
                }
            }
        });

    return response.parseJSON();
}

module.exports = {
    initiateToken: initiateToken
};
