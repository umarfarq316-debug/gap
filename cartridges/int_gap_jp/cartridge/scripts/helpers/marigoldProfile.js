"use strict";

// dw scripts
var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var ContentMgr = require("dw/content/ContentMgr");
var Logger = require("dw/system/Logger").getLogger("Marigold", "MarigoldProfile");

// script modules
var Enum = require("*/cartridge/scripts/helpers/enum");

// Returns the static content for the given content ID
function getDescriptionContent(cid) {
    var content = ContentMgr.getContent(cid);
    if (content && content.isOnline()) {
        return (content.custom && content.custom.body) ? content.custom.body.toString() : null;
    }
    return null;
}

// creates the static image url with the given name
function createIconUrl(name) {
    return URLUtils.staticURL("/images/brand/" + name.toLowerCase() + ".svg");
}

function syncRewardBrandsIfMissing(userID) {
    var marigold = require('*/cartridge/scripts/api/marigoldLoyaltyAPI');
    var CRMProfileHelper = require('*/cartridge/scripts/helpers/CRMProfileHelper');
    var JSONHelper = require('*/cartridge/scripts/helpers/json');
    try {
        var marigoldProfileRes = marigold.getMemberProfile();
        var rewardsBrandsValue = marigoldProfileRes.data.receive_reward_brands;
        if (empty(rewardsBrandsValue)) {
            var crmProfileData = CRMProfileHelper.getCustomerProfile(userID, false);
            var crmProfileDataResponse = crmProfileData.error == null && crmProfileData.response ?
                JSONHelper.parse(crmProfileData.response) : null;
            var profileData = crmProfileDataResponse != null && crmProfileDataResponse.message ? crmProfileDataResponse.message : null;
            if (profileData && profileData.receiveRewardBrands) {
                var rewardsBrandsArray = profileData.receiveRewardBrands;
                var rewardsBrandsValueArray = [];
                for (var i = 0; i < rewardsBrandsArray.length; i++) {
                    rewardsBrandsValueArray.push(rewardsBrandsArray[i]);
                }
                rewardsBrandsValue = rewardsBrandsValueArray.join(",");
                var profileDataObject = {
                    customer: {
                        brandpreference: rewardsBrandsValue
                    }
                };

                var profileUpdateResponse = marigold.updateProfile(profileDataObject, userID, profileData.membershipNumber);
                if (profileUpdateResponse.error) {
                    Logger.error("Failed to update Marigold profile: {0}", JSON.stringify(profileUpdateResponse));
                }
            }
        }
    } catch (error) {
        Logger.error("Error in syncRewardBrandsIfMissing: {0}", error.message);
    }
}

