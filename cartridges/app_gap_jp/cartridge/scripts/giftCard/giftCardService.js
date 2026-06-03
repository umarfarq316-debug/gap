var APIConstants = require("int_gap_jp/cartridge/scripts/APIConstants");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var brandHelper = require("*/cartridge/scripts/helpers/brand");
var AuthHelper = require("*/cartridge/scripts/login/auth");
var PaymentApiConst = require("*/cartridge/scripts/PaymentAPIConstants");
var Logger = require("dw/system/Logger");
var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
var Enums = require("*/cartridge/scripts/helpers/enum");
var preferences = require("*/cartridge/scripts/helpers/preference");
var JSONHelper = require("*/cartridge/scripts/helpers/json");
var Resource = require('dw/web/Resource');

function buildGiftCardRequest(vaultEntries) {
    var giftCardNumber, pin;

    for (var i = 0; i < vaultEntries.length; i++) {
        if (vaultEntries[i].index === 0) {
            giftCardNumber = vaultEntries[i].vaultId;
        } else if (vaultEntries[i].index === 1) {
            pin = vaultEntries[i].vaultId;
        }
    }

    var correlationId = request.httpHeaders.get('x-request-id');
    var userAgent = request.httpHeaders.get('user-agent');

    return {
        giftCardNumber: giftCardNumber,
        pin: pin,
        correlationId: correlationId,
        userAgent: userAgent
    };
}

function checkDuplicateGiftCard(vaultEntries, currentBasket) {
    var giftCardNumber = vaultEntries[0].vaultId;
    var paymentInstruments = currentBasket.getPaymentInstruments("GIFT_CARD");
    var iterator = paymentInstruments.iterator();
    while (iterator.hasNext()) {
        var existingPI = iterator.next();
        var existingGC = String(existingPI.paymentTransaction.custom.giftcardNumber).trim().toUpperCase();

        if (existingGC === giftCardNumber) {
            return {
                error: true,
                isFullAmountGC: false,
                isDuplicateGC: true,
                errorMessage: Resource.msg('error.giftcard.duplicate', 'checkout', null)
            };
        }
    }
    return { error: false };
}

/**
* Calls GAPTech Gift Card API to check gift card balance and returns the response
* @param {Object} giftCardRequest - request object containing gift card and context properties
* @returns {Object}
*/
function checkGiftCardBalance(giftCardRequest, currentBasket) {
    try {
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
        var accessToken = AuthHelper.getOAuthAccessToken();
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON
        };

        if (!accessToken) {
            var anonymousAccessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
            if (!anonymousAccessToken) {
                Logger.error("Attempted to call {0} without access token", APIConstants.CC_AUTH_FRAUD_SERVICE);
            } else {
                headers.Authorization  =  "Bearer " + anonymousAccessToken;
            }
        } else {
            headers.Authorization = "Bearer " + accessToken;
            Logger.info("access Token: {0}", headers.Authorization);
        }

        var customer_id = paymentRequestDataHelper.getExternalCustomerID(currentBasket.customer);
        var paymentApiAttributes = JSON.parse(preferenceHelper.getValue("paymentApiAttributes"));
        var response = GapServicesManager.post(APIConstants.GAPTech_GIFT_CARD_POST)
            .setHeaders(headers)
            .send({
                body: {
                        "header": {
                            "market_code": paymentApiAttributes.marketCode,
                            "country_code": Enums.Brand.MARKET_CODE_DEFAULT,
                            "brand": brandHelper.isGAPBrand() ? "GAP" : "BR",
                            "channel": PaymentApiConst.CHANNEL,
                            "currency": PaymentApiConst.CURRENCY,
                        },
                        "gift_cards": [{
                            "gift_card_identifier":giftCardRequest.giftCardNumber,
                            "gift_card_identifier_format": PaymentApiConst.PAYMENT_ID_FORMAT,
                            "pin_identifier": giftCardRequest.pin,
                            "pin_identifier_format": PaymentApiConst.PAYMENT_ID_FORMAT
                        }],
                        "audit_data": {
                            "customer_id": customer_id,
                            "client_app": paymentApiAttributes.clientApp,
                            "tracking_id": session.sessionID,
                        }
                    }
            });

        return response.parseJSON();
    } catch (error) {
        Logger.error("Error in checkGiftCardBalance: {0}, Stack: {1}", error.message, error.stack);
        return {error: true, errorMessage: error.message};
    }
}

/**
 * Calls Vault service to tokenize gift card number and PIN
 * @param {string} giftCardNumber - Plain gift card number
 * @param {string} pin - Plain gift card PIN
 * @returns {Object} Vault tokenized response
 */
function vaultEntries(giftCardNumber, pin) {
    var accessToken = AuthHelper.getOAuthAccessToken();
    var profileServiceHeaders = JSONHelper.parse(preferences.getValue("profileServiceHeaders"));
    var headers = {
        "Content-Type": APIConstants.CONTENT_TYPE_JSON,
        "X-App-Name": profileServiceHeaders.appName
    };

    if (!accessToken) {
        var anonymousAccessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
        if (!anonymousAccessToken) {
            Logger.error("Attempted to call {0} without access token", APIConstants.CC_AUTH_FRAUD_SERVICE);
        } else {
            headers.Authorization  =  "Bearer " + anonymousAccessToken;
        }
    } else {
        headers.Authorization = "Bearer " + accessToken;
        Logger.info("access Token: {0}", headers.Authorization);
    }

    var requestBody = [
        {
            type: "GIFT_CARD_NUMBER",
            plaintext: giftCardNumber,
            index: 0
        },
        {
            type: "GIFT_CARD_PIN",
            plaintext: pin,
            index: 1
        }
    ];
    var gift_valutEntries = GapServicesManager.post(APIConstants.GAPTech_GIFT_CARD_VALUT_ENTRIES)
        .setHeaders(headers)
        .send({body: requestBody});

    return gift_valutEntries.parseJSON();
}

module.exports = {
    checkGiftCardBalance: checkGiftCardBalance,
    vaultEntries: vaultEntries,
    buildGiftCardRequest: buildGiftCardRequest,
    checkDuplicateGiftCard: checkDuplicateGiftCard
};
