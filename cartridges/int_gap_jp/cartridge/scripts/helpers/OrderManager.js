"use strict";

/**
 * @module OrderManager
 * @description This module contains the functions to create and post order data to OMS.
 *
 * @requires dw.order.Order
 */

//API include
var StringUtils = require("dw/util/StringUtils");
var Calendar = require("dw/util/Calendar");
var HashMap = require("dw/util/HashMap");
var Money = require("dw/value/Money");
var Promotion = require("dw/campaign/Promotion");
var Discount = require("dw/campaign/Discount");
var PaymentInstrument = require("dw/order/PaymentInstrument");
var Site = require("dw/system/Site").getCurrent();

//Script include
var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
var JSONHelper = require("*/cartridge/scripts/helpers/json");
var preferences = require("*/cartridge/scripts/helpers/preference");
var object = require("*/cartridge/scripts/util/object");
var formatUtil = require("*/cartridge/scripts/util/formatting");
var priceBookUtil = require("*/cartridge/scripts/util/priceBookUtil");
var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
var pricingHelper = require("*/cartridge/scripts/helpers/pricing");

/**
 * @function getAuthValidationCode
 *
 * @description Returns the validation code from the given payment authorization object.
 * @param {Object} transactionDetails
 * @returns
 */
function getAuthValidationCode(transactionDetails) {
    var validationCodeKey = Object.keys(transactionDetails).filter(function (key) {
        return key.toLowerCase().indexOf("validationcode") > -1;
    });

    return validationCodeKey.length ? transactionDetails[validationCodeKey[0]] : "";
}

/**
 * @constructor OrderManager
 *
 * @description
 * Creates OMS order model from the given order
 * @param {dw.order.Order} order
 * @returns {OrderManager}
 */
function OrderManager(order) {
    var Logger = require("dw/system/Logger").getLogger("Checkout", "OMSOrderManager");
    var Enums = require("*/cartridge/scripts/helpers/enum");
    var PaymentAPIConstants = require("*/cartridge/scripts/PaymentAPIConstants");
    var PaymentAPIAttributes = paymentRequestDataHelper.getPaymentApiAttributes(order);
    var brandCodeMap = preferences.getValue("brandCodeMap");

    var emailAddress = order.getCustomerEmail();
    // If customer email not found in the order
    // try to get it from the customer profile associated with the order
    if (!emailAddress || emailAddress === "undefined") {
        var customer = order.getCustomer();
        emailAddress = customer && customer.profile ? customer.profile.email : "";

        require("dw/system/Transaction").wrap(function () { //  Update order email address as well
            order.setCustomerEmail(emailAddress);
        });
    }

    this.dwOrder = order;
    this.dwAllProductLines = order.getAllProductLineItems().toArray();
    this.dwShipments = order.shipments.toArray();
    this.dwPaymentInstruments = order.paymentInstruments.toArray();
    this.dwBillingAddress = order.getBillingAddress();
    this.dwShippingAddress = order.getDefaultShipment().getShippingAddress();
    this.customerEmail = emailAddress;

    this.apiAttributes = Object.assign(PaymentAPIAttributes, PaymentAPIConstants);
    this.orderAttrs = Enums.Order;
    this.pricingAttr = Enums.Pricing;
    this.promotionsAttr = Enums.Promotions;
    this.paymentStatus = Enums.PaymentStatus;
    this.brandCodes = JSONHelper.parse(brandCodeMap);
    this.defaultBrandCode = Enums.Brand.BRAND_CODE_DEFAULT;
    this.fraudValidation = Enums.CC_FRAUD_VALIDATION_CODE;
    this.logger = {
        error: function (err) {
            Logger.error("\rError while submitting order ({0}) to OMS" +
                         "\r{1} : {2}", order.orderNo, err.message, err.stack);
        }
    };

    return this;
}

