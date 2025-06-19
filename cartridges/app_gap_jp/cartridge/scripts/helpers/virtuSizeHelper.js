"use strict";

var System = require("dw/system/System");
var Bytes = require("dw/util/Bytes");
var preferences = require("*/cartridge/scripts/helpers/preference");

function getVirtuSizeObj(req, product) {
    var formattedDate = null;
    if (product) {
        var dateObj = product.getOnlineFrom();
        formattedDate = formatDate(dateObj);
    }
    var instanceType = System.getInstanceType();
    var pageType = preferences.getValue("page");
    var prodVersion = preferences.getValue("product_version");
    var storeName = preferences.getBrandValueFromJson("store_name");
    var customer = req.currentCustomer.raw;
    var instance = "staging";
    var device = "desktop";
    var hashedUserId = null;
    if (customer && customer.profile) {
        var MessageDigest = require("dw/crypto/MessageDigest");
        var Encoding = require("dw/crypto/Encoding");
        var msgDigest = new MessageDigest(MessageDigest.DIGEST_SHA_256);
        var userIdBytes = new Bytes(customer.profile.customerNo, "UTF-8");
        var hashedBytes = msgDigest.digestBytes(userIdBytes); 
        hashedUserId = Encoding.toHex(hashedBytes);
    }
    
    if (instanceType === System.PRODUCTION_SYSTEM) {
        instance = "production";
    }
    
    var virtuSizeObj = {
        store: storeName ? storeName.store_name : "",
        instanceType : instance,
        deviceType : device,
        hashedUserId : hashedUserId ? hashedUserId : "",
        prodVersion : formattedDate ? formattedDate : prodVersion,
        pageType : pageType
    };

    return virtuSizeObj;
}

function formatDate(dateObj) {
    var year = dateObj.getFullYear();
    var month = (dateObj.getMonth() + 1).toString().padStart(2, "0");
    var date = dateObj.getDate().toString().padStart(2, "0");
    var formattedDate = year + month + date;

    return formattedDate;
}

module.exports = exports = {
    getVirtuSizeObj : getVirtuSizeObj
};
