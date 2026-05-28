"use strict";

// API Includes
var OrderMgr = require("dw/order/OrderMgr");
var Order = require("dw/order/Order");
var BasketMgr = require("dw/order/BasketMgr");
var Transaction = require("dw/system/Transaction");
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("Checkout", "Order");
var ThreeDSLogger = require("dw/system/Logger").getLogger("3DSLogger", "3DSLogger");
var PaymentMgr = require("dw/order/PaymentMgr");
var HookMgr = require("dw/system/HookMgr");
var ProductMgr = require("dw/catalog/ProductMgr");

// script modules
var ShippingHelper = require("*/cartridge/scripts/checkout/shippingHelpers");
var renderTemplateHelper = require("*/cartridge/scripts/renderTemplateHelper");
var Enums = require("*/cartridge/scripts/helpers/enum");
var JSONHelper = require("*/cartridge/scripts/helpers/json");
var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
var Collection = require("app_storefront_base/cartridge/scripts/util/collections");
var PaymentInstrument = require("dw/order/PaymentInstrument");

/**
 * handles the payment authorization for each payment instrument
 * @param {dw.order.Order} order - the order object
 * @param {string} orderNumber - The order number for the order
 * @returns {Object} an error object
 */
function handlePayments(req, order, orderNumber, authApplePayInfo, basket, browserInfoObj) {
    var result = {};
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var addSyntheticHeader = preferences.getValue("addSyntheticheader");
    if (addSyntheticHeader) {
        var user_agent = req.httpHeaders ? req.httpHeaders["user-agent"] : "";
        var user_agent_name = preferences.getValue("user_agent_name");
        Transaction.wrap(function () {
            if (user_agent === user_agent_name) { 
                order.custom.isSyntheticOrder = true;
            } else {
                order.custom.isSyntheticOrder = false;
            }
        });
    } else {
        Transaction.wrap(function () {
            order.custom.isSyntheticOrder = false;
        });
    }

    if (order.totalNetPrice !== 0.00) {
        var paymentInstruments = order.paymentInstruments;

        if (paymentInstruments.length === 0) {
            Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
            result.error = true;
        }
        var isReserved = order.custom.icmReserved;
        var hasNonGiftCard = false;
        var giftCardProcessed = false;
        if (paymentInstruments.length > 1) {
            for (var j = 0; j < paymentInstruments.length; j++) {
                if (paymentInstruments[j].paymentMethod !== 'GIFT_CARD') {
                    hasNonGiftCard = true;
                    break;
                }
            }
        }

        var authorizationResult;
        if (!result.error) {
            for (var i = 0; i < paymentInstruments.length; i++) {
                var paymentInstrument = paymentInstruments[i];
                var paymentProcessor = PaymentMgr
                    .getPaymentMethod(paymentInstrument.paymentMethod)
                    .paymentProcessor;

                if (paymentInstrument.paymentMethod === 'GIFT_CARD') {
                    if (hasNonGiftCard || giftCardProcessed) {
                        continue;
                    }
                    giftCardProcessed = true;
                }
                
                if (paymentProcessor === null) {
                    Transaction.begin();
                    paymentInstrument.paymentTransaction.setTransactionID(orderNumber);
                    Transaction.commit();
                } else {
                    if (HookMgr.hasHook("app.payment.processor." +
                            paymentProcessor.ID.toLowerCase())) {
                        authorizationResult = HookMgr.callHook(
                            "app.payment.processor." + paymentProcessor.ID.toLowerCase(),
                            "Authorize",
                            orderNumber,
                            paymentInstrument,
                            paymentProcessor,
                            authApplePayInfo,
                            basket,
                            browserInfoObj
                        );
                    } else {
                        authorizationResult = HookMgr.callHook(
                            "app.payment.processor.default",
                            "Authorize"
                        );
                    }
                    if (authorizationResult.error) {
                        Transaction.wrap(function () { OrderMgr.failOrder(order, true); });
                        authorizationResult.error = true;
                        authorizationResult.rescode = result.rescode;
                        authorizationResult.errorCode = result.errorCode;
                        break;
                    }
                }
            }
        }
    }

    return authorizationResult;
}

/**
calculateGiftCardAmount : Calculates the total amount applied by gift card payment instruments on the given container
* @param {dw.order.LineItemCtnr} lineItemCtnr - The order or basket container to evaluate
* @returns {dw.value.Money} - The total Money amount applied from gift card payment instruments
*/
function calculateGiftCardAmount(lineItemCtnr) {
    var total = new dw.value.Money(0, lineItemCtnr.currencyCode);
    var instruments = lineItemCtnr.getPaymentInstruments('GIFT_CARD');

    var iterator = instruments.iterator();
    while (iterator.hasNext()) {
        var pi = iterator.next();
        total = total.add(pi.paymentTransaction.amount);
    }
    return total;
}

/**
calculateNonGiftCardAmount : Calculates the non-gift-card portion of the order total
* @param {dw.order.LineItemCtnr} lineItemCtnr - The order or basket container to evaluate
* @returns {dw.value.Money} - The remaining Money amount not covered by gift cards
*/
function calculateNonGiftCardAmount(lineItemCtnr) {
    var orderTotal = lineItemCtnr.totalGrossPrice;
    var giftCardTotal = calculateGiftCardAmount(lineItemCtnr);
    var nonGiftCardAmount = orderTotal.subtract(giftCardTotal);
    return nonGiftCardAmount;
}

