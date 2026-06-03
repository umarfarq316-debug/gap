"use strict";

/**
 * @namespace CheckoutServices
 */

var server = require("server");

server.extend(module.superModule);

var OrderMgr = require("dw/order/OrderMgr");
var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
var Order = require("dw/order/Order");
var URLUtils = require("dw/web/URLUtils");
var preferences = require("*/cartridge/scripts/helpers/preference");
var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
var OrderModel = require('*/cartridge/models/order');
var Transaction = require("dw/system/Transaction");
var StringUtils = require("dw/util/StringUtils");
var cookieUtils = require("*/cartridge/scripts/helpers/cookieUtils");
var Logger = require("dw/system/Logger");
var Enums = require("*/cartridge/scripts/helpers/enum");
var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var BasketMgr = require("dw/order/BasketMgr");
var Resource = require("dw/web/Resource");
var collections = require("*/cartridge/scripts/util/collections");

server.replace(
    "SubmitPayment",
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    function (req, res, next) {
        var PaymentManager = require("dw/order/PaymentMgr");
        var HookManager = require("dw/system/HookMgr");
        var Resource = require("dw/web/Resource");
        var Transaction = require("dw/system/Transaction");
        var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
        var AccountModel = require("*/cartridge/models/account");
        var Locale = require("dw/util/Locale");

        var viewData = {};
        var currentBasket = BasketMgr.getCurrentBasket();
        
        if (!currentBasket) {
            res.json({
                error: true,
                cartError: true,
                redirectUrl: URLUtils.url("Cart-Show").toString()
            });
            return next();
        }

        var selectedPaymentMethod = req.form.paymentMethod || req.form.dwfrm_billing_paymentMethod;

        if (!empty(selectedPaymentMethod)) {
            Transaction.wrap(function () {
                var paymentInstruments = currentBasket.getPaymentInstruments();
                collections.forEach(paymentInstruments, function (item) {
                    currentBasket.removePaymentInstrument(item);
                });
                currentBasket.createPaymentInstrument(selectedPaymentMethod, currentBasket.totalGrossPrice);
            });
        }
        
        if (!empty(selectedPaymentMethod) && selectedPaymentMethod !== "CREDIT_CARD") {
            var usingMultiShipping = req.session.privacyCache.get("usingMultiShipping");
            if (usingMultiShipping === true && currentBasket.shipments.length < 2) {
                req.session.privacyCache.set("usingMultiShipping", false);
                usingMultiShipping = false;
            }

            var currentLocale = Locale.getLocale(req.locale.id);

            var basketModel = new OrderModel(
                currentBasket,
                { usingMultiShipping: usingMultiShipping, countryCode: currentLocale.country, containerView: "basket" }
            );
            var accountModel = new AccountModel(req.currentCustomer);

            res.json({
                renderedPaypayInstrument: URLUtils.staticURL('/images/paypay_logo.svg').toString(),
                paypayRedirectUrl: URLUtils.url("PayPay-Initiate").toString(),
                paypayImageUrl: URLUtils.staticURL("/images/paypay-new-logo.svg").toString(),
                order: basketModel,
                customer: accountModel,
                paymentMethod: selectedPaymentMethod,
                error: false
            });
            return next();
        } else {
            var paymentForm = server.forms.getForm("billing");

            // verify billing form data
            var billingFormErrors = COHelpers.validateBillingForm(paymentForm.addressFields);
            var contactInfoFormErrors = COHelpers.validateFields(paymentForm.contactInfoFields);

            var formFieldErrors = [];
            if (Object.keys(billingFormErrors).length) {
                formFieldErrors.push(billingFormErrors);
            } else {
                viewData.address = {
                    firstName: { value: paymentForm.addressFields.firstName.value },
                    lastName: { value: paymentForm.addressFields.lastName.value },
                    address1: { value: paymentForm.addressFields.address1.value },
                    address2: { value: paymentForm.addressFields.address2.value },
                    city: { value: paymentForm.addressFields.city.value },
                    postalCode: { value: paymentForm.addressFields.postalCode.value },
                    countryCode: { value: paymentForm.addressFields.country.value }
                };

                if (Object.prototype.hasOwnProperty.call(paymentForm.addressFields, 'states')) {
                    viewData.address.stateCode = { value: paymentForm.addressFields.states.stateCode.value };
                }
            }

            if (Object.keys(contactInfoFormErrors).length) {
                formFieldErrors.push(contactInfoFormErrors);
            } else {
                viewData.phone = { value: paymentForm.contactInfoFields.phone.value };
            }

            var paymentMethodIdValue = paymentForm.paymentMethod.value;
            if (!PaymentManager.getPaymentMethod(paymentMethodIdValue).paymentProcessor) {
                throw new Error(Resource.msg(
                    "error.payment.processor.missing",
                    "checkout",
                    null
                ));
            }

            var paymentProcessor = PaymentManager.getPaymentMethod(paymentMethodIdValue).getPaymentProcessor();

            var paymentFormResult;
            if (HookManager.hasHook("app.payment.form.processor." + paymentProcessor.ID.toLowerCase())) {
                paymentFormResult = HookManager.callHook("app.payment.form.processor." + paymentProcessor.ID.toLowerCase(),
                    "processForm",
                    req,
                    paymentForm,
                    viewData
                );
            } else {
                paymentFormResult = HookManager.callHook("app.payment.form.processor.default_form_processor", "processForm");
            }

            if (paymentFormResult.error && paymentFormResult.fieldErrors) {
                formFieldErrors.push(paymentFormResult.fieldErrors);
            }

            if (formFieldErrors.length || paymentFormResult.serverErrors) {
                // respond with form data and errors
                res.json({
                    form: paymentForm,
                    fieldErrors: formFieldErrors,
                    serverErrors: paymentFormResult.serverErrors ? paymentFormResult.serverErrors : [],
                    error: true
                });
                return next();
            }

            res.setViewData(paymentFormResult.viewData);

            this.on("route:BeforeComplete", function (req, res) { // eslint-disable-line no-shadow
                var BasketMgr = require("dw/order/BasketMgr");
                var HookMgr = require("dw/system/HookMgr");
                var PaymentMgr = require("dw/order/PaymentMgr");
                var Transaction = require("dw/system/Transaction");
                var AccountModel = require("*/cartridge/models/account");
                var OrderModel = require("*/cartridge/models/order");
                var URLUtils = require("dw/web/URLUtils");
                var Locale = require("dw/util/Locale");
                var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
                var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
                var validationHelpers = require("*/cartridge/scripts/helpers/basketValidationHelpers");

                var currentBasket = BasketMgr.getCurrentBasket();

                var billingData = res.getViewData();

                if (!currentBasket) {
                    delete billingData.paymentInformation;

                    res.json({
                        error: true,
                        cartError: true,
                        fieldErrors: [],
                        serverErrors: [],
                        redirectUrl: URLUtils.url("Cart-Show").toString()
                    });
                    return;
                }

                var validatedProducts = validationHelpers.validateProducts(currentBasket);
                if (validatedProducts.error) {
                    delete billingData.paymentInformation;

                    res.json({
                        error: true,
                        cartError: true,
                        fieldErrors: [],
                        serverErrors: [],
                        redirectUrl: URLUtils.url("Cart-Show").toString()
                    });
                    return;
                }

                var billingAddress = currentBasket.billingAddress;
                var billingForm = server.forms.getForm("billing");
                var paymentMethodID = billingData.paymentMethod ? billingData.paymentMethod.value : null;
                var existingPI = currentBasket.getPaymentInstruments();
                var result;

                billingForm.creditCardFields.cardNumber.htmlValue = " ";
                billingForm.creditCardFields.securityCode.htmlValue = " ";

                if (!paymentMethodID && existingPI) {
                    paymentMethodID = existingPI.paymentMethod;

                    // Skip processor/credit card hooks if PI already exists
                    billingData.paymentInformation = null;
                }
                Transaction.wrap(function () {
                    if (!billingAddress) {
                        billingAddress = currentBasket.createBillingAddress();
                    }

                    billingAddress.setFirstName(billingData.address.firstName.value);
                    billingAddress.setLastName(billingData.address.lastName.value);
                    billingAddress.setAddress1(billingData.address.address1.value);
                    billingAddress.setAddress2(billingData.address.address2.value);
                    billingAddress.setCity(billingData.address.city.value);
                    billingAddress.setPostalCode(billingData.address.postalCode.value);
                    if (Object.prototype.hasOwnProperty.call(billingData.address, "stateCode")) {
                        billingAddress.setStateCode(billingData.address.stateCode.value);
                    }
                    billingAddress.setCountryCode(billingData.address.countryCode.value);
                    billingAddress.setPhone(billingData.phone.value);
                });


                // if there is no selected payment option and balance is greater than zero
                if (!paymentMethodID && currentBasket.totalGrossPrice.value > 0) {
                    var noPaymentMethod = {};

                    noPaymentMethod[billingData.paymentMethod.htmlName] =
                        Resource.msg("error.no.selected.payment.method", "payment", null);

                    delete billingData.paymentInformation;

                    res.json({
                        form: billingForm,
                        fieldErrors: [noPaymentMethod],
                        serverErrors: [],
                        error: true
                    });
                    return;
                }

                var processor = PaymentMgr.getPaymentMethod(paymentMethodID).getPaymentProcessor();

                // check to make sure there is a payment processor
                if (!processor) {
                    throw new Error(Resource.msg(
                        "error.payment.processor.missing",
                        "checkout",
                        null
                    ));
                }

                if (billingData.paymentInformation) {
                    if (HookMgr.hasHook("app.payment.processor." + processor.ID.toLowerCase())) {
                        result = HookMgr.callHook("app.payment.processor." + processor.ID.toLowerCase(),
                            "Handle",
                            currentBasket,
                            billingData.paymentInformation,
                            paymentMethodID,
                            req
                        );
                    } else {
                        result = HookMgr.callHook("app.payment.processor.default", "Handle");
                    }
                }

                // need to invalidate credit card fields
                if (result.error) {
                    delete billingData.paymentInformation;

                    res.json({
                        form: billingForm,
                        fieldErrors: result.fieldErrors,
                        serverErrors: result.serverErrors,
                        error: true
                    });
                    return;
                }

                if (HookMgr.hasHook("app.payment.form.processor." + processor.ID.toLowerCase())) {
                    HookMgr.callHook("app.payment.form.processor." + processor.ID.toLowerCase(),
                        "savePaymentInformation",
                        req,
                        currentBasket,
                        billingData
                    );
                } else {
                    HookMgr.callHook("app.payment.form.processor.default", "savePaymentInformation");
                }

                // Calculate the basket
                Transaction.wrap(function () {
                    basketCalculationHelpers.calculateTotals(currentBasket);
                });

                // Re-calculate the payments.
                var calculatedPaymentTransaction = COHelpers.calculatePaymentTransaction(
                    currentBasket
                );

                if (calculatedPaymentTransaction.error) {
                    res.json({
                        form: paymentForm,
                        fieldErrors: [],
                        serverErrors: [Resource.msg("error.technical", "checkout", null)],
                        error: true
                    });
                    return;
                }

                var usingMultiShipping = req.session.privacyCache.get("usingMultiShipping");
                if (usingMultiShipping === true && currentBasket.shipments.length < 2) {
                    req.session.privacyCache.set("usingMultiShipping", false);
                    usingMultiShipping = false;
                }

                hooksHelper("app.customer.subscription", "subscribeTo", [paymentForm.subscribe.checked, currentBasket.customerEmail], function () {});

                var currentLocale = Locale.getLocale(req.locale.id);

                var basketModel = new OrderModel(
                    currentBasket,
                    { usingMultiShipping: usingMultiShipping, countryCode: currentLocale.country, containerView: "basket" }
                );

                var accountModel = new AccountModel(req.currentCustomer);
                var renderedStoredPaymentInstrument = COHelpers.getRenderedPaymentInstruments(
                    req,
                    accountModel
                );

                delete billingData.paymentInformation;

                res.json({
                    renderedPaymentInstruments: renderedStoredPaymentInstrument,
                    customer: accountModel,
                    order: basketModel,
                    form: billingForm,
                    error: false
                });
            });

            return next();
        }
    }
);
/**
 * CheckoutServices-SubmitPayment : The CheckoutServices-SubmitPayment endpoint will submit the payment information and render the checkout place order page allowing the shopper to confirm and place the order
 * @name Base/CheckoutServices-SubmitPayment
 * @function
 * @memberof CheckoutServices
 * @param {httpparameter} - addressSelector - For Guest shopper: A shipment UUID that contains address that matches the selected address. For returning shopper: ab_<address-name-from-address-book>" of the selected address. For both type of shoppers:  "new" if a brand new address is entered
 * @param {httpparameter} - dwfrm_billing_addressFields_firstName - Input field for the shoppers"s first name
 * @param {httpparameter} - dwfrm_billing_addressFields_lastName - Input field for the shoppers"s last name
 * @param {httpparameter} - dwfrm_billing_addressFields_address1 - Input field for the shoppers"s address 1 - street
 * @param {httpparameter} - dwfrm_billing_addressFields_address2 - Input field for the shoppers"s address 2 - street
 * @param {httpparameter} - dwfrm_billing_addressFields_country - Input field for the shoppers"s address - country
 * @param {httpparameter} - dwfrm_billing_addressFields_states_stateCode - Input field for the shoppers"s address - state code
 * @param {httpparameter} - dwfrm_billing_addressFields_city - Input field for the shoppers"s address - city
 * @param {httpparameter} - dwfrm_billing_addressFields_postalCode - Input field for the shoppers"s address - postal code
 * @param {httpparameter} - csrf_token - hidden input field CSRF token
 * @param {httpparameter} - localizedNewAddressTitle - label for new address
 * @param {httpparameter} - dwfrm_billing_contactInfoFields_email - Input field for the shopper"s email address
 * @param {httpparameter} - dwfrm_billing_contactInfoFields_phone - Input field for the shopper"s phone number
 * @param {httpparameter} - dwfrm_billing_paymentMethod - Input field for the shopper"s payment method
 * @param {httpparameter} - dwfrm_billing_creditCardFields_cardType - Input field for the shopper"s credit card type
 * @param {httpparameter} - dwfrm_billing_creditCardFields_cardNumber - Input field for the shopper"s credit card number
 * @param {httpparameter} - dwfrm_billing_creditCardFields_expirationMonth - Input field for the shopper"s credit card expiration month
 * @param {httpparameter} - dwfrm_billing_creditCardFields_expirationYear - Input field for the shopper"s credit card expiration year
 * @param {httpparameter} - dwfrm_billing_creditCardFields_securityCode - Input field for the shopper"s credit card security code
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.append("SubmitPayment", csrfProtection.validateAjaxRequest, function (req, res, next) {
    var BasketMgr = require("dw/order/BasketMgr");
    var Resource = require('dw/web/Resource');
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var filterAddressFields = require("*/cartridge/scripts/helpers/filterAddressFields");

    var billingForm = server.forms.getForm("billing");
    var viewData = res.getViewData();

    if (empty(billingForm.creditCardFields.securityCode.value) && !empty(viewData.paymentInformation) && !empty(viewData.paymentInformation.securityCode.value)) {
        billingForm.creditCardFields.securityCode.value = viewData.paymentInformation.securityCode.value;
    }

    // Basket data
    var currentBasket = BasketMgr.getCurrentBasket();
    // 1) Make sure shipments follow line-item fulfillment (pure / mixed / pure ship)
    cartHelper.syncShipmentsForBopis(currentBasket);

    var bopisHelper = require("*/cartridge/scripts/helpers/bopisInventoryHelper");
    var flags = bopisHelper.getBopisFlags(currentBasket);
    if (flags.pureShip) {
        // normal GAP/BR order – OK to set standardShipping / standardShippingBR
        cartHelper.setShippingMethod();
    }
    var billingAddress = currentBasket && currentBasket.billingAddress ? currentBasket.billingAddress : {};
    var shippingAddress = currentBasket.defaultShipment.shippingAddress;

    if (empty(viewData.phone && viewData.phone.value)) {
        var formPhone = billingForm.addressFields.phone.value;
        var phoneNumber = formPhone ? formPhone : shippingAddress.phone;
        viewData.phone =  { value: phoneNumber };
    }
    
    if (viewData.address) {
        filterAddressFields.sanitizeBillingAddressFields(viewData.address);
    }

    viewData.bopisFlag = flags;
    viewData.resources = {
        headingOrderSummaryDelivery: Resource.msg("heading.order.summary.delivery", "checkout", null),
        headingOrderSummaryPickup: Resource.msg("heading.order.summary.pickup", "checkout", null)
    };
    
    res.setViewData(viewData);

    this.on("route:BeforeComplete", function () {
        var Transaction = require("dw/system/Transaction");
        var PaymentInstrument = require("dw/order/PaymentInstrument");
        var creditCardHelper = require("*/cartridge/scripts/helpers/CreditCardHelper");
        var BasketMgr = require("dw/order/BasketMgr");

        // Gets the address verification status from billing address form
        var addressVerified = billingForm.addressFields.verified.checked;

        var basket = BasketMgr.getCurrentBasket();
        var billingAddress = basket.billingAddress;
        var shippingAddress = basket.defaultShipment.shippingAddress;

        // checks if the billing address is equivalent to the shipping address,
        // get the verification status from shipping address if it is same as billing address
        if (!empty(billingAddress) && billingAddress && !empty(shippingAddress) && shippingAddress && billingAddress.isEquivalentAddress(shippingAddress)) {
            addressVerified = "verificationStatus" in shippingAddress.custom && shippingAddress.custom.verificationStatus;
        }

        if (billingAddress && billingAddress.custom) {
            Transaction.wrap(function () {
                billingAddress.custom.verificationStatus = addressVerified;
            });
        }

        // Save credit card for registered user
        if (req.currentCustomer.raw.authenticated && billingForm.creditCardFields.saveCard && billingForm.creditCardFields.saveCard.checked) {
            // Getting credit card payment instrument from basket
            var creditCardPaymentInstruments = currentBasket.getPaymentInstruments(PaymentInstrument.METHOD_CREDIT_CARD);
            var creditCardToken = creditCardPaymentInstruments.length > 0 ? creditCardPaymentInstruments[0].creditCardToken : null;

            creditCardHelper.saveCreditCard(creditCardToken, req.currentCustomer, billingForm.addressFields, billingForm.creditCardFields);
        }

        // Update credit card information
        if (req.form.updatePaymentCard && req.form.addressId) {
            creditCardHelper.updateCreditCard(req, billingForm.addressFields);
        }

        // Create GUEST User
        if (!req.currentCustomer.raw.authenticated) {
            var AuthHelper = require("*/cartridge/scripts/login/auth");
            var httpResponse = AuthHelper.createGuestAccount(currentBasket);

            if (httpResponse.error) {
                var JSONHelper = require("*/cartridge/scripts/helpers/json");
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
        }
    });

    return next();
});

