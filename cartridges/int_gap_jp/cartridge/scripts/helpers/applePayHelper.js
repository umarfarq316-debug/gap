"use strict";

//API Includes
var Logger = require("dw/system/Logger");
var applePayLogger = require("dw/system/Logger").getLogger("applepay", "applepay");
var Transaction = require("dw/system/Transaction");
var Resource = require("dw/web/Resource");

module.exports = {
    /**
     * set ShippingMethods request for ApplePay
     * @returns {Object} ShippingMethod object
     */
    setShippingMethods: function (basket, shippingMethods) {
        var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();
        
        // Update shipping amounts
        shippingMethods.forEach(function (lineItem) {
            if (lineItem.identifier === "standardShipping" || lineItem.identifier === "standardShippingBR") {
                lineItem.label = Resource.msg("cart.applepay.standardShipping", "cart", null);
                lineItem.detail = Resource.msg("cart.applepay.2-3.Business.Days", "cart", null);
                lineItem.amount = JSON.stringify(basket.adjustedShippingTotalPrice.value);
            }
        });
    
        // Return the correct shipping method as an array
        if (isGAPBrand) {
            return shippingMethods.filter(method => method.identifier === "standardShipping");
        } else {
            return shippingMethods.filter(method => method.identifier === "standardShippingBR");
        }
    },

    /**
     * recalculateApplePayLineItems request for applePay
     * @returns {Object} request object
     */
    recalculateApplePayLineItems: function (basket, request) {
        var amount;
        var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
        var taxes = basketCalculationHelpers.calculateTaxes(basket);
        request.forEach(function (lineItem) {
            if (lineItem.label == "Merchandise" || lineItem.label == "商品合計") {
                lineItem.label = Resource.msg("cart.applepay.merchandise", "cart", null);
                amount = parseInt(basket.adjustedMerchandizeTotalGrossPrice.value - basket.adjustedMerchandizeTotalTax.value);
                if (parseInt(lineItem.amount) == 0) {
                    lineItem.amount = JSON.stringify(amount);
                }
            } else if (lineItem.label == "Tax" || lineItem.label == "消費税") {
                lineItem.label = Resource.msg("cart.applepay.tax", "cart", null);
                lineItem.amount = JSON.stringify(basket.adjustedMerchandizeTotalTax.value);
            } else if (lineItem.label == "Standard Shipping" || lineItem.label == "通常配送") {
                lineItem.label = Resource.msg("cart.applepay.standardShipping", "cart", null);
                if (basket.adjustedShippingTotalPrice.value > 0) {
                    lineItem.amount = JSON.stringify(basket.adjustedShippingTotalPrice.value);
                } else {
                    lineItem.amount = JSON.stringify(basket.adjustedShippingTotalPrice.value);
                }
            }
        });
        if (basket.merchandizeTotalPrice - basket.adjustedMerchandizeTotalGrossPrice != 0) {
            amount = basket.adjustedMerchandizeTotalGrossPrice - basket.adjustedMerchandizeTotalTax;
            request.forEach(function (lineItem) {
                if (lineItem.label == "Merchandise" || lineItem.label == "商品合計") {
                    lineItem.amount = JSON.stringify(amount);
                }
            });
        }
        return request;
    },
    recalculateApplePayTotals: function (basket, totalObj, request) {
        var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
        basketCalculationHelpers.calculateTaxes(basket);
        var amount = 0, tax = 0, standardShipping = 0, total = 0;
        request.forEach(function (lineItem) {
            if (lineItem.label == "Merchandise" || lineItem.label == "商品合計") {
                amount = parseInt(basket.adjustedMerchandizeTotalGrossPrice.value - basket.adjustedMerchandizeTotalTax.value);
            } else if (lineItem.label == "Tax" || lineItem.label == "消費税") {
                tax = parseInt(basket.adjustedMerchandizeTotalTax.value);
            } else if (lineItem.label == "Standard Shipping" || lineItem.label == "通常配送") {
                standardShipping = parseInt(basket.adjustedShippingTotalPrice.value);
            }
        });
        total = amount + tax + standardShipping;
        if (parseInt(totalObj.amount) != total) {
            totalObj.amount = JSON.stringify(total);
        }
        return totalObj;
    },

    /**
     * Builds header for Order Details request
     * @returns {Object} Header object
     */
    populateApplePayInfo: function (decryptedPaymentInfo) {
        var JSONHelper = require("*/cartridge/scripts/helpers/json");
        var Calendar = require("dw/util/Calendar");
        var StringUtils = require("dw/util/StringUtils");
        var currentDate = StringUtils.formatCalendar(new Calendar(new Date()), "yyyy-MM-dd");
        var currentYear = currentDate ? currentDate.substring(0, 2) : Resource.msg("cart.expiry.date", "cart", null);
        var descryptedResponse = JSONHelper.parse(decryptedPaymentInfo.response);
        var applePayInfo ={
            "amount": descryptedResponse.transaction_amount,
            "expiry_month": descryptedResponse.expiry_date.substring(2, 4), // Extract month from expiry date
            "expiry_year": currentYear + descryptedResponse.expiry_date.substring(0, 2), // Extract year from expiry date
            "payer_auth_data": {
                "auth_data": descryptedResponse.auth_data && descryptedResponse.auth_data.online_payment_cryptogram ? descryptedResponse.auth_data.online_payment_cryptogram : "",
                "electronic_commerce_indicator": descryptedResponse.auth_data.eci_indicator ? descryptedResponse.auth_data.eci_indicator : "" // Replace "defaultECIValue" with a fallback if null
            },
            "identifier": descryptedResponse.identifier,
            "identifier_format": descryptedResponse.identifier_format
        };
        return applePayInfo;
    },

    /**
     * Validate Address for Apple Pay Order
     * @returns {Object} Header object
     */
    validateAndUpdateApplePayAddress: function (currentBasket) {  
        
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");             
        var billingAddress = currentBasket && currentBasket.billingAddress ? currentBasket.billingAddress : {};
        var shippingAddress = currentBasket.defaultShipment.shippingAddress; 
        
        // Perform addverfication service validation and persist status for billingAddress
        var billingAddressVerifyObj=paymentRequestDataHelper.validateApplePayAddress(this.getApplePayAddressObj(billingAddress)); 
        if (billingAddressVerifyObj && billingAddress.custom) {
            Transaction.wrap(function () {
                billingAddress.custom.verificationStatus = billingAddressVerifyObj.valid;
            });
          
        }    
        // Perform addverfication service validation and persist status for shippingAddress
        var shippingAddressVerifyObj=paymentRequestDataHelper.validateApplePayAddress(this.getApplePayAddressObj(shippingAddress));        
        if (shippingAddressVerifyObj && shippingAddressVerifyObj.addressVerifiedStatus) {
            Transaction.wrap(function () {
                shippingAddress.custom.verificationStatus = shippingAddressVerifyObj.valid;                
            });
          
        } 
    },

    /**
     * Constructs the payload object to send to AVS service call
     *
     * @param {Object} address 
     * @returns {Object}
     */
    getApplePayAddressObj: function (address) {

        var formattedStateCode = this.formatStateCode(address.postalCode);  
        var formattedAddr1 = (address.address1)?this.formatApplePayAddress(address.address1): "";
        var formattedAddr2 = (address.address2)?this.formatApplePayAddress(address.address2): "";
        if (formattedAddr1 || formattedAddr2) {
            Transaction.wrap(function () {
                address.address1 = formattedAddr1;
                address.address2 = formattedAddr2;                
            });
          
        } 
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper");
        var prefName = paymentRequestDataHelper.getPrefectureName(formattedStateCode.substring(0,2));                    
        //address verfication call
        var paymentAddVerObj = {};
        paymentAddVerObj.addressLine1 = formattedAddr1;
        paymentAddVerObj.addressLine2 = formattedAddr2;        
        paymentAddVerObj.cityName = address.city || ""; 
        paymentAddVerObj.countryCode = address.countryCode.value || "";        
        paymentAddVerObj.countyName = paymentRequestDataHelper.getCountryName(address.countryCode.value);
        paymentAddVerObj.postalCode = formattedStateCode;   
        paymentAddVerObj.stateProvinceName = prefName; 
        paymentAddVerObj.stateProvinceCode = paymentRequestDataHelper.getStateCode(prefName);

        return paymentAddVerObj;
        
    },

    /**
     * Builds header for Order Details request
     * @returns {Object} Header object
     */
    createAnonymousCustomer: function (basket) {
        try {
            var AuthHelper = require("*/cartridge/scripts/login/auth");  
            var JSONHelper = require("*/cartridge/scripts/helpers/json");

            var httpResponse = AuthHelper.createGuestAccount(basket);
            var response = JSON.parse(httpResponse.response);
            if (httpResponse.error && httpResponse.responseCode == 409) {
                var Enums = require("*/cartridge/scripts/helpers/enum");
                var errorJSON = JSONHelper.parse(httpResponse.error.message);

                // checks if profile already exists based on error code and continue checkout, else return error
                if (!empty(errorJSON) && errorJSON.errorCode != Enums.Customer.ERROR_CODE_PROFILE_EXISTS) {

                    var contentHelper = require("*/cartridge/scripts/helpers/content");
                    return ({
                        error: true,
                        cartError: false,
                        fieldErrors: [],
                        serverErrors: [contentHelper.getUnavailableServiceErrorMessage()]
                    });
                } else if (!empty(errorJSON) && errorJSON.errorCode == Enums.Customer.ERROR_CODE_PROFILE_EXISTS) {
                    session.custom.externalCustomerId = errorJSON.moreInfo;
                }
            } else if (httpResponse.error) { 
                return {error : true};
            } else {
                session.custom.externalCustomerId = response.externalCustomerId;
            }
        } catch (error) {
            applePayLogger.error("Create anonymous customer failed/ externalCustomerId doesn't exist", error);
            return {error : true};
        }
    },

    /**
     * Format the Apple pay Address for Double Byte numbers
     * @param {String} stateCode
     * @returns
     */
    formatApplePayAddress: function(appleAddress) {   
        
        appleAddress = appleAddress.replace(/ー/g, "-");
        appleAddress = appleAddress.replace(/－/g, "-");
        appleAddress = appleAddress.replace(/−/g, "-");
        var doubleReg = /[\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A]/g;
        return appleAddress.replace(doubleReg, function(ch) {
            var charCode = ch.charCodeAt(0);
            if (charCode >= 0xFF10 && charCode <= 0xFF19) { // Full-width digits
                return String.fromCharCode(charCode - 0xFEE0);
            } else if (charCode >= 0xFF21 && charCode <= 0xFF3A) { // Full-width uppercase letters
                return String.fromCharCode(charCode - 0xFEE0);
            } else if (charCode >= 0xFF41 && charCode <= 0xFF5A) { // Full-width lowercase letters
                return String.fromCharCode(charCode - 0xFEE0);
            }
            return ch; // Return the original character if it's not a full-width character
        });             

    },

    

    /**
     * Builds header object for payment API request body
     * @param {String} stateCode
     * @returns
     */
    formatStateCode: function(stateCode) {
        
        //remove the hyphen if present
        var initialStatecode = stateCode.replace(/-/g, "");
        initialStatecode = initialStatecode.replace(/ー/g, "");
        initialStatecode = initialStatecode.replace(/－/g, "");
        initialStatecode = initialStatecode.replace(/−/g, "");
        var doubleReg = /[\uFF10-\uFF19]/g;
        var formattedStatecode = initialStatecode.replace(doubleReg, function(ch) {
            return String.fromCharCode(ch.charCodeAt(0) - 65248);
        });            
        
        // If not, format it correctly
        return formattedStatecode.replace(/^(\d{3})(\d{4})$/, "$1-$2");        

    },

    /**
     * Validates the postal code format
     * @param {String} postalCode
     * @returns {Boolean} true if valid, false otherwise
     */
    isValidPostalCode: function (postalCode) {
        if (!postalCode) {
            return false; // Check if postalCode is null or undefined
        }
        var trimmed = String(postalCode).trim();
        // Define the required postal code format: 123-4567
        var pattern = /^([0-9\uFF10-\uFF19]{3})[-\uFF0D]([0-9\uFF10-\uFF19]{4})$/;
        return pattern.test(trimmed);
    }, 

    validateApplePayAddressForm : function (address) {     
        
        var applePayLogger = require("dw/system/Logger").getLogger("applepay", "applepay");
        var errors = [];
        
        if (!address || !address.firstName || !address.lastName || !address.postalCode) {
            errors.push("error.address.missing");
            applePayLogger.error("error.address.missing");
        }
        // Check for length restrictions
        if ((address.firstName && address.firstName.length == 0) || (address.firstName && address.firstName.length > 30)) {
            errors.push("error.address.firstName.length");
            applePayLogger.error("error.address.firstName.length");
        }
        if (address.lastName && address.lastName.length == 0 || (address.lastName && address.lastName.length > 30)) {
            errors.push("error.address.lastName.length");
            applePayLogger.error("error.address.lastName.length");
        }
        if (address.postalCode && address.postalCode.length == 0 || (address.postalCode && address.postalCode.length > 8) || (address.postalCode && address.postalCode.length < 8)) {
            errors.push("error.address.postalcode.length");
            applePayLogger.error("error.address.postalcode.length");
        }
        if (address.city && address.city.length == 0 || (address.city && address.city.length > 30)) {
            errors.push("error.address.city.length");
            applePayLogger.error("error.address.city.length");
        }
        if (null == address.address1 || address.address1.length == 0 || (address.address1 && address.address1.length > 50)) {
            errors.push("error.address.address1.length");
            applePayLogger.error("error.address.address1.length");
        }
        if (address.address2 && address.address2.length > 50) {
            errors.push("error.address.address2.length");
            applePayLogger.error("error.address.address2.length");
        }
        if (address.phone && address.phone.length < 10 && address.phone.length > 16) {
            errors.push("error.address.phone.length");
            applePayLogger.error("error.address.phone.length");
        }
        
        // Check for the presence of the "〒" symbol in the postal code
        var invalidSymbolPattern = /〒|^〠/;  // Check if "〒" is present anywhere or "〠" is at the beginning
        if (invalidSymbolPattern.test(address.postalCode)) {
            errors.push("error.address.postalcode.specialChar");
            applePayLogger.error("error.address.postalcode.specialChar"+address.postalCode);
            return errors;  // Error message to update shipping address
        }
        var formattedStateCode = this.formatStateCode(address.postalCode);
        if (formattedStateCode) {
            Transaction.wrap(function () {
                address.postalCode = formattedStateCode;                
            });
          
        }
        // Validate postal code format (NNN-NNNN)
        if (!this.isValidPostalCode(address.postalCode)) {
            errors.push("error.address.postalcode.invalid.format");
            applePayLogger.error("error.address.postalcode.invalid.format:"+address.postalCode);
        }
        var paymentRequestDataHelper = require("*/cartridge/scripts/util/paymentRequestDataHelper"); 
        var prefName = paymentRequestDataHelper.getPrefectureName(formattedStateCode.substring(0, 2)); 
        if (null==prefName) {
            applePayLogger.error("Invalid Prefecture ");
            errors.push("Invalid Prefecture ");
        }
        // (checking for country code "jp") & non-JP
        var countryCode = address.countryCode.value || "";
        if (address.countryCode.value == "jp") {
            countryCode = countryCode.toUpperCase();
            Transaction.wrap(function () {
                address.countryCode.value = countryCode;                
            });
        } else if (countryCode != "JP") {
            errors.push("error.invalid.countryCode");
            applePayLogger.error("error.invalid.countryCode"+countryCode);
        }
        
        return errors;
    },

    resetApplePayBasket : function (currentBasket) {   
        var collections = require("*/cartridge/scripts/util/collections");
        var PaymentInstrument = require("dw/order/PaymentInstrument");
        Transaction.wrap(function () {
            currentBasket.customerEmail = "";
            if (currentBasket.defaultShipment && currentBasket.defaultShipment.shippingAddress) {
                "countryCode" in currentBasket.defaultShipment.shippingAddress ? currentBasket.defaultShipment.shippingAddress.countryCode = "" : "";
                "postalCode" in currentBasket.defaultShipment.shippingAddress ? currentBasket.defaultShipment.shippingAddress.postalCode = "" : "";
            }
            currentBasket.custom.blackboxdeviceid = "";
            currentBasket.custom.applePayOrder = "no";
            var paymentInstruments = currentBasket.getPaymentInstruments(
                PaymentInstrument.METHOD_DW_APPLE_PAY
            );
     
            collections.forEach(paymentInstruments, function (item) {
                currentBasket.removePaymentInstrument(item);
            });
        });
    }
};
