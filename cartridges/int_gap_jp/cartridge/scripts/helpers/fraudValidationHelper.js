"use strict";

/* global request */

//API Includes
var Logger = require("dw/system/Logger").getLogger("GapCCFraudValidation");


/**
 * Builds Order Lines/product line items object for fraud check API
 * @param {Object} orderLines
 * @param {dw.order.Order} order
 */
function getOrderLines(orderLines, order) {
    //Scripts Includes
    var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
    var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
    var country = paymentApiAttributes && paymentApiAttributes.country ? paymentApiAttributes.country : "JP"; //default is JP
    var itemType = paymentApiAttributes && paymentApiAttributes.itemType ? paymentApiAttributes.itemType : "Merch Products"; //default is Merch Products
    var pickupType = paymentApiAttributes && paymentApiAttributes.pickupType ? paymentApiAttributes.pickupType : "SHIP"; //default is SHIP
    var collections = require("*/cartridge/scripts/util/collections");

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

        item.marketCode = country;
        item.brand = paymentRequestDataHelper.getProductBrand(product);
        item.enterpriseCode = item.brand !== "" ? (item.brand === "GP" ? "GOL_JP" : "BROL_JP") : "";
        item.itemColorCode = colorCode;
        item.itemColorDescription = itemColorDes;
        item.itemId = product.ID;
        item.itemSizeCode = sizeCode;
        item.itemSizeDescription = itemSizeDes;
        item.itemStyleDescription = itemStyleDescription;
        item.itemStyleNumber = masterProduct ? masterProduct.getID() : "";
        item.itemType = itemType;
        item.taxProductCode = lineItem.taxClassID;

        lineItemObj.lineTotal = lineItem.getAdjustedGrossPrice().getDecimalValue().round(2).toString();
        lineItemObj.netPrice = lineItem.getAdjustedNetPrice().getDecimalValue().round(2).toString();
        lineItemObj.orderedQuantity = lineItem.getQuantityValue();
        lineItemObj.pickupType = pickupType;
        lineItemObj.shipNode = "";

        orderLines.push(lineItemObj);


    });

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
 * Build payment info object for fraud service payload
 * @param {dw.order.OrderPaymentInstrument} paymentInstrument
 * @returns {Object} payment information
 */
function getPaymentObject(order, paymentInstrument, authorization) {
    var PaymentApiConst = require("*/cartridge/scripts/PaymentAPIConstants");

    var authDetails = authorization && authorization.details ? authorization.details : {};
    var cardExpiryMonth = ("0" + paymentInstrument.getCreditCardExpirationMonth()).slice(-2);
    var cardExpiryYear = paymentInstrument.getCreditCardExpirationYear();
    var payment = {};

    payment.amount = order.getTotalGrossPrice().getDecimalValue().round(2).toString();
    payment.authAVSCode = authDetails ? authDetails.addressVerificationResultCode : "";
    payment.authCVVCode = authDetails ? authDetails.cvvResponseCode : "";
    payment.authResponseCode = authDetails ? authDetails.responseCode : "";
    payment.cardExpiryDate = cardExpiryMonth + "/" + cardExpiryYear;
    payment.payerEmail = order.getCustomerEmail();
    payment.paymentIdentifier = paymentInstrument.getCreditCardToken();
    payment.paymentIdentifierFormat = PaymentApiConst.PAYMENT_ID_FORMAT;
    payment.paymentMode = paymentInstrument.getPaymentMethod();

    return payment;
}

/**
 * Builds order information for fraud validation API payload
 * @param {Object} orderInfo
 * @param {dw.order.Order} order
 * @returns
 */
