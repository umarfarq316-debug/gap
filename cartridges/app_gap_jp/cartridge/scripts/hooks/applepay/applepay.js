"use strict";

var Status = require("dw/system/Status");
var Transaction = require("dw/system/Transaction");
var applePayHelper = require("*/cartridge/scripts/helpers/applePayHelper");
var ApplePayHookResult = require("dw/extensions/applepay/ApplePayHookResult");
var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
var applePayLogger = require("dw/system/Logger").getLogger("applepay", "applepay");
var URLUtils = require("dw/web/URLUtils");
var StringUtils = require('dw/util/StringUtils');
var Calendar = require("dw/util/Calendar");
var paymentDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");

exports.authorizeOrderPayment = function (order) {
    if (!order) {
        var redirectUrl = URLUtils.url("Cart-Show");
        var applePayHookResult = new ApplePayHookResult(new Status(Status.ERROR), redirectUrl);
        return applePayHookResult;
    } else if(order && order.status.value == 8) {
        var redirectUrl = URLUtils.url("Cart-Show");
        var applePayHookResult = new ApplePayHookResult(new Status(Status.ERROR), redirectUrl);
        return applePayHookResult;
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
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var OrderMgr = require("dw/order/OrderMgr");
    var redirectUrl = URLUtils.url("Cart-Show");
    //DETOKENIZE THE APPLE
    if (currentBasket.custom.applePayOrder != "yes") {
        Transaction.wrap(function () {
            currentBasket.custom.applePayOrder = "yes";
        });
    }
    try {         
        //validate Apple pay billingAddress
        var billingAddress = currentBasket && currentBasket.billingAddress ? currentBasket.billingAddress : {};
        var errors = [];
        var applePayHookResult;

        if (billingAddress) {
            errors = applePayHelper.validateApplePayAddressForm(billingAddress);
            if (errors.length > 0) { 
                var billingAddressError = new Status(Status.ERROR);
                billingAddressError.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, ApplePayHookResult.REASON_BILLING_ADDRESS);
                applePayHookResult = new ApplePayHookResult(billingAddressError, redirectUrl);
                return applePayHookResult;
            }
        }
            
        // Validate the shippingAddress 
        var shippingAddress = currentBasket.defaultShipment.shippingAddress; 
        if (shippingAddress) {
            errors = applePayHelper.validateApplePayAddressForm(shippingAddress);
            if (errors.length > 0) { 
                var shippingAddressError = new Status(Status.ERROR);
                shippingAddressError.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, ApplePayHookResult.REASON_SHIPPING_ADDRESS);
                applePayHookResult = new ApplePayHookResult(shippingAddressError, redirectUrl);
                return applePayHookResult;
            }
        }
        
        //Perform AVS verfication for Apple Pay Address
        applePayHelper.validateAndUpdateApplePayAddress(currentBasket);
        // Validate if Prefecture name is present for Japan locale
        if (currentBasket.custom.applePayOrder === "yes") {
            shippingAddress = currentBasket.defaultShipment && currentBasket.defaultShipment.shippingAddress;

            if (shippingAddress && !empty(shippingAddress.postalCode)) {
                var formatted = "postalCode" in shippingAddress ? applePayHelper.formatStateCode(shippingAddress.postalCode) : null;
                var prefName = !empty(formatted) && formatted !== undefined ? paymentDataHelper.getPrefectureName(formatted.substring(0, 2)) : null; // same function you already use
                if (!prefName) {
                    // Decline: reset basket & return error hook result (consistent with your other early exits)
                    applePayLogger.error("Apple Pay decline: missing prefecture name (postal=" + shippingAddress.postalCode + ")");
                    applePayHelper.resetApplePayBasket(currentBasket);
                    return null;
                }
            }
        }
        
        //call apple wallet service for token data
        var tokenData = applePayServices.setTokenData(event);

        // Checks the token object and throw error if token data missing
        if (empty(tokenData)) {
            applePayLogger.error(Resource.msg("encrypted.Token.not.found", "applepay", null));
            return null;
        }
        // Decrypt token object using Gaptech wallet service
        var decryptedPaymentInfo = applePayServices.getDecryptedPaymentInfo(tokenData);
        
        // Check for Error in decrypting the data 
        if (decryptedPaymentInfo.error) {
            // Check if there is any error then throw error
            if (decryptedPaymentInfo.error.message) {
                var errorMessage = JSONHelper.parse(decryptedPaymentInfo.error.message);
                applePayLogger.error(Resource.msgf("decryptedInfo.applePay.not.found", "applepay", null, JSONHelper.stringify(errorMessage)));
            }
            applePayHelper.resetApplePayBasket(currentBasket);
            return null;
        }
        // Check the user Authentication status and retrieve external customer Id
        var authObj = session.privacy.auth ? session.privacy.auth : null;
        var createAnonymousToken = true;
        if (null != authObj) {
            var authObjVal = JSONHelper.parse(authObj);   
            if (authObjVal.externalCustomerID) { 
                session.custom.externalCustomerId = authObjVal.externalCustomerID;
                createAnonymousToken = false;
            } 
        } 
        // Create and Anonymous customer with the details available
        if (createAnonymousToken) {
            var resultProfile = applePayHelper.createAnonymousCustomer(currentBasket);
            if (resultProfile && resultProfile.error == true) {
                applePayLogger.error(Resource.msg("AnonymousCustomer.applePay.not.created", "applepay", null));
                applePayHelper.resetApplePayBasket(currentBasket);
                return null;
            }
        }
        
    } catch (error) {
        applePayHelper.resetApplePayBasket(currentBasket);
        applePayLogger.error("Applepay createOrder hook processing handler" + error.toString());
        return null;
    }
        
    // Creates a new order.
    var order =null;
    try {
        order = COHelpers.createOrder(currentBasket);
        if (!order) {
            applePayHelper.resetApplePayBasket(currentBasket);
            applePayLogger.error(Resource.msg("order.applePay.createOrder.not.created", "applepay", null));
            return null;
        }
        
        //Pass browserInfoObj as empty for Apple Pay as it need not go thorugh 3DS
        var browserInfoObj = {};
        var req ="";
        var authApplePayInfo = applePayHelper.populateApplePayInfo(decryptedPaymentInfo);
        var applePayDecryptInfo ={
            "amount": authApplePayInfo.amount,
            "identifier": authApplePayInfo.identifier,
            "identifier_format": authApplePayInfo.identifier_format,
            "expiry_month": authApplePayInfo.expiry_month, // Extract month from expiry date
            "expiry_year": authApplePayInfo.expiry_year, // Extract year from expiry date
        };
        Transaction.wrap(function () {
            var encodedData = StringUtils.encodeBase64(JSON.stringify(applePayDecryptInfo));
            order.custom.customPaymentData = encodedData;
        });
        
        if (!order.getCustomerEmail() || order.getCustomerEmail() === "undefined") {////fetch email and paste here if we can
            var currentCustomer = session.getCustomer();
            var customerEmail = currentCustomer && currentCustomer.profile ? currentCustomer.profile.email : "";
            var email = currentBasket.getCustomerEmail() ? currentBasket.getCustomerEmail() : customerEmail;
            Transaction.wrap(function () {
                order.setCustomerEmail(email);
                if (!empty(session.custom.externalCustomerId)) {
                    order.custom.externalCustomerID = session.custom.externalCustomerId;
                }
            });
        }
        // Remove all whitespace from the customer email before saving
        if (order.getCustomerEmail() != null &&  /\s/.test(order.getCustomerEmail())) {
            applePayLogger.error("Customer email contains whitespace. Original email: {0}", order.getCustomerEmail());
            Transaction.wrap(function () {
                order.setCustomerEmail(order.getCustomerEmail().replace(/\s+/g, ""));
            });
        }
        COHelpers.handlePayments(req, order, order.orderNo, authApplePayInfo, currentBasket, browserInfoObj);
        return order;
    } catch (error) {
        applePayLogger.error(Resource.msgf("order.applePay.createOrder.exception", "applepay", null, error.toString()));
        applePayHelper.resetApplePayBasket(currentBasket);
        return order;
    }
};

exports.prepareBasket  = function (basket, parameters) {
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    COHelpers.recalculateBasket(basket);
};

exports.getRequest = function (basket, request) {
    Transaction.wrap(function () {
       basket.custom.applePayOrder = 'yes';
    });
    request.lineItems = applePayHelper.recalculateApplePayLineItems(basket, request.lineItems);
    request.total = applePayHelper.recalculateApplePayTotals(basket, request.total, request.lineItems);
    request.shippingMethods = applePayHelper.setShippingMethods(basket, request.shippingMethods);
    var applePayHookResult = new ApplePayHookResult(
        new Status(Status.OK), null);
    return applePayHookResult;
};

exports.cancel = function (basket) {
    applePayHelper.resetApplePayBasket(basket);
    session.privacy.anonymous_auth = null;
};