function calculatePaymentTransaction(currentBasket) {
    var result = { error: false };

    try {
        // TODO: This function will need to account for gift certificates at a later date
        Transaction.wrap(function () {
            var paymentInstruments = currentBasket.paymentInstruments;

            if (!paymentInstruments.length) {
                return;
            }

            // Assuming that there is only one payment instrument used for the total order amount.
            // TODO: Will have to rewrite this logic once we start supporting multiple payment instruments for same order
            var orderTotal = currentBasket.totalGrossPrice;
            var remainingAmount = orderTotal;

            for (var i = 0; i < paymentInstruments.length; i++) {
                var pi = paymentInstruments[i];

                if (pi.paymentMethod === 'GIFT_CARD') {
                    var gcAmount = pi.paymentTransaction.amount;

                    if (gcAmount && gcAmount.value > 0) {
                        remainingAmount = remainingAmount.subtract(gcAmount);
                    }
                }
            }

            for (var j = 0; j < paymentInstruments.length; j++) {
                var calculateNongc = paymentInstruments[j];

                if (calculateNongc.paymentMethod !== 'GIFT_CARD') {
                    calculateNongc.paymentTransaction.setAmount(remainingAmount);
                }
            }
        });
    } catch (e) {
        result.error = true;
    }

    return result;
}

/**
@name prepareGiftCardList- Prepares a list of applied gift cards for display (last 4 digits, amount, uuid, remaining)
* @param {dw.order.Basket} currentBasket - The current shopping basket
* @returns {Array<Object>} - Array of gift card detail objects (giftNumber, amount, uuid, remainingAmountInGC)
*/
function prepareGiftCardList(currentBasket) {
    var formatMoney = require('dw/util/StringUtils').formatMoney;
    var giftDetails = [];
    // getting the all gift card payment instruments
    var paymentInstruments = currentBasket.getPaymentInstruments('GIFT_CARD').toArray();
    for (var i = 0; i < paymentInstruments.length; i++) {
        var pi = paymentInstruments[i];
        var gcNumber = pi.paymentTransaction.custom.giftcardNumber;
        var gcLastFour = pi.paymentTransaction.custom.giftcardLastFour;
        var gcRemainingAmount = 0;
        if (pi.paymentTransaction.custom.gcData) {
            var parsedGCData = JSON.parse(pi.paymentTransaction.custom.gcData);
            gcRemainingAmount = parsedGCData.remainingAmount || 0;
        }
        giftDetails.push({
            giftNumber: gcNumber || '',
            lastFour: gcLastFour || (gcNumber ? gcNumber.slice(-4) : ''),
            amount: formatMoney(pi.paymentTransaction.amount),
            uuid: pi.UUID,
            remainingAmountInGC: formatMoney(new dw.value.Money(gcRemainingAmount, currentBasket.getCurrencyCode()))
        });
    }

    return giftDetails;
};

/**
 * Updates the email address of the customer associated with the given container
 * @param {dw.order.LineItemCtnr} lineItemCtnr
 */
function updateCustomerEmail(lineItemCtnr) {
    var emailHelpers = require("*/cartridge/scripts/helpers/emailHelpers.js");
    try {
        var email = lineItemCtnr.getCustomerEmail();

        // If the customer email address has not set in the previous stage,
        // try to get it from the customer profile.
        if (empty(email) || !emailHelpers.validateEmail(email)) {
            var currentCustomer = session.getCustomer();
            var customerProfile = currentCustomer && currentCustomer.externallyAuthenticated ? currentCustomer.profile : null;
            email = customerProfile ? customerProfile.email : "";

            Transaction.wrap(function () {
                lineItemCtnr.setCustomerEmail(email);
            });
        }
    } catch (error) {
        Logger.error(Resource.msgf("error.technical.email.update", "checkout", null, error.message));
    }
}

/**
 * Updates the brand code of the order
 * @param {dw.order.Order} order
 */
function setBrandCode(order) {
    try {
        if (order) {
            var brandHelper = require("*/cartridge/scripts/helpers/brand");
            var preferences = require("*/cartridge/scripts/helpers/preference");

            var activeBrandID = brandHelper.getActiveBrandId(); // shopping brand id
            var brandCodeMap = JSONHelper.parse(preferences.getValue("brandCodeMap"));

            // try to get the Brand code from site preference, if not found then fallback to default brand code
            var brandCode = brandCodeMap && brandCodeMap[activeBrandID] ? brandCodeMap[activeBrandID] : Enums.Brand.BRAND_CODE_DEFAULT;

            Transaction.wrap(function () {
                order.custom.brandCode = brandCode;
            });
        }
    } catch (error) {
        Logger.error(Resource.msgf("error.technical.brandcode.update", "checkout", null, error.message));
    }
}

/**
 * Copies information from the shipping form to the associated shipping address
 * @param {Object} shippingData - the shipping data
 * @param {dw.order.Shipment} [shipmentOrNull] - the target Shipment
 */
function copyShippingAddressToShipment(shippingData, shipmentOrNull) {
    var currentBasket = BasketMgr.getCurrentBasket();
    var shipment = shipmentOrNull || currentBasket.defaultShipment;

    var shippingAddress = shipment.shippingAddress;

    Transaction.wrap(function () {
        if (shippingAddress === null) {
            shippingAddress = shipment.createShippingAddress();
        }

        var countryCode = shippingData.address.countryCode.value ?
            shippingData.address.countryCode.value : shippingData.address.countryCode;

        shippingAddress.setFirstName(shippingData.address.firstName);
        shippingAddress.setLastName(shippingData.address.lastName);
        shippingAddress.setAddress1(shippingData.address.address1);
        shippingAddress.setAddress2(shippingData.address.address2);
        shippingAddress.setCity(shippingData.address.city);
        shippingAddress.setPostalCode(shippingData.address.postalCode);
        shippingAddress.setStateCode(shippingData.address.stateCode);
        shippingAddress.setCountryCode(countryCode);
        shippingAddress.setPhone(shippingData.address.phone);

        shippingAddress.custom.verificationStatus = shippingData.address.verified || false;

        ShippingHelper.selectShippingMethod(shipment, shippingData.shippingMethod);
    });

    // update the customer email
    updateCustomerEmail(currentBasket);
}

/**
 * Copies a raw address object to the basket billing address
 * @param {Object} address - an address-similar Object (firstName, ...)
 * @param {Object} currentBasket - the current shopping basket
 */