/**
 * CheckoutServices-PlaceOrder : The CheckoutServices-PlaceOrder endpoint places the order
 * @name Base/CheckoutServices-PlaceOrder
 * @function
 * @memberof CheckoutServices
 * @param {middleware} - server.middleware.https
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace("PlaceOrder", server.middleware.https, function (req, res, next) {
    var BasketMgr = require("dw/order/BasketMgr");
    var OrderMgr = require("dw/order/OrderMgr");
    var Order = require("dw/order/Order");
    var Resource = require("dw/web/Resource");
    var Transaction = require("dw/system/Transaction");
    var URLUtils = require("dw/web/URLUtils");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var validationHelpers = require("*/cartridge/scripts/helpers/basketValidationHelpers");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
    var ThreeDSLogger = require("dw/system/Logger").getLogger("3DSLogger", "3DSLogger");
    
    // === ICM Reservation BEFORE payment authorization ===
    var ICMReservationService = require("*/cartridge/scripts/services/ICMReservationService");
    var ICMReservationHelper  = require("*/cartridge/scripts/icm/icmReservationHelper");
    var currentBasket = BasketMgr.getCurrentBasket();
    // 1) Make sure shipments follow line-item fulfillment (pure / mixed / pure ship)
    cartHelper.syncShipmentsForBopis(currentBasket);

    var bopisHelper = require("*/cartridge/scripts/helpers/bopisInventoryHelper");
    var flags = bopisHelper.getBopisFlags(currentBasket);
    if (flags.pureShip) {
    // normal GAP/BR order – to set standardShipping / standardShippingBR
        cartHelper.setShippingMethod();
    }
    if (!currentBasket) {
        res.json({
            error: true,
            cartError: true,
            fieldErrors: [],
            serverErrors: [],
            redirectUrl: URLUtils.url("Cart-Show").toString()
        });
        return next();
    }

    Transaction.wrap(function () {
        currentBasket.custom.applePayOrder = "no";
    });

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

    if (req.session.privacyCache.get("fraudDetectionStatus")) {
        res.json({
            error: true,
            cartError: true,
            redirectUrl: URLUtils.url("Error-ErrorCode", "err", "01").toString(),
            errorMessage: Resource.msg("error.technical.payment", "checkout", null)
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

    // Check to make sure there is a shipping address
    if (currentBasket.defaultShipment.shippingAddress === null) {
        res.json({
            error: true,
            errorStage: {
                stage: "shipping",
                step: "address"
            },
            errorMessage: Resource.msg("error.no.shipping.address", "checkout", null)
        });
        return next();
    }

    // Check to make sure billing address exists
    if (!currentBasket.billingAddress) {
        res.json({
            error: true,
            errorStage: {
                stage: "payment",
                step: "billingAddress"
            },
            errorMessage: Resource.msg("error.no.billing.address", "checkout", null)
        });
        return next();
    }

    // Calculate the basket
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });

    // Re-validates existing payment instruments
    var validPayment = COHelpers.validatePayment(req, currentBasket);
    if (validPayment.error) {
        res.json({
            error: true,
            errorStage: {
                stage: "payment",
                step: "paymentInstrument"
            },
            errorMessage: Resource.msg("error.payment.not.valid", "checkout", null)
        });
        return next();
    }

    // Re-calculate the payments.
    var calculatedPaymentTransactionTotal = COHelpers.calculatePaymentTransaction(currentBasket);
    if (calculatedPaymentTransactionTotal.error) {
        res.json({
            error: true,
            errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null)
        });
        return next();
    }

    if (empty(currentBasket.defaultShipment.shippingAddress) || (("stateCode" in currentBasket.defaultShipment.shippingAddress) && empty(currentBasket.defaultShipment.shippingAddress.stateCode))) {
        res.json({
            error: true,
            errorStage: {
                stage: "shipping",
                step: "address"
            },
            errorMessage: Resource.msg("address.service.invalid.address.error", "address", null),
            invalidAddressMessage: Resource.msg("address.service.invalid.address.error", "address", null)
        });
        return next();
    }

    var isApplePay = currentBasket.getPaymentInstruments("DW_APPLE_PAY").length > 0;
    // var alreadyReserved = order.custom && order.custom.icmReserved === true;

    // if (!isApplePay && !alreadyReserved) {
   if (!isApplePay) {
        var icmReq = ICMReservationHelper.buildFromOrder(currentBasket); // { hasPickup, client, body }

        if (icmReq.hasPickup) {
            var icmRes = ICMReservationService.reserve(icmReq);   // client used in ?client=

            if (!icmRes.ok) {
                if (icmRes.response.status ==='SERVICE_UNAVAILABLE') {
                    res.json({
                        error: true,
                        stage: "placeOrder",
                        step: "placeOrder",
                        icmError: "icmError",
                        icmErrorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null),
                        icm: { reservedAll: false, raw: icmRes.response || {} }
                    });
                } else {
                    //need to discuss scenarios here
                    // Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
                    res.json({
                        error: true,
                        stage: "payment",
                        step: "placeOrder",
                        errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null),
                        icm: { reservedAll: false, raw: icmRes.response || {} }
                    });
                }
                return next();
            } else if (icmRes.response.reservations.length > 0) {
                for (var i = 0; i < icmRes.response.reservations.length; i++) {
                    if (icmRes.response.reservations[i].data.quantity === 0 || icmRes.response.reservations[i].data.quantity < icmReq.body.reservations[i].data.quantity) {
                        res.json({
                            error: true,
                            stage: "placeOrder",
                            step: "placeOrder",
                            icmError: "icmError",
                            icmErrorMessage: Resource.msgf("error.icm.meassage", "checkout", null),
                            icm: { reservedAll: false, raw: icmRes.response || {} }
                        });
                        return next();
                    }
                }
            }
            // we will look reserve part later in terms of containing

            Transaction.wrap(function () {
                ICMReservationHelper.applyToOrder(currentBasket, icmRes.response);
                currentBasket.custom.icmReserved = true;
            });
        }
    }

    // Creates a new order.
    var order = COHelpers.createOrder(currentBasket);
    if (!order) {
        res.json({
            error: true,
            errorType: "technical",
            errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
        });
        return next();
    }

    if (!order.getCustomerEmail() || order.getCustomerEmail() === "undefined") {
        Logger.error("Email is undefined for this order : " + order.orderNo);
        var customer = session.getCustomer();
        var custEmail = customer && customer.profile ? customer.profile.email : "";
        var currentCustomerEmail = currentBasket.getCustomerEmail() ? currentBasket.getCustomerEmail() : custEmail;
        Transaction.wrap(function () {
            order.setCustomerEmail(currentCustomerEmail);
        });
    }

    var browserInfoObj = {};
    var httpParameterMap = req.httpParameterMap; // Retrieve the string
    var browserInfo = (httpParameterMap && !empty(httpParameterMap.browserInfo.value)) ? httpParameterMap.browserInfo.value : null;
    browserInfoObj.browserInfo = !empty(browserInfo) ? JSON.parse(browserInfo) : null;

    // Handles payment authorization
    var handlePaymentResult;
    if (!empty(browserInfoObj.browserInfo) && preferences.getValue("enable3DSFeature"))  {
        browserInfoObj.origin_url = URLUtils.https("Checkout-Begin").toString();
        handlePaymentResult = COHelpers.handlePayments(req, order, order.orderNo, null, currentBasket, browserInfoObj);
    } else {
        handlePaymentResult = COHelpers.handlePayments(req, order, order.orderNo, null, currentBasket, null);
    }

    // Handle custom processing post authorization
    var options = {
        req: req,
        res: res
    };

    if (handlePaymentResult.error) {
        res.json({
            error: true,
            errorMessage: Resource.msg("error.technical.payment", "checkout", null)
        });  
        return next();
    }
    if (!empty(handlePaymentResult) && !empty(handlePaymentResult.resDetails)) {
        var postAuthCustomizations = hooksHelper("app.post.auth", "postAuthorization", handlePaymentResult, order, options, require("*/cartridge/scripts/hooks/postAuthorizationHandling").postAuthorization);
        ThreeDSLogger.info("auth status for order : " + order.orderNo + " 3DSStatus: " + postAuthCustomizations.paymentResponse.rescode);
        if (postAuthCustomizations.isFinal == false) {
            var threedsHandlePaymentResult = COHelpers.threedsHandlePayment(postAuthCustomizations, order);
            var fingerprintres = threedsHandlePaymentResult.fingerprintres;
            var encodedJSON = threedsHandlePaymentResult.encodedJSON;
            res.json({
                error: false,
                encodedJSON: encodedJSON,
                actionUrl: ("threeDSMethodUrl" in fingerprintres && !empty(fingerprintres.threeDSMethodUrl)) ? fingerprintres.threeDSMethodUrl : fingerprintres.acsURL,
                rescode: postAuthCustomizations.paymentResponse.rescode,
                threedsredirect: URLUtils.url("CheckoutServices-ThreeDSNotification", "cres", encodedJSON, "orderNo", order.orderNo).toString(),
                threeDSMethodNotificationURL: preferences.getValueFromBrandSpecificJson("3dsCallbackURL") + "?orderNo=" + order.orderNo +"&threeDSMethodData=" + encodedJSON
            });
            return next();
        }
    }
    var fraudDetectionStatus = hooksHelper("app.fraud.detection", "fraudDetection", currentBasket, require("*/cartridge/scripts/hooks/fraudDetection").fraudDetection);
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

    // Places the order
    var placeOrderResult = COHelpers.placeOrder(order, fraudDetectionStatus);
    if (placeOrderResult.error) {
        res.json({
            error: true,
            errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
        });
        return next();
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
    req.session.privacyCache.set("usingMultiShipping", false);

    // CRM coupon redemption
    if (preferences.getBrandValueFromJson("isCRMEnabled")) {
        COHelpers.redeemAppliedCoupons(order);
    }

    // TODO: Exposing a direct route to an Order, without at least encoding the orderID
    //  is a serious PII violation.  It enables looking up every customers orders, one at a
    //  time.
    res.json({
        error: false,
        orderID: order.orderNo,
        orderToken: order.orderToken,
        continueUrl: URLUtils.url("Order-Confirm").toString()
    });

    return next();
});

