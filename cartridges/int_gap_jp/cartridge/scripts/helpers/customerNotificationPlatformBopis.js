"use strict";

// API includes
var StringUtils = require("dw/util/StringUtils");
var Calendar = require("dw/util/Calendar");
var URLUtils = require("dw/web/URLUtils");
var PaymentMgr = require("dw/order/PaymentMgr");
var Transaction = require("dw/system/Transaction");
var Site = require("dw/system/Site").getCurrent();
var Logger = require("dw/system/Logger").getLogger("GapTech", "Order");
var Resource = require("dw/web/Resource");
var StoreMgr = require('dw/catalog/StoreMgr');

// script modules
var customerNotificationsService = require("*/cartridge/scripts/services/CustomerNotificationsService");
var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
var preferences = require("*/cartridge/scripts/helpers/preference");
var JSONHelper = require("*/cartridge/scripts/helpers/json");
var Enums = require("*/cartridge/scripts/helpers/enum");
var formatUtil = require("*/cartridge/scripts/util/formatting");
var productHelper = require("*/cartridge/scripts/helpers/productHelpers");

// settings
var countryCode = preferences.getValue("countryCode");
var brandCodeMap = preferences.getValue("brandCodeMap");
var shipmentPreferences = preferences.getValue("shipmentPreferences");
var apiPreference = preferences.getValue("customerNotificationsServiceAttributes");
var countryCodeValue = countryCode ? countryCode.value : Enums.Brand.MARKET_CODE_DEFAULT;
var brandCodes = JSONHelper.parse(brandCodeMap);
var apiSettings = JSONHelper.parse(apiPreference);

function getPickupPerson(order) {
    var collections = require('*/cartridge/scripts/util/collections');
    var customer = order.customer;
    var profile = customer ? customer.getProfile() : {};
    var profileFirstName = "";
    var profileLastName = "";
    if(!empty(profile)) {
        profileFirstName = profile.firstName;
        profileLastName = profile.lastName;
    }
    var pickupShipment;
    collections.forEach(order.shipments, function (shipment) {
        if (shipment.shippingMethodID == "express") {
            pickupShipment = shipment;
        }
    });

    var pickup = pickupShipment ? pickupShipment.shippingAddress : order.getDefaultShipment().shippingAddress; 
    var customerFirstName = "firstName" in pickup ? pickup.firstName : profileFirstName;
    var customerLastName = "lastName" in pickup ? pickup.lastName : profileLastName;

    return { 
        firstName: customerFirstName, 
        lastName: customerLastName
    };
}

//Creates the payload which will be send to Customer Notification Platform API
function createOrderConfirmationMessage(order) {
    try {
        var brandCode = order.custom.brandCode;
        var brandID = Object.keys(brandCodes).find(function (key) {
            return brandCodes[key] === brandCode;
        });
        var config = apiSettings[brandID];
        var customer = order.getCustomer();
        var customerID = paymentRequestDataHelper.getExternalCustomerID(customer, order);

        return {
            messageType: config.messageType,
            brandCode: brandCode,
            marketCode: countryCodeValue,
            locale: order.customerLocaleID,
            customerId: customerID,
            orderNumber: order.getOrderNo(),
            channelAddresses: [{
                channelType: config.channelType,
                address: order.getCustomerEmail()
            }],
            messageData: getMessageData(order)
        };
    } catch (error) {
        Logger.error(error.stack + " : " + error.message);

        return {};
    }
}

//Get the order information which will be shared with customer in the email
function getMessageData(order) {
    try {
        var customerEmail = order.getCustomerEmail();

        return {
            EMAIL: {
                SubscriberKey: customerEmail,
                EmailAddress: customerEmail,
                EMAIL_ADDRESS: customerEmail,
                JSON_PAYLOAD: {
                    OrderConfirmation: {
                        OrderHeader: getOrderHeader(order),
                        OrderSummary: getChargesAndPayment(order),
                        OrderDetails: {
                            LineItem: getProductLines(order)
                        }
                    }
                }
            }
        };
    } catch (error) {
        Logger.error(error.stack + " : " + error.message);

        return {};
    }
}