function copyBillingAddressToBasket(address, currentBasket) {
    var billingAddress = currentBasket.billingAddress;

    Transaction.wrap(function () {
        if (!billingAddress) {
            billingAddress = currentBasket.createBillingAddress();
        }

        billingAddress.setFirstName(address.firstName);
        billingAddress.setLastName(address.lastName);
        billingAddress.setAddress1(address.address1);
        billingAddress.setAddress2(address.address2);
        billingAddress.setCity(address.city);
        billingAddress.setPostalCode(address.postalCode);
        billingAddress.setStateCode(address.stateCode);
        billingAddress.setCountryCode(address.countryCode.value);
        if (!billingAddress.phone) {
            billingAddress.setPhone(address.phone);
        }

        billingAddress.custom.verificationStatus = "verificationStatus" in address.custom && address.custom.verificationStatus;
    });
}

/**
 * Attempts to create an order from the current basket
 * @param {dw.order.Basket} currentBasket - The current basket
 * @returns {dw.order.Order} The order object created from the current basket
 */
function createOrder(currentBasket) {
    var order;

    try {
        // creates order number
        var orderNo = OrderMgr.createOrderNo();

        // if no order number is returned, the order cannot be created
        if (orderNo == Enums.Order.INVALID_ORDER_NUMBER) {
            return null;
        }

        // creates order with the order number created in the above step
        order = Transaction.wrap(function () {
            return OrderMgr.createOrder(currentBasket, orderNo);
        });
    } catch (error) {
        Logger.error(error);

        return null;
    }

    // sets the current shopping brand code
    setBrandCode(order);

    return order;
}

/**
 * @function submitOrder
 *
 * @description
 * Attempts to submit the order to OMS
 * @param {dw.order.Order} order
 */
function submitOrder(order, isOrderPlaceRetry) {
    var OMSPlaceOrderResult = {};

    // OMS API Call begins
    try {
        var OrderManager = require("*/cartridge/scripts/helpers/OrderManager");
        var preferences = require("*/cartridge/scripts/helpers/preference");
        var isExportSyntheticOrder = preferences.getValue("isExportSyntheticOrder");
        if ((isExportSyntheticOrder && order.custom.isSyntheticOrder) || !order.custom.isSyntheticOrder) {
            var OMSOrder = new OrderManager(order);
            // creates new order in OMS
            OMSPlaceOrderResult = OMSOrder.placeOrder(isOrderPlaceRetry);
        }

    } catch (error) {
        Logger.error(error.message + ": " + error.stack);

        OMSPlaceOrderResult = { error: error };
    }
    // OMS API call ends

    // If the OMS API failed to respond within storefront timeout, the below code block will be unreached
    // the order export status remains EXPORT_STATUS_READY and the order will be placed in the OMS fallback queue
    // The OMS fallback job will query orders with the status
    // 1. EXPORT_STATUS_FAILED or
    // 2. EXPORT_STATUS_READY
    // and will attempt to place them again
    try {
        Transaction.wrap(function () {
            var note = "";

            // set export status as exported if order was created successfully in OMS,
            // set export failed if OMS API call failed.
            if (OMSPlaceOrderResult.error) {
                order.setExportStatus(Order.EXPORT_STATUS_FAILED);
                note = OMSPlaceOrderResult.error.toString() || "";
                order.custom.retryGapTechCustomerNotification = true;
                OMSPlaceOrderResult = {};
            } else {
                order.setExportStatus(Order.EXPORT_STATUS_EXPORTED);
                note = OMSPlaceOrderResult.response.toString() || "";
            }
            
            var notes = order.getNotes().toArray().reverse();
            // Get the last note, if available
            var lastNote = notes.length > 0 ? notes[notes.length - 1] : null;
            var lastNoteKey = lastNote ? lastNote.text : null;
            // Only add the note if it's different from the last one
            if (!lastNoteKey || lastNoteKey.toString() !== note.toString()) {
                // adds note to the Order
                order.addNote("OMS Order Placement", note.substring(0, 4000));
            }
        });
    } catch (error) {
        Logger.error(error.message + " : " + error.stack);
    }
    return OMSPlaceOrderResult;
}

/**
 * Attempts to place the order
 * @param {dw.order.Order} order - The order object to be placed
 * @param {Object} fraudDetectionStatus - an Object returned by the fraud detection hook
 * @returns {Object} an error object
 */
function placeOrder(order, fraudDetectionStatus) {
    var Status = require("dw/system/Status");

    var result = { error: false };
    try {
        Transaction.wrap(function () {
            var placeOrderStatus = OrderMgr.placeOrder(order);
            if (placeOrderStatus === Status.ERROR) {
                throw new Error();
            }

            if (fraudDetectionStatus.status === "flag") {
                order.setConfirmationStatus(Order.CONFIRMATION_STATUS_NOTCONFIRMED);
            } else {
                order.setConfirmationStatus(Order.CONFIRMATION_STATUS_CONFIRMED);
            }

            order.setExportStatus(Order.EXPORT_STATUS_READY);
        });

    } catch (e) {
        Logger.error(e.message + ": " + e.stack);

        Transaction.wrap(function () {
            OrderMgr.failOrder(order, true);
        });
        result.error = true;
    }

    if (!result.error) {
        // mark orders with coupons retry flag initially,
        // incase of the redemption call not performed due to storefront request timeout
        // or max HTTPClient call reached. So, the fallback job can pickup the order to process later.
        if ("appliedCouponIDs" in order.custom && !empty(order.custom.appliedCouponIDs)) {
            Transaction.wrap(function () {
                order.custom.retryCouponRedemption = true;
            });
        }

        // submit order to Order Management System
        result = submitOrder(order, false);
    }

    return result;
}

/**
 * renders the user's stored payment Instruments
 * @param {Object} req - The request object
 * @param {Object} accountModel - The account model for the current customer
 * @returns {string|null} newly stored payment Instrument
 */
