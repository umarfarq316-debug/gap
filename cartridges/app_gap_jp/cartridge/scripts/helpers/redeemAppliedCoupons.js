"use strict";

var Transaction = require("dw/system/Transaction");
var Logger = require("dw/system/Logger").getLogger("Marigold", "RedeemCoupon");
var JSONHelper = require("*/cartridge/scripts/helpers/json");

/**
* Redeem the applied coupons in job
 * @param {dw.order.Order} order
 */
function processAppliedCouponRedeem(order) {
    var processedCoupons = {};

    try {
        if ("appliedCouponIDs" in order.custom && !empty(order.custom.appliedCouponIDs)) {
            var redemptionFailed = false;
            var failedCoupons = [];
            var appliedCoupons = JSONHelper.parse(order.custom.appliedCouponIDs);
            var customer = order.getCustomer();
            var externalProfiles = customer.getExternalProfiles().toArray();
            var memberID = externalProfiles.length > 0 ? externalProfiles[0].externalID : null;

            for (var couponID of appliedCoupons) {
                var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
                var authResponse = marigold.getOAuthMarigoldAPI();
                if (authResponse && authResponse.access_token) {
                    var ssoTokenResponse = marigold.createMarigoldMemberSSO(null, memberID, authResponse.access_token);

                    if (ssoTokenResponse && ssoTokenResponse.data) {
                        var couponRedemptionStatus = marigold.redeemCoupon(ssoTokenResponse.data.access_token, couponID);
                    }
                }

                if (authResponse.error || ssoTokenResponse.error || couponRedemptionStatus.error) {
                    failedCoupons.push(couponID);
                    redemptionFailed = true;
                    processedCoupons[couponID] = "failed";
                } else {
                    processedCoupons[couponID] = "success";
                }
            }

            Transaction.wrap(function () {
                order.custom.retryCouponRedemption = redemptionFailed;
                order.custom.appliedCouponIDs = JSONHelper.stringify(failedCoupons);
            });
        }
    } catch (error) {
        Logger.error(error.message + " : " + error.stack);
    }

    return processedCoupons;
}

module.exports = {
    processAppliedCouponRedeem : processAppliedCouponRedeem
};
