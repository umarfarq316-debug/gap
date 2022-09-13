"use strict";

/**
* Creates configuration data for NGCC chatbot
* @return {Object} - Configuration Data
*/
function getNGCCConfigData() {
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var profileHelper = require("*/cartridge/scripts/helpers/profileHelper");
    var userProfile = profileHelper.getUserProfile().profileInfo;

    var configData = {};
    configData.chatEnabled = checkApplicableBusinessHours();
    configData.email = userProfile && userProfile.emailAddress ? userProfile.emailAddress : "";
    configData.firstname = userProfile && userProfile.firstName ? userProfile.firstName : "";
    configData.lastname = userProfile && userProfile.lastName ? userProfile.lastName : "";
    configData.signedin = userProfile ? true : false;
    configData.brand = BrandHelper.getActiveBrandId();

    /* global request */
    configData.pagetype = request.pageMetaData.title;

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
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var businessHourObject = JSON.parse(preferenceHelper.getValue("applicableBusinessHoursForNGCCChat"));
    var Enums = require("*/cartridge/scripts/helpers/enum");

    var today = new Date();
    var businessHours = businessHourObject[Enums.WeekDays[today.getDay()]];
    return businessHours;
}

function adjustToJSTZone(date) {
    return date.setHours(date.getHours() + 9);
}

function getTimeInDateFormat(timeObj) {
    var date = new Date();
    var time = timeObj.split(":");
    date.setHours(parseInt(time[0], 10), parseInt(time[1], 10), parseInt(time[2], 10));
    return date;
}

module.exports = {
    getNGCCConfigData: getNGCCConfigData
};