function getRenderedPaymentInstruments(req, accountModel) {
    var result;

    if (req.currentCustomer.raw.authenticated
        && req.currentCustomer.raw.registered
    ) {
        var context;
        var template = "checkout/billing/storedPaymentInstruments";

        var Calendar = require('dw/util/Calendar');
        var creditCardsListObj = require("*/cartridge/scripts/helpers/CreditCardHelper").getCreditCardsList();

        if (accountModel) {
            accountModel.customerPaymentInstruments = creditCardsListObj.creditCardsList;
            accountModel.paymentCardListError = creditCardsListObj.error && !creditCardsListObj.noSavedPayments
                ? Resource.msg("error.saved.creditcards.load.fail", "payment", null)
                : null;

            if (accountModel.customerPaymentInstruments
                && accountModel.customerPaymentInstruments.length > 0) {

                var currentDate = new Calendar();
                var currentYear = currentDate.get(Calendar.YEAR);
                var currentMonth = currentDate.get(Calendar.MONTH) + 1; // Calendar month fix

                accountModel.customerPaymentInstruments.forEach(function (pi) {

                    var expYear = Number(pi.creditCardExpirationYear);
                    var expMonth = Number(pi.creditCardExpirationMonth);

                    var isExpired = false;

                    if (expYear < currentYear) {
                        isExpired = true;
                    } else if (expYear === currentYear && expMonth < currentMonth) {
                        isExpired = true;
                    }

                    // Inject new properties
                    pi.isExpired = isExpired;

                    // Auto-unselect expired cards
                    if (isExpired) {
                        pi.selected = false;
                    }
                });
            }
        }

        context = { customer: accountModel };

        result = renderTemplateHelper.getRenderedHtml(
            context,
            template
        );
    }

    return result || null;
}

function getColorId(pid) {
    var product = ProductMgr.getProduct(pid);
    var colorId = !empty(product.custom.color) ? product.custom.color : ""; // color id from variant
    
    return colorId;
}
/**
 * Get Order line item details for Gaiax
 * @param {Object} orderModel - Order Model
 * @returns {Object} Order line item details
 */
function getGaiaxOrderData(orderModel) {
    var gaiaxOrderData = {};
    try {
        var gaiaxConfiguration = require("*/cartridge/scripts/helpers/preference").getBrandValueFromJson("gaiaxConfiguration");
        var gaiaxLogger = require("dw/system/Logger").getLogger("Gaiax", "Gaiax");

        if (gaiaxConfiguration && gaiaxConfiguration.enable) {
            var lineItems = [];
            if (orderModel.items && orderModel.items.items.length > 0) {
                orderModel.items.items.forEach(function (lineItem) {
                    var lineItemData = {
                        id: getColorId(lineItem.id), // color id
                        quantity: lineItem.quantity,
                        price:lineItem.priceTotal.unitPrice
                    };
                    lineItems.push(lineItemData);
                });
            }

            gaiaxOrderData = {
                order_id : orderModel.orderNumber,
                item : lineItems
            };

            gaiaxLogger.info("Gaiax Order Data: {0}", JSON.stringify(gaiaxOrderData));

        }
    } catch (error) {
        Logger.error(error.message + ": " + error.stack);
    }

    return gaiaxOrderData;
}

function getProdId(pid) {
    var product = ProductMgr.getProduct(pid);
    var prodId = "";
    if (!empty(product) && product.isVariant()) {
        product = product.getMasterProduct();
        if (!empty(product)) {
            prodId = product.ID;
        }    
    }
    
    return prodId;
}

/**
 * Get Order line item details for FindMine
 * @param {Object} orderModel - Order Model
 * @returns {Object} Order line item details
 */
function getFMOrderData(orderModel) {
    var findMineOrderData = {};
    try {    
        var fmConfiguration = require("*/cartridge/scripts/helpers/preference").getBrandValueFromJson("fmConfiguration");
        var fmLogger = require("dw/system/Logger").getLogger("FindMine", "FindMine");
        var ProductMgr = require('dw/catalog/ProductMgr');
        if (fmConfiguration && fmConfiguration.enable) {
            var lineItems = [];
            var grossDiscount = 0;
            var lineItemDiscount;

            if (orderModel.items && orderModel.items.items.length > 0) {
                orderModel.items.items.forEach(function (lineItem) {
                    var product = ProductMgr.getProduct(lineItem.id);
                    var lineItemData = {
                        product_id: product.masterProduct.ID,
                        color_id: product.custom.color.length == 9 ? product.custom.color.substring(6, 8): product.custom.color.substring(7, 9),
                        product_sku: lineItem.id,
                        product_quantity: lineItem.quantity,
                        product_price: lineItem.priceTotal.unitPrice,
                    };
                    lineItems.push(lineItemData);
                    lineItemDiscount = lineItem.priceTotal.grossPromotionPrice != null && lineItem.priceTotal.grossPromotionPrice.indexOf("¥") != -1 ? parseFloat(lineItem.priceTotal.grossPromotionPrice.replace(/[^\d.-]/g, '')) : 0;
                    grossDiscount = grossDiscount + lineItemDiscount;
                });
            }
            findMineOrderData = {
                application: fmConfiguration.appID,
                transaction_id: orderModel.orderNumber,
                total_price: parseFloat(orderModel.priceTotal.replace(/[^\d.-]/g, '')),
                total_discount: grossDiscount,
                customer_id: orderModel.orderEmail,
                items: lineItems
            };

            fmLogger.info("FindMine Order Data: {0}", JSON.stringify(findMineOrderData));
        }
    
    } catch (error) {
        Logger.error(error.message + ": " + error.stack);
    }
    return findMineOrderData;
}

/**
 * Sends a confirmation to the current user
 * @param {dw.order.Order} order - The current user's order
 * @returns {Boolean}
 */
function sendConfirmationEmail(order) {
    var customerNotifications  = require("*/cartridge/scripts/helpers/customerNotificationPlatform");
    var customerNotificationsBopis = require("*/cartridge/scripts/helpers/customerNotificationPlatformBopis");

    var hasBopisPli = false;
    var hasShipPli = false;
    var shipments = order.getShipments().toArray();

    shipments.forEach(function (shipment) {
        shipment.productLineItems.toArray().forEach(function (pli) {
            if (pli.custom.fulfillmentType === "pickup") {
                hasBopisPli = true;
            } else {
                hasShipPli = true;
            }
        });
    });

    var isPureBopis = hasBopisPli && !hasShipPli;
    var isMixed = hasBopisPli && hasShipPli;

    if (isPureBopis || isMixed) {
        return customerNotificationsBopis.sendBopisOrderConfirmationEmail(order);
    } else {
        return customerNotifications.sendOrderConfirmationEmail(order);
    }
}

