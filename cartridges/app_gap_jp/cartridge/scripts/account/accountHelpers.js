"use strict";

/**
 * Creates an account model for the current customer
 * @param {Object} req - local instance of request object
 * @returns {Object} a plain object of the current customer's account
 */
function getAccountModel(req) {
    var AccountModel = require("*/cartridge/models/account");

    if (!req.currentCustomer.profile) {
        return null;
    }

    return new AccountModel(req.currentCustomer);
}

module.exports = {
    getAccountModel: getAccountModel
};