server.post("AuthServerAuthenticate", server.middleware.https, function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var AuthServerHelper = require("*/cartridge/scripts/helpers/AuthServerHelper");
    var AuthPostLoginHelper = require("*/cartridge/scripts/helpers/AuthPostLoginHelper");

    var username = req.form.loginEmail || req.form.email || req.form.username;
    var password = req.form.loginPassword || req.form.password;

    var authResult = AuthServerHelper.authenticateCustomer(username, password);

    if (authResult.error) {
        res.json({
            success: false,
            errorMessage: "Login failed",
            responseCode: authResult.responseCode,
            rawResponse: authResult.rawResponse
        });
        return next();
    }

    var sfccSessionResult = AuthServerHelper.createAuthenticatedSFCCSession(
        authResult.response,
        username
    );

    if (sfccSessionResult.error) {
        res.json({
            success: false,
            errorMessage: "Login failed",
            responseCode: sfccSessionResult.responseCode,
            rawResponse: sfccSessionResult.rawResponse
        });
        return next();
    }
    if (authResult.response && authResult.response.access_token) {
        AuthServerHelper.setAuthServerAccessToken(authResult.response, username);
    }

    var postLoginResult = AuthPostLoginHelper.handlePostAuthenticatedLogin(req, server, sfccSessionResult.profile, authResult.response.external_customer_id);

    res.json({
        success: true,
        redirectUrl: postLoginResult.crmUpgradeRedirect || URLUtils.url("Checkout-Begin", "stage", "shipping").toString(),
        ConsentDataObj: postLoginResult.ConsentDataObj
    });
    return next();
});