/**
* Redeem applied coupons
 * @param {dw.order.Order} order
 */
function redeemAppliedCoupons(order) {
    var processedCoupons = {};

    try {
        if ("appliedCouponIDs" in order.custom && !empty(order.custom.appliedCouponIDs)) {
            var redemptionFailed = false;
            var failedCoupons = [];
            var appliedCoupons = JSONHelper.parse(order.custom.appliedCouponIDs);

            for (var couponID of appliedCoupons) {
                var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
                var ssoTokenResponse = marigold.refreshSSOToken(null);
                if (ssoTokenResponse) {
                    var couponRedemptionStatus = marigold.redeemCoupon(ssoTokenResponse, couponID);
                    if ((couponRedemptionStatus) && couponRedemptionStatus.error && (couponRedemptionStatus.error.message.name)) {
                        var newSSOToken = marigold.refreshSSOToken(couponRedemptionStatus.error.message.name);
                        if (newSSOToken && newSSOToken.access_token) {
                            couponRedemptionStatus = marigold.redeemCoupon(newSSOToken.access_token);
                        }
                    }
                }

                if (!ssoTokenResponse || couponRedemptionStatus.error) {
                    failedCoupons.push(couponID);
                    redemptionFailed = true;
                    processedCoupons[couponID] = "failed";
                } else {
                    processedCoupons[couponID] = "success";
                }
            }

            Transaction.wrap(function () {
                order.custom.retryCouponRedemption = redemptionFailed;
                order.custom.appliedCouponIDs = JSONHelper.stringify(failedCoupons);
            });
        }
    } catch (error) {
        Logger.error(error.message + " : " + error.stack);
    }

    return processedCoupons;
}

/**
* handle Identify response
 * @param {dw.order.Order} order
 */
function handleIdentifyResponse(order, req, res, decodedthreeDSMethodData) {
    var StringUtils = require("dw/util/StringUtils");
    var URLUtils = require("dw/web/URLUtils");
    var ccAuthFraudHelper = require("*/cartridge/scripts/helpers/authFraudAPIHelper.js");
    var hooksHelper = require("*/cartridge/scripts/helpers/hooks");

    try {
        var externalCustomerID = paymentRequestDataHelper.getExternalCustomerID(order.customer);
        var fraudValidationCode = Enums.CC_FRAUD_VALIDATION_CODE.NotValidated;
        var paymentData = order.custom.paymentData;
        var decodedThreeDSReqData = StringUtils.decodeBase64(order.custom.threeDSReqData);
        var reqData = JSON.parse(decodedThreeDSReqData);
        var threeDSCompInd;
        if (!empty(decodedthreeDSMethodData) && "threeDSServerTransID" in decodedthreeDSMethodData) {
            threeDSCompInd = {threeDSCompInd: "Y"};
        } else {
            threeDSCompInd = decodedthreeDSMethodData;
        }

        threeDSCompInd = JSON.stringify(threeDSCompInd);
        var encodedThreeDSCompInd = StringUtils.encodeBase64(threeDSCompInd);

        reqData.three_ds_secure = {
            "payment_data": paymentData,
            "finger_print": encodedThreeDSCompInd
        };

        var ccAuthFraudResponse = ccAuthFraudHelper.getCCAuthFraudService().send({"body": reqData});
        ccAuthFraudResponse = ccAuthFraudResponse.response ? require("*/cartridge/scripts/helpers/json").parse(ccAuthFraudResponse.response) : null;
        var error, rescode, resDetails;
        if (("error" in ccAuthFraudResponse && ccAuthFraudResponse.error) && ("responseCode" in ccAuthFraudResponse && ccAuthFraudResponse.responseCode == 401)) {
            error = true;
            rescode = ccAuthFraudResponse.responseCode;
            ThreeDSLogger.error("auth status for order : " + order.orderNo + " authStatus: " + rescode);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };  
        } else if ("error" in ccAuthFraudResponse && ccAuthFraudResponse.error) {
            //trigger cancel auth if Auth call throws error or in case of timeout.
            error = true;
            rescode = ccAuthFraudResponse.responseCode;
            ThreeDSLogger.error("auth status for order : " + order.orderNo + " authStatus: " + rescode);
            if (rescode !== 400) {
                error = false;
            }
            var cancelAuthStatusHelper = require("*/cartridge/scripts/helpers/cancelAuthStatusHelper");
            cancelAuthStatusHelper.cancelAuthorization(order);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };  
            //let the order get placed. Do not throw error
        } else if (ccAuthFraudResponse && ccAuthFraudResponse.auth_response && ccAuthFraudResponse.auth_response.result && ccAuthFraudResponse.auth_response.result === Enums.AUTH_RESPONSE_CODE.Fail) {
            ThreeDSLogger.error("3DS auth status for order : " + order.orderNo + " authStatus: " + ccAuthFraudResponse.auth_response.authorizations.credit_cards[0].status + " threedsStatus: " + ccAuthFraudResponse.auth_response.authorizations.credit_cards[0].details.response_code);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };  
        } else if (!empty(ccAuthFraudResponse) && ('auth_response' in ccAuthFraudResponse && 'three_ds_response' in ccAuthFraudResponse.auth_response && !empty(ccAuthFraudResponse.auth_response.three_ds_response))) {
            rescode = ('auth_response' in ccAuthFraudResponse && 'three_ds_response' in ccAuthFraudResponse.auth_response && !empty(ccAuthFraudResponse.auth_response.three_ds_response)) ? ccAuthFraudResponse.auth_response.three_ds_response.reason_code : null;
            resDetails = ('auth_response' in ccAuthFraudResponse && 'three_ds_response' in ccAuthFraudResponse.auth_response && !empty(ccAuthFraudResponse.auth_response.three_ds_response)) ? ccAuthFraudResponse.auth_response.three_ds_response : null;
        }

        var paymentResponse = {
            rescode: rescode
        }
        var options = {
            req: req,
            res: res
        };
        if (!empty(ccAuthFraudResponse) && !empty(ccAuthFraudResponse.auth_response)) {
            var postAuthCustomizations = hooksHelper("app.post.auth", "postAuthorization", paymentResponse, order, options, require("*/cartridge/scripts/hooks/postAuthorizationHandling").postAuthorization);
            ThreeDSLogger.info("auth status for order : " + order.orderNo + " 3DSStatus: " + postAuthCustomizations.paymentResponse.rescode);
            if (postAuthCustomizations.isFinal == false) {
                var fingerprintres = StringUtils.decodeBase64(resDetails.token);
                Transaction.wrap(function () {
                    order.custom.paymentData = resDetails.payment_data;
                });
                fingerprintres = JSON.parse(fingerprintres);
                if (rescode == "ChallengeShopper") {
                    var dataObj = { 
                        threeDSServerTransID : fingerprintres.threeDSServerTransID,
                        acsTransID: fingerprintres.acsTransID,
                        messageVersion: fingerprintres.messageVersion,	
                        challengeWindowSize : '05',
                        messageType : 'CReq' 
                    };
                }
                var stringifiedDataObject = JSON.stringify(dataObj);
                var encodedJSON = StringUtils.encodeBase64(stringifiedDataObject);
                encodedJSON = encodedJSON.replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
                return {
                    error: false,
                    encodedJSON: encodedJSON,
                    actionUrl: fingerprintres.acsURL,
                    rescode: rescode,
                    threedsredirect: URLUtils.url("CheckoutServices-ThreeDSNotification", "fingerprintres", resDetails.token).toString()
                };
            } else {
                fraudValidationCode = ccAuthFraudResponse && ccAuthFraudResponse.fraud_response && ccAuthFraudResponse.fraud_response.fraud_validation_response_detail && ccAuthFraudResponse.fraud_response.fraud_validation_response_detail.validation_code ? ccAuthFraudResponse.fraud_response.fraud_validation_response_detail.validation_code : fraudValidationCode;
                if (ccAuthFraudResponse && ccAuthFraudResponse.auth_response && !("three_ds_response" in ccAuthFraudResponse.auth_response)) {
                    setPaymentAndFraudInfo(order, ccAuthFraudResponse, externalCustomerID, fraudValidationCode);
                }
                return {
                    error: false,
                    ccAuthFraudResponse: ccAuthFraudResponse
                }
            }
        } else {
            return {
                error: false,
                ccAuthFraudResponse: ccAuthFraudResponse
            }
        }

        var rescode = ('auth_response' in ccAuthFraudResponse && !empty(ccAuthFraudResponse.auth_response.result)) ? ccAuthFraudResponse.auth_response.result : null;
        return {
            error: false,
            rescode: rescode
        };
    } catch (error) {
        ThreeDSLogger.error("3DS IdentifyFlow Error" + error.message + " : " + error.stack);
        return {
            error: true
        };
    }
}