function GetMembershipDetail(marigoldProfileRes) {
    var memberShip = [];
    var receiveRewardBrands = marigoldProfileRes.data.receive_reward_brands;
    var brandsArray = receiveRewardBrands.includes("Both") ? ["GAP", "BANANA REPUBLIC"] : [receiveRewardBrands.toUpperCase()];

    try {
        brandsArray.forEach(function (brand) {
            var brandCode = Enum.Brand.NAMESPACE[brand];
            var memberShipBrand = marigoldProfileRes.data;

            var brandMembership = {};
            brandMembership.brandLogo = createIconUrl(brandCode + "-coupon");
            brandMembership.brandID = brandCode;

            var currentStage = memberShipBrand.current_tier;
            var description = null;

            if (!empty(currentStage) && (brandCode !== "GAP")) {
                var stageName = currentStage;
                //var annualPurchase = currentStage.current_tier;
                var nextStage = memberShipBrand.br_annual_purchase_amt_for_next_stage;

                var date = new Date();
                var currentYear = date.getFullYear();

                // Fiscal year always between Feb 01, XXXX - Jan 31, XXXX + 1
                var endOfFiscalYear = (new Date(currentYear, 0, 31) <= date)
                    ? new Date(currentYear + 1, 0, 31) : new Date(currentYear, 0, 31);

                brandMembership.stage = stageName;
                brandMembership.memberLogo = createIconUrl(brandCode + "-membership-" + stageName);
                brandMembership.subSectionLabel = Resource.msg("label.membership." + brandCode.toLowerCase() + "." + stageName.toLowerCase(), "account", null);
                brandMembership.moneyAmount = memberShipBrand.br_annual_purchase_amt;
                brandMembership.remainingMoneyAmount = nextStage ? nextStage : 0;
                brandMembership.transactionCount = memberShipBrand.br_annual_purchase_cnt > Enum.Customer.MARIGOLD.TRANSACTION_COUNT_MAX
                    ? Enum.Customer.MARIGOLD.TRANSACTION_COUNT_MAX : memberShipBrand.br_annual_purchase_cnt;
                brandMembership.remainingTransactionCount = memberShipBrand ? memberShipBrand.br_annual_purchase_cnt_for_next_stage : 0;
                brandMembership.level = 2;

                // Determines the stage of the Current membership tier
                if (stageName.toLowerCase() != "white") {
                    if (memberShipBrand.br_annual_purchase_amt == 0 && memberShipBrand.br_annual_purchase_cnt == 0) {
                        brandMembership.level = 1;
                    } else if (brandMembership.remainingMoneyAmount == 0
                        && brandMembership.remainingTransactionCount == 0) {
                        brandMembership.level = 3;
                        endOfFiscalYear = new Date(endOfFiscalYear.getFullYear() + 1, 0, 31);
                    }
                }

                brandMembership.endOfFiscalYear = endOfFiscalYear.getFullYear() + "/" + (endOfFiscalYear.getMonth() + 1) + "/" + endOfFiscalYear.getDate();

                // static info
                var descriptionStr = "membership-desc-" + brandCode.toLowerCase() + "-" + stageName.toLowerCase() + brandMembership.level;
                description = getDescriptionContent(descriptionStr) || "";

                brandMembership.description = Resource.msgf("description.membership." + brandCode.toLowerCase(), "account", description, brandMembership.endOfFiscalYear, brandMembership.remainingMoneyAmount, brandMembership.remainingTransactionCount);
                brandMembership.amountLabel = Resource.msg("label.membership.amount", "account", null);
                brandMembership.transactionLabel = Resource.msg("label.membership.transaction", "account", null);

                brandMembership.totalAmount = brandMembership.moneyAmount + brandMembership.remainingMoneyAmount;
                brandMembership.totalTransactions = brandMembership.transactionCount + brandMembership.remainingTransactionCount;

                // To ensure the transaction bar chart to display max value of 2/2.
                brandMembership.totalTransactions = brandMembership.totalTransactions > Enum.Customer.MARIGOLD.TRANSACTION_COUNT_MAX ?
                    Enum.Customer.MARIGOLD.TRANSACTION_COUNT_MAX : brandMembership.totalTransactions;

                brandMembership.amountProgressed = (brandMembership.moneyAmount/brandMembership.totalAmount) * 100 ;
                brandMembership.transactionProgressed = (brandMembership.transactionCount/brandMembership.totalTransactions) * 100 ;

            } else {
                description = getDescriptionContent("membership-desc-" + brandCode.toLowerCase()) || "";

                brandMembership.stage = "";
                brandMembership.memberLogo = createIconUrl(brandCode + "-membership");
                brandMembership.description = Resource.msgf("description.membership." + brandCode.toLowerCase(), "account", description);
                brandMembership.subSectionLabel = Resource.msg("label.membership." + brandCode.toLowerCase(), "account", null);
            }

            memberShip.push(brandMembership);
        });
    } catch (error) {
        Logger.error("Error in MarigoldProfile.getMembershipDetails: {0}", error);
    }

    return memberShip;
}

module.exports = { 
    GetMembershipDetail: GetMembershipDetail,
    syncRewardBrandsIfMissing: syncRewardBrandsIfMissing
};