// Gets the top level order information with standard fields
function getOrderHeader(order) {
    try {
        var customer = order.customer;
        var profile = customer ? customer.getProfile() : {};
        var shipments = order.getShipments().toArray();
        var hasBOPIS = false;
        var hasShipToHome = false;
        var isBopis = false;
        var firstBopisPli = null;
        var store = null;
        shipments.forEach(function (eachShipment) {
            var plis = eachShipment.getProductLineItems().toArray();
            plis.forEach(function (pli) {
                isBopis = pli.custom && pli.custom.fulfillmentType === "pickup" ? true : false;
                if (isBopis) {
                    hasBOPIS = true;
                    var storeId = pli.custom.storeId;
                    if (!empty(storeId)) {
                        store = StoreMgr.getStore(storeId);
                    }

                    if (!firstBopisPli) {
                        firstBopisPli = pli;
                    }
                } else {
                    hasShipToHome = true;
                }
            });
        });

        var isMixed = hasBOPIS && hasShipToHome;
        var shipment = order.getDefaultShipment();
        var shippingMethod = shipment.getShippingMethod();
        var shippingMethodID = shippingMethod && "shippingID" in shippingMethod.custom
            && !empty(shippingMethod.custom.shippingID) ? shippingMethod.custom.shippingID : Enums.Order.SHIPPING_METHOD_ID_STANDARD;
        var shippingAddress = shipment ? shipment.shippingAddress : {};
        var customerFirstName = !empty(profile) ? profile.firstName : shippingAddress.firstName;
        var customerLastName = !empty(profile) ? profile.lastName : shippingAddress.lastName;

        var pickupLocation = "";
        var pickupLocationType = "";
        if (hasBOPIS && firstBopisPli) {
            pickupLocation = firstBopisPli.custom && firstBopisPli.custom.storeId ? firstBopisPli.custom.storeId : "";
            pickupLocationType = isMixed ? "OMNI" : "BOPISOnly";
        }
        var shipmentObj = JSONHelper.parse(shipmentPreferences);
        var shipmentSettings = shipmentObj[shipment.shippingMethodID];
        var maxDaysToDeliver = shipmentSettings ? shipmentSettings.maxDaysToDeliver : "";
        var MinDaysToDeliver = shipmentSettings ? shipmentSettings.minDaysToDeliver : "";

        var orderDateCal = new Calendar(order.getCreationDate());
        orderDateCal.setTimeZone(Site.timezone);

        return {
            OrderDate: StringUtils.formatCalendar(orderDateCal, "yyyy-MM-dd'T'HH:mm:ssZ"),
            OrderNumber: order.getOrderNo(),
            OrderDetailsLink: URLUtils.url("Order-Details", "orderID", order.getOrderNo()).abs().toString(),
            ShipMethod: shippingMethodID,
            Currency: order.getCurrencyCode(),
            ExpectedDeliveryDays: maxDaysToDeliver,
            MinDaysToDeliver: MinDaysToDeliver,
            BusinessUnit: {
                Brand: order.custom.brandCode || Enums.Brand.BRAND_CODE_DEFAULT,
                MarketCode: countryCodeValue,
                CountryCode: countryCodeValue,
                LocaleCode: order.customerLocaleID
            },
            CustomerDetails: {
                CustomerEmail: order.getCustomerEmail(),
                CustomerName: {
                    FirstName: customerFirstName,
                    LastName: customerLastName
                },
                ShipToAddress: {
                    FirstName: customerFirstName,
                    LastName: customerLastName,
                    AddressLine1: shippingAddress.address1 ? shippingAddress.address1 : store.address1,
                    AddressLine2: shippingAddress.address2 ? shippingAddress.address2 : store.address2,
                    City : shippingAddress.city ? shippingAddress.city : store.city,
                    PostalCode: shippingAddress.postalCode ? shippingAddress.postalCode : store.postalCode,
                    StateProvinceName: shippingAddress.stateCode ? shippingAddress.stateCode : store.stateCode
                }
            },
            ThirdPartyOrderIndicator: false,
            PickupLocation: isBopis ? pickupLocation : null,
            PickupLocationType: isBopis ? pickupLocationType : null
        };
    } catch (error) {
        Logger.error(error.stack + " : " + error.message);

        return {};
    }
}

// Gets the payment and charges details
function getChargesAndPayment(order) {
    try {
        var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
        var amounts = COHelpers.getOrderSummary(order);
        var merchandizeTotalPrice = amounts.merchGross + amounts.shippingNet + amounts.shippingTax;
        return {
            SummaryOfCharges: {
                SubTotal: formatUtil.formatMoneyValue(merchandizeTotalPrice),
                TaxTotal: formatUtil.formatMoneyValue(amounts.totalTax),
                Total: formatUtil.formatMoneyValue(amounts.totalGross),
                ShippingHandling: formatUtil.formatMoneyValue(order.getAdjustedShippingTotalGrossPrice()),
                RetailDeliveryFee: 0.0,
                rewardCertificates: 0.0,
                RewardsTotal: 0.0,
                PromoTotal: getPromoTotal(order),
                Donations: 0.0
            },
            PaymentDetails: {
                Payments: getPayments(order)
            }
        };
    } catch (error) {
        Logger.error(error.stack + " : " + error.message);

        return {};
    }
}

