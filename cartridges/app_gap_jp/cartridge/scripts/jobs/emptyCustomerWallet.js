"use strict";

var Logger = require("dw/system/Logger");
var CustomerMgr = require("dw/customer/CustomerMgr");
var Transaction = require("dw/system/Transaction");

function execute() {
    try {
        var customerProfiles = CustomerMgr.searchProfiles("", "customerNo ASC");

        while (customerProfiles.hasNext()) {
            var customerProfile = customerProfiles.next();
            var wallet = customerProfile.customer.getProfile().getWallet();
            var paymentInstruments = wallet.getPaymentInstruments();

            if (paymentInstruments && paymentInstruments.length > 0) {
                removeCustomerPayments(paymentInstruments, wallet);
            }
        }
    } catch (error) {
        Logger.error("emptyCustomerWallet.js : An error occurred while executing job " + error.message);
    }
}

/**
 * @param {Object} paymentInstruments - All Payments metthod
 * @param {Object} wallet - customers wallet
 */
function removeCustomerPayments(paymentInstruments, wallet) {
    Transaction.wrap(function () {
        for (var i in paymentInstruments) {
            var paymentInstrument = paymentInstruments[i];
            wallet.removePaymentInstrument(paymentInstrument);
        }
    });
}

exports.execute = execute;
