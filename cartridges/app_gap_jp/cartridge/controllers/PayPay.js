"use strict";

var server = require("server");

var BasketMgr = require("dw/order/BasketMgr");
var Transaction = require("dw/system/Transaction");
var URLUtils = require("dw/web/URLUtils");
var OrderMgr = require("dw/order/OrderMgr");
var Logger = require("dw/system/Logger");
var Resource = require("dw/web/Resource");
var Order = require("dw/order/Order");
var payPayService = require("*/cartridge/scripts/api/paypayService");
var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
var preferences = require("*/cartridge/scripts/helpers/preference");
var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
var PayPayAuthFraudHelper = require("*/cartridge/scripts/helpers/paypayAuthFraudHelper");
var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
var validationHelpers = require("*/cartridge/scripts/helpers/basketValidationHelpers");
var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
var cancelAuthStatusHelper = require("*/cartridge/scripts/helpers/cancelAuthStatusHelper");

/**
 * Initiates PayPay session and redirects user to PayPay
 */
server.get("Initiate", function (req, res, next) {
    var ICMReservationService = require("*/cartridge/scripts/services/ICMReservationService");
    var ICMReservationHelper  = require("*/cartridge/scripts/icm/icmReservationHelper");
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
    var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    var orderNo = null;
    var currentBasket = BasketMgr.getCurrentBasket();
    try {
       

        if (!currentBasket) {
            res.redirect(URLUtils.url("Cart-Show"));
            return next();
        }

        var validatedProducts = validationHelpers.validateProducts(currentBasket);
        if (validatedProducts.error) {
            res.json({
                error: true,
                cartError: true,
                fieldErrors: [],
                serverErrors: [],
                redirectUrl: URLUtils.url("Cart-Show").toString(),
            });
            return next();
        }

        var validationOrderStatus = hooksHelper(
            "app.validate.order",
            "validateOrder",
            currentBasket,
            require("*/cartridge/scripts/hooks/validateOrder").validateOrder,
        );
        if (validationOrderStatus.error) {
            res.json({
                error: true,
                errorMessage: validationOrderStatus.message,
                errorType: "ooserror",
                OOSerrorMessage: Resource.msgf(
                    "error.outOfStock.message",
                    "checkout",
                    null,
                    URLUtils.https("Cart-Show").toString(),
                ),
            });
            return next();
        }

        // Calculate the basket
        Transaction.wrap(function () {
            basketCalculationHelpers.calculateTotals(currentBasket);
        });

        var bopisFlag = invHelper.getBopisFlags(currentBasket);
        if (bopisFlag.purePickup || !currentBasket.billingAddress) {
            COHelpers.copyBillingAddressToBasket(currentBasket.defaultShipment.shippingAddress, currentBasket);
        }
 
        orderNo = OrderMgr.createOrderNo();

        if (!orderNo) {
            Logger.error("PayPay Initiate: Failed to generate order number");
            res.json({
                error: true,
                errorType: "technical",
                errorMessage: isGAPBrand
                    ? Resource.msg("error.technical", "checkout", null)
                    : Resource.msg("error.technical.br", "checkout", null),
            });
            return next();
        }
        // Associate the order number to basket
        Transaction.wrap(function () {
            currentBasket.custom.payPayOrderNumber = orderNo;
        });

        var icmReq = ICMReservationHelper.buildFromOrder(currentBasket); // { hasPickup, client, body }

        if (icmReq.hasPickup) {
            var icmRes = ICMReservationService.reserve(icmReq);

            if (!icmRes.ok) {
                // timeout / technical
                if (icmRes.response.status ==='SERVICE_UNAVAILABLE') {
                    res.json({
                        error: true,
                        errorType: "icmerror",
                        errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null),
                        redirectUrl: URLUtils.https("Checkout-Begin", "stage", "placeOrder", "error", "true").toString()
                    });
                } else {
                    //need to discuss scenarios here
                    // Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
                    res.json({
                        error: true,
                        errorType: "icmerror",
                        errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null),
                        redirectUrl: URLUtils.https("Checkout-Begin", "stage", "placeOrder", "error", "true").toString()
                    });
                }
                return next();
            }

            var validation = ICMReservationHelper.validateReserveForBasket(currentBasket, icmRes.response);
            if (!validation.ok) {
               res.json({
                    error: true,
                    errorType: "icmerror",
                    errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null),
                    redirectUrl: URLUtils.https("Checkout-Begin", "stage", "placeOrder", "error", "true").toString()
                });
                return next();
            }

            // SUCCESS ONLY
            Transaction.wrap(function () {
                ICMReservationHelper.applyToOrder(currentBasket, icmRes.response);
                currentBasket.custom.icmReserved = true;
            });
        }

        var tokenResponse = payPayService.initiateToken(currentBasket, orderNo);

        if (tokenResponse && tokenResponse.redirect_checkout_url) {
            res.json({
                success: true,
                redirectUrl: tokenResponse.redirect_checkout_url,
            });
        } else {
            var order;
            Transaction.wrap(function () {
                order = OrderMgr.createOrder(currentBasket, orderNo);
                OrderMgr.failOrder(order, true);
            });
            cancelAuthStatusHelper.cancelAuthorization(order);

            res.json({
                error: true,
                errorType: "technical",
                errorMessage: isGAPBrand
                    ? Resource.msg("error.technical", "checkout", null)
                    : Resource.msg("error.technical.br", "checkout", null),
            });
        }
    } catch (e) {
        Logger.error("PayPay Initiate Exception: {0}", e.message);
        orderNo = currentBasket.custom.payPayOrderNumber;
        if (currentBasket &&orderNo) {
            Transaction.wrap(function () {
                var order = OrderMgr.createOrder(currentBasket, orderNo);
                OrderMgr.failOrder(order, true);
            });
        }
        res.json({
            error: true,
            errorType: "technical",
            errorMessage: isGAPBrand
                ? Resource.msg("error.technical", "checkout", null)
                : Resource.msg("error.technical.br", "checkout", null),
        });
    }

    return next();
});

