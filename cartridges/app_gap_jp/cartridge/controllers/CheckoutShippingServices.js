"use strict";

/**
 * @namespace CheckoutShippingServices
 */

var server = require("server");

server.extend(module.superModule);

var Resource = require('dw/web/Resource');
var Logger = require("dw/system/Logger");
var BasketMgr = require("dw/order/BasketMgr");
var Transaction = require("dw/system/Transaction");
var csrfProtection = require('*/cartridge/scripts/middleware/csrf');

/**
 * Handle Ajax shipping form submit
 */
/**
 * CheckoutShippingServices-SubmitShipping : The CheckoutShippingServices-SubmitShipping endpoint submits the shopper's shipping addresse(s) and shipping method(s) and saves them to the basket
 * @name Base/CheckoutShippingServices-SubmitShipping
 * @function
 * @memberof CheckoutShippingServices
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {httpparameter} - shipmentUUID - The universally unique identifier of the shipment
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_shippingMethodID - The selected shipping method id
 * @param {httpparameter} - shipmentSelector - For Guest shopper: A shipment UUID that contains address that matches the selected address, For returning shopper: ab_<address-name-from-address-book>" of the selected address. For both type of shoppers: "new" if a brand new address is entered
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_firstName - shipping address input field, shopper's shipping first name
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_lastName - shipping address input field, shopper's last name
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_address1 - shipping address input field, address line 1
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_address2 - shipping address nput field address line 2
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_country - shipping address input field, country
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_states_stateCode - shipping address input field, state code (Not all locales have state code)
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_city - shipping address input field, city
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_postalCode - shipping address input field, postal code (or zipcode)
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_phone - shipping address input field, shopper's phone number
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_giftMessage - text area for gift message
 * @param {httpparameter} - csrf_token - Hidden input field CSRF token
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace(
    'SubmitShipping',
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    function (req, res, next) {
        var BasketMgr = require('dw/order/BasketMgr');
        var URLUtils = require('dw/web/URLUtils');
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
        var validationHelpers = require('*/cartridge/scripts/helpers/basketValidationHelpers');
        var bopisHelper = require("*/cartridge/scripts/helpers/bopisInventoryHelper");

        var currentBasket = BasketMgr.getCurrentBasket();
        if (!currentBasket) {
            res.json({
                error: true,
                cartError: true,
                fieldErrors: [],
                serverErrors: [],
                redirectUrl: URLUtils.url('Cart-Show').toString()
            });
            return next();
        }

        var validatedProducts = validationHelpers.validateProducts(currentBasket);
        if (validatedProducts.error) {
            res.json({
                error: true,
                cartError: true,
                fieldErrors: [],
                serverErrors: [],
                redirectUrl: URLUtils.url('Cart-Show').toString()
            });
            return next();
        }

        var form = server.forms.getForm('shipping');
        var result = {};

        // verify shipping form data
        var shippingFormErrors = COHelpers.validateShippingForm(form.shippingAddress.addressFields);

        if (Object.keys(shippingFormErrors).length > 0) {
            req.session.privacyCache.set(currentBasket.defaultShipment.UUID, 'invalid');

            res.json({
                form: form,
                fieldErrors: [shippingFormErrors],
                serverErrors: [],
                error: true
            });
        } else {
            req.session.privacyCache.set(currentBasket.defaultShipment.UUID, 'valid');

            result.address = {
                firstName: form.shippingAddress.addressFields.firstName.value,
                lastName: form.shippingAddress.addressFields.lastName.value,
                address1: form.shippingAddress.addressFields.address1.value,
                address2: form.shippingAddress.addressFields.address2.value,
                city: form.shippingAddress.addressFields.city.value,
                postalCode: form.shippingAddress.addressFields.postalCode.value,
                countryCode: form.shippingAddress.addressFields.country.value,
                phone: form.shippingAddress.addressFields.phone.value
            };
            if (Object.prototype.hasOwnProperty
                .call(form.shippingAddress.addressFields, 'states')) {
                result.address.stateCode =
                    form.shippingAddress.addressFields.states.stateCode.value;
            }

            result.shippingBillingSame =
                form.shippingAddress.shippingAddressUseAsBillingAddress.value;

            result.shippingMethod = form.shippingAddress.shippingMethodID.value
                ? form.shippingAddress.shippingMethodID.value.toString()
                : null;

            var flags = bopisHelper.getBopisFlags(currentBasket);
            if (flags.purePickup && empty(result.shippingMethod)) {
                result.shippingMethod = "express";
            }

            result.isGift = form.shippingAddress.isGift.checked;

            result.giftMessage = result.isGift ? form.shippingAddress.giftMessage.value : null;

            res.setViewData(result);

            this.on('route:BeforeComplete', function (req, res) { // eslint-disable-line no-shadow
                var AccountModel = require('*/cartridge/models/account');
                var OrderModel = require('*/cartridge/models/order');
                var Locale = require('dw/util/Locale');
                var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');

                var shippingData = res.getViewData();

                COHelpers.copyShippingAddressToShipment(
                    shippingData,
                    currentBasket.defaultShipment
                );

                var giftResult = COHelpers.setGift(
                    currentBasket.defaultShipment,
                    shippingData.isGift,
                    shippingData.giftMessage
                );

                if (giftResult.error) {
                    res.json({
                        error: giftResult.error,
                        fieldErrors: [],
                        serverErrors: [giftResult.errorMessage]
                    });
                    return;
                }

                var bopisFlag = invHelper.getBopisFlags(currentBasket);

                if (!currentBasket.billingAddress) {
                    if (req.currentCustomer.addressBook
                        && req.currentCustomer.addressBook.preferredAddress) {
                        // Copy over preferredAddress (use addressUUID for matching)
                        COHelpers.copyBillingAddressToBasket(
                            req.currentCustomer.addressBook.preferredAddress, currentBasket);
                    } else {
                        // Copy over first shipping address (use shipmentUUID for matching)
                        if (bopisFlag.pureShip) {
                            COHelpers.copyBillingAddressToBasket(
                                currentBasket.defaultShipment.shippingAddress, currentBasket);
                        } else if (bopisFlag.mixed) {
                            var shipments = currentBasket.shipments;
                            var collections = require("*/cartridge/scripts/util/collections");
                            collections.forEach(shipments, function (shipment) {
                                if (shipment.shippingMethodID != "express") {
                                    COHelpers.copyBillingAddressToBasket(
                                        shipment.shippingAddress, currentBasket);
                                }
                            });
                        } else if (bopisFlag.purePickup) {
                            var shipments = currentBasket.shipments;
                            var collections = require("*/cartridge/scripts/util/collections");
                            collections.forEach(shipments, function (shipment) {
                                COHelpers.copyBillingAddressToBasket(
                                    shipment.shippingAddress, currentBasket);
                            });
                        }
                    }
                }
                var usingMultiShipping = req.session.privacyCache.get('usingMultiShipping');
                if (usingMultiShipping === true && currentBasket.shipments.length < 2) {
                    req.session.privacyCache.set('usingMultiShipping', false);
                    usingMultiShipping = false;
                }

                COHelpers.recalculateBasket(currentBasket);

                var currentLocale = Locale.getLocale(req.locale.id);
                var basketModel = new OrderModel(
                    currentBasket,
                    {
                        usingMultiShipping: usingMultiShipping,
                        shippable: true,
                        countryCode: currentLocale.country,
                        containerView: 'basket'
                    }
                );

                res.json({
                    customer: new AccountModel(req.currentCustomer),
                    order: basketModel,
                    form: server.forms.getForm('shipping')
                });
            });
        }

        return next();
    }
);

