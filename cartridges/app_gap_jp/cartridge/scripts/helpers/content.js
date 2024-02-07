"use strict";

var suffix = require("*/cartridge/scripts/helpers/brand").getActiveBrandId();

/**
* Returns a potentially suffixed content asset ID
*
* @return {String}
*/
function getAssetID(cid) {
    return cid + "-" + suffix;
}

/**
* Returns a potentially suffixed content asset
*
* @return {Content Asset}
*/
function getAsset(cid) {
    var assetID = getAssetID(cid);
    var content = require("dw/content/ContentMgr").getContent(assetID);
    if (content && content.online) {
        return content;
    }
    return null;
}

/**
 * Returns Customer Service URL
 * @returns
 */
function getCustomerServiceURL() {
    var URLUtils = require("dw/web/URLUtils");
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var customerServiceConfig = preferenceHelper.getValueFromBrandSpecificJson("customerServiceConfigs");

    return customerServiceConfig ? URLUtils.url("CustomerService-HelpPage", "fid", customerServiceConfig.folderID, "cid", customerServiceConfig.contactID).toString() : "";
}

/**
 * Get generic unavailable service error message
 * @returns {String}
 */
function getUnavailableServiceErrorMessage() {
    var Resource = require("dw/web/Resource");

    return Resource.msgf("service.nodata.warning.message", "common", null, getCustomerServiceURL());
}

/**
 * Get replaced body of inquiry email from contact us
 * @returns {String}
 */
function getReplacedBodyForContactUsMail(inquiryObject) {
    var Site = require("dw/system/Site");
    var ContentMgr = require("dw/content/ContentMgr");
    var StringUtils = require("dw/util/StringUtils");
    var replacedHtml = "";
    var currentTime = Site.getCalendar();

    if (inquiryObject) {
        replacedHtml = ContentMgr.getContent("contact-us-mail-body").custom.body.markup;
        replacedHtml = replacedHtml.replace("[Name]", inquiryObject.contactFirstName || "");
        replacedHtml = replacedHtml.replace("[Brand_Name]", inquiryObject["brand-radio"]);
        replacedHtml = replacedHtml.replace("[Inquiry_Date_Time]", StringUtils.formatCalendar(currentTime, "yyyy/MM/dd HH:mm:ss"));
        replacedHtml = replacedHtml.replace("[KANA_Name]", inquiryObject.contactFirstNameKANA || "");
        replacedHtml = replacedHtml.replace("[Customer_Email_Address]", inquiryObject.contactEmail || "");
        replacedHtml = replacedHtml.replace("[Inquiry_Topic]", inquiryObject.contactTopic || "");
        replacedHtml = replacedHtml.replace("[Inquiry_Text]", "<p>"+inquiryObject.contactComment+"</p>" || "");
    }

    return replacedHtml;
}

module.exports = {
    getAssetID: getAssetID,
    getAsset: getAsset,
    getUnavailableServiceErrorMessage: getUnavailableServiceErrorMessage,
    getReplacedBodyForContactUsMail: getReplacedBodyForContactUsMail,
    getCustomerServiceURL: getCustomerServiceURL
};