/**
 * PayPay-Callback : Handles PayPay redirect after payment
 * URL: /PayPay-Callback?orderNo=00012345
 */
server.get("Callback", function (req, res, next) {
    try {
        var orderNo = req.querystring.orderNo;
        var redirectResult = req.querystring.redirectResult;

        if (!orderNo || !redirectResult) {
            Logger.error("PayPay Callback: Missing query param from PayPay");
            res.redirect(URLUtils.https("Cart-Show"));
            return next();
        }

        var currentBasket = BasketMgr.getCurrentBasket();

        if (!currentBasket) {
            Logger.error("PayPay Callback: No active basket found");
            res.redirect(URLUtils.https("Cart-Show"));
            return next();
        }

        if (currentBasket.custom.payPayOrderNumber !== orderNo) {
            Logger.error("PayPay Callback: Invalid order number for the current basket");
            res.redirect(URLUtils.https("Cart-Show"));
            return next();
        }

        var order = Transaction.wrap(function () {
            return OrderMgr.createOrder(currentBasket, orderNo);
        });

        if (!order) {
            res.json({
                error: true,
                errorType: "technical",
                errorMessage: isGAPBrand
                    ? Resource.msg("error.technical", "checkout", null)
                    : Resource.msg("error.technical.br", "checkout", null),
            });
            return next();
        }

        COHelpers.setBrandCode(order);
        var paypayAuthFraudResponseResult = PayPayAuthFraudHelper.processPayPayAuthFraud(order, null, redirectResult);

        if (paypayAuthFraudResponseResult.error) {
            Transaction.wrap(function () {
                OrderMgr.failOrder(order, true);
            });
            res.redirect(URLUtils.https("Checkout-Begin", "stage", "payment", "error", "true"));
            session.custom.paymentTechnicalError = "PAYPAY";
            return next();
        }

        if (
            !empty(paypayAuthFraudResponseResult) &&
            "paypayAuthFraudResponse" in paypayAuthFraudResponseResult &&
            "result" in paypayAuthFraudResponseResult.paypayAuthFraudResponse.auth_response &&
            paypayAuthFraudResponseResult.paypayAuthFraudResponse.auth_response.result === "SUCCESS"
        ) {
            var placeOrderResult = COHelpers.placeOrder(order, true);
            if (placeOrderResult.error) {
                res.json({
                    error: true,
                    errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
                });
                return next();
            }

            if (
                preferences.getValue("orderConfirmationNotificationsEnabled") &&
                order.getCustomerEmail() &&
                order.getExportStatus().value === Order.EXPORT_STATUS_EXPORTED
            ) {
                COHelpers.sendConfirmationEmail(order);
            }

            // CRM coupon redemption
            if (preferences.getBrandValueFromJson("isCRMEnabled")) {
                COHelpers.redeemAppliedCoupons(order);
            }

            res.redirect(URLUtils.url("Order-PayPayConfirm", "orderID", order.orderNo, "orderToken", order.orderToken));
        }
    } catch (e) {
        Logger.error("PayPay Callback Exception: {0}", e.message);
        res.redirect(URLUtils.https("Checkout-Begin", "stage", "payment", "error", "true"));
    }

    return next();
});

module.exports = server.exports();

