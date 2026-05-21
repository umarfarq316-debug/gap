"use strict";

/**
 * @namespace Checkout
 */

var server = require("server");

var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');

server.extend(module.superModule);
/**
 * Main entry point for Checkout
 */

/**
 * Checkout-Begin : The Checkout-Begin endpoint will render the checkout shipping page for both guest shopper and returning shopper
 * @name Base/Checkout-Begin
 * @function
 * @memberof Checkout
 * @param {middleware} - server.middleware.https
 * @param {middleware} - consentTracking.consent
 * @param {middleware} - csrfProtection.generateToken
 * @param {querystringparameter} - stage - a flag indicates the checkout stage
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.replace(
    "Begin",
    server.middleware.https,
    consentTracking.consent,
    csrfProtection.generateToken,
    function (req, res, next) {
        var Money = require("dw/value/Money");
        var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
        var BasketMgr = require("dw/order/BasketMgr");
        var Resource = require("dw/web/Resource");
        var Transaction = require("dw/system/Transaction");
        var AccountModel = require("*/cartridge/models/account");
        var OrderModel = require("*/cartridge/models/order");
        var URLUtils = require("dw/web/URLUtils");
        var reportingUrlsHelper = require("*/cartridge/scripts/reportingUrls");
        var Locale = require("dw/util/Locale");
        var collections = require("*/cartridge/scripts/util/collections");
        var validationHelpers = require("*/cartridge/scripts/helpers/basketValidationHelpers");
        var TotalsModel = require("*/cartridge/models/totals");
        var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");
        var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
        var preferences = require("*/cartridge/scripts/helpers/preference");
        var JSONHelper = require("*/cartridge/scripts/helpers/json");
        var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");

        var paymentApiAttributes = JSONHelper.parse(preferences.getValue("paymentApiAttributes"));
        var ACIFraudScript = paymentApiAttributes && paymentApiAttributes.ACIFraudScript ? paymentApiAttributes.ACIFraudScript : Resource.msg("checkout.ACIFraud.script", "checkout", null);

        var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
        seoHelper.getSeoPageTitle(req.pageMetaData, "checkout");

        var AuthServerHelper = require("*/cartridge/scripts/helpers/AuthServerHelper");

        var authServerEnabled = AuthServerHelper.isEnabled();
        var authServerLlsiState = null;

        

        var currentBasket = BasketMgr.getCurrentBasket();
        if (currentBasket) {
            cartHelper.syncShipmentsForBopis(currentBasket);  // keep BOPIS structure
        }
        var bopisHelper = require("*/cartridge/scripts/helpers/bopisInventoryHelper");
        var flags = bopisHelper.getBopisFlags(currentBasket);
        if (flags.pureShip) {
            // normal GAP/BR order – OK to set standardShipping / standardShippingBR
            cartHelper.setShippingMethod();
            cartHelper.syncShipmentsForBopis(currentBasket);
        }


        if (!currentBasket || empty(currentBasket.allProductLineItems)) {
            res.redirect(URLUtils.url("Cart-Show"));
            return next();
        }

        var validatedProducts = validationHelpers.validateProducts(currentBasket);
        if (validatedProducts.error || !validatedProducts.hasInventory) {
            res.redirect(URLUtils.url("Cart-Show"));
            return next();
        }

        var requestStage = req.querystring.stage;
        var errMsg = req.querystring.errMsg ? Resource.msg("error.technical.payment", "checkout", null) : null;
        var currentStage = requestStage || "customer";
        var billingAddress = currentBasket.billingAddress;
        if (session.custom.couponLineItemValid === false) {
            session.custom.couponLineItemValid = true;
        }
        // Remove any invalid coupon code
        var viewData = res.getViewData();
        if (currentBasket && currentBasket.couponLineItems.length) {
            cartHelper.removeInvalidCouponLineItem(currentBasket, viewData);
        }
        var currentCustomer = req.currentCustomer.raw;
        if (authServerEnabled && currentStage === "customer" && !currentCustomer.authenticated) {
            authServerLlsiState = AuthServerHelper.getLlsiState();
        }
        var currentLocale = Locale.getLocale(req.locale.id);
        var preferredAddress;

        var bopisEnabled = preferences.isEnabled("enableBOPIS");
        if (!bopisEnabled) {
            invHelper.resetPickupForAllShipments(currentBasket, bopisEnabled);
            cartHelper.setShippingMethod();
        }
        viewData.isBopisFeatureEnabled = bopisEnabled;

        // only true if customer is registered
        if (req.currentCustomer.addressBook && req.currentCustomer.addressBook.preferredAddress) {
            var shipments = currentBasket.shipments;
            preferredAddress = req.currentCustomer.addressBook.preferredAddress;

            collections.forEach(shipments, function (shipment) {
                if (!shipment.shippingAddress) {
                    COHelpers.copyCustomerAddressToShipment(preferredAddress, shipment);
                }
            });

            if (!billingAddress) {
                if (flags.pureShip || flags.mixed) {
                    COHelpers.copyCustomerAddressToBilling(preferredAddress);
                }
            }
        }

        // Calculate the basket
        Transaction.wrap(function () {
            COHelpers.ensureNoEmptyShipments(req);
        });

        if (currentBasket.shipments.length <= 1) {
            req.session.privacyCache.set("usingMultiShipping", false);
        }

        if (currentBasket.currencyCode !== req.session.currency.currencyCode) {
            Transaction.wrap(function () {
                currentBasket.updateCurrency();
            });
        }

        COHelpers.recalculateBasket(currentBasket);

        var guestCustomerForm = COHelpers.prepareCustomerForm("coCustomer");
        var registeredCustomerForm = COHelpers.prepareCustomerForm("coRegisteredCustomer");
        var shippingForm = server.forms.getForm("shipping");
        var billingForm = COHelpers.prepareBillingForm();
        var usingMultiShipping = req.session.privacyCache.get("usingMultiShipping");

        if (preferredAddress) {
            shippingForm.copyFrom(preferredAddress);
            billingForm.copyFrom(preferredAddress);
        }

        // Loop through all shipments and make sure all are valid
        var allValid = COHelpers.ensureValidShipments(currentBasket);
        var bopisFlag = invHelper.getBopisFlags(currentBasket);

        var orderModel = new OrderModel(
            currentBasket,
            {
                customer: currentCustomer,
                usingMultiShipping: usingMultiShipping,
                shippable: allValid,
                countryCode: currentLocale.country,
                containerView: "basket"
            }
        );

        // Get rid of this from top-level ... should be part of OrderModel???
        var currentYear = new Date().getFullYear();
        var creditCardExpirationYears = [];

        for (var j = 0; j < 11; j++) {
            creditCardExpirationYears.push(currentYear + j);
        }

        var accountModel = new AccountModel(req.currentCustomer);

        var reportingURLs;
        reportingURLs = reportingUrlsHelper.getCheckoutReportingURLs(
            currentBasket.UUID,
            2,
            "Shipping"
        );

        if (currentStage === "customer") {
            if (accountModel.registeredUser) {
                // Since the shopper already login upon starting checkout, fast forward to shipping stage
                currentStage = "shipping";

                // Only need to update email address in basket if start checkout from other page like cart or mini-cart
                // and not on checkout page reload.
                // if (!requestStage) {
                //     Transaction.wrap(function () {
                //         currentBasket.customerEmail = accountModel.profile.email;
                //         orderModel.orderEmail = accountModel.profile.email;
                //     });
                // }
                if (!requestStage) {
                    var profileEmail = "";

                    if (accountModel.profile && accountModel.profile.email) {
                        profileEmail = accountModel.profile.email;
                    } else if (accountModel.profile && accountModel.profile.emailAddress) {
                        profileEmail = accountModel.profile.emailAddress;
                    } else if (currentCustomer.profile && currentCustomer.profile.email) {
                        profileEmail = currentCustomer.profile.email;
                    } else if (req.currentCustomer.profile && req.currentCustomer.profile.email) {
                        profileEmail = req.currentCustomer.profile.email;
                    } else if (session.privacy.auth) {
                        var authObj = JSONHelper.parse(session.privacy.auth);
                        profileEmail = authObj.customerEmail || "";
                    }

                    if (!empty(profileEmail)) {
                        Transaction.wrap(function () {
                            currentBasket.customerEmail = profileEmail;
                            orderModel.orderEmail = profileEmail;
                        });
                    }
                }
            } else if (currentBasket.customerEmail) {
                // Email address has already collected so fast forward to shipping stage
                currentStage = "shipping";
            }

            session.custom.oauthRedirect = URLUtils.url("Checkout-Begin", "sign_in", true).toString();
        }

        var totalsModel = new TotalsModel(currentBasket);

        // Gets the address list by calling GAP service API
        var addressList = [];
        if (currentStage === "shipping" && currentCustomer.authenticated) {
            var addressListResult = profileAddressHelper.getAddressList(AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING);

            if (addressListResult.valid) {
                addressList = addressListResult.addressList;
            }
        }

        var paymentError = session.custom.paymentTechnicalError;
        var paypayTechnicalError = false;

        if (paymentError === "PAYPAY") {
            paypayTechnicalError= true

            // Clear it so it doesn't persist
            session.custom.paymentTechnicalError = null;
        }

        var rewards = [];
        var CouponListModel = {};
        var isCRMEnabled = preferences.getBrandValueFromJson("isCRMEnabled");
        var isCRMCustomer = currentCustomer.authenticated && currentCustomer.profile
            ? require("*/cartridge/scripts/util/object").getAttributeValue(currentCustomer.profile, "isCRMCustomer")
            : false;

        if (currentCustomer.authenticated) {
            var creditCardsListObj = require("*/cartridge/scripts/helpers/CreditCardHelper").getCreditCardsList();

            accountModel.customerPaymentInstruments = creditCardsListObj.creditCardsList;
            accountModel.paymentCardListError = creditCardsListObj.error && !creditCardsListObj.noSavedPayments ? Resource.msg("error.saved.creditcards.load.fail", "payment", null) : null;

            if (isCRMEnabled && isCRMCustomer) {
                var MarigoldCouponsList = require("*/cartridge/scripts/helpers/marigoldCouponsList");
                CouponListModel = new MarigoldCouponsList();
                rewards = CouponListModel.getSortedCouponList().filter(function (reward) {
                    return reward.active && !reward.inStore;
                });
            }
        }

        var hideAddress = false;
        if(currentBasket.defaultShipment && currentBasket.defaultShipment.shippingMethodID == 'standardShipping' && addressList.length == 0) {
            var shipments = currentBasket.shipments.toArray();
            var pickupShipment = null;
            for (var i = 0; i < shipments.length; i++) {
                if (shipments[i].ID === "pickup") {
                    pickupShipment = shipments[i];
                    break;
                }
            }
            
            if (currentBasket.defaultShipment.shippingAddress && pickupShipment && currentBasket.defaultShipment.shippingAddress.address1 === pickupShipment.shippingAddress.address1) {
                hideAddress = true;
            }
        }

        var totalShippingCost = totalsModel && totalsModel.totalShippingCost ? parseInt(totalsModel.totalShippingCost.substring(1).split(",").join("").trim(), 10) : 0;
        var totalShippingCostMoney = totalShippingCost ? new Money(totalShippingCost, session.currency.currencyCode) : new Money(0, session.currency.currencyCode);
        var pageId = currentStage;
        if(bopisFlag.pureShip) {
            res.render("checkout/checkout-BOPIS", {
                order: orderModel,
                customer: accountModel,
                isCRMCustomer: isCRMCustomer,
                rewards: rewards,
                CouponListModel: CouponListModel,
                forms: {
                    guestCustomerForm: guestCustomerForm,
                    registeredCustomerForm: registeredCustomerForm,
                    shippingForm: shippingForm,
                    billingForm: billingForm
                },
                expirationYears: creditCardExpirationYears,
                currentStage: currentStage,
                reportingURLs: reportingURLs,
                oAuthReentryEndpoint: 2,
                bopisFlag: bopisFlag,
                actionUrls: {
                    submitCouponCodeUrl: URLUtils.url("Cart-AddCoupon").toString(),
                    shippingUrl: URLUtils.url("Checkout-UpdateSelectAddress")
                },
                totals: totalsModel,
                addressList: addressList,
                totalShippingCost: require("dw/util/StringUtils").formatMoney(totalShippingCostMoney),
                ACIFraudScript: ACIFraudScript,
                serviceErrorMessage: require("*/cartridge/scripts/helpers/content").getUnavailableServiceErrorMessage(),
                stage : pageId,
                errMsg : errMsg,
                hideAddress: hideAddress,
                authServerEnabled: authServerEnabled,
                authServerLlsiState: authServerLlsiState,
                authServerAuthenticateUrl: URLUtils.url("CheckoutServices-AuthServerAuthenticate").toString(),
                authServerGuestAuthenticateUrl: URLUtils.url("CheckoutServices-AuthServerGuestAuthenticate").toString(),
                authServerEmailLookupUrl: URLUtils.url("CheckoutServices-AuthServerEmailLookup").toString()
            });
        } else {
            var StoreMgr = require("dw/catalog/StoreMgr");
            var storeDetails = StoreMgr.getStore(String(currentBasket.getDefaultShipment().custom.fromStoreId));
            res.render("checkout/checkout-BOPIS", {
                order: orderModel,
                customer: accountModel,
                isCRMCustomer: isCRMCustomer,
                rewards: rewards,
                CouponListModel: CouponListModel,
                forms: {
                    guestCustomerForm: guestCustomerForm,
                    registeredCustomerForm: registeredCustomerForm,
                    shippingForm: shippingForm,
                    billingForm: billingForm
                },
                expirationYears: creditCardExpirationYears,
                currentStage: currentStage,
                reportingURLs: reportingURLs,
                oAuthReentryEndpoint: 2,
                bopisFlag: bopisFlag,
                actionUrls: {
                    submitCouponCodeUrl: URLUtils.url("Cart-AddCoupon").toString(),
                    shippingUrl: URLUtils.url("Checkout-UpdateSelectAddress")
                },
                totals: totalsModel,
                addressList: addressList,
                totalShippingCost: require("dw/util/StringUtils").formatMoney(totalShippingCostMoney),
                ACIFraudScript: ACIFraudScript,
                serviceErrorMessage: require("*/cartridge/scripts/helpers/content").getUnavailableServiceErrorMessage(),
                stage : pageId,
                errMsg : errMsg,
                storeDetails: storeDetails,
                hideAddress: hideAddress,
                authServerEnabled: authServerEnabled,
                authServerLlsiState: authServerLlsiState,
                authServerAuthenticateUrl: URLUtils.url("CheckoutServices-AuthServerAuthenticate").toString(),
                authServerGuestAuthenticateUrl: URLUtils.url("CheckoutServices-AuthServerGuestAuthenticate").toString(),
                authServerEmailLookupUrl: URLUtils.url("CheckoutServices-AuthServerEmailLookup").toString()
            });
        }

        return next();
    }
);

server.get(    
    "UpdateSelectAddress",
    server.middleware.https,
    function (req, res, next) {
        var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
        var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");
        // Gets the address list by calling GAP service API
        var addressList = [];
        var addressListResult = profileAddressHelper.getAddressList(AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING);
    
        if (!empty(addressListResult) && addressListResult.valid) {
            var addresses = addressListResult.addressList;
    
            // Move the default address to the beginning
            addresses.forEach(function (address) {
                address.default ? addressList.unshift(address) : addressList.push(address);
            });
        }
    
        res.json(addressListResult);
        return next();
    }
);

module.exports = server.exports();