/**
 * CheckoutShippingServices-SubmitShipping : The CheckoutShippingServices-SubmitShipping endpoint submits the shopper's shipping addresse(s) and shipping method(s) and saves them to the basket
 * @name Base/CheckoutShippingServices-SubmitShipping
 * @function
 * @memberof CheckoutShippingServices
 * @param {httpparameter} - shipmentUUID - The universally unique identifier of the shipment
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_shippingMethodID - The selected shipping method id
 * @param {httpparameter} - shipmentSelector - For Guest shopper: A shipment UUID that contains address that matches the selected address, For returning shopper: ab_<address-name-from-address-book>" of the selected address. For both type of shoppers: "new" if a brand new address is entered
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_firstName - shipping address input field, shopper's shipping first name
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_lastName - shipping address input field, shopper's last name
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_address1 - shipping address input field, address line 1
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_address2 - shipping address nput field address line 2
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_country - shipping address input field, country
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_states_stateCode - shipping address input field, state code (Not all locales have state code)
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_city - shipping address input field, city
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_postalCode - shipping address input field, postal code (or zipcode)
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_addressFields_phone - shipping address input field, shopper's phone number
 * @param {httpparameter} - dwfrm_shipping_shippingAddress_giftMessage - text area for gift message
 * @param {httpparameter} - csrf_token - Hidden input field CSRF token
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.append("SubmitShipping", function (req, res, next) {
    var AddressValidatorConfig = require("*/cartridge/scripts/AddressValidatorConfig");
    var profileAddressHelper = require("*/cartridge/scripts/helpers/profileAddressHelper");
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var filterAddressFields = require("*/cartridge/scripts/helpers/filterAddressFields");
    var cartHelpers = require('*/cartridge/scripts/cart/cartHelpers');
    var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    var BasketMgr = require("dw/order/BasketMgr");
    var currentBasket = BasketMgr.getCurrentBasket();
    var bopisFlag = invHelper.getBopisFlags(currentBasket);
    var collections = require("*/cartridge/scripts/util/collections");
    var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');

    var shippingForm = server.forms.getForm("shipping");
    var formType = AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING;
    var saveAddressType = AddressValidatorConfig.ADDRESS_FORM_TYPE.SHIPPING;
    var addressFields = shippingForm.shippingAddress.addressFields;

    // validating whether the Bluefin Library URL has loaded
    if (req.form && req.form.bluefinLibraryURL === "false") {
        var isExternal = session.customer.externalProfiles && !session.customer.externalProfiles.empty;
        var custId = isExternal ? session.customer.externalProfiles[0].externalID : session.customer.ID;
        var custIdText = isExternal ? "external custId-" : "guest user custId-";
        Logger.error("The URL for Bluefin Library is not loaded for this customer: " + custIdText + custId);
        res.json({
            error: true,
            invalidAddressMessage: Resource.msg("bluefin.technical.error", "checkout", null),
            cartError: false,
            fieldErrors: [],
            serverErrors: []
        });
        return next(); 
    }
    if (!bopisFlag.purePickup) {
        if (empty(addressFields.states) || empty(addressFields.states.stateCode) || empty(addressFields.states.stateCode.htmlValue)) {
            res.json({
                error: true,
                invalidAddressMessage: Resource.msg("address.service.invalid.address.error", "address", null),
                cartError: false,
                fieldErrors: [],
                serverErrors: []
            });
            return next();
        }

        if (req.currentCustomer.raw.authenticated && shippingForm.shippingAddress.saveAddress.selected) {
            var addressVerifiedStatus = addressFields.verified
                && addressFields.verified.checked ? Enums.AVS_STATUS.Verified : Enums.AVS_STATUS.NotVerified;

            // Save the address by calling GAP service API if the customer is not a guest and if the save address checkbox is selected
            var addressResponse = profileAddressHelper.saveAddress(formType, saveAddressType, req.currentCustomer, addressVerifiedStatus);

            if (!addressResponse.valid) {
                res.json(addressResponse);

                return next();
            }
        }
    }

    var viewData = res.getViewData();
    if (bopisFlag.purePickup) {
        if (viewData.address) {
            viewData.address.firstName = addressFields.pickupflName.value || "";
            viewData.address.lastName = addressFields.pickuplName.value || "";
        } else {
            viewData.address = {};
            viewData.address.pickupfName = addressFields.pickupflName.value || "";
            viewData.address.pickuplName = addressFields.pickuplName.value || "";
        }
        var pickupInfo = invHelper.getPickupStoreInfo(currentBasket);
        viewData.address.address1 = pickupInfo.store.address1 || '';
        viewData.address.address2 = pickupInfo.store.address2 || '';
        viewData.address.city = pickupInfo.store.city || '';
        viewData.address.stateCode = pickupInfo.store.stateCode || '';
        viewData.address.postalCode = pickupInfo.store.postalCode || '';
        viewData.address.countryCode = pickupInfo.store.countryCode || '';
        viewData.address.phone = pickupInfo.store.phone || '';
        COHelpers.copyShippingAddressToShipment(viewData, currentBasket.defaultShipment);
        cartHelpers.syncShipmentsForBopis(currentBasket);
    } else if (bopisFlag.mixed) {
        currentBasket.getShipments().toArray().forEach(function (shipment) {
            if (shipment.shippingMethodID == "express") {
                require('dw/system/Transaction').wrap(function () {
                    var shippingAddress = shipment.getShippingAddress();
                    shippingAddress.setFirstName(addressFields.pickupflName.htmlValue || "");
                    shippingAddress.setLastName(addressFields.pickuplName.htmlValue || "");
                });
            }
        });
        cartHelpers.syncShipmentsForBopis(currentBasket);  
    }
   
    var address = viewData.address;

    viewData.bopisFlag = bopisFlag;
    viewData.resources = {
        headingOrderSummaryDelivery: Resource.msg("heading.order.summary.delivery", "checkout", null),
        headingOrderSummaryPickup: Resource.msg("heading.order.summary.pickup", "checkout", null)
    };

    // set address verification status
    if (address) {
        address.verified = addressFields.verified && addressFields.verified.checked;
        viewData.address = address;
        filterAddressFields.sanitizeAddressFields(address);
    }

    res.setViewData(viewData);

    this.on("route:BeforeComplete", function (_req, _res) { // eslint-disable-line no-shadow
        var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
        var OrderModel = require("*/cartridge/models/order");
        var Locale = require("dw/util/Locale");

        var currentBasket = BasketMgr.getCurrentBasket();
        if (currentBasket) {
            if (!empty(currentBasket.paymentInstrument)) {
                Transaction.wrap(function () {
                    var paymentInstruments = currentBasket.getPaymentInstruments();
                    collections.forEach(paymentInstruments, function (item) {
                        if (item.getPaymentMethod() != "GIFT_CARD") {
                            currentBasket.removePaymentInstrument(item);
                        }
                    });
                });
            }        
        }
        var usingMultiShipping = req.session.privacyCache.get("usingMultiShipping");
        if (usingMultiShipping === true && currentBasket.shipments.length < 2) {
            req.session.privacyCache.set("usingMultiShipping", false);
            usingMultiShipping = false;
        }

        var currentLocale = Locale.getLocale(req.locale.id);
        var basketModel = new OrderModel(
            currentBasket,
            {
                usingMultiShipping: usingMultiShipping,
                shippable: true,
                countryCode: currentLocale.country,
                containerView: "basket"
            }
        );
        
        var _viewData = _res.getViewData();
        var accountModel = _viewData.customer;

        var renderedStoredPaymentInstrument = COHelpers.getRenderedPaymentInstruments(
            req,
            accountModel
        );

        _viewData.renderedPaymentInstruments = renderedStoredPaymentInstrument;
        _viewData.customer = accountModel;
        _viewData.order = basketModel;

        _res.setViewData(_viewData);
    });

    return next();
});


module.exports = server.exports();
