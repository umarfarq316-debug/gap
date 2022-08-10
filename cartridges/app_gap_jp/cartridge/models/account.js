"use strict";

var Resource = require("dw/web/Resource");

var base = module.superModule;
var creditCardHelper = require("*/cartridge/scripts/helpers/CreditCardHelper");

/**
 * Returns an object that contains profile information
 *
 * @returns {Object}
 */
function getUserProfile() {
    var profileHelper = require("*/cartridge/scripts/helpers/profileHelper");

    var profileResult = profileHelper.getUserProfile();

    if (profileResult.valid) {
        return profileResult.profileInfo;
    }

    return null;
}

module.exports = function account(currentCustomer, addressModel, orderModel)  {
    var creditCardsListObj = creditCardHelper.getCreditCardsList();
    var creditCardsList = require("~/cartridge/scripts/helpers/creditCardsHelper").addImagesToCreditCards(creditCardsListObj.creditCardsList);

    base.call(this, currentCustomer, addressModel, orderModel);
    this.customerPaymentInstruments = creditCardsListObj && creditCardsListObj.valid && creditCardsList ? creditCardsList : [];
    this.paymentCardListError = creditCardsListObj.error ? Resource.msg("error.saved.creditcards.load.fail", "payment", null) : null;

    if (currentCustomer.raw.authenticated) {
        this.profile = getUserProfile();
    }
};
