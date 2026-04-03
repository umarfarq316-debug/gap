"use strict";

/* global request */

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCCFraudValidation");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var URLUtils = require("dw/web/URLUtils");
var Transaction = require("dw/system/Transaction");

function getAuthChargeSummary(order) {
    var invHelper = require("*/cartridge/scripts/helpers/bopisInventoryHelper");
    var isBopis = invHelper.getBopisFlags(order);

    var merchGross = Number(order.getAdjustedMerchandizeTotalGrossPrice().value);
    var merchTax = Number(order.getAdjustedMerchandizeTotalTax().value);
    var shippingNet = Number(order.getAdjustedShippingTotalNetPrice().value);
    var shippingTax = Number(order.getShippingTotalTax().value);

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
        totalTax: merchTax + shippingTax
    };
}

/**
 * Builds Order Lines/product line items object for auth/fraud check API
 * @param {Object} orderLines
 * @param {dw.order.Order} order
 */
function getOrderNewAPILines(orderLines, order) {
    //Scripts Includes
    var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
    var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
    var country = paymentApiAttributes && paymentApiAttributes.country ? paymentApiAttributes.country : "JP"; //default is JP
    var itemType = paymentApiAttributes && paymentApiAttributes.itemType ? paymentApiAttributes.itemType : "Merch Products"; //default is Merch Products
    var pickupType = paymentApiAttributes && paymentApiAttributes.pickupType ? paymentApiAttributes.pickupType : "SHIP"; //default is SHIP
    var collections = require("*/cartridge/scripts/util/collections");
    var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
    //orderLines attributes
    var product, lineItemObj, item, PVM, masterProduct, selectedColor, selectedSize, itemStyleDescription, colorVariationAttribute, sizeVariationAttribute, colorCode, sizeCode, itemColorDes, itemSizeDes;

    collections.forEach(order.getProductLineItems(), function (lineItem) {

        product = lineItem.product;
        PVM = product.getVariationModel();
        if (PVM) {
            colorVariationAttribute = PVM.getProductVariationAttribute("color");
            sizeVariationAttribute = PVM.getProductVariationAttribute("size");
            selectedColor = colorVariationAttribute ? PVM.getSelectedValue(colorVariationAttribute) : null;
            selectedSize = sizeVariationAttribute ? PVM.getSelectedValue(sizeVariationAttribute) : null;
            masterProduct = PVM.getMaster();
        }

        if (selectedColor) {
            itemColorDes = selectedColor.getDisplayValue() || "";
            colorCode = selectedColor.getValue() || "";
        } else {
            colorCode = product.custom.color || "";
            itemColorDes = colorCode;
        }

        if (selectedSize) {
            itemSizeDes = selectedSize.getDisplayValue() || "";
            sizeCode = selectedSize.getValue() || "";
        } else {
            sizeCode = product.custom.size || "";
            itemSizeDes = sizeCode;
        }

        if (masterProduct && masterProduct.getShortDescription()) {
            itemStyleDescription  = masterProduct.getShortDescription().getMarkup();
        } else {
            itemStyleDescription = masterProduct ? masterProduct.getName() : "";
        }


        lineItemObj = {};
        item = lineItemObj.item = {};

        item.market_code = country;
        item.brand = isGAPBrand ? "GAP": "BR";
        item.enterprise_code = item.brand !== "" ? (item.brand === "GAP" ? "GOL_JP" : "BROL_JP") : "";
        item.customer_choice_id = colorCode;
        item.color_description = itemColorDes;
        item.sku_id = product.ID;
        item.size_code = sizeCode;
        item.size_description = itemSizeDes;
        item.style_description = itemStyleDescription;
        item.style_id = masterProduct ? masterProduct.getID() : "";
        item.type = itemType;
        item.tax_product_code = lineItem.taxClassID;
        item.non_merch_type = "NonMerch";

        lineItemObj.line_total = lineItem.getAdjustedGrossPrice().getDecimalValue().round(2).toString();
        lineItemObj.net_price = lineItem.getAdjustedNetPrice().getDecimalValue().round(2).toString();
        lineItemObj.ordered_quantity = lineItem.getQuantityValue();
        lineItemObj.pickup_type = lineItem.custom.fulfillmentType && lineItem.custom.fulfillmentType == "pickup" ? "BOPIS" : pickupType;
        lineItemObj.ship_node = "";

        orderLines.push(lineItemObj);


    });
    //returns orderLines
    return orderLines;
}

/**
 * Returns the Array of promotion ID extracted from the order
 * @param {Array} promotionIDs
 * @param {dw.order.Order} order
 * @returns
 */
