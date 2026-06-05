'use strict';

var server = require('server');
var BasketMgr = require('dw/order/BasketMgr');
var PaymentMgr = require('dw/order/PaymentMgr');
var HookMgr = require("dw/system/HookMgr");
var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
var giftCardHelper = require('*/cartridge/scripts/giftCard/giftCardService');
var giftcard = require('*/cartridge/models/giftcard');
var TotalsModel = require('*/cartridge/models/totals');
var csrfProtection = require('*/cartridge/scripts/middleware/csrf');
var renderTemplateHelper = require("*/cartridge/scripts/renderTemplateHelper");
var giftCardSort = require("*/cartridge/scripts/hooks/payment/processor/GAPTECH_GIFT_CARD");
var Logger = require('dw/system/Logger');

/**
 * GiftCard-BalanceCheck : Applies a gift card to the current basket using vault entries and payment processor hook
 * @name GiftCard-BalanceCheck
 * @function
 * @param {serverfunction} - post
 * @memberof GiftCard
 * @returns {json} - success status and processor response
 */
server.post('BalanceCheck', csrfProtection.validateAjaxRequest, function (req, res, next) {
    var BasketMgr = require("dw/order/BasketMgr");
    var giftCardNumber = req.form.giftCardNumber;
    var giftCardPIN = req.form.giftCardPin;
    try {
        var vaultEntriesResult = giftCardHelper.vaultEntries(giftCardNumber, giftCardPIN);
        if (empty(vaultEntriesResult) || !vaultEntriesResult || !vaultEntriesResult.length) {
            Logger.error("VaultEntries call failed: Empty or invalid response");
            return res.json({ success: false, message: "Vault Call failed" });
        }
    } catch (error) {
        Logger.error("VaultEntries exception Error: {0}, Stack: {1}", error.message, error.stack);
        return res.json({ success: false, message: error.message });
    }

    var currentBasket = BasketMgr.getCurrentBasket();
    var giftCardRequest = giftCardHelper.checkDuplicateGiftCard(vaultEntriesResult, currentBasket);   
    if (giftCardRequest.error) {
        res.json({
            success: false,
            result: giftCardRequest
        });
        return next();
    }

    var giftCardRequest = giftCardHelper.buildGiftCardRequest(vaultEntriesResult);

    var result = {error: false, errorMessage: ''};
    if (!empty(vaultEntriesResult)) {
        result = giftCardHelper.checkGiftCardBalance(giftCardRequest, currentBasket);
    }
    if (!empty(result.header) && result.header.status !== 'FAIL') {
        var giftCardPin = vaultEntriesResult[1] && vaultEntriesResult[1].index === 1 ? vaultEntriesResult[1].vaultId : null;
        res.json ({
            success: !result.error,
            giftCardNumber: result.balance_response_details[0].last_four,
            balance: result.balance_response_details[0].balance,
            expiry_date: result.balance_response_details[0].expiry_date,
            gift_card_identifier: result.balance_response_details[0].gift_card_identifier,
            response_code: result.balance_response_details[0].response_code,
            giftCardPin: giftCardPin,
            vaultEntriesResult: vaultEntriesResult
        });
    } else {
        res.json ({
            success: result
        });
    }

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
    var result = {error: false,errorMessage: ''};
    var processor = PaymentMgr.getPaymentMethod("GIFT_CARD").getPaymentProcessor();
    var giftCardNumber = req.form.giftCardNumber;
    try {
        var vaultEntriesResult = JSON.parse(req.form.vaultEntries);
        if (empty(vaultEntriesResult) || !vaultEntriesResult || !vaultEntriesResult.length) {
            Logger.error("VaultEntries call failed: Empty or invalid response");
            return res.json({ success: false, message: "Vault Call failed" });
        } 
    } catch (error) {
        Logger.error("VaultEntries exception Error: {0}, Stack: {1}", error.message, error.stack);
        return res.json({ success: false, message: error.message });
    }
    
    if (HookMgr.hasHook('app.payment.processor.handle.' + processor.ID.toLowerCase())) {
        var paymentInfo = {
            vaultEntries: vaultEntriesResult,
            giftCardNumber: giftCardNumber,
            gcBalance: req.form.gcBalance,
            expiry_date: req.form.gcExpiryDate,
            gift_card_identifier: req.form.gcIdentifier,
            response_code: req.form.gcResponseCode,
            giftCardPin: req.form.giftCardPin
        };
        // Calling the payment processor to create the payment instrument
        result = HookMgr.callHook('app.payment.processor.handle.' + processor.ID.toLowerCase(), 'Handle', currentBasket, paymentInfo, "GIFT_CARD");
    }
    var lastFour = giftCardNumber ? giftCardNumber.slice(-4) : '';
    
    if (currentBasket.getPaymentInstruments('GIFT_CARD') && currentBasket.getPaymentInstruments('GIFT_CARD').length > 1) {
        giftCardSort.applyGiftCardsByExpiry(currentBasket, false);
    }

    if (empty(result)) {
        res.json({
            success: false,
            result: result
        });
    } else {
        var giftcardTotals = giftcard(currentBasket);
        var giftDetails = COHelpers.prepareGiftCardList(currentBasket);
        var totalsModel = new TotalsModel(currentBasket);
        var renderedTemplate = renderTemplateHelper.getRenderedHtml({
            giftDetails: giftDetails,
            isFullAmountGC: giftcardTotals.paidWithGiftAmount,
            gcAmount: giftcardTotals.paidWithGiftAmountFormatted,
            dueAmount: giftcardTotals.orderBalanceFormatted,
            lastFour: lastFour
        }, 'checkout/billing/paymentOptions/giftCards');
        
        res.json({
            success: !result.error,
            renderedTemplate: renderedTemplate,
            result: result,
            giftCardAmount: totalsModel.giftCardAmount,
            differencePayment: totalsModel.differencePayment
        });
    }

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
    var success = false;
    var uuid = req.querystring.uuid;
    var currentBasket = BasketMgr.getCurrentBasket();
    
    if (!currentBasket) {
        return null;
    }

    var paymentInstruments = currentBasket.getPaymentInstruments("GIFT_CARD");
    var existingCount= paymentInstruments.length;
    if (paymentInstruments.length > 0) {
        collections.forEach(paymentInstruments, function (item) {
            if (!success && item.UUID === uuid) {
                Transaction.wrap(function () {
                    currentBasket.removePaymentInstrument(item);
                    COHelpers.recalculateBasket(currentBasket);
                });
                success = true;
            }
        });
    }

    // Recalculate gift card payment distribution after removal
    if (currentBasket.getPaymentInstruments('GIFT_CARD') && currentBasket.getPaymentInstruments('GIFT_CARD').length > 0) {
        giftCardSort.applyGiftCardsByExpiry(currentBasket, false);
    }

    var giftcardTotals = giftcard(currentBasket);
    var giftDetails = COHelpers.prepareGiftCardList(currentBasket);
    var totalsModel = new TotalsModel(currentBasket);
    var isFullAmountGC = currentBasket.totalGrossPrice.equals(COHelpers.calculateGiftCardAmount(currentBasket));

    var renderedTemplate = renderTemplateHelper.getRenderedHtml({
        giftDetails: giftDetails,
        isFullAmountGC: isFullAmountGC,
        gcAmount: giftcardTotals.paidWithGiftAmountFormatted,
        dueAmount: giftcardTotals.orderBalanceFormatted,
        existingCount: existingCount
    }, 'checkout/billing/paymentOptions/giftCards');
    
    res.json({
        renderedTemplate: renderedTemplate,
        giftCardAmount: totalsModel.giftCardAmount,
        differencePayment: totalsModel.differencePayment,
        existingCount: existingCount
    });
    return next();
});
/**
 * GiftCard-RedirectToGiftcardBalanceLookup : The GiftCard-RedirectToGiftcardBalanceLookup endpoint renders the gift card balance lookup page for all the shoppers, allowing them to check the available balance on their gift cards.
 * @name GiftCard-RedirectToGiftcardBalanceLookup
 * @function
 * @memberof GiftCard
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.generateToken
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.get(
    "RedirectToGiftcardBalanceLookup",
    server.middleware.https,
    csrfProtection.generateToken,
    function (req, res, next) {
        res.render("account/giftcardBalanceLookup");
        next();
    }
);

module.exports = server.exports();