server.post("AuthServerGuestAuthenticate", server.middleware.https, function (req, res, next) {
    var URLUtils = require("dw/web/URLUtils");
    var AuthServerHelper = require("*/cartridge/scripts/helpers/AuthServerHelper");

    var email = req.form.email;
    var guestResult = AuthServerHelper.authenticateGuest(email);

    if (guestResult.error) {
        // return failure
        res.json({
            success: false,
            errorMessage: "Guest authentication failed",
            responseCode: guestResult.responseCode,
            rawResponse: guestResult.rawResponse
        });
    }

    var guestSessionResult = AuthServerHelper.createGuestSFCCSession(email);

    if (guestSessionResult.error) {
        // return failure
        res.json({
            success: false,
            errorMessage: "Guest authentication failed",
            responseCode: guestSessionResult.responseCode,
            rawResponse: guestSessionResult.rawResponse
        });
    }

    AuthServerHelper.setGuestAccessToken(guestResult.response);

    res.json({
        success: true,
        redirectUrl: URLUtils.url("Checkout-Begin", "stage", "shipping").toString()
    });

    return next();
});

server.post("AuthServerEmailLookup", server.middleware.https, function (req, res, next) {
    var email = req.form.email || "";

    if (empty(email)) {
        res.json({
            success: false,
            errorMessage: "Email address is required"
        });

        return next();
    }

    /**
     * MOCK RESPONSE
     * Later replace this with actual profile email lookup API response
     */

    var mockResponse;

    // guest flow mock
    if (email.indexOf("guest") !== -1) {
        mockResponse = {
            lookUpCustomerProfiles: []
        };
    } else {
        // existing customer mock
        mockResponse = {
            lookUpCustomerProfiles: [
                {
                    profileType: "ECOM",
                    phoneExists: true
                },
                {
                    profileType: "LOYALTY",
                    phoneExists: true
                }
            ]
        };
    }

    var hasExistingProfile = !empty(mockResponse.lookUpCustomerProfiles);

    res.json({
        success: true,
        email: email,
        state: hasExistingProfile
            ? "CHALLENGED_USERNAME_PASSWORD"
            : "GUEST_ALLOWED",
        response: mockResponse
    });

    return next();
});