function getPromotionIDs(promotionIDs, order) {
    var collections = require("*/cartridge/scripts/util/collections");

    collections.forEach(order.getPriceAdjustments(), function (priceAdjustment) {
        promotionIDs.push(priceAdjustment.promotionID);
    });

    return promotionIDs;
}

/**
 * Builds order information for fraud validation API payload
 * @param {Object} orderInfo
 * @param {dw.order.Order} order
 * @returns
 */
function getOrderNewAPIInfo(orderInfo, order) {
    var customer = order.customer;

    var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
    var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
    
    var entryType = paymentApiAttributes && paymentApiAttributes.entryType ? paymentApiAttributes.entryType : "Web"; //default is Web
    var StringUtils = require("dw/util/StringUtils");
    var Calendar = require("dw/util/Calendar");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    var isBopis = invHelper.getBopisFlags(order);
   
    orderInfo.order_date = StringUtils.formatCalendar(new Calendar(order.getCreationDate()), "YYYY-MM-dd HH:mm:ss");
    orderInfo.shipping_method = paymentApiAttributes && paymentApiAttributes.shippingMethod ? paymentApiAttributes.shippingMethod : "Standard Shipping"; //default is Standard Shipping
    var amounts = getAuthChargeSummary(order);

    orderInfo.order_total = amounts.totalGross.toFixed(2);
    orderInfo.entry_type = entryType;
    orderInfo.enterprise_code = brandHelper.isGAPBrand() ? "GOL_JP" : "BROL_JP";
    orderInfo.ship_charge_amount = amounts.shippingNet.toFixed(2);
    orderInfo.total_tax_amount = amounts.totalTax.toFixed(2);
    orderInfo.associate_id = (order.billingAddress && order.billingAddress.firstName || (customer && customer.profile && customer.profile.firstName) || "") + 
    (order.billingAddress && order.billingAddress.lastName || (customer && customer.profile && customer.profile.lastName) || "");
    //additionalData
    var additionalData = orderInfo.additional_data = {};
    additionalData.gift_message = order.getDefaultShipment().getGiftMessage() || ""; //gift message is not implement, yet we fetch it. because it will be developed later.
    additionalData.promotion_ids = getPromotionIDs([], order);

    //orderLines
    orderInfo.order_lines = getOrderNewAPILines([], order);

    return orderInfo;
}