// extended methods
OrderManager.prototype = {
    /**
     * @method placeOrder
     * @memberof module:helpers/OrderManager
     * @description
     * This method creates the new order data in OMS by calling the OMS service
     * @returns {Object}
     */
    placeOrder: function () {
        try {
            var OMSService = require("*/cartridge/scripts/services/OrderManagementService");
            var orderData = this.createOrderData();

            // Validate first name and last name in shipping address
            if (!orderData.shippingAddress || !orderData.shippingAddress.firstName || !orderData.shippingAddress.lastName) {
                return {
                    error: "firstname and lastname are required in the shipping address",
                };
            }
            // Validate first name and last name in billing address
            if (!orderData.billingAddress ||!orderData.billingAddress.firstName || !orderData.billingAddress.lastName) {
                return {
                    error: "firstname and lastname are required in the billing address",
                };
            }

            // Validate country code in shipping address
            var order = this.dwOrder;
            var shippingAddress = order.getDefaultShipment().getShippingAddress();
            if (shippingAddress && shippingAddress.countryCode.value !== "JP") {
                this.logger.error("Order export failed due to invalid country code in shipping address");
                return {
                    error: "Order export failed due to invalid country code in shipping address"
                };
            }

            return OMSService.postOrder(this.dwOrder.getOrderNo(), orderData);
        } catch (error) {
            this.logger.error(error);

            return {
                error: error
            };
        }
    },

    /**
     * @method createOrderData
     *
     * @description This method creates the order data object to be sent to the OMS.
     * @returns {Object} orderData
     */
    createOrderData: function () {
        var orderData = {};

        orderData.orderHeader = this.getOrderHeader();
        var customerID;
        // here the below code is not valid always for Apple Pay
        if (this.dwOrder.custom.applePayOrder === "yes") {
            customerID = this.dwOrder.custom.externalCustomerID;
        } else {
            customerID = paymentRequestDataHelper.getExternalCustomerID(this.dwOrder.customer, this.dwOrder);
        }
        if (null === customerID || !customerID) {
            customerID = this.getGuestCustomerId();
        }
        orderData.customer = {
            externalCustomerId: customerID,
        };
        orderData.customerTracking = {
            webSessionId: session.getSessionID()
        };
        orderData.promotions = this.getHeaderPromotions();
        orderData.lines = this.getProductLines();
        orderData.headerPriceInfo = this.getHeaderPriceInfo();
        orderData.shipmentPreference = this.getShipmentPreference();
        orderData.shippingAddress = paymentRequestDataHelper.copyAddressToObject(this.dwShippingAddress, this.customerEmail, "email", session.custom.shippingAddressPrefecture, null, this.dwOrder.custom.applePayOrder);
        orderData.billingAddress = paymentRequestDataHelper.copyAddressToObject(this.dwBillingAddress, this.customerEmail, "email", session.custom.billingAddressPrefecture, this.dwShippingAddress.phone, this.dwOrder.custom.applePayOrder);
        orderData.payment = this.getPaymentInfo();

        return orderData;

    },

    /**
     * @method getOrderHeader
     *
     * @description This method creates an object with standard order header information.
     * @returns {Object} header
     */
    getOrderHeader: function () {
        var header = {};
        var orderDateCal = new Calendar(this.dwOrder.getCreationDate());
        orderDateCal.setTimeZone(Site.timezone);

        try {
            header.orderNumber = this.dwOrder.getOrderNo();
            header.orderType = this.orderAttrs.ORDER_TYPE_SALES;
            header.orderDate = StringUtils.formatCalendar(orderDateCal, "yyyy-MM-dd'T'HH:mm:ssZ");
            header.marketCode = this.apiAttributes.marketCode;
            header.brandCode = this.dwOrder.custom.brandCode || this.defaultBrandCode;
            header.channelCode = this.apiAttributes.CHANNEL;
            header.orderInvoiceCurrencyCode = this.apiAttributes.CURRENCY;
            header.countryCode = Site.getCustomPreferenceValue("countryCode").value;
            header.localeCode = this.dwOrder.getCustomerLocaleID();
            header.originatingClientApplication = this.orderAttrs.ORIGINATING_CLIENT_APP;
            header.guestCheckout = session.privacy.isGuestCheckout || false;
            header.taxApplied = true;
            header.orderPurpose = this.orderAttrs.ORDER_PURPOSE;
            header.vatInclusivePrices = true;
            header.lineOfBusiness = this.orderAttrs.LINE_OF_BUSINESS;
            header.originatingDeviceInteraction = this.orderAttrs.ORIGINATING_DEVICE_INTERACTION;
            header.enteredBy = this.orderAttrs.ORIGINATING_CLIENT_APP;
            header.fraudValidationStatus = this.dwPaymentInstruments[0] && this.dwPaymentInstruments[0].paymentTransaction && "custom" in this.dwPaymentInstruments[0].paymentTransaction && "fraudValidationCode" in this.dwPaymentInstruments[0].paymentTransaction.custom
                ? this.dwPaymentInstruments[0].paymentTransaction.custom.fraudValidationCode : this.fraudValidation.NotValidated;

        } catch (error) {
            this.logger.error(error);
        }

        return header;
    },

    /**
     * @method getProductLines
     *
     * @description This method iterates through all the product line items of the order
     *              and build the new object with info required for the API call
     * @returns {Array} productLines
     */
    getProductLines: function () {
        var productLines = [];
        var lineNumber = 1; //initial value

        for (var pli of this.dwAllProductLines) {
            var proratedLineCharges = this.getProratedLineCharges(pli);
            var proratedTaxLines = [];
            if ("proratedTaxLines" in pli.custom && !empty(pli.custom.proratedTaxLines)) {
                proratedTaxLines = JSONHelper.parse(pli.custom.proratedTaxLines);
            }

            var quantities = proratedLineCharges.length > 0 ? proratedLineCharges.length : pli.quantityValue;

            for (var i = 0; i < quantities; i++) {
                var productLine = {};
                var proratedLineCharge = proratedLineCharges.length > 0 ? proratedLineCharges[i] : null;
                productLine.lineNumber = lineNumber;
                productLine.orderedQuantity = 1;
                productLine.intentionalBackorder = false; // true for backorder. Setting it to default for OMS API
                productLine.eligibleReturnLocationCode = preferences.getValue("eligibleReturnLocationCode") || "";
                productLine.parentLine = false;

                productLine.product = this.getProductInfo(pli);

                productLine.linePriceInfo = this.getLinePriceInfo(pli, proratedLineCharge, proratedTaxLines[i]);

                productLines.push(productLine);
                lineNumber++;
            }
        }

        return productLines;
    },

    /**
     * @method getProductInfo
     *
     * @description Gets the basic product info of the productLineitem
     * @param {dw.order.ProductLineItem} pli
     * @returns {Object}
     */
    getProductInfo: function (pli) {
        try {
            var lineProduct = pli.product;
            var variationModel = lineProduct.getVariationModel();
            var lineDesc = lineProduct.shortDescription ? lineProduct.shortDescription.toString().substr(0, 100) : "";
            var lineStyleNumber = lineProduct.variant ? variationModel.master.ID : pli.productID;
            var brandCode = this.brandCodes[lineProduct.brand] || this.defaultBrandCode;

            // Get color, size and size2 attribute values from variation attribute if available or fall backs to custom attribute value
            var colorValue = productHelper.getProductVariationValue(lineProduct, "color");
            var sizeValue = productHelper.getProductVariationValue(lineProduct, "size");
            var size2Value = productHelper.getProductVariationValue(lineProduct, "size2");

            var itemDesc = sizeValue + " " + size2Value;

            return {
                description: lineDesc,
                brandCode: brandCode,
                itemType: object.getAttributeValue(lineProduct, "gapIncItemType") || this.orderAttrs.ITEM_TYPE_MERCH,
                itemSizeCode: object.getAttributeValue(lineProduct, "gapIncItemSizeCode") || "0",
                itemStyleNumber: lineStyleNumber,
                itemSkuNumber: pli.getProductID(),
                taxCode: pli.getTaxClassID(),
                itemGiftWrappable: object.getAttributeValue(lineProduct, "gapIncItemGiftWrappable") || false,
                itemIsHazmat: object.getAttributeValue(lineProduct, "gapIncItemIsHazmat") || false,
                shippingChargeApplicable: true,
                upcCode: lineProduct.getUPC(),
                itemColorDescription: {
                    ja_JP: (colorValue).substring(0, 100)
                },
                itemDescription: {
                    ja_JP: lineProduct.name
                },
                itemSizeDescription: {
                    ja_JP: itemDesc.substring(0, 100)
                }
            };

        } catch (error) {
            this.logger.error(error);

            return {};
        }
    },

    /**
     * @method getLinePriceInfo
     *
     * @description This method gets the price info of the line item. Ex: retail price, sale price, discounts and tax etc.,
     * @param {dw.order.ProductLineItem} pli
     * @returns {Object}
     */
    getLinePriceInfo: function (pli, proratedLineCharge, taxLine) {
        try {
            var currencyCode = this.dwOrder.getCurrencyCode();

            var applicablePriceBooks = priceBookUtil.getApplicablePriceBooks(pli.product.brand);
            var salePricebook = applicablePriceBooks.salePricebook || {};
            var listPricebook = applicablePriceBooks.listPricebook || {};

            var priceModel = pli.product.priceModel;

            var fromPromotionPricebook = pricingHelper.fromPromotionPricebook(priceModel);
            var fromMarkdownPricebook = pricingHelper.fromMarkdownPricebook(priceModel);

            // Unit price of the product for the sale pricebook
            var unitSalePrice = priceModel.getPriceBookPrice(salePricebook.ID);

            // Unit price of the product for the list/markdown pricebook
            var unitStandardPrice = priceModel.getPriceBookPrice(listPricebook.ID);

            var priceType = "";

            // Determines the price type based on the unit price of the product line item
            switch (true) {
                case fromPromotionPricebook:
                    priceType = this.pricingAttr.PRICE_TYPE_PROMOTION;
                    break;
                case fromMarkdownPricebook:
                    priceType = this.pricingAttr.PRICE_TYPE_MARKDOWN;
                    break;
                default:
                    priceType = this.pricingAttr.PRICE_TYPE_REGULAR;
                    break;
            }

            var currentPriceValue = proratedLineCharge.currentPrice;
            var currentPrice = new Money(currentPriceValue, currencyCode);
            var taxAmount, taxBasisAmount, unitTax, uniTaxBasis;

            if (taxLine) {
                unitTax = taxLine.unitTax;
                uniTaxBasis = taxLine.unitTaxable;
                taxAmount = new Money(unitTax, currencyCode);
                taxBasisAmount = new Money(uniTaxBasis, currencyCode);
            } else {
                unitTax = proratedLineCharge.tax;
                uniTaxBasis = Math.floor(pli.getTaxBasis().decimalValue.multiply(100) / pli.quantityValue) / 100;
                taxAmount = new Money(unitTax, currencyCode);
                taxBasisAmount = new Money(uniTaxBasis, currencyCode).subtract(taxAmount);
            }

            return {
                currentPrice: formatUtil.formatMoneyValue(currentPrice),
                retailPrice: unitSalePrice ? formatUtil.formatMoneyValue(unitSalePrice) : formatUtil.formatMoneyValue(unitStandardPrice),
                currentPriceType: priceType,
                lineCharge: proratedLineCharge.lineCharges,
                lineTax: [{
                    chargeCategory: this.pricingAttr.CHARGE_CATEGORY_PRICE,
                    chargeName: this.pricingAttr.CHARGE_CATEGORY_PRICE,
                    taxName: this.pricingAttr.TAX_TYPE_VAT,
                    taxPercentage: (pli.getTaxRate() * 100),
                    unitTaxAmount: formatUtil.formatMoneyValue(taxAmount),
                    unitTaxableAmount: formatUtil.formatMoneyValue(taxBasisAmount),
                    unitTaxAmountInLocalCurrency: formatUtil.formatMoneyValue(taxAmount),
                    localCurrencyCode: currencyCode.toString(),
                    localCurrencyConversionRate: 1
                }]
            };

        } catch (error) {
            this.logger.error(error);

            return {};
        }
    },

    /**
     * @method getLineCharge
     *
     * @description This method gets promotion/discounts info for the line item
     * @param {dw.order.ProductLineItem} lineItem
     * @returns {Object}
     */
    getProratedLineCharges: function (lineItem) {
        var proratedLineCharges = [];

        var currencyCode = this.dwOrder.getCurrencyCode();
        var quantity = lineItem.quantityValue;

        var proratedPriceAdjustmentPrices = lineItem.getProratedPriceAdjustmentPrices();
        var discountPortionsMap = new HashMap();
        var discountPortionsIncrMap = new HashMap();

        if (proratedPriceAdjustmentPrices != null && proratedPriceAdjustmentPrices.length > 0) {

            var adjustedDiscountAmount, adjustedDiscount, adjustedDiscountIncr, discountIncr;
            var proratedPriceAdjustments = proratedPriceAdjustmentPrices.keySet().toArray();

            for (var pa of proratedPriceAdjustments) {
                //get the individual promotion's adjustment amount
                adjustedDiscountAmount = proratedPriceAdjustmentPrices.get(pa);

                //get the line level and the incremental amounts for this discount
                adjustedDiscount = new Money(Math.floor(adjustedDiscountAmount * 100 / quantity) / 100, currencyCode);
                adjustedDiscountIncr = new Money(adjustedDiscountAmount - adjustedDiscount * quantity, currencyCode);

                //update the maps
                discountPortionsMap.put(pa, adjustedDiscount);
                discountPortionsIncrMap.put(pa, adjustedDiscountIncr);
            }
        }

        var priceItem = Math.floor(lineItem.price.decimalValue.multiply(100) / quantity) / 100;
        var tax = Math.floor(lineItem.getTax().decimalValue.multiply(100) / quantity) / 100;
        var pricePortion = new Money(priceItem, currencyCode);
        var taxPortion = new Money(tax, currencyCode);
        var pricePortionIncr = lineItem.price.subtract(pricePortion.multiply(quantity));
        var taxPortionIncr = lineItem.getTax().subtract(taxPortion.multiply(quantity));

        // Determines unit price adjustment price
        for (var j = 0; j < quantity; j++) {
            var unitProratedPrice = {};
            unitProratedPrice.currentPrice = pricePortion.value;
            unitProratedPrice.tax = taxPortion.value;
            unitProratedPrice.lineCharges = [];
            var priceAdjustments = discountPortionsMap.keySet().toArray();

            for (var priceAdjustment of priceAdjustments) {

                var discount = discountPortionsMap.get(priceAdjustment);
                var lineChargePerUnit = discount;

                // if it's the last item, handle the extra rounding.
                if (j == quantity - 1) {
                    discountIncr = discountPortionsIncrMap.get(priceAdjustment);
                    lineChargePerUnit = new Money(lineChargePerUnit.value + discountIncr.value, currencyCode);
                    unitProratedPrice.currentPrice = pricePortion.value + pricePortionIncr.value;
                    unitProratedPrice.tax = taxPortion.value + taxPortionIncr.value;
                }

                var lineCharge = {};
                var chargeCategory = "";
                var discountType = "";
                var promotion = priceAdjustment.getPromotion();
                var promotionID = priceAdjustment.getPromotionID() || "";
                var promotionName = promotion && promotion.getName() || "";
                var promotionDescription = promotion && promotion.getCalloutMsg() || "";

                // Checks if promotion is a product class promotion, then charge category is LineDiscount, otherwise Discount
                if (promotion && promotion.getPromotionClass() == Promotion.PROMOTION_CLASS_PRODUCT) {
                    chargeCategory = this.pricingAttr.CHARGE_CATEGORY_LINE_DISCOUNT;
                } else {
                    chargeCategory = this.pricingAttr.CHARGE_CATEGORY_DISCOUNT;
                }

                if (priceAdjustment.appliedDiscount) {

                    //Determines the applied discount type
                    switch (priceAdjustment.appliedDiscount.getType()) {
                        case Discount.TYPE_PERCENTAGE:
                        case Discount.TYPE_PERCENTAGE_OFF_OPTIONS:
                        case Discount.TYPE_FREE:
                        case Discount.TYPE_FREE_SHIPPING:
                            discountType = this.promotionsAttr.DISCOUNT_TYPE_PCTOFF;
                            break;
                        case Discount.TYPE_AMOUNT:
                        case Discount.TYPE_TOTAL_FIXED_PRICE:
                        case Discount.TYPE_FIXED_PRICE:
                        case Discount.TYPE_PRICEBOOK_PRICE:
                        case Discount.TYPE_FIXED_PRICE_SHIPPING:
                            discountType = this.promotionsAttr.DISCOUNT_TYPE_DOLLOFF;
                            break;
                        case Discount.TYPE_BONUS:
                        case Discount.TYPE_BONUS_CHOICE:
                            discountType = this.promotionsAttr.DISCOUNT_TYPE_MUPS;
                            break;
                    }
                }

                var awardId = !empty(promotion) && "awardID" in promotion.custom
                    && !empty(promotion.custom.awardID) ? promotion.custom.awardID.toString() : promotionID;

                lineCharge.chargeCategory = chargeCategory;
                lineCharge.chargeId = awardId.length > 9 ? awardId.substring(0, 9) : awardId;
                lineCharge.chargeName = promotionName.length > 40 ? promotionName.substring(0, 40) : promotionName;
                lineCharge.chargeDesc = empty(promotionDescription) ? "" : (!empty(promotionDescription.markup) && promotionDescription.markup.length > 200
                    ? promotionDescription.markup.substring(0, 200) : promotionDescription.markup);
                lineCharge.awardId = awardId;
                lineCharge.chargePerUnit = Math.abs(lineChargePerUnit.value);
                lineCharge.discountType = discountType;

                unitProratedPrice.lineCharges.push(lineCharge);
            }

            proratedLineCharges.push(unitProratedPrice);
        }

        return proratedLineCharges;
    },

    /**
     * @method getHeaderPriceInfo
     *
     * @description This method gets the shipping charge and and tax for the order
     * @returns {Object}
     */
    getHeaderPriceInfo: function () {
        var headerPrice = {};
        var headerTaxes = [];
        var thisObj = this;

        try {
            var apiOrder = this.dwOrder;

            // Shipping Charge
            headerPrice.headerCharges = [{
                chargeAmount: formatUtil.formatMoneyValue(apiOrder.getAdjustedShippingTotalGrossPrice()),
                chargeCategory: thisObj.pricingAttr.CHARGE_CATEGORY_SHIP_AND_HANDLE,
                chargeName: thisObj.pricingAttr.CHARGE_CATEGORY_SHIP_AND_HANDLE
            }];

            // Shipping Line taxes
            for (var shipment of this.dwShipments) {
                var shippingLineItems = shipment.getShippingLineItems().toArray();

                for (var shippingLineItem of shippingLineItems) {
                    var taxableAmount = new Money(0, apiOrder.currencyCode);
                    var taxAmount = new Money(0, apiOrder.currencyCode);
                    var grossPrice = shippingLineItem.adjustedGrossPrice;

                    if (grossPrice.isAvailable() && grossPrice.valueOrNull != 0) {
                        taxableAmount = shippingLineItem.adjustedNetPrice;
                        taxAmount = shippingLineItem.tax;
                    }

                    headerTaxes.push({
                        chargeCategory: thisObj.pricingAttr.CHARGE_CATEGORY_SHIP_AND_HANDLE,
                        chargeName: thisObj.pricingAttr.CHARGE_CATEGORY_SHIP_AND_HANDLE,
                        taxName: thisObj.pricingAttr.TAX_TYPE_VAT,
                        taxAmount: formatUtil.formatMoneyValue(taxAmount),
                        taxPercentage: 0.00,
                        taxableAmount: formatUtil.formatMoneyValue(taxableAmount)
                    });
                }
            }

            headerPrice.headerTaxes = headerTaxes;

        } catch (error) {
            this.logger.error(error);
        }

        return headerPrice;
    },

    /**
     * @method getHeaderPromotions
     *
     * @description Returns all the promotions(including line item promotions) applied to the order
     * @returns {Array}
     */
    getHeaderPromotions() {
        var promotionMap = new HashMap();
        var headerPromotions = [];
        try {
            // header level price adjustments
            var orderPriceAdjustments = this.dwOrder.getPriceAdjustments().toArray();
            var shippingPriceAdjustments = this.dwOrder.getAllShippingPriceAdjustments().toArray();

            // order level promotions
            for (var orderPriceAdjust of orderPriceAdjustments) {
                this.getPromotionData(orderPriceAdjust, promotionMap);
            }

            // shipping level promotions
            for (var shippingPriceAdjust of shippingPriceAdjustments) {
                this.getPromotionData(shippingPriceAdjust, promotionMap);
            }

            // product level promotions
            for (var lineItem of this.dwAllProductLines) {
                var lineItemPriceAdjustments = lineItem.getPriceAdjustments().toArray();

                for (var linePriceAdjust of lineItemPriceAdjustments) {
                    this.getPromotionData(linePriceAdjust, promotionMap);
                }
            }

            var promotionList = promotionMap.values();

            for (let i = 0; i < promotionList.length; i++) {
                headerPromotions.push(promotionList[i]);
            }

        } catch (error) {
            this.logger.error(error);
        }

        return headerPromotions;
    },

    /**
     * @method getPromotionData
     *
     * @description
     * @param {dw.order.PriceAdjustment} priceAdjustment
     * @param {HashMap} promotionMap
     */
    getPromotionData: function (priceAdjustment, promotionMap) {
        try {
            var promoID = priceAdjustment.promotionID;
            var promotion = priceAdjustment.getPromotion();

            // checks if the promotion already in the map, if so then increment award amount
            if (promotionMap.containsKey(promoID)) {
                var promo = promotionMap.get(promoID);
                var currencyCode = this.dwOrder.getCurrencyCode();
                var currentTotal = new Money(promo.awards[0].awardAmount, currencyCode);
                var paPrice = new Money(Math.abs(priceAdjustment.price.value), currencyCode);
                var newTotal = currentTotal.add(paPrice);
                promo.awards[0].awardAmount = Math.abs(newTotal.value);

            } else {
                var awardType = "";

                if (priceAdjustment.appliedDiscount) {

                    // Determines the award type based on the applied discount tye
                    switch (priceAdjustment.appliedDiscount.getType()) {
                        case Discount.TYPE_PERCENTAGE:
                        case Discount.TYPE_PERCENTAGE_OFF_OPTIONS:
                        case Discount.TYPE_FREE:
                            awardType = this.promotionsAttr.DISCOUNT_TYPE_PERCENT_OFF;
                            break;
                        case Discount.TYPE_AMOUNT:
                        case Discount.TYPE_TOTAL_FIXED_PRICE:
                            awardType = this.promotionsAttr.DISCOUNT_TYPE_DOLLAR_OFF;
                            break;
                        case Discount.TYPE_FIXED_PRICE:
                        case Discount.TYPE_PRICEBOOK_PRICE:
                            awardType = this.promotionsAttr.DISCOUNT_TYPE_FIXED_PRICE;
                            break;
                        case Discount.TYPE_FREE_SHIPPING:
                        case Discount.TYPE_FIXED_PRICE_SHIPPING:
                            awardType = this.promotionsAttr.DISCOUNT_TYPE_SHIPPING_UPGRADE;
                            break;
                        case Discount.TYPE_BONUS:
                        case Discount.TYPE_BONUS_CHOICE:
                            awardType = this.promotionsAttr.DISCOUNT_TYPE_GIFT_WITH_PURCHASE;
                            break;
                    }
                }

                var callOutMessage = promotion ? promotion.getCalloutMsg() : "";

                // Awards/Discounts applied
                var awards = [{
                    awardId :  !empty(promotion) && "awardID" in promotion.custom
                                && !empty(promotion.custom.awardID) ? promotion.custom.awardID.toString() : promoID,
                    awardType : awardType,
                    awardDescription : callOutMessage ? callOutMessage.toString() : "",
                    awardAmount : Math.abs(priceAdjustment.getPriceValue()),
                    awardApplied: priceAdjustment.getAppliedDiscount() != null
                }];

                var promos = {};

                promos.promotionDescription = callOutMessage ? callOutMessage.toString() : "";
                promos.promotionApplied = true;
                promos.promotionReasonCode = this.promotionsAttr.PROMO_REASON_CODE_QUALIFIED;
                promos.awards = awards;

                // Applied coupons
                if (priceAdjustment.isBasedOnCoupon()) {
                    var couponCode = priceAdjustment.couponLineItem.couponCode;
                    promos.promotionCode = couponCode.length > 19 ? couponCode.substring(0, 19) : couponCode;
                }

                promotionMap.put(promoID, promos);
            }

        } catch (error) {
            this.logger.error(error);
        }
    },

    /**
     * @method getShipmentPreference
     *
     * @description Creates an object with the shipping method attributes
     * @returns {Object}
     */
    getShipmentPreference: function () {
        var shipmentPreferences = preferences.getValue("shipmentPreferences");
        var shipmentSettings = JSONHelper.parse(shipmentPreferences);

        var defaultShipment = this.dwOrder.getDefaultShipment();
        var shippingMethodID = defaultShipment.shippingMethodID || this.orderAttrs.SHIPPING_METHOD_STANDARD;
        var shippingMethodName = this.apiAttributes.shippingMethod;

        return Object.assign(shipmentSettings[shippingMethodID], {
            shipMethod: defaultShipment.shippingMethod ? defaultShipment.shippingMethod.displayName : shippingMethodName
        });
    },

    /**
     * @method getPaymentInfo
     *
     * @description This method gets payment card and authorizations details for the order
     * @returns {Object}
     */
    getPaymentInfo: function () {
        var paymentInfo = {}, creditcards = [], transactions = [];

        try {
            // CC Payment Instrument
            // var BasketMgr = require('dw/order/BasketMgr');
            // var currentBasket = BasketMgr.createBasketFromOrder(this.dwOrder);
            // var orderrr = this.dwOrder;
            var ccPaymentInstruments;
            var applePayPaymentInst = this.dwOrder.getPaymentInstruments(PaymentInstrument.METHOD_DW_APPLE_PAY);
            if (this.dwOrder.custom.applePayOrder === "yes" && applePayPaymentInst.length > 0) {
                ccPaymentInstruments = applePayPaymentInst.toArray();
            } else {
                ccPaymentInstruments = applePayPaymentInst && applePayPaymentInst.length > 0 ? applePayPaymentInst.toArray() : this.dwOrder.getPaymentInstruments(PaymentInstrument.METHOD_CREDIT_CARD).toArray();
            }

            for (var currentPaymentInstrument of ccPaymentInstruments) {
                var paymentTransaction = currentPaymentInstrument.getPaymentTransaction();
                var paymentGatewayResponse = JSONHelper.parse(paymentTransaction.custom.ccAuthResponse);

                // If Auth call throws error or in case of timeout, send basic details for reauthorization
                if (empty(paymentGatewayResponse) || empty(paymentGatewayResponse.auth_response.authorizations)) {
                    if (this.dwOrder.custom.applePayOrder !== "yes") {
                        var failedAuthCard = {
                            cardIdentifier: currentPaymentInstrument.creditCardToken,
                            cardIdentifierFormat: require("*/cartridge/scripts/PaymentAPIConstants").PAYMENT_ID_FORMAT,
                            cardHolderName: currentPaymentInstrument.creditCardHolder,
                            expiryMonth: StringUtils.formatNumber(currentPaymentInstrument.creditCardExpirationMonth, "00"),
                            expiryYear: currentPaymentInstrument.creditCardExpirationYear,
                            cardType: paymentRequestDataHelper.getGapCreditCardType(PaymentInstrument, currentPaymentInstrument.creditCardType),
                            displayCode: currentPaymentInstrument.creditCardNumberLastDigits,
                            paymentStatus: this.paymentStatus.SOFTDECLINE,
                            creditCardAuthorization:  [
                                {
                                    "requestedAmount": paymentTransaction.amount.value
                                }
                            ]
                        };
                        creditcards.push(failedAuthCard);
                        paymentInfo.creditCards = creditcards;
                    }
                } else {
                    var authHeader = paymentGatewayResponse.auth_response;
                    var paymentAuthorization;
                    if (this.dwOrder.custom.applePayOrder === "yes") {
                        paymentAuthorization = paymentGatewayResponse.auth_response.authorizations.apple_pay;
                    } else {
                        paymentAuthorization = paymentGatewayResponse.auth_response.authorizations.apple_pay ? paymentGatewayResponse.auth_response.authorizations.apple_pay : paymentGatewayResponse.auth_response.authorizations.credit_cards[0];
                    }
                    var paymentStatus = !empty(authHeader.result) && authHeader.result == this.paymentStatus.SOFTDECLINE
                        ? this.paymentStatus[authHeader.result] : (paymentAuthorization.status || this.paymentStatus.ERROR);
                    var transactionGuid = paymentAuthorization.payment_transaction_guid;
                    var Transaction;
                    if (this.dwOrder.custom.applePayOrder === "yes") {
                        Transaction = {
                            id : transactionGuid,
                            status : paymentAuthorization.details.response_code
                        };
                        transactions.push(Transaction);
                        paymentInfo.transactions = transactions;
                    } else {
                        if (paymentGatewayResponse.auth_response.authorizations.apple_pay) {
                            Transaction = {
                                id : transactionGuid,
                                status : paymentAuthorization.details.response_code
                            };
                            transactions.push(Transaction);
                            paymentInfo.transactions = transactions;
                        } else {
                            var requestedAmount = paymentTransaction.amount.value;
                            // payment card/payment instrument details
                            var creditcard = {
                                cardIdentifier: paymentAuthorization.payment_identifier,
                                cardIdentifierFormat: paymentAuthorization.payment_identifier_format,
                                cardHolderName: currentPaymentInstrument.creditCardHolder,
                                expiryMonth: StringUtils.formatNumber(currentPaymentInstrument.creditCardExpirationMonth, "00"),
                                expiryYear: currentPaymentInstrument.creditCardExpirationYear,
                                cardType: paymentAuthorization.card_type || paymentRequestDataHelper.getGapCreditCardType(PaymentInstrument, currentPaymentInstrument.creditCardType),
                                displayCode: currentPaymentInstrument.creditCardNumberLastDigits,
                                paymentStatus: (this.paymentStatus[paymentStatus] || this.paymentStatus.DECLINED),
                                creditCardAuthorization: this.getCreditCardAuthorization(paymentAuthorization, requestedAmount)
                            };
        
                            creditcards.push(creditcard);
        
                            if (!empty(transactionGuid)) {
                                var transaction = {};
                                transaction.id = transactionGuid;
                                transaction.status = paymentStatus;
        
                                transactions.push(transaction);
                            }
                            paymentInfo.creditCards = creditcards;
                
                            // paymemnt transactions info
                            if (transactions.length > 0) {
                                paymentInfo.transactions = transactions;
                            }
                        }
                    }
                }
            }


        } catch (error) {
            this.logger.error(error);
        }

        return paymentInfo;
    },

    // get credit card payment authorization details
    // @param {Object} paymentAuthorization - payment authorization object
    // @return {Object} - payment authorization details
    getCreditCardAuthorization: function (paymentAuthorization, requestedAmount) {
        var authorizations = [];
        var ccAuth = {};

        try {
            if (!empty(paymentAuthorization)) {
                var transactionGuid = paymentAuthorization.payment_transaction_guid;
                var transactionDetails = paymentAuthorization.details || {};

                if (!empty(transactionDetails) && !empty(transactionDetails.response_code)) {
                    ccAuth.authorizationStatusCode = transactionDetails.response_code;
                }

                if (!empty(transactionDetails) && !empty(transactionDetails.authorization_code)) {
                    ccAuth.authorizationId = transactionDetails.authorization_code;
                }

                if (!empty(transactionDetails) && !empty(transactionDetails.address_verification_result_code)) {
                    ccAuth.avsResponse = transactionDetails.address_verification_result_code;
                }

                if (!empty(transactionDetails) && !empty(transactionDetails.authorization_expiry_date)) {
                    ccAuth.authExpirationDate = transactionDetails.authorization_expiry_date;
                }

                if (!empty(transactionDetails) && !empty(transactionDetails.transaction_date_time)) {
                    ccAuth.authDateTime = transactionDetails.transaction_date_time;
                }

                if (!empty(transactionDetails) && !empty(transactionDetails.cvv_response_code)) {
                    ccAuth.cvvResponse = transactionDetails.cvv_response_code;
                }

                if (!empty(requestedAmount)) {
                    ccAuth.requestedAmount = requestedAmount.toString();
                }

                if (!empty(paymentAuthorization.auth_amount)) {
                    ccAuth.processedAmount = paymentAuthorization.auth_amount;
                }

                if (!empty(transactionDetails) && !empty(transactionDetails.aci)) {
                    ccAuth.serviceCode = transactionDetails.aci;
                }

                if (!empty(transactionDetails) && !empty(transactionDetails.transaction_number)) {
                    ccAuth.transactionId = transactionDetails.transaction_number;
                }

                if (!empty(transactionDetails)) {
                    var validationCode = getAuthValidationCode(transactionDetails);
                    ccAuth.validationCode = validationCode;
                }

                if (!empty(transactionGuid)) {
                    ccAuth.transactionGUID = transactionGuid;
                }
            }
        } catch (error) {
            this.logger.error(error);
        }

        authorizations.push(ccAuth);

        return authorizations;
    },

    /**
     * @method getGuestCustomerId
     * @memberof module:helpers/OrderManager
     * @description
     * This method creates/retireves Guest customer Id
     * @returns {Object}
     */
    getGuestCustomerId: function () {
        try {
            var Enums = require("*/cartridge/scripts/helpers/enum");
            var AuthHelper = require("*/cartridge/scripts/login/auth");
            var guestInfo = {
                emailAddress: this.customerEmail,
                firstName: this.dwShippingAddress.firstName,
                lastName: this.dwShippingAddress.lastName,
                nickname: "",
                registrationBrand: this.dwOrder.custom.brandCode || this.defaultBrandCode,
                marketCode: this.apiAttributes.marketCode,
                accountType: Enums.Customer.ACCOUNT_TYPE_GUEST,
            };

            var httpResponse = AuthHelper.createProfile(guestInfo);
            var response = JSON.parse(httpResponse.response);
            if (httpResponse.error && httpResponse.responseCode == 409) {
                var errorJSON = JSONHelper.parse(httpResponse.error.message);

                // checks if profile already exists based on error code and continue checkout, else return error
                if (!empty(errorJSON) && errorJSON.errorCode != Enums.Customer.ERROR_CODE_PROFILE_EXISTS) {
                    this.logger.error(errorJSON);
                } else if (!empty(errorJSON) && errorJSON.errorCode == Enums.Customer.ERROR_CODE_PROFILE_EXISTS) {
                    return errorJSON.moreInfo;
                }
            } else if (httpResponse.error) {
                this.logger.error(httpResponse.error);
            } else {
                return response.externalCustomerId;
            }
        } catch (error) {
            this.logger.error(error);
        }
    }

};

module.exports = OrderManager;