// Gets the total amount of applied promotion
function getPromoTotal(lineItemCtnr) {
    var allLineItems = lineItemCtnr.getAllProductLineItems().toArray();

    var promoTotal = 0;
    try {

        for (var lineItem of allLineItems) {
            var proratedPriceAdjustmentPrices = lineItem.getProratedPriceAdjustmentPrices();

            if (proratedPriceAdjustmentPrices != null && proratedPriceAdjustmentPrices.length > 0) {
                var proratedPriceAdjustments = proratedPriceAdjustmentPrices.keySet().toArray();

                for (var pa of proratedPriceAdjustments) {
                    var adjustedDiscountAmount = proratedPriceAdjustmentPrices.get(pa);
                    promoTotal += Math.abs(adjustedDiscountAmount.value);
                }
            }
        }
    } catch (error) {
        Logger.error(error.stack + " : " + error.message);
    }

    return promoTotal;
}

// Payment card information
function getPayments(order) {
    var payments = [];
    var lastFour = "", paymentMode = "";
    var authResponseString; 
    var paymentData;

    try {
        var paymentInstruments = order.getPaymentInstruments().iterator();
        while (paymentInstruments.hasNext()) {
            var paymentInstrument = paymentInstruments.next();
            var paymentTransaction = paymentInstrument.getPaymentTransaction();
            if (paymentInstrument.paymentMethod === "PAYPAY") {
                authResponseString = paymentTransaction.custom.ccAuthResponse;
                paymentData = JSON.parse(authResponseString).auth_response.authorizations.wallet;
                paymentMode = paymentData.payment_mode;
                payments.push({
                    Method: paymentMode,
                    PaymentAmount: formatUtil.formatMoneyValue(paymentTransaction.getAmount())
                });
            } else {
                if (order.custom.applePayOrder == "yes") {
                    authResponseString = paymentTransaction.custom.ccAuthResponse;
                    authResponseString = JSON.parse(authResponseString);
                    if (!empty(authResponseString) && "auth_response" in authResponseString) {
                        var paymentData = authResponseString.auth_response.authorizations.apple_pay;
                        lastFour = paymentData.last_four;
                        paymentMode = paymentData.payment_mode;
                    } else {
                        paymentMode = Enums.PaymentMethod.mode;
                        lastFour = paymentInstrument.creditCardNumberLastDigits;
                    }
                }
                var paymentCard = PaymentMgr.getPaymentCard(paymentInstrument.creditCardType);
                var cardType = "gapTechID" in paymentCard.custom && paymentCard.custom.gapTechID ? paymentCard.custom.gapTechID : "";
                payments.push({
                    Method: cardType,
                    DisplayCardNumber: paymentMode == "APPLE_PAY" ? Resource.msg("masked.value.card", "cart", null) + lastFour : paymentInstrument.maskedCreditCardNumber,
                    PaymentAmount: formatUtil.formatMoneyValue(paymentTransaction.getAmount())
                });
            }
        }
    } catch (error) {
        Logger.error(error.stack + " : " + error.message);
    }

    return payments;
}

