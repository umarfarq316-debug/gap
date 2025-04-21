"use strict";

var Status = require("dw/system/Status");
var Transaction = require("dw/system/Transaction");
var applePayHelper = require("*/cartridge/scripts/helpers/applePayHelper");
var ApplePayHookResult = require("dw/extensions/applepay/ApplePayHookResult");
var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
var applePayLogger = require("dw/system/Logger").getLogger("applepay", "applepay");
var URLUtils = require("dw/web/URLUtils");
exports.authorizeOrderPayment = function (order) {
    if (!order || order.status.value == 8) {
        if (!order) {
            var redirectUrl = URLUtils.url("Cart-Show");
            var applePayHookResult = new ApplePayHookResult(new Status(Status.ERROR), redirectUrl);
            return applePayHookResult;
        } else  {
            var OrderMgr = require("dw/order/OrderMgr");
            Transaction.wrap(function () { 
                order.billing.payment.selectedPaymentInstruments = {};
                OrderMgr.failOrder(order, true); });
            var error = new Status(Status.ERROR);
            error.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, ApplePayHookResult.STATUS_INVALID_SHIPPING_ADDRESS);
            redirectUrl = URLUtils.url("Cart-Show");
            applePayHookResult = new ApplePayHookResult(error, redirectUrl);
            return applePayHookResult;
        }
    } else {
        var errors = [];
        var ApplePayHookResult = require("dw/extensions/applepay/ApplePayHookResult");
        var Status = require("dw/system/Status");
    
        var shippingAddress = order.defaultShipment.shippingAddress;
        var billingAddress = order.billingAddress;
        
        if (shippingAddress) {
            // Validate the shipping address
            errors = applePayHelper.validateAddress(shippingAddress);
            
            // If there are errors in the address validation, return INVALID_SHIPPING_ADDRESS status
            if (errors.length > 0) {
                for (let i = 0; i < errors.length; i++) {
                    const elementShippingAdd = errors[i];
                    applePayLogger.error("shippingAddress:" +elementShippingAdd.toString());
                }
                OrderMgr = require("dw/order/OrderMgr");
                Transaction.wrap(function () { 
                    order.billing.payment.selectedPaymentInstruments = {};
                    OrderMgr.failOrder(order, true); });
                error = new Status(Status.ERROR);
                error.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, ApplePayHookResult.STATUS_INVALID_SHIPPING_ADDRESS);
                redirectUrl = URLUtils.url("Cart-Show");
                applePayHookResult = new ApplePayHookResult(error, redirectUrl);
                return applePayHookResult;
            }
        }
        if (billingAddress) {
            // Validate the shipping address
            errors = applePayHelper.validateAddress(billingAddress);
            
            // If there are errors in the address validation, return INVALID_SHIPPING_ADDRESS status
            if (errors.length > 0) {
                for (let i = 0; i < errors.length; i++) {
                    const elementBillingAdd = errors[i];
                    applePayLogger.error("billingAddress:" + elementBillingAdd.toString());
                }
                OrderMgr = require("dw/order/OrderMgr");
                Transaction.wrap(function () { 
                    order.billing.payment.selectedPaymentInstruments = {};
                    OrderMgr.failOrder(order, true); });
                error = new Status(Status.ERROR);
                error.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, ApplePayHookResult.STATUS_INVALID_SHIPPING_ADDRESS);
                redirectUrl = URLUtils.url("Cart-Show");
                applePayHookResult = new ApplePayHookResult(error, redirectUrl);
                return applePayHookResult;
            }
        }
    }
    return new Status(Status.OK);
};

exports.shippingMethodSelected = function (basket, shippingMethod, event, response) {
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    cartHelper.setShippingMethod();
    response.lineItems = applePayHelper.recalculateApplePayLineItems(basket, response.lineItems);
    response.lineItems = response.lineItems.filter(item => item.label !== "Discounts");
    response.total = applePayHelper.recalculateApplePayTotals(basket, response.total, response.lineItems);
};
exports.shippingContactSelected = function (basket, event, response) {
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    COHelpers.recalculateBasket(basket);
    basketCalculationHelpers.calculateTaxes(basket);
    response.lineItems = applePayHelper.recalculateApplePayLineItems(basket, response.lineItems);
    response.lineItems = response.lineItems.filter(item => item.label !== "Discounts");
    response.total = applePayHelper.recalculateApplePayTotals(basket, response.total, response.lineItems);
    response.shippingMethods = applePayHelper.setShippingMethods(basket, response.shippingMethods);
};
exports.paymentMethodSelected = function (basket, event, response) {
    basketCalculationHelpers.calculateTaxes(basket);
    response.lineItems = applePayHelper.recalculateApplePayLineItems(basket, response.lineItems);
    response.lineItems = response.lineItems.filter(item => item.label !== "Discounts");
    response.total = applePayHelper.recalculateApplePayTotals(basket, response.total, response.lineItems);
};