function getOrderInfo(orderInfo, order) {
    var server = require("server");
    var blackboxForm = server.forms.getForm("blackbox");
    var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
    var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
    var country = paymentApiAttributes && paymentApiAttributes.country ? paymentApiAttributes.country : "JP"; //default is JP
    var entryType = paymentApiAttributes && paymentApiAttributes.entryType ? paymentApiAttributes.entryType : "Web"; //default is Web
    var StringUtils = require("dw/util/StringUtils");
    var Calendar = require("dw/util/Calendar");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");

    orderInfo.orderNumber = order.getOrderNo();
    orderInfo.orderDate = StringUtils.formatCalendar(new Calendar(order.getCreationDate()), "yyyy-MM-dd HH:mm:ss");
    orderInfo.orderTotal = order.getTotalGrossPrice().getDecimalValue().round(2).toString();
    orderInfo.shippingMethod = paymentApiAttributes && paymentApiAttributes.shippingMethod ? paymentApiAttributes.shippingMethod : "Standard Shipping"; //default is Standard Shipping
    orderInfo.countryCode = country;
    orderInfo.entryType = entryType;
    orderInfo.enterpriseCode = brandHelper.isGAPBrand() ? "GOL_JP" : "BROL_JP";
    orderInfo.shipChargeAmount = order.getAdjustedShippingTotalNetPrice().getDecimalValue().round(2).toString();
    orderInfo.totalTaxAmount = order.getAdjustedMerchandizeTotalTax().add(order.getShippingTotalTax()).getDecimalValue().round(2).toString();

    //additionalData
    var additionalData = orderInfo.additionalData = {};
    additionalData.giftMessage = order.getDefaultShipment().getGiftMessage() || ""; //gift message is not implement, yet we fetch it. because it will be developed later.
    additionalData.promotionIds = getPromotionIDs([], order);

    //clientInfo
    var clientInfo = orderInfo.clientInfo = {};
    clientInfo.ipAddress = request.getHttpRemoteAddress();
    clientInfo.blackBoxId = blackboxForm.blackboxDeviceID.value;

    //orderLines
    orderInfo.orderLines = getOrderLines([], order);

    return orderInfo;
}

//Public functions
module.exports = {

    getRequestHeaders: function () {
        var APIConstants = require("*/cartridge/scripts/APIConstants");
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var headers = {
            "Content-Type": APIConstants.CONTENT_TYPE_JSON,
            "Accept": APIConstants.CONTENT_TYPE_JSON,
        };

        try {
            var accessToken = AuthHelper.getOAuthAccessToken();

            if (!accessToken) {
                Logger.error("Attempted to call {0} without access token", APIConstants.CC_FRAUD_CHECK_SERVICE);
            } else {
                headers.Authorization = "Bearer " + accessToken;
            }

        } catch (error) {
            Logger.error(error);
        }


        return headers;
    },

    /**
     * Returns the payload for the fraud validation API
     * @param {dw.order.Order} order
     * @returns {Object}
     */
    getFraudValidationRequestBody: function (order, authorization) {
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
        var customerFraudStatusHelper = require("*/cartridge/scripts/helpers/customerFraudStatusHelper");

        var paymentApiAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
        var customer = order.customer;
        //request object for fraud validation/check
        var fvReqBody = {};

        //header
        fvReqBody.header = paymentRequestDataHelper.getHeaders({}, order, paymentApiAttributes);


        //orderDetail
        var orderDetail = fvReqBody.orderDetail = {};

        //customer
        var customerObj = orderDetail.customer = {};
        var billingAddress = paymentRequestDataHelper.copyAddressToObject(order.billingAddress, order.getCustomerEmail());
        var shippingAddress = paymentRequestDataHelper.copyAddressToObject(order.defaultShipment.shippingAddress, order.getCustomerEmail());
        var sessionProfile = session.customer.profile;
        customerObj.firstName = sessionProfile && sessionProfile.firstName || billingAddress.firstName; //for logged in user get details from session profile else get it from billing address
        customerObj.lastName = sessionProfile && sessionProfile.lastName || billingAddress.lastName;
        customerObj.fraudStatus = customerFraudStatusHelper.getCustomerFraudStatus(order, customer);
        customerObj.specialCareFlag = paymentApiAttributes && paymentApiAttributes.specialCareFlag ? paymentApiAttributes.specialCareFlag : "N"; //default is N
        customerObj.externalId = paymentRequestDataHelper.getExternalCustomerID(customer);
        customerObj.createdDate = paymentRequestDataHelper.getExternalCustomerCreationDate(customer);
        customerObj.billingAddress = [billingAddress];
        customerObj.shippingAddress = [shippingAddress];
        customerObj.shippingAddressChange = false;

        //orderInfo
        orderDetail.orderInfo = getOrderInfo({}, order);

        var paymentInstrument = paymentRequestDataHelper.getCCPaymentInstrument(order);

        if (paymentInstrument) {
            //paymentTransactions
            var transactionID = paymentInstrument.getPaymentTransaction().getTransactionID();
            if (transactionID && transactionID !== "") {
                orderDetail.paymentTransactions = [{
                    paymentTransactionId: transactionID
                }];
            } else { // send payment details only when transaction id is empty
                //payments
                var payments = orderDetail.payments = [];
                payments.push(getPaymentObject(order, paymentInstrument, authorization));
            }
        }

        //auditData
        fvReqBody.auditData = paymentRequestDataHelper.getAuditData({}, order, paymentApiAttributes);

        return fvReqBody;
    }

};
