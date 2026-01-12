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
var PayPayAuthFraudHelper = require("*/cartridge/scripts/helpers/paypayAuthFraudHelper")
var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
var validationHelpers = require("*/cartridge/scripts/helpers/basketValidationHelpers");

/**
 * Initiates PayPay session and redirects user to PayPay
 */
server.get("Initiate", function (req, res, next) {
    var currentBasket = BasketMgr.getCurrentBasket();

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
            redirectUrl: URLUtils.url("Cart-Show").toString()
        });
        return next();
    }

    var validationOrderStatus = hooksHelper("app.validate.order", "validateOrder", currentBasket, require("*/cartridge/scripts/hooks/validateOrder").validateOrder);
    if (validationOrderStatus.error) {
        res.json({
            error: true,
            errorMessage: validationOrderStatus.message,
            errorType: "ooserror",
            OOSerrorMessage: Resource.msgf("error.outOfStock.message", "checkout", null, URLUtils.https("Cart-Show").toString())
        });
        return next();
    }
    
    var order = COHelpers.createOrder(currentBasket);
    if (!order) {
        res.json({
            error: true,
            errorType: "technical",
            errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
        });
        return next();
    }

    var tokenResponse = payPayService.initiateToken(order);

    if (tokenResponse) {
        if (tokenResponse.redirect_checkout_url) {
            res.json({
                success: true,
                redirectUrl: tokenResponse.redirect_checkout_url
            });
        } else {
            Transaction.wrap(function () {
                OrderMgr.failOrder(order, true);
            });

            res.json({
                error: true,
                redirectUrl: URLUtils.url("Cart-Show").toString(),
            });
        }
    } else {
        res.json({
            success: false,
            error: tokenResponse.message
        });
    }

    return next();
});

/**
 * PayPay-Callback : Handles PayPay redirect after payment
 * URL: /PayPay-Callback?orderNo=00012345
 */
server.get("Callback", function (req, res, next) {
    var ICMReservationService = require("*/cartridge/scripts/services/ICMReservationService");
    var ICMReservationHelper  = require("*/cartridge/scripts/icm/icmReservationHelper");
    try {
        var orderNo = req.querystring.orderNo;

        if (!orderNo) {
            Logger.error("PayPay Callback: No order number found");
            res.redirect(URLUtils.https("Cart-Show"));
            return next();
        }

        var order = OrderMgr.getOrder(orderNo);
        if (!order) {
            res.json({
                error: true,
                errorType: "technical",
                errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
            });
            return next();
        }

        var redirectResult = req.querystring.redirectResult;
        if (!redirectResult) {
            Logger.error("PayPay Callback: Missing redirectResult query param for order {0}", order.orderNo);
            res.redirect(URLUtils.https("Checkout-Begin", "stage", "payment", "error", "true"));
            return next();
        }

        var paypayAuthFraudResponseResult = PayPayAuthFraudHelper.processPayPayAuthFraud(order, null, redirectResult);

        if (paypayAuthFraudResponseResult.error) {
            Transaction.wrap(function () {
                OrderMgr.failOrder(order, true);
            });
            res.redirect(URLUtils.https("Checkout-Begin", "stage", "payment", "error", "true"));
            return next();
        }

        var fraudDetectionStatus = hooksHelper("app.fraud.detection", "fraudDetection", order, require("*/cartridge/scripts/hooks/fraudDetection").fraudDetection);
        if (fraudDetectionStatus.status === "fail") {
            Transaction.wrap(function () { OrderMgr.failOrder(order, true); });

            // fraud detection failed
            req.session.privacyCache.set("fraudDetectionStatus", true);

            res.json({
                error: true,
                cartError: true,
                redirectUrl: URLUtils.url("Error-ErrorCode", "err", fraudDetectionStatus.errorCode).toString(),
                errorMessage: Resource.msg("error.technical.payment", "checkout", null) 
            });

            return next();
        }

        var icmReq = ICMReservationHelper.buildFromOrder(order); // { hasPickup, client, body }

        if (icmReq.hasPickup) {
            var icmRes = ICMReservationService.reserve(icmReq);   // client used in ?client=
            if (!icmRes.ok) {
                res.redirect(URLUtils.https('Checkout-Begin', 'stage', 'payment', "errMsg", true));
                return next();
            } else if (icmRes.response.reservations.length > 0) {
                for (var i = 0; i < icmRes.response.reservations.length; i++) {
                    if (icmRes.response.reservations[i].data.quantity === 0) {
                        res.redirect(URLUtils.https('Checkout-Begin', 'stage', 'payment', "errMsg", true));
                        return next();
                    }
                }
            }

            Transaction.wrap(function () {
                ICMReservationHelper.applyToOrder(order, icmRes.response);
                order.custom.icmReserved = true;
            });
        }

        if (!empty(paypayAuthFraudResponseResult) && ("paypayAuthFraudResponse" in paypayAuthFraudResponseResult && "result" in paypayAuthFraudResponseResult.paypayAuthFraudResponse.auth_response) && paypayAuthFraudResponseResult.paypayAuthFraudResponse.auth_response.result === "SUCCESS") {
            var placeOrderResult = COHelpers.placeOrder(order, fraudDetectionStatus);
            if (placeOrderResult.error) {
                res.json({
                    error: true,
                    errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
                });
                return next();
            }

            if (preferences.getValue("orderConfirmationNotificationsEnabled")
                && order.getCustomerEmail() && order.getExportStatus().value === Order.EXPORT_STATUS_EXPORTED) {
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
