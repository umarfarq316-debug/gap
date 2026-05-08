"use strict";

var server = require("server");

var BasketMgr = require("dw/order/BasketMgr");
var Transaction = require("dw/system/Transaction");
var URLUtils = require("dw/web/URLUtils");
var OrderMgr = require("dw/order/OrderMgr");
var Logger = require("dw/system/Logger");
var log = Logger.getLogger("PayPay", "PayPay");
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
            log.error("PayPay Initiate: Failed to generate order number");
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

        //Reset the Apple Pay flag as PayPay is being used
        Transaction.wrap(function () {
            currentBasket.custom.applePayOrder = "no";
        });

        // Store externalCustomerID on basket so it persists into the order
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
        var externalCustomerID = paymentRequestDataHelper.resolveExternalCustomerID(currentBasket.customer);
        if (!empty(externalCustomerID)) {
            Transaction.wrap(function () {
                currentBasket.custom.externalCustomerID = externalCustomerID;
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
        log.error("PayPay Initiate Exception for orderNo {0}: {1}", orderNo, e.message);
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
 * Validates callback query params, basket, and creates the order.
 * @param {Object} req - request object
 * @returns {Object} result with order and redirectResult on success, or error details
 */
function validateCallback(req) {
    var orderNo ="";
    try {
        orderNo = req.querystring.orderNo;
        var redirectResult = req.querystring.redirectResult;

        if (!orderNo || !redirectResult) {
            log.error("PayPay Callback: Missing orderNo or redirectResult from PayPay.");
            return { error: true, redirectUrl: URLUtils.https("PayPay-Error") };
        }

        var currentBasket = BasketMgr.getCurrentBasket();

        if (!currentBasket) {
            log.error("PayPay Callback: No active basket found for orderNo: {0}", orderNo);
            return { error: true, redirectUrl: URLUtils.https("PayPay-Error") };
        }

        if (currentBasket.custom.payPayOrderNumber !== orderNo) {
            log.error("PayPay Callback: Invalid order number for the current basket. Expected: {0}, Received: {1}", currentBasket.custom.payPayOrderNumber, orderNo);
            return { error: true, redirectUrl: URLUtils.https("PayPay-Error") };
        }

        var extCustId = currentBasket.custom.externalCustomerID;

        var order = Transaction.wrap(function () {
            return OrderMgr.createOrder(currentBasket, orderNo);
        });

        if (!order) {
            return {
                error: true,
                errorType: "technical",
                errorMessage: isGAPBrand
                    ? Resource.msg("error.technical", "checkout", null)
                    : Resource.msg("error.technical.br", "checkout", null),
            };
        }

        Transaction.wrap(function () {
            if (!empty(extCustId)) {
                order.custom.externalCustomerID = extCustId;
            }
        });

        return { error: false, order: order, redirectResult: redirectResult };
    } catch (e) {
        log.error("PayPay ValidateCallback Exception for orderNo {0}: {1}", orderNo, e.message);
        return { error: true, redirectUrl: URLUtils.https("PayPay-Error") };
    }
}

/**
 * Processes auth/fraud check and places the order.
 * @param {dw.order.Order} order - the order
 * @param {string} redirectResult - PayPay redirect result
 * @returns {Object} result with redirectUrl on success, or error details
 */
function processCallback(order, redirectResult) {
    COHelpers.setBrandCode(order);
    var paypayAuthFraudResponseResult = PayPayAuthFraudHelper.processPayPayAuthFraud(order, null, redirectResult);

    if (paypayAuthFraudResponseResult.error) {
        log.error("PayPay ProcessCallback: Auth/Fraud check failed for orderNo: {0}", order.orderNo);
        Transaction.wrap(function () {
            OrderMgr.failOrder(order, true);
        });
        session.custom.paymentTechnicalError = "PAYPAY";
        return { error: true, redirectUrl: URLUtils.https("Checkout-Begin", "stage", "payment", "error", "true") };
    }

    if (
        !empty(paypayAuthFraudResponseResult) &&
        "paypayAuthFraudResponse" in paypayAuthFraudResponseResult &&
        "result" in paypayAuthFraudResponseResult.paypayAuthFraudResponse.auth_response &&
        paypayAuthFraudResponseResult.paypayAuthFraudResponse.auth_response.result === "SUCCESS"
    ) {
        var placeOrderResult = COHelpers.placeOrder(order, true);
        if (placeOrderResult.error) {
            log.error("PayPay ProcessCallback: Place order failed for orderNo: {0}", order.orderNo);
            return {
                error: true,
                errorType: "technical",
                errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null)
            };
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

        return { error: false, redirectUrl: URLUtils.url("Order-PayPayConfirm", "orderID", order.orderNo, "orderToken", order.orderToken) };
    }

    return { error: true, redirectUrl: URLUtils.https("Checkout-Begin", "stage", "payment", "error", "true") };
}

/**
 * PayPay-Callback : Handles PayPay redirect after payment
 * URL: /PayPay-Callback?orderNo=00012345
 */
server.get("Callback", function (req, res, next) {
    try {
        var validationResult = validateCallback(req);
        if (validationResult.error) {
            if (validationResult.redirectUrl) {
                res.redirect(validationResult.redirectUrl);
            } else {
                res.json({
                    error: true,
                    errorType: validationResult.errorType,
                    errorMessage: validationResult.errorMessage,
                });
            }
            return next();
        }

        var result = processCallback(validationResult.order, validationResult.redirectResult);
        if (result.error) {
            if (result.errorType) {
                res.json({
                    error: true,
                    errorMessage: result.errorMessage,
                });
            } else {
                res.redirect(result.redirectUrl);
            }
            return next();
        }

        res.redirect(result.redirectUrl);
    } catch (e) {
        log.error("PayPay Callback Exception for orderNo {0}: {1}", req.querystring.orderNo, e.message);
        res.redirect(URLUtils.https("Checkout-Begin", "stage", "payment", "error", "true"));
    }

    return next();
});

/**
 * PayPay-Error : Renders the PayPay error page
 */
server.get("Error", function (req, res, next) {
    res.render("checkout/paypayError");
    return next();
});

module.exports = server.exports();

