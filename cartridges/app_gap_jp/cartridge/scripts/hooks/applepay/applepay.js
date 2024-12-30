'use strict';

var Status = require('dw/system/Status');
var PaymentInstrument = require('dw/order/PaymentInstrument');
var Logger = require('dw/system/Logger');

exports.authorizeOrderPayment = function (order, event) {
    order.addNote('Payment Authorization Warning!', 'This is a dummy '
        + 'authorizeOrderPayment hook implementation. Please disable it to use '
        + 'the built-in PSP API, or implement the necessary calls to the '
        + 'Payment Provider for authorization.');
    var paymentInstruments = order.getPaymentInstruments(
        PaymentInstrument.METHOD_DW_APPLE_PAY
    ).toArray();
    if (!paymentInstruments.length) {
        Logger.error('Unable to find Apple Pay payment instrument for order.');
        return null;
    }

    var paymentInstrument = paymentInstruments[0];
    var paymentTransaction = paymentInstrument.getPaymentTransaction();
    var paymentIdentifier = event.payment && event.payment.token && event.payment.token.transactionIdentifier ? event.payment.token.transactionIdentifier : "DUMMY-APPLEPAY-PSP-TRANSACTION-ID";
    paymentTransaction.setTransactionID(paymentIdentifier);

    return new Status(Status.OK);
};

exports.createOrder = function (currentBasket, event) {
    
    var Resource = require("dw/web/Resource");
    var Transaction = require("dw/system/Transaction");
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var ApplePayHookResult = require('dw/extensions/applepay/ApplePayHookResult');
    const applePayServices = require("*/cartridge/scripts/services/applePayServices");
    var Status = require('dw/system/Status');
    var error="";
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    //DETOKENIZE THE APPLE
    if (session.custom.applePaySession == "yes") {
        var applePayHelper = require("*/cartridge/scripts/helpers/applePayHelper");
        var headers = applePayHelper.getRequestHeaders();//fetches anonymous token
        
        //creates Guest account return external Ids
        var applePayGuestInfo = {
            "emailAddress": event.payment.shippingContact.emailAddress,
            "firstName": event.payment.shippingContact.givenName,
            "lastName": event.payment.shippingContact.familyName,
            "nickname": "", 
            "registrationBrand": "GP",
            "marketCode": "JP",
            "accountType": "GUEST"
        };

        //create customer to get externalCustomer ID
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var httpResponse = AuthHelper.createGuestAccount(currentBasket, applePayGuestInfo);
        //var customer = order.customer;
        if (httpResponse.error) {
            var Enums = require("*/cartridge/scripts/helpers/enum");
            var errorJSON = JSONHelper.parse(httpResponse.error.message);

            // checks if profile already exists based on error code and continue checkout, else return error
            if (!empty(errorJSON) && errorJSON.errorCode != Enums.Customer.ERROR_CODE_PROFILE_EXISTS) {

                var contentHelper = require("*/cartridge/scripts/helpers/content");
                res.json({
                    error: true,
                    cartError: false,
                    fieldErrors: [],
                    serverErrors: [contentHelper.getUnavailableServiceErrorMessage()]
                });

                return;
            }
        }
        var tokenData = {
            "token": {
                "payment_data": {
                    "data": event.payment.token.paymentData.data,
                    "header": {
                        "ephemeral_public_key": event.payment.token.paymentData.header.ephemeralPublicKey,
                        "public_key_hash": event.payment.token.paymentData.header.publicKeyHash,
                        "transaction_id": event.payment.token.paymentData.header.transactionId
                    },
                    "signature": event.payment.token.paymentData.signature,
                    "version": event.payment.token.paymentData.version
                }
            }
        };
        var decryptedPaymentInfo = applePayServices.getDecryptedPaymentInfo(tokenData, headers);
        
        // Creates a new order.
        var order = COHelpers.createOrder(currentBasket);

        if (!order) {
            error = new Status(Status.ERROR);
            error.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, "Unable to create order in CreateOrder applePay Hook");
        }

        //var customer = order.customer;

        var authApplePayInfo = {
            "apple_pay": {
                "amount": decryptedPaymentInfo.transaction_amount,
                "expiry_month": decryptedPaymentInfo.expiry_date.substring(2, 4), // Extract month from expiry date
                "expiry_year": "20" + decryptedPaymentInfo.expiry_date.substring(0, 2), // Extract year from expiry date
                "payer_auth_data": {
                    "auth_data": decryptedPaymentInfo.auth_data.online_payment_cryptogram,
                    "electronic_commerce_indicator": decryptedPaymentInfo.auth_data.eci_indicator ? decryptedPaymentInfo.auth_data.eci_indicator : ""; // Replace "defaultECIValue" with a fallback if null
                },
                "identifier": decryptedPaymentInfo.identifier,
                "identifier_format": decryptedPaymentInfo.identifier_format
            }
        };
        // if (decryptedPaymentInfo.error) {

        //     // Check if there is any invalid field error in the save address response
        //     if (decryptedPaymentInfo.error.message) {
        //         var errorMessage = JSONHelper.parse(decryptedPaymentInfo.error.message);
        //         var errorCode = errorMessage.errorCode ? errorMessage.errorCode : "";
        //     }

        //     return {
        //         valid : false,
        //     };
        // }
    }

    // Handles payment authorization
    var req ="";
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
````//////////////////////////no need
    if (handlePaymentResult.error) {
        error = new Status(Status.ERROR);
        error.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, Resource.msg("error.technical.payment", "checkout", null));
    }

    
    return new Status(Status.OK);
    // error = new Status(Status.ERROR);
    // error.addDetail(ApplePayHookResult.STATUS_REASON_DETAIL_KEY, ApplePayHookResult.REASON_SHIPPING_CONTACT);
};

exports.placeOrder = function (order) {
    // Places the order
    var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var Resource = require("dw/web/Resource");
    var Transaction = require("dw/system/Transaction");
    var URLUtils = require("dw/web/URLUtils");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
    var BasketMgr = require("dw/order/BasketMgr");
    var OrderMgr = require("dw/order/OrderMgr");
    var Order = require("dw/order/Order");

    var currentBasket = order.basket;
    var Session = require('dw/system/Session');
    //var customer = order.customer;
    var fraudDetectionStatus = hooksHelper("app.fraud.detection", "fraudDetection", currentBasket, require("*/cartridge/scripts/hooks/fraudDetection").fraudDetection);
    if (fraudDetectionStatus.status === "fail") {
        Transaction.wrap(function () { OrderMgr.failOrder(order, true); });

        // fraud detection failed
        // req.session.privacyCache.set("fraudDetectionStatus", true);

        // return ({
        //     error: true,
        //     cartError: true,
        //     redirectUrl: URLUtils.url("Error-ErrorCode", "err", fraudDetectionStatus.errorCode).toString(),
        //     errorMessage: Resource.msg("error.technical.payment", "checkout", null) 
        // });
    }


    var placeOrderResult = COHelpers.placeOrder(order, fraudDetectionStatus);
    if (placeOrderResult.error) {
        // return ({
        //     error: true,
        //     errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
        // });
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

    // TODO: Exposing a direct route to an Order, without at least encoding the orderID
    //  is a serious PII violation.  It enables looking up every customers orders, one at a
    //  time.
    return ({
        error: false,
        orderID: order.orderNo,
        orderToken: order.orderToken,
        continueUrl: URLUtils.url("Order-Confirm").toString()
    });

};

exports.getRequest = function () {
    session.custom.applePaySession = 'yes';   // eslint-disable-line
};