/**
 * CheckoutServices-ReadToken : The CheckoutServices-ReadToken endpoint reads the bluefin token id and post it to ShieldConex endpoints to returns the tokenized card number
 * @name Base/CheckoutServices-ReadToken
 * @function
 * @memberof CheckoutServices
 * @param {middleware} - server.middleware.https
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post("ReadToken", server.middleware.https, function (req, res, next) {
    var token = req.form.token || req.querystring.Token;

    var bluefinServices = require("*/cartridge/scripts/services/BluefinServices");

    var payload = {
        body: {
            bfid: token
        }
    };

    var HmacAuthHeader = bluefinServices.createHMACAuthString(payload);
    var result = bluefinServices.getPaymentToken(payload, HmacAuthHeader);

    res.json({
        result: result.parseJSON(),
        success: !result.error
    });

    next();
});

/**
 * CheckoutServices-ThreeDSMethodNotification : The CheckoutServices-ThreeDSMethodNotification endpoint Handles the fingerprint response
 * @name Base/CheckoutServices-ThreeDSMethodNotification
 * @function
 * @memberof CheckoutServices
 * @param {middleware} - server.middleware.https
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post('ThreeDSMethodNotification', function (req, res, next) {
    // Handle the fingerprint response
    try {
        var identifyStartTime = !empty(session.privacy.identifyTimeStamp) ? Number(session.privacy.identifyTimeStamp) : null;
        var decodedthreeDSMethodData, threeDSMethodData;
        if (identifyStartTime) {
            var elapsedTime = Date.now() - identifyStartTime;
        
            // Handle if more than 10 seconds passed
            if (elapsedTime > 10000) {
                decodedthreeDSMethodData = { threeDSCompInd: Enums.ThreeDSConstants.threeDSCompInd };
            } else {
                threeDSMethodData = request.httpParameterMap.threeDSMethodData.value;
                decodedthreeDSMethodData = JSON.parse(StringUtils.decodeBase64(threeDSMethodData));
            }
        } else {
            threeDSMethodData = request.httpParameterMap.threeDSMethodData.value;
            decodedthreeDSMethodData = JSON.parse(StringUtils.decodeBase64(threeDSMethodData));
        }
        var ordernumber = req.querystring.orderNo;
        var order = OrderMgr.getOrder(ordernumber);

        if (order && (order.status.value != 0) || (order.getExportStatus().getValue() == Order.EXPORT_STATUS_EXPORTED)) {
            res.redirect(URLUtils.https('Home-Show'));
            return next();
        }

        var IdentifyResult = COHelpers.handleIdentifyResponse(order, req, res, decodedthreeDSMethodData);
        if (IdentifyResult.error) {
            Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
            res.redirect(URLUtils.https('Checkout-Begin', 'stage', 'payment', "errMsg", true));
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

        if (!empty(IdentifyResult) && ("ccAuthFraudResponse" in IdentifyResult && "result" in IdentifyResult.ccAuthFraudResponse.auth_response) && IdentifyResult.ccAuthFraudResponse.auth_response.result === "SUCCESS") {
            // Places the order
            var placeOrderResult = COHelpers.placeOrder(order, fraudDetectionStatus);
            if (placeOrderResult.error) {
                res.json({
                    error: true,
                    errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
                });
                return next();
            }
            // Checks the below conditions and triggers order confirmation Email if all conditions are met
            if (preferences.getValue("orderConfirmationNotificationsEnabled")
                && order.getCustomerEmail() && order.getExportStatus().value === Order.EXPORT_STATUS_EXPORTED) {
                COHelpers.sendConfirmationEmail(order);
            }

            // Reset usingMultiShip after successful order placement
            req.session.privacyCache.set("usingMultiShipping", false);

            // CRM coupon redemption
            if (preferences.getBrandValueFromJson("isCRMEnabled")) {
                COHelpers.redeemAppliedCoupons(order);
            }
            
            res.redirect(URLUtils.url("Order-3dsConfirm", "orderID", order.orderNo, "orderToken", order.orderToken).toString());
            return next();
        } else {
            res.render('threedsform', {
                IdentifyResult: IdentifyResult
            });
        }
    } catch (error) {
        Logger.error("Error in 3DS authentication process: " + error.toString());
        res.redirect(URLUtils.url("Error-ErrorCode", "err", "01").toString());
        return next();
    }
    next();
});

/**
 * CheckoutServices-SetCookie : The CheckoutServices-SetCookie endpoint Handles the setting cookie value
 * @name Base/CheckoutServices-SetCookie
 * @function
 * @memberof CheckoutServices
 * @param {middleware} - server.middleware.https
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.get(    
    "SetCookie",
    server.middleware.https,
    function (req, res, next) {
        try {
            if (!empty(req.querystring.identifyTimeStamp)) {
                req.session.privacyCache.set("identifyTimeStamp", req.querystring.identifyTimeStamp);
                req.session.privacyCache.set("challengeTimeStamp", req.querystring.identifyTimeStamp);
            } else if (!empty(req.querystring.challengeTimeStamp)) {
                req.session.privacyCache.set("challengeTimeStamp", req.querystring.challengeTimeStamp);
            }
            res.json({ success: true });
        } catch (error) {
            res.json({ success: false, error: error.message });
        }
        return next();
    }
);

/**
 * CheckoutServices-ThreeDSNotification : The CheckoutServices-ThreeDSNotification endpoint Handles the Challenge response
 * @name Base/CheckoutServices-ThreeDSNotification
 * @function
 * @memberof CheckoutServices
 * @param {middleware} - server.middleware.https
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post('ThreeDSNotification', server.middleware.https, function (req, res, next) {
    var cres, decodedcres;
    try {
        var challengeStartTime =  !empty(session.privacy.challengeTimeStamp) ? Number(session.privacy.challengeTimeStamp) : null;
        var ordernumber = req.querystring.orderNo;
        var order = OrderMgr.getOrder(ordernumber);

        if (order && (order.status.value != 0) || (order.getExportStatus().getValue() == Order.EXPORT_STATUS_EXPORTED)) {
            res.redirect(URLUtils.https('Home-Show'));
            return next();
        }

        if (empty(session.privacy.auth)) {
            res.redirect(URLUtils.url("Login-Show"));
            return next();
        }
        
        if (challengeStartTime && (Date.now() - challengeStartTime) <= preferences.getValue("3DSTimeoutSetting")) {
            decodedcres = JSON.parse(StringUtils.decodeBase64(request.httpParameterMap.cres.value));
            cres = decodedcres.transStatus;
        } else {
            cres = Enums.ThreeDSConstants.cres;
        }

        var challengeResult = COHelpers.handle3dsPayment(order, cres);

        if (challengeResult.error) {
            Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
            res.redirect(URLUtils.https('Checkout-Begin', 'stage', 'payment', "errMsg", true));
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

        // Places the order
        var placeOrderResult = COHelpers.placeOrder(order, fraudDetectionStatus);
        if (placeOrderResult.error) {
            res.json({
                error: true,
                errorMessage: isGAPBrand ? Resource.msg("error.technical", "checkout", null) : Resource.msg("error.technical.br", "checkout", null) 
            });
            return next();
        }

        res.redirect(URLUtils.url("Order-3dsConfirm", "orderID", order.orderNo, "orderToken", order.orderToken).toString());
        return next();
    } catch (error) {
        Logger.error("Error in 3DS authentication process: " + error.toString());
        res.redirect(URLUtils.url("Error-ErrorCode", "err", "01").toString());
        return next();
    }
    
});

module.exports = server.exports();
