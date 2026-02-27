'use strict';

var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
var formatMoney = require('dw/util/StringUtils').formatMoney;

/**
 * Accepts a total object and formats the value
 * @param {dw.value.Money} total - Total price of the cart
 * @returns {string} the formatted money value
 */
function getTotals(total) {
    return !total.available ? '-' : formatMoney(total);
}

/**
 * @constructor
 * @classdesc gift card class that represents the order gift card pi totals of the current line item container
 *
 * @param {dw.order.lineItemContainer} lineItemContainer - The current user's line item container
 */
function giftcard(lineItemContainer) {
    var gcData = {};
    if (lineItemContainer) {
        var orderBalance = COHelpers.calculateNonGiftCardAmount(lineItemContainer);
        var paidWithGiftAmount = lineItemContainer.getTotalGrossPrice().subtract(orderBalance);
        gcData.orderBalance = orderBalance.value;
        gcData.paidWithGiftAmount = paidWithGiftAmount.value;
        gcData.orderBalanceFormatted = getTotals(orderBalance);
        gcData.paidWithGiftAmountFormatted = '-' + getTotals(paidWithGiftAmount);
    } else {
        gcData.orderBalance = '-';
        gcData.paidWithGiftAmount = '-';
        gcData.orderBalanceFormatted = '-';
        gcData.paidWithGiftAmountFormatted = '-';
    }
    return gcData;
}

module.exports = giftcard;
