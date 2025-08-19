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
    placeOrder: function (isOrderPlaceRetry) {
        try {
            var OMSService = require("*/cartridge/scripts/services/OrderManagementService");
            var orderData = this.createOrderData();

            return OMSService.postOrder(this.dwOrder.getOrderNo(), orderData, isOrderPlaceRetry);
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

        var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
        var Enums = require("*/cartridge/scripts/helpers/enum");
        var activeBrandID = isGAPBrand? "GAP": "BR";
        var orderDateCal = new Calendar(this.dwOrder.getCreationDate());
        var currencyCode = this.dwOrder.getCurrencyCode();
        orderDateCal.setTimeZone(Site.timezone);
        orderData.order_number = this.dwOrder.getOrderNo();
        orderData.order_date = StringUtils.formatCalendar(orderDateCal, "yyyy-MM-dd'T'HH:mm:ssZ");
        orderData.created_date = StringUtils.formatCalendar(orderDateCal, "yyyy-MM-dd'T'HH:mm:ssZ");
        orderData.order_type = this.orderAttrs.ORDER_TYPE_SALES;
        orderData.order_subtype = this.orderAttrs.ORDER_PURPOSE;
        orderData.locale = this.dwOrder.getCustomerLocaleID();
        orderData.country = Site.getCustomPreferenceValue("countryCode").value;
        orderData.currency = this.apiAttributes.CURRENCY;
        orderData.fraud_verification_status = this.dwPaymentInstruments[0]
        ? this.dwPaymentInstruments[0].paymentTransaction.custom.fraudValidationCode : this.fraudValidation.NotValidated;
        orderData.LocalCurrencyCode=currencyCode.toString(),

        orderData.customerTracking = {
            webSessionId: session.getSessionID()
        };
        orderData.customer_details = {
            loyalty_tier: null,
            loyalty_member_id: null,
            customer_id: paymentRequestDataHelper.getExternalCustomerID(this.dwOrder.customer, this.dwOrder),
            customer_type: this.dwOrder.customer.isRegistered() ?  Enums.Customer.ACCOUNT_OMS_TYPE_MEMBER : Enums.Customer.ACCOUNT_OMS_TYPE_GUEST,
            first_name: this.dwOrder.customer.profile ? this.dwOrder.customer.profile.firstName : "",
            last_name: this.dwOrder.customer.profile ? this.dwOrder.customer.profile.lastName : "",
            business_name:this.orderAttrs.LINE_OF_BUSINESS,
            email: this.dwOrder.customer.profile ? this.dwOrder.customer.profile.email : this.customerEmail,
            phone_number: this.dwOrder.customer.profile ? this.dwOrder.customer.profile.phoneHome : ""
        };

        orderData.point_of_sale = {
            seller_id: this.orderAttrs.ORDER_TYPE_SELLERID,
            channel: this.apiAttributes.CHANNEL,
            created_by: null,
            order_source: {
                checkout_provider: "GAP",
                location: null,
                location_id: null
            },
            device:{
                id: null,
                type: null,
                interaction_mode: this.orderAttrs.ORIGINATING_DEVICE_INTERACTION,
            },
            ip_address:request.getHttpRemoteAddress(),
            reference_id: null,
            additional_attributes: [],
            order_references: null,
            tags: []
        };
        orderData.line_items = this.getProductLines();
        orderData.fulfillment_preferences = this.getShipmentPreference();
        orderData.gift_preferences = [];
        orderData.additional_charges = [];
        orderData.donations = [];
        orderData.payment_transactions = this.getTransactions();
        orderData.payments = this.getPaymentInfo();
        orderData.tags =  ["ORDER_PURPOSE_REGULAR"];

        return orderData;
    },

    /**
     * @method getProductLines
     *
     * @description This method iterates through all the product line items of the order
     *              and build the new object with info required for the API call
     * @returns {Array} productLines
     */
    getProductLines: function () {
        var Enums = require("*/cartridge/scripts/helpers/enum");
        var shipment = this.dwOrder.getDefaultShipment();
        var shippingMethod = shipment.getShippingMethod();
        var shippingMethodID = shippingMethod && "shippingID" in shippingMethod.custom
            && !empty(shippingMethod.custom.shippingID) ? shippingMethod.custom.shippingID : Enums.Order.SHIPPING_METHOD_ID_STANDARD;
        var productLines = [];
        var line_number = 1; //initial value

        for (var pli of this.dwAllProductLines) {
            var proratedLineCharges = this.getProratedLineCharges(pli);
            var proratedTaxLines = [];
            var quantity = proratedLineCharges.length > 0 ? proratedLineCharges.length : pli.quantityValue;
            for (var i = 0; i < quantity; i++) {
                var productLine = {};
                if ("proratedTaxLines" in pli.custom && !empty(pli.custom.proratedTaxLines)) {
                    proratedTaxLines = JSONHelper.parse(pli.custom.proratedTaxLines);
                }

                var proratedLineCharge = proratedLineCharges.length > 0 ? proratedLineCharges[i] : null;
                productLine.line_number = line_number;
                productLine.quantity = 1;
                productLine.fulfillment_preference_id = shippingMethodID; 
                productLine.gift_preference_id = null;
                productLine.AutoAddInd = null;
                productLine.IsParent = null;
                productLine.ReservationID = null;
                productLine.PromotionReasonCode = this.promotionsAttr.PROMO_REASON_CODE_QUALIFIED;;
                productLine.product = this.getProductInfo(pli);

                productLine.line_order_type =this.orderAttrs.ORDER_PURPOSE;
                var pricingInfo = this.getLinePriceInfo(pli, proratedLineCharge, proratedTaxLines[i]);
                var taxAmount, taxBasisAmount, unitTax, uniTaxBasis;
                var currencyCode = this.dwOrder.getCurrencyCode();
                var tax_Line = proratedTaxLines[i];
                
                if (tax_Line) {
                    unitTax = tax_Line.unitTax;
                    uniTaxBasis = tax_Line.unitTaxable;
                    taxAmount = new Money(unitTax, currencyCode);
                    taxBasisAmount = new Money(uniTaxBasis, currencyCode);
                } else {
                    unitTax = proratedLineCharge.tax;
                    uniTaxBasis = Math.floor(pli.getTaxBasis().decimalValue.multiply(100) / pli.quantityValue) / 100;
                    taxAmount = new Money(unitTax, currencyCode);
                    taxBasisAmount = new Money(uniTaxBasis, currencyCode).subtract(taxAmount);
                }
                           
                productLine.line_price_breakdown = {
                    pricing: pricingInfo,
                    category: null,
                    name: null,
                    reason: null,
                    taxes: [{
                        name: this.pricingAttr.TAX_TYPE_VAT,
                        percentage: pli.getTaxRate(),
                        unit_tax_amount: formatUtil.formatMoneyValue(taxAmount),  // Ensure it's a number
                        unit_taxable_amount: formatUtil.formatMoneyValue(taxBasisAmount)
                    }],
                    discounts: this.getPromotions()
                };
                
                productLine.instructions = [];
                productLine.tags = [];
                        
                productLines.push(productLine);
                line_number++;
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

            var colorDesc = (colorValue || "");
            var ItemDivNumber = null;
            var ItemIsOrderableInd = null;
            return {
                style: lineStyleNumber,
                sku: pli.getProductID(),
                sku_brand: brandCode,
                type:this.orderAttrs.ITEM_TYPE_MERCH,
                ItemGiftWrapInd: object.getAttributeValue(lineProduct, "gapIncItemGiftWrappable") || false,
                ShipChrgApplInd: true,
                ItemDivNumber: ItemDivNumber,
                ItemIsOrderableInd: ItemIsOrderableInd,
                descriptions: [
                    {
                        locale: "ja_JP" || this.dwOrder.getCustomerLocaleID(),
                        description: lineDesc
                    }
                ],
                color_descriptions: [
                    {
                        locale: this.dwOrder.getCustomerLocaleID(),
                        description: colorDesc
                    }
                ],
                size_descriptions: [
                    {
                        locale: this.dwOrder.getCustomerLocaleID(),
                        description: itemDesc 
                    }
                ],
                style_descriptions: [
                    {
                        locale: this.dwOrder.getCustomerLocaleID(),
                        description: lineDesc
                    }
                ],
                vendor_details: null,
                tax_code: pli.getTaxClassID(),
                hs_code: null,
                tags: []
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

            var currentPriceValue = proratedLineCharge ? proratedLineCharge.currentPrice : pli.basePrice.value;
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
                current_price:  parseFloat(formatUtil.formatMoneyValue(currentPrice)),
                list_price:  parseFloat(formatUtil.formatMoneyValue(unitStandardPrice)),
                retail_price:unitSalePrice ? formatUtil.formatMoneyValue(unitSalePrice) : formatUtil.formatMoneyValue(unitStandardPrice),
                type: priceType
            };
        } catch (error) {
            this.logger.error(error);

            return {};
        }
    },


    getTransactions: function () {
        var transactions = [];
        try {
            var ccPaymentInstruments = this.dwOrder.getPaymentInstruments(PaymentInstrument.METHOD_CREDIT_CARD).toArray();
    
            for (var currentPaymentInstrument of ccPaymentInstruments) {
                var paymentTransaction = currentPaymentInstrument.getPaymentTransaction();
                var ccAuthResponse = paymentTransaction.custom.ccAuthResponse;
    
                // Parse the custom authorization response
                var paymentGatewayResponse = !empty(ccAuthResponse) ? JSONHelper.parse(ccAuthResponse) : null;
    
                if (!empty(paymentGatewayResponse) && !empty(paymentGatewayResponse.auth_response.authorizations)) {
                    var paymentAuthorization = paymentGatewayResponse.auth_response.authorizations.credit_cards[0];

                    paymentAuthorization.status = (paymentAuthorization.status === 'AUTHORIZED') ? this.paymentStatus.AUTHORIZED : paymentAuthorization.status;

                    var transactionGuid = paymentAuthorization.payment_transaction_guid;
                    var paymentStatus = paymentAuthorization.status || this.paymentStatus.ERROR;
                    var mode= paymentAuthorization.payment_mode;
                     
                    var address = paymentRequestDataHelper.copyAddressToObjectOMSAPI(this.dwBillingAddress, this.customerEmail, "email");
    
                    if (!empty(transactionGuid)) {
                        transactions.push({
                            id: transactionGuid,
                            status: paymentStatus,
                            mode:mode,
                            address:address
                        });
                    }
                }
            }
        } catch (error) {
            this.logger.error("Error fetching transactions: " + error.toString());
        }
        return transactions;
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
                lineCharge.amount_per_unit = Math.abs(lineChargePerUnit.value);
                lineCharge.discountType = discountType;

                unitProratedPrice.lineCharges.push(lineCharge);
            }

            proratedLineCharges.push(unitProratedPrice);
        }

        return proratedLineCharges;
    },


    /**
     * @method getPromotions
     *
     * @description Returns all the promotions(including line item promotions) applied to the order
     * @returns {Array}
     */
    getPromotions() {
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
                var currentTotal = new Money(promo.amount, currencyCode);
                var paPrice = new Money(Math.abs(priceAdjustment.price.value), currencyCode);
                var newTotal = currentTotal.add(paPrice);
                promo.amount = Math.abs(newTotal.value);

            } else {
                for (var pli of this.dwAllProductLines) {
                    var proratedLineCharges = this.getProratedLineCharges(pli);
                }
                var amount_perunit;
                if (promotion.promotionClass == Promotion.PROMOTION_CLASS_PRODUCT) {
                    amount_perunit = (proratedLineCharges[0].lineCharges[0] && 'amount_per_unit' in proratedLineCharges[0].lineCharges[0]) ? proratedLineCharges[0].lineCharges[0].amount_per_unit : 0;  
                } else {
                   amount_perunit = Math.abs(priceAdjustment.getPriceValue())
                }
        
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
                var promos = {
                    award_id: promotion && promotion.custom && promotion.custom.awardID 
                        ? promotion.custom.awardID.toString() 
                        : promoID,
                    promo_id: promoID,
                    type: awardType,
                    description: callOutMessage ? callOutMessage.toString() : "",
                    amount : Math.abs(priceAdjustment.getPriceValue()),
                    amount_per_unit: amount_perunit,
                }

                promotionMap.put(promoID, promos);
                return promos;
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
        var shipmentPreferences = preferences.getValue("OmsShipmentPreferences");
        var shipmentSettings = JSONHelper.parse(shipmentPreferences) || {};
        var shipmentPreferencesData = [];

        var defaultShipment = this.dwOrder.getDefaultShipment();
        var shippingMethodID = defaultShipment.shippingMethodID || this.orderAttrs.SHIPPING_METHOD_STANDARD;
        var shipmentSetting = shipmentSettings[shippingMethodID] || {};

        var currentTimestamp = (new Date().getTime() / 1000).toFixed(9);

        var shipInfo = {
            carrier: null,
            reason: null,
            addresses: paymentRequestDataHelper.copyAddressToObjectNew(this.dwShippingAddress, this.customerEmail, "email"),
            instructions: []
        };

        var priceBreakdown = [{
            name: this.pricingAttr.CHARGE_CATEGORY_SHIP_AND_HANDLE,
            category: this.pricingAttr.CHARGE_CATEGORY_PRICE,
            amount: formatUtil.formatMoneyValue(this.dwOrder.getAdjustedShippingTotalGrossPrice()),
            reason: null,
            description: null,
            taxes: this.getTaxesInfo(),
            discounts: this.getPromotions()
        }];

        var shipData = Object.assign({}, shipmentSetting, {
            id: defaultShipment.UUID,
            type: "SHIP",
            max_deliver_date: currentTimestamp,
            min_deliver_date: currentTimestamp,
            instructions: [],
            pickup_info: null,
            ship_info: shipInfo,
            price_breakdown: priceBreakdown,
            instructions: null
        });

        shipmentPreferencesData.push(shipData);
        return shipmentPreferencesData;
    },

    /**
     * @method getPaymentInfo
     *
     * @description This method gets payment card and authorizations details for the order
     * @returns {Object}
     */
    getPaymentInfo: function () {
        var paymentInfo = []; 
        var address = paymentRequestDataHelper.copyAddressToObjectOMSAPI(this.dwBillingAddress, this.customerEmail, "email");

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

                var paymentAuthorization = paymentGatewayResponse.auth_response.authorizations.credit_cards[0];
                paymentAuthorization.status = (paymentAuthorization.status === 'AUTHORIZED') ? this.paymentStatus.AUTHORIZED : paymentAuthorization.status;
    
                var payment_status = paymentAuthorization.status || this.paymentStatus.ERROR;
                var mode = paymentAuthorization.payment_mode;
                var expiryDate = 
                    StringUtils.formatNumber(currentPaymentInstrument.creditCardExpirationMonth, "00") + 
                    "/" + 
                    currentPaymentInstrument.creditCardExpirationYear;

                // If Auth call throws error or in case of timeout, send basic details for reauthorization
                if (empty(paymentGatewayResponse) || empty(paymentGatewayResponse.auth_response.authorizations)) {
                    // if (session.custom.applePaySession !== "yes") {
                    //     var failedAuthCard = {
                    //         cardIdentifier: currentPaymentInstrument.creditCardToken,
                    //         cardIdentifierFormat: require("*/cartridge/scripts/PaymentAPIConstants").PAYMENT_ID_FORMAT,
                    //         cardHolderName: currentPaymentInstrument.creditCardHolder,
                    //         expiryMonth: StringUtils.formatNumber(currentPaymentInstrument.creditCardExpirationMonth, "00"),
                    //         expiryYear: currentPaymentInstrument.creditCardExpirationYear,
                    //         cardType: paymentRequestDataHelper.getGapCreditCardType(PaymentInstrument, currentPaymentInstrument.creditCardType),
                    //         displayCode: currentPaymentInstrument.creditCardNumberLastDigits,
                    //         paymentStatus: this.paymentStatus.SOFTDECLINE,
                    //         creditCardAuthorization:  [
                    //             {
                    //                 "requestedAmount": paymentTransaction.amount.value
                    //             }
                    //         ]
                    //     };
                    //     creditcards.push(failedAuthCard);
                    //     paymentInfo.creditCards = creditcards;
                    // }
                    paymentInfo.push({
                        identifier: currentPaymentInstrument.creditCardToken,
                        identifier_format: require("*/cartridge/scripts/PaymentAPIConstants").PAYMENT_ID_FORMAT,
                        expiry: expiryDate,
                        identifier_type: paymentRequestDataHelper.getGapCreditCardType(PaymentInstrument, currentPaymentInstrument.creditCardType),
                        display_number: currentPaymentInstrument.creditCardNumberLastDigits,
                        mode: mode,
                        address: address,
                    });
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
                            paymentInfo.push({
                                status: payment_status,
                                mode: mode,
                                identifier: paymentAuthorization.payment_identifier,
                                identifier_format: paymentAuthorization.payment_identifier_format,
                                identifier_type: paymentAuthorization.card_type || paymentRequestDataHelper.getGapCreditCardType(PaymentInstrument, currentPaymentInstrument.creditCardType),
                                amount: this.dwOrder.merchandizeTotalGrossPrice.value,
                                identifier_pin: currentPaymentInstrument.creditCardNumberLastDigits,
                                expiry: expiryDate,
                                display_number: currentPaymentInstrument.creditCardNumberLastDigits,
                                address: address,
                            });
                            // var requestedAmount = paymentTransaction.amount.value;
                            // // payment card/payment instrument details
                            // var creditcard = {
                            //     cardIdentifier: paymentAuthorization.payment_identifier,
                            //     cardIdentifierFormat: paymentAuthorization.payment_identifier_format,
                            //     cardHolderName: currentPaymentInstrument.creditCardHolder,
                            //     expiryMonth: StringUtils.formatNumber(currentPaymentInstrument.creditCardExpirationMonth, "00"),
                            //     expiryYear: currentPaymentInstrument.creditCardExpirationYear,
                            //     cardType: paymentAuthorization.card_type || paymentRequestDataHelper.getGapCreditCardType(PaymentInstrument, currentPaymentInstrument.creditCardType),
                            //     displayCode: currentPaymentInstrument.creditCardNumberLastDigits,
                            //     paymentStatus: (this.paymentStatus[paymentStatus] || this.paymentStatus.DECLINED),
                            //     creditCardAuthorization: this.getCreditCardAuthorization(paymentAuthorization, requestedAmount)
                            // };
        
                            // creditcards.push(creditcard);
        
                            // if (!empty(transactionGuid)) {
                            //     var transaction = {};
                            //     transaction.id = transactionGuid;
                            //     transaction.status = paymentStatus;
        
                            //     transactions.push(transaction);
                            // }
                            // paymentInfo.creditCards = creditcards;
                
                            // // paymemnt transactions info
                            // if (transactions.length > 0) {
                            //     paymentInfo.transactions = transactions;
                            // }
                        }
                    }
                }
            }
        } catch (error) {
            this.logger.error(error);
        }
        return paymentInfo;
    },

    getTaxesInfo: function () {
        try {
            var apiOrder = this.dwOrder;
            var preferencesTaxes = [];

            for (var shipment of this.dwShipments) {
                var shippingLineItems = shipment.getShippingLineItems().toArray();
                for (var shippingLineItem of shippingLineItems) {
                    var taxBasisAmount = new Money(0, apiOrder.currencyCode);
                    var taxAmount = new Money(0, apiOrder.currencyCode);
                    var grossPrice = shippingLineItem.adjustedGrossPrice;
                    if (grossPrice.isAvailable() && grossPrice.valueOrNull != 0) {
                        taxBasisAmount = shippingLineItem.adjustedNetPrice;
                        taxAmount = shippingLineItem.tax;
                    }
                    
                    preferencesTaxes.push({
                        name: this.pricingAttr.TAX_TYPE_VAT,
                        percentage: 0.00,
                        amount: formatUtil.formatMoneyValue(taxAmount),
                        taxable_amount: formatUtil.formatMoneyValue(taxBasisAmount)
                    });
                }
            }
        } catch (error) {
            this.logger.error(error);
            return [];
        }

        return preferencesTaxes;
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
