"use strict";

var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
/**
* Creates configuration data for NGCC chatbot
* @return {Object} - Configuration Data
*/
function getNGCCConfigData(req) {
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var profileHelper = require("*/cartridge/scripts/helpers/profileHelper");
    var Resource = require("dw/web/Resource");

    var userProfile;
    if (req.currentCustomer && req.currentCustomer.raw.authenticated) {
        userProfile = profileHelper.getUserProfile().profileInfo;
    }

    var configData = {};
    var isApplicableBussinessHours = checkApplicableBusinessHours();
    var isChatbotInititated = checkChatbotInitiated(req.querystring);
    configData.chatEnabled = (isApplicableBussinessHours && isChatbotInititated);
    configData.email = userProfile && userProfile.emailAddress ? userProfile.emailAddress : "";
    configData.firstname = userProfile && userProfile.firstName ? userProfile.firstName : "";
    configData.lastname = userProfile && userProfile.lastName ? userProfile.lastName : "";
    configData.signedin = userProfile ? true : false;
    configData.brand = BrandHelper.getActiveBrandId() === Resource.msg("global.brand.bananarepublic", "common", null) ? BrandHelper.getActiveBrandId().toUpperCase() : BrandHelper.getActiveBrandId();

    /* global request */
    configData.pagetype = request.pageMetaData.title;
    var currentRequest = request.httpParameterMap.currentRequest.stringValue.split("/");
    currentRequest.forEach(function (params) {
        if (params.includes("CustomerService")) {
            configData.pagetype = Resource.msg("NGCC.page.title.customerService.helpPage", "common", null);
        } else if (params.includes("Product")) {
            configData.pagetype = Resource.msg("NGCC.page.title.product.show", "common", null);
        } else if (params.includes("Account")) {
            configData.pagetype = Resource.msg("NGCC.page.title.account.show", "common", null);
        }
    });
    return configData;
}

function checkApplicableBusinessHours() {
    var businessHours = getBusinessHours();
    var isBusinessHours = false;

    if (businessHours) {
        var from = getTimeInDateFormat(businessHours.start);
        var to = getTimeInDateFormat(businessHours.end);

        // Adjust GMT to JST time Zone
        var now = new Date();
        now.setHours(now.getHours());
        adjustToJSTZone(now);

        if (now.getTime() > from.getTime() && now.getTime() < to.getTime()) {
            isBusinessHours = true;
        }
    }

    return isBusinessHours;
}

function getBusinessHours() {
    var businessHourObject = require("*/cartridge/scripts/helpers/json").parse(preferenceHelper.getValue("applicableBusinessHoursForNGCCChat"));
    var Enums = require("*/cartridge/scripts/helpers/enum");

    var today = new Date();
    adjustToJSTZone(today);
    var businessHours = businessHourObject[Enums.WeekDays[today.getDay()]];
    return businessHours;
}

function adjustToJSTZone(date) {
    return date.setHours(date.getHours() + 9);
}

function getTimeInDateFormat(timeObj) {
    var date = new Date();
    adjustToJSTZone(date);
    var time = timeObj.split(":");
    date.setHours(parseInt(time[0], 10), parseInt(time[1], 10), parseInt(time[2], 10));
    return date;
}

function checkChatbotInitiated(path) {

    if (session.custom.NGCCChatInitiated) {
        return true;
    }

    var pagesForChatInitiation = preferenceHelper.getValue("applicablePageTypesForNGCCChatInitiation");
    var isChatInitiated = false;
    var currentPath = path.currentRequest;

    if (pagesForChatInitiation.some(function (v) { return currentPath.indexOf(v) >= 0; })) {
        session.custom.NGCCChatInitiated = true;
        isChatInitiated = true;
    }

    return isChatInitiated;
}

module.exports = {
    getNGCCConfigData: getNGCCConfigData
};
