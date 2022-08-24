"use strict";

var Money = require("dw/value/Money");

/**
 * @function formatMoneyValue
 *
 * @description Helper function to format money value by rounds the number by 2 decimal places
 * @param {Object} money
 * @returns {Decimal}
 */
function formatMoneyValue(money) {
    if (money instanceof Money) {
        return money == Money.NOT_AVAILABLE ? 0.00 : money.decimalValue.get();
    }

    return money;
}


module.exports = Object.assign((module.superModule || {}), {
    formatMoneyValue: formatMoneyValue
});
