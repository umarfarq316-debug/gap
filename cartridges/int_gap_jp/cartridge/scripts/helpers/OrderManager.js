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
var Logger = require("dw/system/Logger").getLogger("Checkout", "OMSOrderManager");
var Enums = require("*/cartridge/scripts/helpers/enum");
var ShippingMgr = require('dw/order/ShippingMgr');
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
    this.Brand = Enums.Brand;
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

function getShippingCost(shippingMethod, shipment) {
    var shipmentShippingModel = ShippingMgr.getShipmentShippingModel(shipment);
    var shippingCost = shipmentShippingModel.getShippingCost(shippingMethod);

    return shippingCost.amount.value;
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
            var customerDetails = this.getCustomerDetails();

            if (customerDetails && customerDetails.error === true) {
                var errorMessage = "Order export failed due to missing required customer fields: " + (customerDetails.missingFields || []).join(", ");
                this.logger.error(errorMessage);

                return {
                    error: {
                        name: "OrderValidationError",
                        message: errorMessage,
                        missingFields: customerDetails.missingFields || [],
                        toString: function () {
                            return this.name + ": " + this.message;
                        }
                    }
                };
            }
            var OMSService = require("*/cartridge/scripts/services/OrderManagementService");
            var orderData = this.createOrderData();

            // Validate country code in shipping address
            if (orderData.shippingAddress && orderData.shippingAddress.countryCode !== "JP") {
                this.logger.error("Order export failed due to invalid country code in shipping address");
                return {
                    error: "Order export failed due to invalid country code in shipping address"
                };
            }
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
        var orderDateCal = this.getOrderCalendar(this.dwOrder.getCreationDate());
        var paymentInstruments = this.dwOrder.getPaymentInstruments().toArray();
        for (var pi of paymentInstruments) {
            var paymentTransaction = pi.getPaymentTransaction();
            var ccAuthResponse = paymentTransaction.custom && paymentTransaction.custom.ccAuthResponse ? paymentTransaction.custom.ccAuthResponse : "";
            var gcAuthResponse = paymentTransaction.custom && paymentTransaction.custom.gcAuthResponse ? paymentTransaction.custom.gcAuthResponse : "";
            var  authResponseStr= "" ;
            if(pi.paymentMethod === PaymentInstrument.METHOD_CREDIT_CARD){
                authResponseStr = ccAuthResponse;
            } else if(pi.paymentMethod === "GIFT_CARD"){
                authResponseStr = gcAuthResponse;
            }
            var  authResult = authResponseStr ? JSONHelper.parse(authResponseStr) : null;
            authResult = authResult && "auth_response" in authResult && "result" in authResult.auth_response ? authResult.auth_response.result : authResult && "status" in authResult ? authResult.status : "SOFT_DECLINE" ;
        }
        return {
            order_number: this.dwOrder.getOrderNo(),
            order_date: this.formatDate(orderDateCal),
            created_date: this.formatDate(orderDateCal),
            order_type: this.orderAttrs.ORDER_TYPE_SALES,
            order_subtype: this.orderAttrs.ORDER_PURPOSE,
            locale: this.dwOrder.getCustomerLocaleID(),
            country: this.getCountryCode(),
            currency: this.apiAttributes.CURRENCY,
            fraud_verification_status: this.getFraudStatus(),
            client: this.orderAttrs.CLIENT,
            customer_details: this.getCustomerDetails(),
            point_of_sale: this.getPointOfSale(this.dwOrder.custom.brandCode),
            line_items: this.getProductLines(),
            fulfillment_preferences: this.getShipmentPreference(),
            additional_charges: [],
            payment_transactions: (authResult == Enums.PaymentStatus.SOFTDECLINE || authResult == "SERVICE_UNAVAILABLE") ? [] : this.getTransactions(),
            payments: (authResult == Enums.PaymentStatus.SOFTDECLINE || authResult == "SERVICE_UNAVAILABLE" || authResult == "ERROR") ? this.getPaymentInfo() : null,
            tags: ["ORDER_PURPOSE_REGULAR"]
        };
    },


    getOrderCalendar: function (creationDate) {
        var orderDateCal = new Calendar(creationDate);
        orderDateCal.setTimeZone(Site.timezone);
        return orderDateCal;
    },

    formatDate: function (calendar) {
        return StringUtils.formatCalendar(calendar, "yyyy-MM-dd'T'HH:mm:ssZ");
    },

    getCountryCode: function () {
        return Site.getCustomPreferenceValue("countryCode").value;
    },

    getFraudStatus: function () {
        return this.dwPaymentInstruments[0] ? this.dwPaymentInstruments[0].paymentTransaction.custom.fraudValidationCode : this.fraudValidation.NotValidated;
    },


    getCustomerDetails: function () {
        var customer = this.dwOrder.customer;
        var profile = customer.profile;

        var customer_id;
        // here the below code is not valid always for Apple Pay//
        if (this.dwOrder.custom.applePayOrder === "yes") {
            customer_id = this.dwOrder.custom.externalCustomerID;
        } else {
            customer_id = paymentRequestDataHelper.getExternalCustomerID(this.dwOrder.customer, this.dwOrder);
        }
        if (null === customer_id || !customer_id) {
            customer_id = this.getGuestCustomerId();
        }
        var first_name = profile ? profile.firstName: (this.dwOrder.billingAddress && this.dwOrder.billingAddress.firstName) ? this.dwOrder.billingAddress.firstName
        : (this.dwOrder.defaultShipment && this.dwOrder.defaultShipment.shippingAddress ? this.dwOrder.defaultShipment.shippingAddress.firstName : '');

        var last_name = profile ? profile.lastName : (this.dwOrder.billingAddress && this.dwOrder.billingAddress.lastName) ? this.dwOrder.billingAddress.lastName
        : (this.dwOrder.defaultShipment && this.dwOrder.defaultShipment.shippingAddress ? this.dwOrder.defaultShipment.shippingAddress.lastName : '');

        var phoneNumber = profile && !empty(profile.phoneHome) ? profile.phoneHome : (this.dwOrder.billingAddress && this.dwOrder.billingAddress.phone) ? this.dwOrder.billingAddress.phone
        : (this.dwOrder.defaultShipment && this.dwOrder.defaultShipment.shippingAddress ? this.dwOrder.defaultShipment.shippingAddress.phone : '');
       
        var email = profile ? profile.email : this.customerEmail;

        var missingFields = [];
        if (!customer_id) missingFields.push("customer_id");
        this.logger.error("Before validation: first_name=[" + first_name + "]");
        if (!first_name || !first_name.trim()) missingFields.push("first_name");
        if (!last_name || !last_name.trim()) missingFields.push("last_name");
        if (!email || !email.trim()) missingFields.push("email");

        if (missingFields.length > 0) {
            this.logger.error("Missing required customer fields: " + missingFields.join(", "));
            return {
                error: true,
                missingFields: missingFields
            };
        }

        return {
            customer_id: customer_id,
            customer_type: customer.isRegistered() ? Enums.Customer.ACCOUNT_OMS_TYPE_MEMBER : Enums.Customer.ACCOUNT_OMS_TYPE_GUEST,
            first_name: first_name,
            last_name: last_name,
            business_name: "",
            email: email,
            phone_number: phoneNumber
        };
    },

    getPointOfSale: function (brandCode) {
        return {
            seller_id: this.orderAttrs.ORDER_TYPE_SELLERID,
            channel: this.apiAttributes.CHANNEL,
            order_source: {
                checkout_provider: brandCode == "BR" ? Enums.Headless_Brand.BANANA_REPUBLIC : Enums.Headless_Brand.GAP,
                location_id: this.orderAttrs.LOCATION_ID
            },
            device: {
                interaction_mode: this.orderAttrs.ORIGINATING_DEVICE_INTERACTION
            },
            ip_address: request.getHttpRemoteAddress(),
            additional_attributes: [{
                "name": this.orderAttrs.LINE_OF_BUSINESS_NAME,
                "value": this.orderAttrs.LINE_OF_BUSINESS,
            }]
        };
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
        var line_number = 1; //initial value

        for (var pli of this.dwAllProductLines) {
            var proratedLineCharges = this.getProratedLineCharges(pli);
            var proratedTaxLines = [];
            var quantity = proratedLineCharges.length > 0 ? proratedLineCharges.length : pli.quantityValue;
            var hasReservation = pli.custom && "bopisReservationId" in pli.custom && !empty(pli.custom.bopisReservationId);
            for (var i = 0; i < quantity; i++) {
                var productLine = {};
                if ("proratedTaxLines" in pli.custom && !empty(pli.custom.proratedTaxLines)) {
                    proratedTaxLines = JSONHelper.parse(pli.custom.proratedTaxLines);
                }

                var proratedLineCharge = proratedLineCharges.length > 0 ? proratedLineCharges[i] : null;
                productLine.line_number = line_number;
                productLine.quantity = 1;
                productLine.fulfillment_preference_id = pli.shipment.UUID; 
                productLine.gift_preference_id = null;
                productLine.PromotionReasonCode = this.promotionsAttr.PROMO_REASON_CODE_QUALIFIED;
                productLine.product = this.getProductInfo(pli);

                productLine.line_order_type =this.orderAttrs.ORDER_PURPOSE;
                var discountPromos = this.getPromotions();
                var pricingInfo = this.getLinePriceInfo(pli, proratedLineCharge, proratedTaxLines[i], discountPromos);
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
                    category: this.pricingAttr.CHARGE_CATEGORY_PRICE,
                    name: this.pricingAttr.CHARGE_CATEGORY_PRICE,
                    reason: this.pricingAttr.PRICE_BREAKDOWN_REASON ,
                    taxes: [{
                        name: this.pricingAttr.TAX_TYPE_VAT,
                        percentage: pli.getTaxRate(),
                        unit_tax_amount: formatUtil.formatMoneyValue(taxAmount),  // Ensure it's a number
                        unit_taxable_amount: formatUtil.formatMoneyValue(taxBasisAmount)
                    }],
                    discounts: proratedLineCharge.lineCharges
                };
                productLine.reservation_id = (hasReservation && i === 0) ? String(pli.custom.bopisReservationId) : null;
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
            var brandMap = {
                "GP": "GAP",
                "BR": "BANANA_REPUBLIC"
            };

            brandCode = brandMap[brandCode] || brandCode;
            // If brand code is not found for the product, log an error and set it to default brand code to avoid order export failure.
            if (!brandCode) {
                Logger.error("Brand code is null or undefined for product: " + lineProduct.ID + " OrderNo: " + this.dwOrder.getOrderNo());
                brandCode = this.defaultBrandCode;
            }

            // Get color, size and size2 attribute values from variation attribute if available or fall backs to custom attribute value
            var colorValue = productHelper.getProductVariationValue(lineProduct, "color");
            var sizeValue = productHelper.getProductVariationValue(lineProduct, "size");
            var size2Value = productHelper.getProductVariationValue(lineProduct, "size2");

            var itemDesc = sizeValue + " " + size2Value;

            var colorDesc = (colorValue || "");
            var ItemIsOrderableInd = lineProduct.availabilityModel.isOrderable(); //needed lineProduct.orderAble ?
            return {
                style: lineStyleNumber,
                sku: pli.getProductID(),
                sku_brand: brandCode,
                type:this.orderAttrs.ITEM_TYPE_MERCH,
                ItemGiftWrapInd: object.getAttributeValue(lineProduct, "gapIncItemGiftWrappable") || false,
                ShipChrgApplInd: true,
                ItemIsOrderableInd: ItemIsOrderableInd,
                descriptions: [
                    {
                        locale: "ja_JP" || this.dwOrder.getCustomerLocaleID(),
                        description: !empty(lineDesc) ? lineDesc : lineProduct.name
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
                        description: lineProduct.name
                    }
                ],
                tax_code: pli.getTaxClassID(),
                upc_code: lineProduct.UPC ? lineProduct.UPC : "",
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
    getLinePriceInfo: function (pli, proratedLineCharge, taxLine, discounts) {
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

            var currentPriceValue = unitSalePrice.value <= 0 ? unitStandardPrice.value : unitSalePrice.value;
            if (currentPriceValue < 0) {
                currentPriceValue = proratedLineCharge.currentPrice;
            }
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
                list_price: unitSalePrice.value > 0 ? formatUtil.formatMoneyValue(unitSalePrice) : formatUtil.formatMoneyValue(unitStandardPrice),
                retail_price: parseFloat(formatUtil.formatMoneyValue(currentPrice)),
                type: priceType
            };
        } catch (error) {
            this.logger.error(error);

            return {};
        }
    },


    getTransactions: function () {
        var transactions = [];
        const AUTHORIZED = "AUTHORIZED";
        try {
            var ccPaymentInstruments;
            var applePayPaymentInst = this.dwOrder.getPaymentInstruments(PaymentInstrument.METHOD_DW_APPLE_PAY);
            if (applePayPaymentInst.length > 0) {
                ccPaymentInstruments = applePayPaymentInst.toArray();
            } else {
                ccPaymentInstruments = this.dwOrder.getPaymentInstruments().toArray();
            }
    
            for (var currentPaymentInstrument of ccPaymentInstruments) {
                var paymentTransaction = currentPaymentInstrument.getPaymentTransaction();
                var authResponseStr;
                
                if (currentPaymentInstrument.paymentMethod === "GIFT_CARD") {
                    authResponseStr = paymentTransaction.custom.gcAuthResponse;
                } else {
                   authResponseStr = paymentTransaction.custom.ccAuthResponse;
                }
    
                // Parse the custom authorization response
                var paymentGatewayResponse = !empty(authResponseStr) ? JSONHelper.parse(authResponseStr) : null;
    
                if (!empty(paymentGatewayResponse) && !empty(paymentGatewayResponse.auth_response.authorizations)) {
                    var paymentAuthorization;
                    var address = paymentRequestDataHelper.copyAddressToObjectOMSAPI(this.dwOrder, this.dwBillingAddress, this.customerEmail, "email");
                    if (currentPaymentInstrument.paymentMethod === "GIFT_CARD") {
                        if (paymentGatewayResponse.auth_response.authorizations.gift_cards && (paymentGatewayResponse.auth_response.authorizations.gift_cards.length > 0)) {
                            for (var gc of paymentGatewayResponse.auth_response.authorizations.gift_cards) {
                                gc.status = (gc.status === AUTHORIZED) ? this.paymentStatus.AUTHORIZED : gc.status;
                                var gcGuid = gc.payment_transaction_guid;
                                if (!empty(gcGuid)) {
                                    transactions.push({
                                        id: gcGuid,
                                        status: gc.status || this.paymentStatus.ERROR,
                                        mode: gc.payment_mode,
                                        address: address
                                    });
                                }
                            }
                        }
                        continue;
                    } else if(paymentGatewayResponse.auth_response.authorizations.credit_cards && paymentGatewayResponse.auth_response.authorizations.credit_cards) {
                        paymentAuthorization = paymentGatewayResponse.auth_response.authorizations.credit_cards[0];
                    } else if (paymentGatewayResponse.auth_response.authorizations.apple_pay) {
                        paymentAuthorization = paymentGatewayResponse.auth_response.authorizations.apple_pay;
                    } else if (paymentGatewayResponse.auth_response.authorizations.wallet) {
                        paymentAuthorization = paymentGatewayResponse.auth_response.authorizations.wallet;
                    }

                    paymentAuthorization.status = (paymentAuthorization.status === AUTHORIZED) ? this.paymentStatus.AUTHORIZED : paymentAuthorization.status;

                    var transactionGuid = paymentAuthorization.payment_transaction_guid;
                    var paymentStatus = paymentAuthorization.status || this.paymentStatus.ERROR;
                    var mode= paymentAuthorization.payment_mode;
                    
    
                    if (!empty(transactionGuid)) {
                        transactions.push({
                            id: transactionGuid,
                            status: paymentStatus,
                            mode:mode,
                            address: address
                        });
                    } else {
                       continue;
                    }
                }
            }
        } catch (error) {
            this.logger.error("Error fetching transactions: " + error.toString());
            return [];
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
                    && !empty(promotion.custom.awardID) ? promotion.custom.awardID : promotionID;

                // Applied coupons
                var promotionCode = "";
                if (priceAdjustment.isBasedOnCoupon()) {
                    var couponCode = priceAdjustment.couponLineItem.couponCode;
                    promotionCode = couponCode.length > 19 ? couponCode.substring(0, 19) : couponCode;
                }
                lineCharge.category = chargeCategory;
                lineCharge.code = promotionCode;
                lineCharge.id = awardId.length > 9 ? awardId.substring(0, 9) : awardId;
                lineCharge.description = empty(promotionDescription) ? "" : (!empty(promotionDescription.markup) && promotionDescription.markup.length > 200
                    ? promotionDescription.markup.substring(0, 200) : promotionDescription.markup);
                lineCharge.award_id = awardId;
                lineCharge.amount = Math.abs(lineChargePerUnit.value);
                lineCharge.amount_per_unit = Math.abs(lineChargePerUnit.value);
                lineCharge.type = discountType;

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


            // shipping level promotions
            for (var shippingPriceAdjust of shippingPriceAdjustments) {
                this.getPromotionData(shippingPriceAdjust, promotionMap);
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
            var promotionID = priceAdjustment.getPromotionID() || "";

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
                var chargeCategory = "";
                if (promotion.promotionClass == Promotion.PROMOTION_CLASS_PRODUCT) {
                    amount_perunit = (proratedLineCharges[0].lineCharges[0] && 'amount_per_unit' in proratedLineCharges[0].lineCharges[0]) ? proratedLineCharges[0].lineCharges[0].amount_per_unit : 0;
                    chargeCategory = this.pricingAttr.CHARGE_CATEGORY_LINE_DISCOUNT;
                } else {
                    amount_perunit = Math.abs(priceAdjustment.getPriceValue());
                    chargeCategory = this.pricingAttr.CHARGE_CATEGORY_DISCOUNT;
                }
        
                var awardType = "";

                if (priceAdjustment.appliedDiscount) {

                    // Determines the award type based on the applied discount tye
                    switch (priceAdjustment.appliedDiscount.getType()) {
                        case Discount.TYPE_PERCENTAGE:
                        case Discount.TYPE_PERCENTAGE_OFF_OPTIONS:
                        case Discount.TYPE_FREE:
                            awardType = this.promotionsAttr.DISCOUNT_TYPE_PCTOFF;
                            break;
                        case Discount.TYPE_AMOUNT:
                        case Discount.TYPE_TOTAL_FIXED_PRICE:
                            awardType = this.promotionsAttr.DISCOUNT_TYPE_DOLLOFF;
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
                var awardId = !empty(promotion) && "awardID" in promotion.custom
                    && !empty(promotion.custom.awardID) ? promotion.custom.awardID.toString() : promotionID;

                 // Applied coupons
                var promotionCode = "";
                if (priceAdjustment.isBasedOnCoupon()) {
                    var couponCode = priceAdjustment.couponLineItem.couponCode;
                    promotionCode = couponCode.length > 19 ? couponCode.substring(0, 19) : couponCode;
                }
                // Awards/Discounts applied
                var promos = {
                    award_id: promotion && promotion.custom && promotion.custom.awardID 
                        ? promotion.custom.awardID
                        : promoID,
                    id: awardId.length > 9 ? awardId.substring(0, 9) : awardId,
                    code: promotionCode,
                    category: chargeCategory,
                    type: awardType,
                    description: callOutMessage ? callOutMessage.toString() : "",
                    amount : Math.abs(priceAdjustment.getPriceValue()),
                    amount_per_unit: amount_perunit,
                };

                promotionMap.put(promoID, promos);
                return promos;
            }

        } catch (error) {
            this.logger.error(error);
        }
    },

    getPickupInfo: function (order) {
        function to3DigitStoreId(id) {
            id = String(id || '');
            return id.replace(/^0+/, '');
        }
        var defaultShipment = order.defaultShipment;
        var address = defaultShipment.shippingAddress;
        var pickupShipment;
        var shipments = this.dwOrder.getShipments().toArray();
        shipments.forEach(function (shipment) {
            pickupShipment = shipment.shippingMethodID === 'express' ? shipment : null;
        });
        var pickup_info = {
            "first_name": address.firstName,
            "last_name": address.lastName,
            "phone_number": address.phone,
            "store_number": pickupShipment ? to3DigitStoreId(pickupShipment.custom.fromStoreId) : ("fromStoreId" in defaultShipment.custom ? to3DigitStoreId(defaultShipment.custom.fromStoreId) : ""),
            "store_brand": order.custom.brandCode,
            "instructions": []
        };
        return pickup_info;
    },

    getShippingLevelDiscountTotal: function(currentBasket) {
        var shippingPrice = 0;
        if (currentBasket.adjustedMerchandizeTotalGrossPrice.available) {
            var merchandizeTotalPrice = parseInt(currentBasket.adjustedMerchandizeTotalGrossPrice.value, 10);
            var freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
            if (merchandizeTotalPrice < freeShippingAmount) {
                shippingPrice = parseInt(currentBasket.adjustedShippingTotalPrice.value, 10);
            } else {
                shippingPrice = 0;
            }
        }
        return shippingPrice;
    },

    /**
     * @method getShipmentPreference
     *
     * @description Creates an object with the shipping method attributes
     * @returns {Object}
     */
    getShipmentPreference: function () {
        var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
        var shipmentPreferences = preferences.getValue("shipmentPreferences");
        var shipmentSettings = JSONHelper.parse(shipmentPreferences) || {};
        var shipmentPreferencesData = [];
        var shippingCost = 0;

        var defaultShipment = this.dwOrder.getDefaultShipment();
        var shippingMethodID = defaultShipment.shippingMethodID || this.orderAttrs.SHIPPING_METHOD_STANDARD;
        var shipmentSetting = shipmentSettings[shippingMethodID] || {};
        var maxDaysToDeliver = shipmentSetting ? shipmentSetting.maxDaysToDeliver : "";
        var minDaysToDeliver = shipmentSetting ? shipmentSetting.minDaysToDeliver : "";
        var shipmentmethod = shipmentSetting ? shipmentSetting.method : "";
        var type = shipmentSetting ? shipmentSetting.type : "";
        var inBusinessDays = shipmentSetting ? shipmentSetting.inBusinessDays : "";
        var within_cutoff = shipmentSetting ? shipmentSetting.withinCutoff: "";
        var currentDate = new Date();
        var maxDeliverDate = new Date(currentDate);
        var minDeliverDate = new Date(currentDate);
        maxDeliverDate.setDate(currentDate.getDate() + maxDaysToDeliver);
        minDeliverDate.setDate(currentDate.getDate() + minDaysToDeliver);
        var formattedMaxDeliverDate = maxDeliverDate.toISOString();
        var formattedMinDeliverDate = minDeliverDate.toISOString();
        var discountPromos = this.getPromotions();
        var taxes = this.getTaxesInfo();
        var addressData;
        var pickupAddressData;
        var shipToHomeAddressData;
        var isBopis = invHelper.getBopisFlags(this.dwOrder);
        var pickupShipment = null;
        if (!(this.dwOrder.custom.applePayOrder == "yes") && (isBopis.purePickup || isBopis.mixed)) {
            var shipShipment = null;

            this.dwOrder.getShipments().toArray().forEach(function (shipment) {
                if (shipment.shippingMethodID === "express") {
                    pickupShipment = shipment;
                } else {
                    shipShipment = shipment;
                }
            });

            if (pickupShipment) {
                pickupAddressData = paymentRequestDataHelper.copyAddressToObjectNew(this.dwOrder, pickupShipment.shippingAddress, this.customerEmail, "email");
                var method = pickupShipment.shippingMethod;
                if (method) {
                    shippingCost = getShippingCost(method, pickupShipment);
                }
            }
            if (shipShipment) {
                shipToHomeAddressData = paymentRequestDataHelper.copyAddressToObjectNew(this.dwOrder, shipShipment.shippingAddress, this.customerEmail, "email");
            }
        } else {
            addressData = paymentRequestDataHelper.copyAddressToObjectNew(this.dwOrder, this.dwShippingAddress, this.customerEmail, "email");
        }

        var shipInfo = {
            addresses: shipToHomeAddressData || addressData
        };

        var priceBreakdown = [{
            name: this.pricingAttr.CHARGE_CATEGORY_SHIP_AND_HANDLE,
            category: this.pricingAttr.CHARGE_CATEGORY_SHIP_AND_HANDLE,
            amount: formatUtil.formatMoneyValue(this.getShippingLevelDiscountTotal(this.dwOrder)),
            taxes: taxes,
            discounts:  discountPromos
        }];

        var shipFulfillment = {
            id: defaultShipment.UUID,
            type: type,
            business_day: inBusinessDays,
            max_deliver_date: formattedMaxDeliverDate,
            min_deliver_date: formattedMinDeliverDate,
            max_days_to_deliver: maxDaysToDeliver,
            method: shipmentmethod,
            min_days_to_deliver: minDaysToDeliver,
            within_cutoff: within_cutoff,
            ship_info: shipInfo,
            price_breakdown: priceBreakdown
        };

        if (isBopis.pureShip) {
            shipmentPreferencesData.push(shipFulfillment);
        }

        if ((!(this.dwOrder.custom.applePayOrder == "yes")) && (isBopis.purePickup || isBopis.mixed)) {
            var isPickupShipment;
            var shipments = this.dwOrder.getShipments().toArray();
            shipments.forEach(function (shipment) {
                isPickupShipment = shipment.ID === 'pickup' ? shipment : null;
            });
            var pickupData = this.getPickupInfo(this.dwOrder); 
            var pickupFulfillment = {
                id: isPickupShipment ? isPickupShipment.UUID : defaultShipment.UUID,
                type: "PICK_UP",
                method: "EXPRESS",
                max_deliver_date: formattedMaxDeliverDate,
                min_deliver_date: formattedMinDeliverDate,
                max_days_to_deliver: maxDaysToDeliver,
                min_days_to_deliver: minDaysToDeliver,
                business_day: inBusinessDays,
                within_cutoff: within_cutoff,
                pickup_info: pickupData,
                ship_info: {
                    carrier: "UPS",
                    reason: "PICKUP",
                    addresses: pickupAddressData ? pickupAddressData : [],
                    instructions: []
                },
                price_breakdown: [{
                    name: this.pricingAttr.CHARGE_CATEGORY_SHIP_AND_HANDLE,
                    category: this.pricingAttr.CHARGE_CATEGORY_SHIP_AND_HANDLE,
                    amount: shippingCost,
                    taxes: this.getPickupTaxesInfo(),
                    discounts: discountPromos
                }]
            };
            // PURE BOPIS → ONLY PICKUP FULFILLMENT
            if (isBopis.purePickup) {
                shipmentPreferencesData.push(pickupFulfillment);
                return shipmentPreferencesData;
            }

            // MIXED → SHIP + PICKUP
            if (isBopis.mixed) {
                shipmentPreferencesData.push(shipFulfillment);
                shipmentPreferencesData.push(pickupFulfillment);
                return shipmentPreferencesData;
            }
        }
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
        try {
            var address = paymentRequestDataHelper.copyAddressToObjectOMSAPI(this.dwOrder, this.dwBillingAddress, this.customerEmail, "email");
            if (this.dwOrder.custom.applePayOrder === "yes") {
                // Handle Apple Pay Instruments
                var applePayPaymentInst = this.dwOrder.getPaymentInstruments(PaymentInstrument.METHOD_DW_APPLE_PAY).toArray();
                if (applePayPaymentInst.length > 0) {
                    for (var currentPaymentInstrument of applePayPaymentInst) {
                        var paymentTransaction = currentPaymentInstrument.getPaymentTransaction();
                        var paymentGatewayResponse = paymentTransaction.custom && "ccAuthResponse" in paymentTransaction.custom ? JSONHelper.parse(paymentTransaction.custom.ccAuthResponse) : null;
                            paymentGatewayResponse= paymentGatewayResponse && "auth_response" in paymentGatewayResponse && "authorizations" in paymentGatewayResponse.auth_response && 
                                "apple_pay" in paymentGatewayResponse.auth_response.authorizations  ? paymentGatewayResponse.auth_response.authorizations.apple_pay || null: null;
                        
                        var applePayExpiryDate, applePayData;
                        if (!empty(this.dwOrder.custom.customPaymentData)) {
                            var decodedJson = StringUtils.decodeBase64(this.dwOrder.custom.customPaymentData);
                            applePayData = JSON.parse(decodedJson);
                            applePayExpiryDate = StringUtils.formatNumber(applePayData.expiry_month, "00") + "/" + applePayData.expiry_year;
                        }
                        var identifierformat = applePayData.identifier_format ? applePayData.identifier_format : require("*/cartridge/scripts/PaymentAPIConstants").PAYMENT_ID_FORMAT;
                        var identifier = applePayData.identifier ? applePayData.identifier : "";
                        var amount = applePayData.amount ? applePayData.amount : this.dwOrder.merchandizeTotalGrossPrice.value;
                        var expiry = applePayExpiryDate ? applePayExpiryDate : StringUtils.formatNumber(currentPaymentInstrument.creditCardExpirationMonth, "00") +
                            "/" + currentPaymentInstrument.creditCardExpirationYear;
                
                        if (!empty(paymentGatewayResponse)) {
                            paymentInfo.push({
                                status: Enums.PlaceOrderStatus.SOFTDECLINE,
                                mode: Enums.PaymentMethod.mode,
                                identifier_format: identifierformat,
                                identifier_type: paymentGatewayResponse.card_type,
                                identifier: identifier,
                                amount: amount,
                                expiry: expiry,
                                display_number: paymentGatewayResponse.last_four,
                                address: address
                            });
                        } else {
                            // In case of timeout or missing response, return minimal Apple Pay info
                            paymentInfo.push({
                                status: Enums.PlaceOrderStatus.SOFTDECLINE,
                                mode: Enums.PaymentMethod.mode,
                                identifier_format: identifierformat,
                                identifier: identifier,
                                amount: amount,
                                expiry: expiry,
                                display_number: currentPaymentInstrument.creditCardNumberLastDigits,
                                address: address
                            });
                        }
                    }
                }
            } else if (this.dwOrder.getPaymentInstruments("GIFT_CARD").toArray().length > 0){
                var  gcPaymentInstruments =this.dwOrder.getPaymentInstruments("GIFT_CARD").toArray();
                for (var currentPaymentInstrument of gcPaymentInstruments) {
                    var paymentTransaction = currentPaymentInstrument.getPaymentTransaction();
                    var paymentGatewayResponse = JSONHelper.parse(paymentTransaction.custom.gcAuthResponse);
    
                    var paymentAuthorization = paymentGatewayResponse.error ? {} : paymentGatewayResponse.auth_response.authorizations.gift_cards[0];
                    paymentAuthorization.status = paymentAuthorization && "status" in paymentAuthorization && (paymentAuthorization.status === 'AUTHORIZED') ? this.paymentStatus.AUTHORIZED : "result" in paymentAuthorization ? paymentAuthorization.status : Enums.PlaceOrderStatus.SOFTDECLINE;
                    paymentGatewayResponse = paymentGatewayResponse.error ? "" : paymentGatewayResponse;
                    var payment_status = paymentAuthorization.status || Enums.PlaceOrderStatus.SOFTDECLINE;
                    payment_status == Enums.PaymentStatus.SOFTDECLINE ? Enums.PlaceOrderStatus.SOFTDECLINE : payment_status;
                    var mode = "payment_mode" in paymentAuthorization && !empty(paymentAuthorization.payment_mode) ? paymentAuthorization.payment_mode : paymentTransaction.paymentInstrument.paymentMethod;
                    var gcData = JSONHelper.parse(paymentTransaction.custom.gcData);
                    var expiryDate = null;
                    if (!empty(gcData) && !empty(gcData.expiryDate)) {
                        var dateObj = new Date(gcData.expiryDate);
                        var month = ('0' + (dateObj.getMonth() + 1)).slice(-2); // MM
                        var year = dateObj.getFullYear();
                        expiryDate = month + '/' + year;
                    }
                   
                    paymentInfo.push({
                        status: payment_status,
                        mode: mode,
                        identifier: paymentTransaction.custom.giftcardNumber,
                        identifier_format: Enums.GiftCard.identifier_format,
                        identifier_type:Enums.GiftCard.identifier_type,
                        amount: paymentTransaction.amount.value,
                        expiry: expiryDate,
                        display_number: paymentTransaction.custom.giftcardLastFour,
                        address: address
                    });
                }
            } else {
                var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
                var amounts = COHelpers.getOrderSummary(this.dwOrder);
                // Handle Credit Card Instruments
                var ccPaymentInstruments = this.dwOrder.getPaymentInstruments(PaymentInstrument.METHOD_CREDIT_CARD).toArray();
                for (var currentPaymentInstrument of ccPaymentInstruments) {
                    var paymentTransaction = currentPaymentInstrument.getPaymentTransaction();
                    var paymentGatewayResponse = JSONHelper.parse(paymentTransaction.custom.ccAuthResponse);
    
                    var paymentAuthorization = paymentGatewayResponse.error ? {} : paymentGatewayResponse.auth_response.authorizations.credit_cards[0];
                    paymentAuthorization.status = paymentAuthorization && "status" in paymentAuthorization && (paymentAuthorization.status === 'AUTHORIZED') ? this.paymentStatus.AUTHORIZED : "result" in paymentAuthorization ? paymentAuthorization.status : Enums.PlaceOrderStatus.SOFTDECLINE;
                    paymentGatewayResponse = paymentGatewayResponse.error ? "" : paymentGatewayResponse;
                    var payment_status = paymentAuthorization.status || Enums.PlaceOrderStatus.SOFTDECLINE;
                    payment_status == Enums.PaymentStatus.SOFTDECLINE ? Enums.PlaceOrderStatus.SOFTDECLINE : payment_status;
                    var mode = "payment_mode" in paymentAuthorization && !empty(paymentAuthorization.payment_mode) ? paymentAuthorization.payment_mode : paymentTransaction.paymentInstrument.paymentMethod;
                    var expiryDate =
                        StringUtils.formatNumber(currentPaymentInstrument.creditCardExpirationMonth, "00") +
                        "/" +
                        currentPaymentInstrument.creditCardExpirationYear;
    
                    // If Auth call throws error or in case of timeout, send basic details for reauthorization
                    if (empty(paymentGatewayResponse) || empty(paymentGatewayResponse.auth_response.authorizations)) {
                        paymentInfo.push({
                            status: payment_status,
                            identifier: currentPaymentInstrument.creditCardToken,
                            identifier_format: require("*/cartridge/scripts/PaymentAPIConstants").PAYMENT_ID_FORMAT,
                            expiry: expiryDate,
                            identifier_type: paymentRequestDataHelper.getGapCreditCardType(PaymentInstrument, currentPaymentInstrument.creditCardType),
                            amount: amounts.totalGross,
                            display_number: currentPaymentInstrument.creditCardNumberLastDigits,
                            mode: mode,
                            address: address
                        });
                    } else {
                        paymentInfo.push({
                            status: payment_status,
                            mode: mode,
                            identifier: paymentAuthorization.payment_identifier,
                            identifier_format: paymentAuthorization.payment_identifier_format,
                            identifier_type: paymentAuthorization.card_type || paymentRequestDataHelper.getGapCreditCardType(PaymentInstrument, currentPaymentInstrument.creditCardType),
                            amount: amounts.totalGross,
                            expiry: expiryDate,
                            display_number: currentPaymentInstrument.creditCardNumberLastDigits,
                            address: address
                        });
                    }
                }
            }
        } catch (error) {
            this.logger.error("getPaymentInfo method " + error);
        }
        return paymentInfo;
    },

    getTaxesInfo: function () {
        try {
            var apiOrder = this.dwOrder;
            var preferencesTaxes = [];

            for (var shipment of this.dwShipments) {
                if (shipment.ID !== "pickup") {
                    var shippingLineItems = shipment.getShippingLineItems().toArray();
                    for (var shippingLineItem of shippingLineItems) {
                        var taxBasisAmount = new Money(0, apiOrder.currencyCode);
                        var taxAmount = new Money(0, apiOrder.currencyCode);
                        var grossPrice = shippingLineItem.adjustedGrossPrice;
                        var shipAmount = this.getShippingLevelDiscountTotal(apiOrder);
                        if (grossPrice.isAvailable() && grossPrice.valueOrNull != 0 && shipAmount != 0) {
                            taxBasisAmount = shippingLineItem.adjustedNetPrice;
                            taxAmount = shippingLineItem.tax;
                        }
                        preferencesTaxes.push({
                            name: this.pricingAttr.TAX_TYPE_VAT,
                            percentage: 0.00, // ?
                            amount: formatUtil.formatMoneyValue(taxAmount),
                            taxable_amount: formatUtil.formatMoneyValue(taxBasisAmount)
                        });
                    }
                }
            }
        } catch (error) {
            this.logger.error(error);
            return [];
        }

        return preferencesTaxes;
    },

    getPickupTaxesInfo: function () {
        try {
            var apiOrder = this.dwOrder;
            var pickupTaxes = [];

            for (var shipment of this.dwShipments) {
                var shippingLineItems = shipment.getShippingLineItems().toArray();
                for (var shippingLineItem of shippingLineItems) {
                    var taxBasisAmount = new Money(0, apiOrder.currencyCode);
                    var taxAmount = new Money(0, apiOrder.currencyCode);
                    var shippingCost = getShippingCost(shipment.shippingMethod, shipment);
                    if (shippingCost != 0) {
                        taxBasisAmount = shippingLineItem.adjustedNetPrice;
                        taxAmount = shippingLineItem.tax;
                    }
                    var isBopisShipment = shipment.shippingMethod && shipment.shippingMethod.custom && shipment.shippingMethod.custom.storePickupEnabled === true;
                    if (isBopisShipment) {
                        pickupTaxes.push({
                            name: this.pricingAttr.TAX_TYPE_VAT,
                            percentage: 0.00, // ?
                            amount: formatUtil.formatMoneyValue(taxAmount),
                            taxable_amount: formatUtil.formatMoneyValue(taxBasisAmount)
                        });
                    }
                }
            }
        } catch (error) {
            this.logger.error(error);
            return [];
        }

        return pickupTaxes;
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