/**
* handle 3ds response
 * @param {dw.order.Order} order
 */
function handle3dsPayment(order, cres) {
    var StringUtils = require("dw/util/StringUtils");
    var ccAuthFraudHelper = require("*/cartridge/scripts/helpers/authFraudAPIHelper.js");

    try {
        var fingerprintres = order.custom.paymentData;
        var encodedThreeDSReqData= StringUtils.decodeBase64(order.custom.threeDSReqData);
        var reqData = JSON.parse(encodedThreeDSReqData);
        var threedsObject = {
            "transStatus": cres
        }
        var stringifiedDataObject = JSON.stringify(threedsObject);
        var encodedJSON = StringUtils.encodeBase64(stringifiedDataObject);
        encodedJSON = encodedJSON.replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    
        reqData.three_ds_secure = {
            "payment_data": fingerprintres,
            "challenge_result": encodedJSON
        };
        var ccAuthFraudResponse = ccAuthFraudHelper.getCCAuthFraudService().send({"body": reqData});
        ccAuthFraudResponse = ccAuthFraudResponse.response ? require("*/cartridge/scripts/helpers/json").parse(ccAuthFraudResponse.response) : null;
        var error, rescode;
        if (("error" in ccAuthFraudResponse && ccAuthFraudResponse.error) && ("responseCode" in ccAuthFraudResponse && ccAuthFraudResponse.responseCode == 401)) {
            error = true;
            rescode = ccAuthFraudResponse.responseCode;
            ThreeDSLogger.error("auth status for order : " + order.orderNo + " authStatus: " + rescode);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };  
        } else if ("error" in ccAuthFraudResponse && ccAuthFraudResponse.error) {
            //trigger cancel auth if Auth call throws error or in case of timeout.
            error = true;
            rescode = ccAuthFraudResponse.responseCode;
            ThreeDSLogger.error("auth status for order : " + order.orderNo + " authStatus: " + rescode);
            if (rescode !== 400) {
                error = false;
            }
            var cancelAuthStatusHelper = require("*/cartridge/scripts/helpers/cancelAuthStatusHelper");
            cancelAuthStatusHelper.cancelAuthorization(order);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };  
            //let the order get placed. Do not throw error
        } else if (ccAuthFraudResponse && ccAuthFraudResponse.auth_response && ccAuthFraudResponse.auth_response.result && ccAuthFraudResponse.auth_response.result === Enums.AUTH_RESPONSE_CODE.Fail) {
            ThreeDSLogger.error("3DS auth status for order : " + order.orderNo + " authStatus: " + ccAuthFraudResponse.auth_response.authorizations.credit_cards[0].status + " threedsStatus: " + ccAuthFraudResponse.auth_response.authorizations.credit_cards[0].details.response_code);
            return {
                error: true,
                errorMessage: Resource.msg("error.technical.payment", "checkout", null)
            };  
        }

        rescode = ('auth_response' in ccAuthFraudResponse && !empty(ccAuthFraudResponse.auth_response.result)) ? ccAuthFraudResponse.auth_response.result : null;
        var externalCustomerID = paymentRequestDataHelper.getExternalCustomerID(order.customer);
        var fraudValidationCode = Enums.CC_FRAUD_VALIDATION_CODE.NotValidated;
        fraudValidationCode = ccAuthFraudResponse && ccAuthFraudResponse.fraud_response && ccAuthFraudResponse.fraud_response.fraud_validation_response_detail && ccAuthFraudResponse.fraud_response.fraud_validation_response_detail.validation_code ? ccAuthFraudResponse.fraud_response.fraud_validation_response_detail.validation_code : fraudValidationCode;
        setPaymentAndFraudInfo(order, ccAuthFraudResponse, externalCustomerID, fraudValidationCode);
        return {
            error: false,
            rescode: rescode
        };
    } catch (error) {
        ThreeDSLogger.error("3DS challengeFlow Error" + error.message + ":" + error.stack);
        return {
            error: true
        };
    }
}

