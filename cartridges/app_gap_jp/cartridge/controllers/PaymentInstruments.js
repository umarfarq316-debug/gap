"use strict";

/**
 * @namespace PaymentInstruments
 */

var server = require("server");
server.extend(module.superModule);

var userLoggedIn = require("*/cartridge/scripts/middleware/userLoggedIn");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
const JSONHelper = require("*/cartridge/scripts/helpers/json");
var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");

/**
 * PaymentInstruments-List : Extended endpoint PaymentInstruments-List to fetch and list GAP User Credit cards
 * @name Base/PaymentInstruments-List
 * @function
 * @memberof PaymentInstruments
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {middleware} - consentTracking.consent
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace("List", userLoggedIn.validateLoggedIn, consentTracking.consent, function (req, res, next) {
    var gapCreditCardsList = require("*/cartridge/scripts/helpers/CreditCardHelper").getCreditCardsList();
    var creditCardsList = gapCreditCardsList.creditCardsList;

    // Add card type images
    if (gapCreditCardsList.valid && creditCardsList && creditCardsList.length > 0) {
        Object.keys(creditCardsList).forEach(function (key) {
            creditCardsList[key].cardTypeImage =  {
                src: URLUtils.staticURL("/images/" +
                    creditCardsList[key].creditCardType.toLowerCase().replace(/\s/g, "") +
                    "-dark.svg"),
                alt: creditCardsList[key].creditCardType
            };
        });
    }

    res.render("account/payment/payment", {
        error: !gapCreditCardsList.valid,
        errorMessage : !gapCreditCardsList.valid ? JSONHelper.parse(gapCreditCardsList.error).userMessage : "",
        paymentInstruments: creditCardsList,
        noSavedPayments: creditCardsList.length === 0,
        actionUrl: URLUtils.url("PaymentInstruments-DeletePayment").toString(),
        addPaymentUrl: URLUtils.url("PaymentInstruments-AddPayment").toString(),
        breadcrumbs: [
            {
                htmlValue: Resource.msg("global.home", "common", null),
                url: URLUtils.home().toString()
            },
            {
                htmlValue: Resource.msg("page.title.myaccount", "account", null),
                url: URLUtils.url("Account-Show").toString()
            }
        ]
    });
    next();
});

module.exports = server.exports();