// Gets the products information in the order
function getProductLines(order) {
    var productLines = [];
    try {
        var priceBookUtil = require("*/cartridge/scripts/util/priceBookUtil");
        var allShipments = order.getShipments().toArray();
        allShipments.forEach(function (shipment) {
            var shipmentProductLines = shipment.getProductLineItems().toArray();
            var shipmentObj = JSONHelper.parse(shipmentPreferences);
            var shipmentSettings = shipmentObj[shipment.shippingMethodID];
            var maxDaysToDeliver = shipmentSettings ? shipmentSettings.maxDaysToDeliver : "";
            var MinDaysToDeliver = shipmentSettings ? shipmentSettings.minDaysToDeliver : "";
            var gapBrandName = Resource.msg("global.brand.gap", "common", null);
            shipmentProductLines.forEach(function (pli) {
                var lineProduct = pli.product;
                var brandCode = lineProduct.brand !== "" ? (lineProduct.brand === gapBrandName ? "GOL_JP" : "BROL_JP") : Enums.Brand.BRAND_CODE_DEFAULT;
                var productDescription = lineProduct.shortDescription || lineProduct.longDescription || lineProduct.name;
                var lineDesc = productDescription ? productDescription.toString().substr(0, 100) : "";

                // Get color, size and size2 attribute values from variation attribute if available or fall backs to custom attribute value
                var colorValue = productHelper.getProductVariationValue(lineProduct, "color");
                var sizeValue = productHelper.getProductVariationValue(lineProduct, "size");
                var size2Value = productHelper.getProductVariationValue(lineProduct, "size2");

                var itemSize = sizeValue + " " + size2Value;

                var priceModel = pli.product.priceModel;

                var applicablePriceBooks = priceBookUtil.getApplicablePriceBooks(lineProduct.brand);
                var salePricebook = applicablePriceBooks.salePricebook || {};
                var listPricebook = applicablePriceBooks.listPricebook || {};

                // Unit price of the product for the sale pricebook
                var unitSalePrice = priceModel.getPriceBookPrice(salePricebook.ID);

                // Unit price of the product for the list pricebook
                var unitStandardPrice = priceModel.getPriceBookPrice(listPricebook.ID);
                var isLineBopis = pli.custom && pli.custom.fulfillmentType === "pickup" ? true : false;

                var productLine = {
                    ItemBrand: brandCode,
                    Quantity: pli.quantityValue,
                    UnitPrice: formatUtil.formatMoneyValue(pli.basePrice),
                    LineTotal: formatUtil.formatMoneyValue(pli.price),
                    ItemSize: itemSize.substring(0, 100),
                    ItemDescription: lineDesc,
                    ItemColor: colorValue.substring(0, 100),
                    ItemSkuNumber: pli.getProductID(),
                    ListedPrice: formatUtil.formatMoneyValue(unitStandardPrice),
                    ActualPrice: formatUtil.formatMoneyValue(unitSalePrice),
                    ShipMethod: shipment.shippingMethod.displayName,
                    ThirdPartySellerName: "",
                    IntentionalBackorder: false,
                    ExpectedDeliveryDays: maxDaysToDeliver,
                    MinDaysToDeliver: MinDaysToDeliver,
                    ProductUrl: URLUtils.url("Product-Show", "pid", pli.getProductID()).abs().toString(),
                    MainImageUrl: encodeURI(lineProduct.getImage("hi-res").getAbsURL()),
                    SummaryImageUrl: encodeURI(lineProduct.getImage("swatch").getAbsURL())
                };

                if (isLineBopis) {
                    var storeId = pli.custom.storeId || "";
                    if (!empty(storeId)) {
                        var store = StoreMgr.getStore(storeId);
                        if (!empty(store)) {
                            productLine.PickupStoreInfo = {
                                StoreAddress: {
                                    addressLine1: store.address1 ? store.address1 : "",
                                    addressLine2: store.address2 ? store.address2 : "",
                                    city: store.city ? store.city : "",
                                    state: store.stateCode ? store.stateCode : "",
                                    country: store.countryCode ? store.countryCode.value : "",
                                    postalCode: store.postalCode ? store.postalCode : "",
                                    phone: store.phone ? store.phone : ""
                                },
                                StoreName: store.name ? store.name : ""
                            };
                            productLine.PickupPerson = getPickupPerson(order);
                        }
                    }
                }

                productLines.push(productLine);
            });
        });
    } catch (error) {
        Logger.error(error.stack + " : " + error.message);
    }

    return productLines;
}

// exports
module.exports = {
    /**
     * Sends an order confirmation email to the customer
     * @param {dw.order.Order} order - The order to send the email for
     * @returns {Object} - The result of the email sending
     */
    sendBopisOrderConfirmationEmail: function (order) {
        var error = false, errorMessage = null, response = {}, note = "";

        var payload = createOrderConfirmationMessage(order);
        var emailResult = customerNotificationsService.sendEmail(payload);

        Transaction.wrap(function () {
            if (emailResult.error) {
                Logger.error("Error sending order confirmation email: {0}", emailResult.error.message);

                // Marks the order to sending the email again
                // This is done to avoid sending the email multiple times, in case of a failure
                order.custom.retryGapTechCustomerNotification = true;

                error = true;
                note = emailResult.error.message;
                errorMessage = note;
            } else {
                response = emailResult.parseJSON();

                // Stores the message ID in the order
                // This value used to identify the email in (tracking) and troubleshooting
                if (!empty(response) && !empty(response.messageId)) {
                    order.custom.cnpId = response.messageId;
                }

                // check if response has failedList
                // if yes, then it means that the email was not sent to all the recipients and mark the order to resend the email
                if (!empty(response) && !empty(response.failedList)) {
                    order.custom.retryGapTechCustomerNotification = true;

                    error = true;
                    errorMessage = (response.failedList || []).map(function (err) {return err.details;}).join(",");
                }

                note = emailResult.response;
            }
            var notes = order.getNotes().toArray().reverse();
            // Get the last note, if available
            var lastNote = notes.length > 0 ? notes[notes.length - 1] : null;
            var lastNoteKey = lastNote ? lastNote.text : null;
            // Only add the note if it's different from the last one
            if (!lastNoteKey || lastNoteKey.toString() !== note.toString()) {
                order.addNote("CNP Confirmation Mail", note.substring(0, 4000));
            }

        });

        return {
            error: error,
            errorMessage: errorMessage,
            response: response
        };
    }
};
