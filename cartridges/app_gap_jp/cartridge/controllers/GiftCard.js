'use strict';

var server = require('server');
var BasketMgr = require('dw/order/BasketMgr');
var PaymentMgr = require('dw/order/PaymentMgr');
var PaymentInstrument = require('dw/order/PaymentInstrument');
var HookMgr = require("dw/system/HookMgr");
var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
var giftCardHelper = require('*/cartridge/scripts/giftCard/giftCardService');
var giftcard = require('*/cartridge/models/giftcard');
var csrfProtection = require('*/cartridge/scripts/middleware/csrf');

/**
 * GiftCard-BalanceCheck : Applies a gift card to the current basket using vault entries and payment processor hook
 * @name GiftCard-BalanceCheck
 * @function
 * @param {serverfunction} - post
 * @memberof GiftCard
 * @returns {json} - success status and processor response
 */
server.post('BalanceCheck', csrfProtection.validateAjaxRequest, function (req, res, next) {
    var currentBasket = BasketMgr.getCurrentBasket();
    var giftCardNumber = req.form.giftCardNumber;
    var giftCardPIN = req.form.giftCardPin;
    var valutEntriesResult = giftCardHelper.valutEnrties(giftCardNumber, giftCardPIN);
    if (!valutEntriesResult || !valutEntriesResult.length) {
        return res.json({ success: false, message: "Vault failed" });
    }
    var result = {error: false,errorMessage: ''};
    if (!empty(valutEntriesResult)) {
        var processor = PaymentMgr.getPaymentMethod(PaymentInstrument.METHOD_GIFT_CERTIFICATE).getPaymentProcessor();
        if (HookMgr.hasHook('app.payment.processor.' + processor.ID.toLowerCase())) {
            var paymentInfo = {
                vaultEntries: valutEntriesResult 
            };
            // Calling the payment processor to create the payment instrument
            result = HookMgr.callHook('app.payment.processor.' + processor.ID.toLowerCase(), 'Handle', currentBasket, paymentInfo, PaymentInstrument.METHOD_GIFT_CERTIFICATE);
        } else {
            result = HookMgr.callHook('app.payment.processor.default', 'Handle');
        }
    }
    var giftcardTotals = giftcard(currentBasket);
    res.json ({
        success: !result.error,
        giftDetails: COHelpers.prepareGiftCardList(currentBasket),
        isFullAmountGC: giftcardTotals.isFullAmountGC,
        gcAmount: giftcardTotals.paidWithGiftAmountFormatted,
        dueAmount: giftcardTotals.orderBalanceFormatted,
        message: result.errorMessage,
        result:result
    });

    return next();
});

/**
 * GiftCard-ApplyGiftCard : Applies a gift card to the current basket using vault entries and payment processor hook
 * @name GiftCard-ApplyGiftCard
 * @function
 * @param {serverfunction} - post
 * @memberof GiftCard
 * @returns {json} - success status and processor response
 */
server.post('ApplyGiftCard', csrfProtection.validateAjaxRequest, function (req, res, next) {
    var currentBasket = BasketMgr.getCurrentBasket();
    var giftCardNumber = req.form.giftCardNumber;
    var giftCardPIN = req.form.giftCardPin;
    var valutEntriesResult = giftCardHelper.valutEnrties(giftCardNumber, giftCardPIN);
    if (!valutEntriesResult || !valutEntriesResult.length) {
        return res.json({ success: false, message: "Vault failed" });
    }
    var result = {error: false,errorMessage: ''};
    if (!empty(valutEntriesResult)) {
        var processor = PaymentMgr.getPaymentMethod(PaymentInstrument.METHOD_GIFT_CERTIFICATE).getPaymentProcessor();
        if (HookMgr.hasHook('app.payment.processor.' + processor.ID.toLowerCase())) {
            var paymentInfo = {
                vaultEntries: valutEntriesResult 
            };
            // Calling the payment processor to create the payment instrument
            result = HookMgr.callHook('app.payment.processor.' + processor.ID.toLowerCase(), 'Authorize', currentBasket, paymentInfo, PaymentInstrument.METHOD_GIFT_CERTIFICATE);
        } else {
            result = HookMgr.callHook('app.payment.processor.default', 'Authorize');
        }
    }
    var giftcardTotals = giftcard(currentBasket);
    res.json ({
        success: !result.error,
        giftDetails: COHelpers.prepareGiftCardList(currentBasket),
        isFullAmountGC: giftcardTotals.isFullAmountGC,
        gcAmount: giftcardTotals.paidWithGiftAmountFormatted,
        dueAmount: giftcardTotals.orderBalanceFormatted,
        message: result.errorMessage,
        result:result
    });

    return next();
});

/**
    GiftCard-RemoveGiftCard : Removes a gift card payment instrument from the current basket using UUID
    *@name GiftCard-RemoveGiftCard
    *@function
    *@memberof GiftCard
    *@param {serverfunction} - get
    *@param {querystringparameter} - uuid - Gift card payment instrument UUID
    *@returns {json} - updated gift card details and basket totals
*/
server.get('RemoveGiftCard', function (req, res, next) {
    var Transaction = require('dw/system/Transaction');
    var collections = require('*/cartridge/scripts/util/collections');
    var BasketMgr = require('dw/order/BasketMgr');
    var success = false;
    var uuid = req.querystring.uuid;
    var currentBasket = BasketMgr.getCurrentBasket();
    var paymentInstruments = currentBasket.getPaymentInstruments(PaymentInstrument.METHOD_GIFT_CERTIFICATE);
    if (paymentInstruments.length > 0) {
        collections.forEach(paymentInstruments, function (item) {
            if (!success && item.UUID === uuid) {
                Transaction.wrap(function () {
                    currentBasket.removePaymentInstrument(item);
                });
                success = true;
            }
        });
    }

    var giftcardTotals = giftcard(currentBasket);
    var giftDetails = COHelpers.prepareGiftCardList(currentBasket);
    var isFullAmountGC = currentBasket.totalGrossPrice.equals(COHelpers.calculateGiftCardAmount(currentBasket));
    res.json({
        success: success,
        giftDetails: giftDetails,
        isFullAmountGC: isFullAmountGC,
        gcAmount: giftcardTotals.paidWithGiftAmountFormatted,
        dueAmount: giftcardTotals.orderBalanceFormatted
    });
    return next();
});

module.exports = server.exports();
