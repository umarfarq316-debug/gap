'use strict';

var Logger = require("dw/system/Logger").getLogger("GapTech", "CRMProfile");
var CRMProfileHelper = require('*/cartridge/scripts/helpers/CRMProfileHelper');
var AuthHelper = require('*/cartridge/scripts/login/auth');

/**
 * Returns QR code for InStore coupon
 * @param {Object} coupon
 * @param {string} couponID
 * @returns {string}
 */
function getInStoreCouponQRCode(couponID) {
    var QR_code = '';

    try {
        var externalCustomerID = AuthHelper.getExternalCustomerID();
        if (!externalCustomerID) {
            return QR_code;
        }

        var couponDetails = CRMProfileHelper.getCouponDetails(externalCustomerID,couponID);

        if (couponDetails && couponDetails.message && couponDetails.message.sqrcImageUrl) {
            QR_code = couponDetails.message.sqrcImageUrl;
        }

        if (couponDetails && couponDetails.code) {
            Logger.error('CRM Error | CouponID: {0} | Code: {1} | RequestID: {2}', couponID, couponDetails.code, couponDetails.requestID || 'N/A');
            return QR_code;
        }

    } catch (e) {
        Logger.error(
            'Error while fetching InStore coupon QR for couponID: {0}. Error: {1}', couponID, e.message
        );
    }

    return QR_code;
}

/**
 * Returns membership number from CRM for a given memberID
 * @param {string} memberID
 * @returns {string|null}
 */
function getMembershipNumber() {
    try {
        var JSONHelper = require("*/cartridge/scripts/helpers/json");
        var profileHelper = require("*/cartridge/scripts/helpers/profile");
        var externalCustomerID = AuthHelper.getExternalCustomerID();
        var CRMProfile = profileHelper.getCRMProfileData(externalCustomerID, false);
         
        return CRMProfile && CRMProfile.formattedMemberID ? CRMProfile.formattedMemberID : null;

    } catch (e) {
       Logger.error('Error fetching membershipNumber: {0}', e.message);
        return null;
    }
}

module.exports = {
    getInStoreCouponQRCode: getInStoreCouponQRCode,
    getMembershipNumber: getMembershipNumber
};