exports.createOrder = function (currentBasket, event) {
    var Resource = require("dw/web/Resource");
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    const applePayServices = require("*/cartridge/scripts/services/applePayServices");
    var Status = require("dw/system/Status");
    var error="";
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
    var OrderMgr = require("dw/order/OrderMgr");
    //DETOKENIZE THE APPLE
    session.custom.applePaySessionReset = "";
    if (session.custom.applePaySession === "yes") {
        try {         
            //call apple wallet service
            var tokenData = applePayServices.setTokenData(event);

            // Checks the address object and prevents the HTTP call if address fields are empty
            if (empty(tokenData)) {
                applePayLogger.error(Resource.msg("encrypted.Token.not.found", "applepay", null));
                redirectUrl = URLUtils.url("Cart-Show");
                applePayHookResult = new ApplePayHookResult(new Status(Status.ERROR), redirectUrl);
                return applePayHookResult;
            }
            var decryptedPaymentInfo = applePayServices.getDecryptedPaymentInfo(tokenData);
            if (decryptedPaymentInfo.error) {
                // Check if there is any invalid field error in the save address response
                if (decryptedPaymentInfo.error.message) {
                    var errorMessage = JSONHelper.parse(decryptedPaymentInfo.error.message);
                    applePayLogger.error(Resource.msg("decryptedInfo.applePay.not.found", "applepay", null, JSONHelper.stringify(errorMessage)));
                }
                redirectUrl = URLUtils.url("Cart-Show");
                applePayHookResult = new ApplePayHookResult(new Status(Status.ERROR), redirectUrl);
                return null;
            }

            var authObj = session.privacy.auth ? session.privacy.auth : null;
            authObj = JSONHelper.parse(authObj);
            if (authObj && authObj.externalCustomerID) {
                session.custom.externalCustomerId = authObj.externalCustomerID;
            } else {
                var resultProfile = applePayHelper.createAnonymousCustomer(currentBasket);
                if (resultProfile && resultProfile.error == true) {
                    Transaction.wrap(function () {
                        currentBasket.customerEmail = "";
                    });
                    applePayLogger.error(Resource.msg("AnonymousCustomer.applePay.not.created", "applepay", null));
                    error = new Status(Status.ERROR);
                    var redirectUrl = URLUtils.url("Cart-Show");
                    var applePayHookResult = new ApplePayHookResult(error, redirectUrl);
                    return null;
                }
            }

            applePayHelper.validateAndUpdateApplePayAddress(currentBasket);
        } catch (error) {
            applePayLogger.error("Applepay createOrder hook processing handler" + error.toString());
            redirectUrl = URLUtils.url("Cart-Show");
            applePayHookResult = new ApplePayHookResult(new Status(Status.ERROR), redirectUrl);
            return null;
        }
            
        // Creates a new order.
        try {
            var order = COHelpers.createOrder(currentBasket);
            if (!order) {
                Transaction.wrap(function () {
                    currentBasket.customerEmail = "";
                    currentBasket.defaultShipment.shippingAddress.countryCode = "";
                    currentBasket.defaultShipment.shippingAddress.postalCode = "";
                });
                applePayLogger.error(Resource.msg("order.applePay.createOrder.not.created", "applepay", null));
                error.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, "Unable to create order in CreateOrder applePay Hook");
                error = new Status(Status.ERROR);
                redirectUrl = URLUtils.url("Cart-Show");
                applePayHookResult = new ApplePayHookResult(error, redirectUrl);
                return null;
            }
            var req ="";
            var browserInfoObj = {};
            var httpParameterMap = req.httpParameterMap; // Retrieve the string
            var browserInfo = (httpParameterMap && !empty(httpParameterMap.browserInfo.value)) ? httpParameterMap.browserInfo.value : null;
            browserInfoObj.browserInfo = !empty(browserInfo) ? JSON.parse(browserInfo) : null;
            var authApplePayInfo = applePayHelper.populateApplePayInfo(decryptedPaymentInfo);
            
            ////////////////////////////////////////////
            if (!order.getCustomerEmail() || order.getCustomerEmail() === "undefined") {////fetch email and paste here if we can
                var currentCustomer = session.getCustomer();
                var customerEmail = currentCustomer && currentCustomer.profile ? currentCustomer.profile.email : "";
                var email = currentBasket.getCustomerEmail() ? currentBasket.getCustomerEmail() : customerEmail;
                Transaction.wrap(function () {
                    order.setCustomerEmail(email);
                });
            }
            var handlePaymentResult = COHelpers.handlePayments(req, order, order.orderNo, authApplePayInfo, currentBasket, browserInfoObj);        
            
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
            if (handlePaymentResult.error) {
                Transaction.wrap(function () {
                    currentBasket.customerEmail = "";
                    currentBasket.defaultShipment.shippingAddress.countryCode = "";
                    currentBasket.defaultShipment.shippingAddress.postalCode = "";
                });
                return order;
            }
            return order;
        } catch (error) {
            applePayLogger.error(Resource.msg("order.applePay.createOrder.exception", "applepay", null, error.toString()));
            Transaction.wrap(function () {
                currentBasket.customerEmail = "";
            });
            Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
            return order;
        }
    }
};

exports.prepareBasket  = function (basket, parameters) {
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    COHelpers.recalculateBasket(basket);
};

exports.getRequest = function (basket, request) {
    session.custom.applePaySession = 'yes';   // eslint-disable-line
    request.lineItems = applePayHelper.recalculateApplePayLineItems(basket, request.lineItems);
    request.total = applePayHelper.recalculateApplePayTotals(basket, request.total, request.lineItems);
    request.shippingMethods = applePayHelper.setShippingMethods(basket, request.shippingMethods);
    var applePayHookResult = new ApplePayHookResult(
        new Status(Status.OK), null);
    return applePayHookResult;
};

exports.cancel = function (basket) {
    session.custom.applePaySessionReset = "yes";   // eslint-disable-line
    Transaction.wrap(function () {
        basket.customerEmail = "";
    });
    session.privacy.anonymous_auth = {};
};