/**
 * Saves transaction id and processor in order payment instrument
 * @param {dw.order.OrderPaymentInstrument} paymentInstrument
 * @param {dw.order.PaymentProcessor} paymentProcessor
 * @param {Object} ccAuthFraudResBody
 */
function setTransactionDetails(paymentInstrument, paymentProcessor, ccAuthFraudResBody, order, externalCustomerID) {
    try {
        var transactionID;
        if (order.custom.applePayOrder == "yes") {
            transactionID = ccAuthFraudResBody && ccAuthFraudResBody.auth_response && ccAuthFraudResBody.auth_response.authorizations && ccAuthFraudResBody.auth_response.authorizations.apple_pay ? ccAuthFraudResBody.auth_response.authorizations.apple_pay.payment_transaction_guid: "";
            var last_four = ccAuthFraudResBody && ccAuthFraudResBody.auth_response && ccAuthFraudResBody.auth_response.authorizations && ccAuthFraudResBody.auth_response.authorizations.apple_pay ? ccAuthFraudResBody.auth_response.authorizations.apple_pay.last_four: "";
            var applePayCardType = ccAuthFraudResBody && ccAuthFraudResBody.auth_response && ccAuthFraudResBody.auth_response.authorizations && ccAuthFraudResBody.auth_response.authorizations.apple_pay ? ccAuthFraudResBody.auth_response.authorizations.apple_pay.card_type: "";
            var paymentMode = ccAuthFraudResBody && ccAuthFraudResBody.auth_response && ccAuthFraudResBody.auth_response.authorizations && ccAuthFraudResBody.auth_response.authorizations.apple_pay ? ccAuthFraudResBody.auth_response.authorizations.apple_pay.payment_mode: "";
            session.custom.paymentMode = paymentMode;
            externalCustomerID = session.custom.externalCustomerId;
        } else {
            transactionID = ccAuthFraudResBody && ccAuthFraudResBody.auth_response && ccAuthFraudResBody.auth_response.authorizations && ccAuthFraudResBody.auth_response.authorizations.credit_cards.length > 0 ? ccAuthFraudResBody.auth_response.authorizations.credit_cards[0].payment_transaction_guid: "";
        }
        var paymentTransactions = paymentInstrument.paymentTransaction;
        var authResponseString = ccAuthFraudResBody ? JSON.stringify(ccAuthFraudResBody) : "";

        Transaction.wrap(function () {
            paymentTransactions.setTransactionID(transactionID);
            paymentTransactions.setPaymentProcessor(paymentProcessor);
            paymentTransactions.custom.ccAuthResponse = authResponseString;
            if (!empty(externalCustomerID)) {
                order.custom.externalCustomerID = externalCustomerID;
            }
        });

    } catch (error) {
        ThreeDSLogger.error("Error while setting paymentTransaction details : " + error.message + " " + error.stack);
    }
}

/**
 * Saves fraud validation status in in order payment instrument
 * @param {dw.order.OrderPaymentInstrument} paymentInstrument
 * @param {String} fraudValidationCode
 */
function setFraudStatusCode(paymentInstrument, fraudValidationCode, order) {
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var Order = require("dw/order/Order");

    try {
        Transaction.wrap(function () {
            paymentInstrument.paymentTransaction.custom.fraudValidationCode = fraudValidationCode;
            //when fraud validation code is ACCEPT that mean, CC Auth is SUCCESS. Because fraud call is made only when CC Auth is success.
            //So when Auth is SUCCESS and Fraud validation status is ACCEPT, we set the payment status to paid
            if (fraudValidationCode && fraudValidationCode == Enums.CC_FRAUD_VALIDATION_CODE.Accept) {
                order.setPaymentStatus(Order.PAYMENT_STATUS_PAID);
            }
        });
    } catch (error) {
        Logger.error(error);
    }
}

function setPaymentAndFraudInfo(order, ccAuthFraudResponse, externalCustomerID, fraudValidationCode) {
    try {
        var payment_Instrument = Collection.find(order.paymentInstruments, function (pi) {
            return pi.paymentMethod === 'CREDIT_CARD';
        });

        var payment_Processor = PaymentMgr.getPaymentMethod(payment_Instrument.paymentMethod).paymentProcessor;

        if (payment_Processor === null) {
            Transaction.begin();
            payment_Instrument.paymentTransaction.setTransactionID(order.orderNo);
            Transaction.commit();
        } else {
            setTransactionDetails(payment_Instrument, payment_Processor, ccAuthFraudResponse, order, externalCustomerID);
            setFraudStatusCode(payment_Instrument, fraudValidationCode, order);
        }
    } catch (error) {
        ThreeDSLogger.error('Error in setPaymentAndFraudInfo: {0}', error.message);
    }
}

/**
* handle 3ds post auth response
 */
