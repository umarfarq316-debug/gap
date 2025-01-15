"use strict";

var Status = require('dw/system/Status');
var PaymentInstrument = require('dw/order/PaymentInstrument');
var Logger = require('dw/system/Logger');
var Transaction = require('dw/system/Transaction');
var applePayLogger = require("dw/system/Logger").getLogger("GAPapplePay", "GAPapplepay");

exports.authorizeOrderPayment = function (order) {
    return new Status(Status.OK);
};

exports.createOrder = function (currentBasket, event) {
    var Resource = require("dw/web/Resource");
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var ApplePayHookResult = require("dw/extensions/applepay/ApplePayHookResult");
    const applePayServices = require("*/cartridge/scripts/services/applePayServices");
    var Status = require("dw/system/Status");
    var error="";
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var applePayHelper = require("*/cartridge/scripts/helpers/applePayHelper");
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
    //DETOKENIZE THE APPLE
    
    if (session.custom.applePaySession == "yes") {
        try {
            //call apple wallet service
            var tokenData = applePayServices.setTokenData(event);

            // Checks the address object and prevents the HTTP call if address fields are empty
            if (empty(tokenData)) {
                Logger.error(Resource.msg("encrypted.Token.not.found", "applepay", null));

                return { error: true };
            }
            var decryptedPaymentInfo = applePayServices.getDecryptedPaymentInfo(tokenData);
            if (decryptedPaymentInfo.error) {
                // Check if there is any invalid field error in the save address response
                if (decryptedPaymentInfo.error.message) {
                    var errorMessage = JSONHelper.parse(decryptedPaymentInfo.error.message);
                    var errorCode = errorMessage.errorCode ? errorMessage.errorCode : "";
                }

                return {
                    valid : false,
                };
            }

            var authObj = session.privacy.auth ? session.privacy.auth : null;
            authObj = JSONHelper.parse(authObj);
            if (authObj && authObj.externalCustomerID) {
                session.custom.externalCustomerId = authObj.externalCustomerID;
            } else {
                applePayHelper.createAnonymousCustomer(currentBasket);
            }
            // Creates a new order.
            var order = COHelpers.createOrder(currentBasket);
            if (!order) {
                error = new Status(Status.ERROR);
                error.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, "Unable to create order in CreateOrder applePay Hook");
            }

            var req ="";
            var authApplePayInfo = applePayHelper.populateApplePayInfo(decryptedPaymentInfo);
            var handlePaymentResult = COHelpers.handlePayments(req, order, order.orderNo, authApplePayInfo);
            
            // Handle custom processing post authorization
            var options = {
                req: "",
                res: ""
            };
            var postAuthCustomizations = hooksHelper("app.post.auth", "postAuthorization", handlePaymentResult, order, options, require("*/cartridge/scripts/hooks/postAuthorizationHandling").postAuthorization);
            if (postAuthCustomizations && Object.prototype.hasOwnProperty.call(postAuthCustomizations, "error")) {
                //res.json(postAuthCustomizations);
                error = new Status(Status.ERROR);
                error.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, postAuthCustomizations);
            }
            ////////////////////////////////////////////
            if (order.getCustomerEmail() === "undefined") {////fetch email and paste here if we can
                var currentCustomer = session.getCustomer();
                var customerEmail = currentCustomer && currentCustomer.profile ? currentCustomer.profile.email : "";
                var email = currentBasket.getCustomerEmail() ? currentBasket.getCustomerEmail() : customerEmail;
                Transaction.wrap(function () {
                    order.setCustomerEmail(email);
                });
            }
            return order;
        } catch (error) {
            applePayLogger.error("Applepay payment processing handler {0}", error);
        }
    }
};

exports.placeOrder = function (order) {
    // Places the order
    var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var Resource = require("dw/web/Resource");
    var URLUtils = require("dw/web/URLUtils");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var Order = require("dw/order/Order");
    try {
        var placeOrderResult = COHelpers.placeOrder(order, true);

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
        var redirectUrl = URLUtils.url("Order-Confirm", "orderID", order.orderNo, "orderToken", order.orderToken, "error", false).toString();

        // Return the redirect result for Apple Pay
        return {
            redirectUrl: redirectUrl
        };

    } catch (e) {
        Logger.error('Error in placeOrder hook: {0}', e.message);
        
        // Return an error response if placing the order fails
        return {
            status: 'error',
            errorCode: 'PLACE_ORDER_ERROR',
            errorMessage: 'An error occurred while placing the order. Please try again.'
        };
    }
    
    // return URLUtils.url("Order-Confirm", "orderID", order.orderNo, "orderToken", order.orderToken).toString();
    
};

exports.getRequest = function (basket) {
    session.custom.applePaySession = 'yes';   // eslint-disable-line
    session.custom.blackboxdeviceid = basket.custom.blackboxdeviceid ? basket.custom.blackboxdeviceid : null;
};
