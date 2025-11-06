'use strict';

var server = require('server');

var OrderMgr = require('dw/order/OrderMgr');
var OrderModel = require('*/cartridge/models/order');
var csrfProtection = require('*/cartridge/scripts/middleware/csrf');
var Resource = require('dw/web/Resource');
var applePayLogger = require("dw/system/Logger").getLogger("applepay", "applepay");

server.post('Submit', csrfProtection.generateToken, function (req, res, next) {
    var order = OrderMgr.getOrder(req.querystring.order_id);
    if (!order) {
        applePayLogger.error("COPlaceOrder-submit order object undefined");
        return next(new Error("COPlaceOrder-submit order object undefined"));
    }
    if (!order && req.querystring.order_token !== order.getOrderToken()) {
        return next(new Error('Order token does not match'));
    }
    // Places the order
    var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var Order = require("dw/order/Order");
    var Money = require("dw/value/Money");
    try {
        var placeOrderResult = COHelpers.placeOrder(order, false);

        if (placeOrderResult.error) {
            return ({
                error: true,
                errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
            });
        }

        // Checks the below conditions and triggers order confirmation Email if all conditions are met
        // 1. preference orderConfirmationNotificationsEnabled is set to true
        // 2. Customer Email is present
        // 3. Order is exported to OMS
        if (preferences.getValue("orderConfirmationNotificationsEnabled")
            && order.getCustomerEmail() && order.getExportStatus().value === Order.EXPORT_STATUS_EXPORTED) {
            COHelpers.sendConfirmationEmail(order);
        }

        // Reset usingMultiShip after successful Order placement
        // req.session.privacyCache.set("usingMultiShipping", false);

        // CRM coupon redemption
        if (preferences.getBrandValueFromJson("isCRMEnabled")) {
            COHelpers.redeemAppliedCoupons(order);
        }
        
        // Construct a redirect URL to your custom order confirmation page
        // var redirectUrl = URLUtils.url("Order-Confirm", "orderID", order.orderNo, "orderToken", order.orderToken, "error", false).toString();
        // return redirectUrl;
        // // return {
        // //     status: "success",
        // //     redirectUrl: redirectUrl
        // // };
        var config = {
            numberOfLineItems: '*'
        };
        var orderModel = new OrderModel(order, { config: config });
        var totalShippingCost = orderModel.totals && orderModel.totals.totalShippingCost ? parseInt(orderModel.totals.totalShippingCost.substring(1).split(",").join("").trim(), 10) : 0;
        var totalShippingCostMoney = totalShippingCost ? new Money(totalShippingCost, session.currency.currencyCode) : new Money(0, session.currency.currencyCode);
        var paymentInstrument = order.paymentInstruments[0];
        var paymentTransactions = paymentInstrument.paymentTransaction;
        var authResponseString = paymentTransactions.custom.ccAuthResponse;
        var paymentData = JSON.parse(authResponseString);
        paymentData = paymentData && "auth_response" in paymentData && "authorizations" in paymentData.auth_response && 
            "apple_pay" in paymentData.auth_response.authorizations  ? paymentData.auth_response.authorizations.apple_pay || null: null;
        var paymentMode = "";
        var lastFour = "";
        var cardType = "";
        if (!empty(paymentData)) {
            paymentMode = paymentData.payment_mode;
            lastFour = paymentData.last_four;
            cardType = paymentData.card_type;
            if (cardType.toLowerCase() == "mastercard") {
                cardType = "master";
            } else if (cardType.toLowerCase() == "ae") {
                cardType = "amex";
            }
        }
        if (!req.currentCustomer.profile) {
            var passwordForm = server.forms.getForm('newPasswords');
            passwordForm.clear();
            res.render('checkout/confirmation/confirmation', {
                order: orderModel,
                totals : orderModel.totals,
                totalShippingCost : require("dw/util/StringUtils").formatMoney(totalShippingCostMoney),
                applePayCardType : cardType,
                applePayLastFour : lastFour,
                paymentMode : paymentMode,
                returningCustomer: false,
                passwordForm: passwordForm,
                orderUUID: order.getUUID()
            });
        } else {
            res.render('checkout/confirmation/confirmation', {
                order: orderModel,
                totals : orderModel.totals,
                totalShippingCost : require("dw/util/StringUtils").formatMoney(totalShippingCostMoney),
                applePayCardType : cardType,
                applePayLastFour : lastFour,
                paymentMode : paymentMode,
                returningCustomer: true
            });
        }
    } catch (e) {
        applePayLogger.error('Error in placeOrder hook: {0}', e.message);
        
        // Return an error response if placing the order fails
        return {
            status: 'error',
            errorCode: 'PLACE_ORDER_ERROR',
            errorMessage: 'An error occurred while placing the order. Please try again.'
        };
    }

    return next();
});

module.exports = server.exports();