function threedsHandlePayment(postAuthCustomizations, order) {
    var StringUtils = require("dw/util/StringUtils");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    try {
        var postAuthRes = postAuthCustomizations.paymentResponse.resDetails;
        var paymentResCode = postAuthCustomizations.paymentResponse.rescode;
        Transaction.wrap(function () {
            order.custom.paymentData = postAuthRes.payment_data;
        });
        var dataObj;
        var fingerprintres = StringUtils.decodeBase64(postAuthRes.token);
        fingerprintres = JSON.parse(fingerprintres);
        if (paymentResCode == "IdentifyShopper") {
            dataObj = { 
                threeDSServerTransID : fingerprintres.threeDSServerTransID,
                threeDSMethodNotificationURL : preferences.getValueFromBrandSpecificJson("3dsCallbackURL") + "?orderNo=" + order.orderNo,
                threeDSMethodUrl: fingerprintres.threeDSMethodUrl
            };
        } else if (paymentResCode == "ChallengeShopper") {
            dataObj = { 
                threeDSServerTransID : fingerprintres.threeDSServerTransID,
                acsTransID: fingerprintres.acsTransID,
                messageVersion: fingerprintres.messageVersion,	
                challengeWindowSize : Enums.ThreeDSConstants.challengeWindowSize,
                messageType : Enums.ThreeDSConstants.messageType
            };
        }
        var stringifiedDataObject = JSON.stringify(dataObj);
        var encodedJSON = StringUtils.encodeBase64(stringifiedDataObject);
        encodedJSON = encodedJSON.replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        return {
            fingerprintres: fingerprintres,
            encodedJSON: encodedJSON,
        };
    } catch (error) {
        ThreeDSLogger.error(error.message + " : " + error.stack);
    }
}

function getOrderSummary(order) {
    var invHelper = require("*/cartridge/scripts/helpers/bopisInventoryHelper");
    var isBopis = invHelper.getBopisFlags(order);

    var merchGross = Number(order.getAdjustedMerchandizeTotalGrossPrice().value);
    var merchTax = Number(order.getAdjustedMerchandizeTotalTax().value);
    var shippingNet = Number(order.getAdjustedShippingTotalNetPrice().value);
    var shippingTax = Number(order.getAdjustedShippingTotalTax().value);

    var threshold = order.getDefaultShipment().shippingMethod.custom.freeShippingAmount;
    var qualifiesFreeShipping = false;

    if (isBopis.purePickup) {
        qualifiesFreeShipping = true;
    } else if (isBopis.mixed && merchGross >= threshold) {
        qualifiesFreeShipping = true;
    } else if (!isBopis.mixed && !isBopis.purePickup && merchGross >= threshold) {
        qualifiesFreeShipping = true;
    }

    if (qualifiesFreeShipping) {
        shippingNet = 0;
        shippingTax = 0;
    }

    return {
        merchGross: merchGross,
        merchTax: merchTax,
        shippingNet: shippingNet,
        shippingTax: shippingTax,
        totalGross: merchGross + shippingNet + shippingTax,
        totalTax: merchTax + shippingTax,
        shippingPrice: shippingNet + shippingTax
    };
}

function validatePayment(req, currentBasket) {
    var applicablePaymentCards;
    var applicablePaymentMethods;
    var creditCardPaymentMethod = PaymentMgr.getPaymentMethod(PaymentInstrument.METHOD_CREDIT_CARD);
    var paymentAmount = currentBasket.totalGrossPrice.value;
    var countryCode = req.geolocation.countryCode;
    var currentCustomer = req.currentCustomer.raw;
    var paymentInstruments = currentBasket.paymentInstruments;
    var result = {};

    applicablePaymentMethods = PaymentMgr.getApplicablePaymentMethods(
        currentCustomer,
        countryCode,
        paymentAmount
    );
    applicablePaymentCards = creditCardPaymentMethod.getApplicablePaymentCards(
        currentCustomer,
        countryCode,
        paymentAmount
    );

    var invalid = true;

    for (var i = 0; i < paymentInstruments.length; i++) {
        var paymentInstrument = paymentInstruments[i];

        if (PaymentInstrument.METHOD_GIFT_CERTIFICATE.equals(paymentInstrument.paymentMethod)) {
            invalid = false;
        }

        var paymentMethod = PaymentMgr.getPaymentMethod(paymentInstrument.getPaymentMethod());

        if (paymentMethod && paymentMethod.ID == "GIFT_CARD") {
            invalid = false;
        }

        if (paymentMethod && applicablePaymentMethods.contains(paymentMethod)) {
            if (PaymentInstrument.METHOD_CREDIT_CARD.equals(paymentInstrument.paymentMethod)) {
                var card = PaymentMgr.getPaymentCard(paymentInstrument.creditCardType);

                // Checks whether payment card is still applicable.
                if (card && applicablePaymentCards.contains(card)) {
                    invalid = false;
                }
            } else {
                invalid = false;
            }
        }

        if (invalid) {
            break; // there is an invalid payment instrument
        }
    }

    result.error = invalid;
    return result;
}

module.exports = Object.assign(module.superModule, {
    copyShippingAddressToShipment: copyShippingAddressToShipment,
    copyBillingAddressToBasket: copyBillingAddressToBasket,
    createOrder: createOrder,
    validatePayment: validatePayment,
    setBrandCode: setBrandCode,
    placeOrder: placeOrder,
    getRenderedPaymentInstruments: getRenderedPaymentInstruments,
    submitOrder: submitOrder,
    getGaiaxOrderData:getGaiaxOrderData,
    sendConfirmationEmail: sendConfirmationEmail,
    redeemAppliedCoupons: redeemAppliedCoupons,
    handlePayments: handlePayments,
    getFMOrderData: getFMOrderData,
    handle3dsPayment: handle3dsPayment,
    handleIdentifyResponse: handleIdentifyResponse,
    threedsHandlePayment: threedsHandlePayment,
    getOrderSummary: getOrderSummary,
    calculateNonGiftCardAmount:calculateNonGiftCardAmount,
    prepareGiftCardList: prepareGiftCardList,
    calculateGiftCardAmount:calculateGiftCardAmount,
    calculatePaymentTransaction: calculatePaymentTransaction
});