//Public functions
module.exports = {
    /**
     * Returns GapServicesManager instance for the CC Authorization/Fraud Aggregated Service
     * @returns {Object} service object instantiated for the CC Authorization
     */
    getCCAuthFraudService: function () {
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON,
            "Accept": APIConstants.CONTENT_TYPE_JSON,
        };

        try {
            var accessToken = AuthHelper.getOAuthAccessToken();

            if (!accessToken) {
                var anonymousAccessToken = AuthHelper.obtainAnonymousAccessToken("GapAnonymousAuthentication");
                if (!anonymousAccessToken) {
                    Logger.error("Attempted to call {0} without access token", APIConstants.CC_AUTH_FRAUD_SERVICE);
                } else {
                    headers.Authorization  =  "Bearer " + anonymousAccessToken;
                }
            } else {
                headers.Authorization = "Bearer " + accessToken;
                Logger.info("access Token: {0}", headers.Authorization);
            }
        } catch (error) {
            Logger.error(error);
        }

        return GapServicesManager.post(APIConstants.CC_AUTH_FRAUD_SERVICE).setHeaders(headers);
    },

    /**
     * Returns the payload for the Auth/fraud validation API
     * @param {dw.order.Order} order
     * @returns {Object}
     */
    getAuthFraudValidationRequestBody: function (order, paymentInstrument, authApplePayInfo, basket, browserInfoObj, resultRedirect) {
        
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
        var customerFraudStatusHelper = require("*/cartridge/scripts/helpers/customerFraudStatusHelper");
        var PaymentApiConst = require("*/cartridge/scripts/PaymentAPIConstants");
        var StringUtils = require("dw/util/StringUtils");
        var amounts = getAuthChargeSummary(order);

        var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
        var customer = order.customer;
        //request object for Auth/fraud validation check
        var fvReqBody = {};

        //header
        fvReqBody.order_header = paymentRequestDataHelper.getHeaders({}, order, paymentApiAttributes);
        //payments
        var payments = fvReqBody.payments = {};

        var isApplePayOrder = basket && basket.custom.applePayOrder === "yes" ? true : false;
        var payment = {};
        var paymentInstruments = order.getPaymentInstruments().toArray();
        for (var i = 0; i < paymentInstruments.length; i++) {
            var pi = paymentInstruments[i];
            if (isApplePayOrder && !empty(authApplePayInfo) && authApplePayInfo != 'undefined' ) {
                payments.apple_pay = authApplePayInfo;
        } else if (!empty(resultRedirect)) {
            payment.type = order.paymentInstruments[0].paymentMethod;
            payment.amount = amounts.totalGross.toFixed(2);
            payment.extended_elements = {};
            payment.identifier = resultRedirect;
            payments.wallet = payment;            } else if(pi.getPaymentMethod() === "CREDIT_CARD") {
                var ccPaymentInstrument = paymentRequestDataHelper.getCCPaymentInstrument(order);
                var server = require("server");
                var paymentForm = server.forms.getForm("billing");
        
                if (ccPaymentInstrument && paymentForm) {
                    payment.amount = amounts.totalGross.toFixed(2);
                    payment.cvv = paymentForm.creditCardFields.securityCode.htmlValue;
                    payment.expiry_month = ("0" + ccPaymentInstrument.getCreditCardExpirationMonth()).slice(-2);
                    payment.expiry_year = ccPaymentInstrument.getCreditCardExpirationYear();
                    payment.identifier = ccPaymentInstrument.getCreditCardToken();
                    payment.identifier_format = PaymentApiConst.PAYMENT_ID_FORMAT;
                }
                payments.credit_cards = [payment];
            } else if(pi.getPaymentMethod() === "GIFT_CARD") {
                payments.gift_cards= this.getGiftCardFraudRequestBody(order);
            }
        }

        //orderDetail
        var customerObj = {};
        fvReqBody.order_details = getOrderNewAPIInfo({}, order);

        var billingAddress = paymentRequestDataHelper.copyAddressToObjectNewAPI(order.billingAddress, order.getCustomerEmail(), false, session.custom.billingAddressPrefecture, basket);
        var shippingAddress = paymentRequestDataHelper.copyAddressToObjectNewAPI(order.defaultShipment.shippingAddress, order.getCustomerEmail(), true, session.custom.shippingAddressPrefecture, basket);         
        customerObj.first_name = order.billingAddress && order.billingAddress.firstName ? order.billingAddress.firstName : (customer && customer.profile && customer.profile.firstName); //for logged in user get details from session profile else get it from billing address
        customerObj.last_name =  order.billingAddress && order.billingAddress.lastName ? order.billingAddress.lastName : (customer && customer.profile && customer.profile.lastName);
        customerObj.email_address = order.getCustomerEmail() && order.getCustomerEmail() !== "undefined" ? order.getCustomerEmail() :  (customer && customer.profile && customer.profile.email);
        // gaptech.customer.fraud.status.get service is disabled in Prod
        customerObj.internal_fraud_status = "B";
        customerObj.special_care_flag = paymentApiAttributes && paymentApiAttributes.specialCareFlag ? paymentApiAttributes.specialCareFlag : "N"; //default is N
        if (isApplePayOrder) {
            customerObj.id = session.custom.externalCustomerId;
            customerObj.phone_number = order.defaultShipment.shippingAddress.phone;
        } else {
            customerObj.phone_number = order.billingAddress.phone;
            customerObj.id = paymentRequestDataHelper.getExternalCustomerID(customer);
        }
        customerObj.created_date = paymentRequestDataHelper.getExternalCustomerCreationDate(customer);
        customerObj.billing_address = [billingAddress];
        customerObj.shipping_address = [shippingAddress];

        //clientInfo
        if(paymentInstrument.paymentMethod === "CREDIT_CARD") {
            var clientInfo = customerObj.client_info = {};
            if (basket.custom.applePayOrder === "yes") {
                if (basket && basket.custom.blackboxdeviceid) {
                    clientInfo.black_box_id = basket.custom.blackboxdeviceid;
                } else {
                    clientInfo.black_box_id = "";
                }
            } else {
                var blackboxForm = server.forms.getForm("blackbox");//breaking
                clientInfo.black_box_id = blackboxForm.blackboxDeviceID ? blackboxForm.blackboxDeviceID.value : basket.custom.blackboxdeviceid;
            }
            clientInfo.ip_address = request.getHttpRemoteAddress();
        }
        //orderInfo
        fvReqBody.customer_details = customerObj;

        //auditData
        fvReqBody.audit_data = paymentRequestDataHelper.getAuditData({}, order, paymentApiAttributes);
        if (!empty(browserInfoObj) && !empty(browserInfoObj.browserInfo)) {
            var challengeCallBackUrl =URLUtils.https("CheckoutServices-ThreeDSNotification").toString()+"?orderNo="+order.orderNo;
            fvReqBody.three_ds_secure = {
                "browser_info": browserInfoObj.browserInfo,
                "origin_url": browserInfoObj.origin_url,
                "version":"3DS2",
                "notification_url": challengeCallBackUrl
            };
        }
        var encodedThreeDSReqData = StringUtils.encodeBase64(JSON.stringify(fvReqBody));
        Transaction.wrap(function () { 
            order.custom.threeDSReqData = encodedThreeDSReqData;
        });

        return fvReqBody;
    },

    getGiftCardFraudRequestBody: function (order, paymentInstrument,paymentProcessor, authApplePayInfo, basket, browserInfoObj) {
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
        var StringUtils = require("dw/util/StringUtils");

        var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
        var customer = order.customer;
        //request object for Auth/fraud validation check
        var fvReqBody = {};

        //header
        fvReqBody.order_header = paymentRequestDataHelper.getHeaders({}, order, paymentApiAttributes);
        //payments
        var payments = fvReqBody.payments = {};
        
        payments.gift_cards= this.getGiftCardObject(order);
        
        //orderDetail
        var customerObj = {};
        fvReqBody.order_details = getOrderNewAPIInfo({}, order);

        var billingAddress = paymentRequestDataHelper.copyAddressToObjectNewAPI(order.billingAddress, order.getCustomerEmail(), false, session.custom.billingAddressPrefecture, basket);
        var shippingAddress = paymentRequestDataHelper.copyAddressToObjectNewAPI(order.defaultShipment.shippingAddress, order.getCustomerEmail(), true, session.custom.shippingAddressPrefecture, basket);         
        customerObj.first_name = order.billingAddress && order.billingAddress.firstName ? order.billingAddress.firstName : (customer && customer.profile && customer.profile.firstName); //for logged in user get details from session profile else get it from billing address
        customerObj.last_name =  order.billingAddress && order.billingAddress.lastName ? order.billingAddress.lastName : (customer && customer.profile && customer.profile.lastName);
        customerObj.email_address = order.getCustomerEmail() && order.getCustomerEmail() !== "undefined" ? order.getCustomerEmail() :  (customer && customer.profile && customer.profile.email);
        // gaptech.customer.fraud.status.get service is disabled in Prod
        customerObj.internal_fraud_status = "B";
        customerObj.special_care_flag = paymentApiAttributes && paymentApiAttributes.specialCareFlag ? paymentApiAttributes.specialCareFlag : "N"; //default is N
        if (basket.custom.applePayOrder === "yes") {
            customerObj.id = session.custom.externalCustomerId;
            customerObj.phone_number = order.defaultShipment.shippingAddress.phone;
        } else {
            customerObj.phone_number = order.billingAddress.phone;
            customerObj.id = paymentRequestDataHelper.getExternalCustomerID(customer);
        }
        customerObj.created_date = paymentRequestDataHelper.getExternalCustomerCreationDate(customer);
        customerObj.billing_address = [billingAddress];
        customerObj.shipping_address = [shippingAddress];

        //orderInfo
        fvReqBody.customer_details = customerObj;

        //auditData
        fvReqBody.audit_data = paymentRequestDataHelper.getAuditData({}, order, paymentApiAttributes);
        var encodedThreeDSReqData = StringUtils.encodeBase64(JSON.stringify(fvReqBody));
        Transaction.wrap(function () { 
            order.custom.threeDSReqData = encodedThreeDSReqData;
        });

        return fvReqBody;
    },

   getGiftCardObject: function (order) {
        var PaymentApiConst = require("*/cartridge/scripts/PaymentAPIConstants");
        var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
        var formatMoney = require("dw/util/StringUtils").formatMoney;
        var giftCards = [];
        var paymentInstruments = order.getPaymentInstruments('GIFT_CARD').toArray();
        var gcAmount = COHelpers.calculateGiftCardAmount(order);
        paymentInstruments.forEach(function (pi) {

            if (pi.paymentTransaction.amount.value > 0) {
                giftCards.push({
                    amount: formatMoney(gcAmounttotal),
                    identifier: pi.paymentTransaction.custom.giftcardNumber,
                    identifier_format: PaymentApiConst.PAYMENT_ID_FORMAT,
                    pin_identifier: pi.paymentTransaction.custom.giftCardPin,
                    pin_identifier_format: PaymentApiConst.PAYMENT_ID_FORMAT,
                });
            }
        });

        return giftCards;
    }
};
