"use strict";

// dw scripts
var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var ContentMgr = require("dw/content/ContentMgr");
var Logger = require("dw/system/Logger").getLogger("GapTech", "MarigoldProfile");

// script modules
var Enum = require("*/cartridge/scripts/helpers/enum");
var StringHelpers = require("*/cartridge/scripts/util/stringHelpers");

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

/**
 * Constructs the MARIGOLD profile object for the given member ID
 *
 * @constructor MarigoldProfile
 * @param {String} memberID
 * @param {Boolean} sqrcIMG
 */
function MarigoldProfile(memberID, sqrcIMG) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");

    this.empty = true;
    this.raw = null;
    this.active = false;
    this.memberID = memberID || AuthHelper.getExternalCustomerID();
    this.hasSqrcImg = sqrcIMG;

    this.init();
}

function GetMembershipDetail(marigoldProfileRes) {
    var memberShip = [];
    const brandsArray = marigoldProfileRes.data.receive_reward_brands.split(",").map(brand => brand.trim());

    try {
        brandsArray.forEach(function (brand) {
            var brandCode = Enum.Brand.NAMESPACE[brand];
            var memberShipBrand = marigoldProfileRes.data;

            var brandMembership = {};
            brandMembership.brandLogo = createIconUrl(brandCode + "-coupon");
            brandMembership.brandID = brandCode;

            var currentStage = memberShipBrand.current_tier;
            var description = null;

            if (!empty(currentStage)) {
                var stageName = currentStage.current_tier;
                //var annualPurchase = currentStage.current_tier;
                var nextStage = currentStage.br_annual_purchase_amt_for_next_stage;

                var date = new Date();
                var currentYear = date.getFullYear();

                // Fiscal year always between Feb 01, XXXX - Jan 31, XXXX + 1
                var endOfFiscalYear = (new Date(currentYear, 0, 31) <= date)
                    ? new Date(currentYear + 1, 0, 31) : new Date(currentYear, 0, 31);

                brandMembership.stage = stageName;
                brandMembership.memberLogo = createIconUrl(brandCode + "-membership-" + stageName);
                brandMembership.subSectionLabel = Resource.msg("label.membership." + brandCode.toLowerCase() + "." + stageName.toLowerCase(), "account", null);
                brandMembership.moneyAmount = currentStage.br_annual_purchase_amt;
                brandMembership.remainingMoneyAmount = nextStage ? nextStage : 0;
                brandMembership.transactionCount = currentStage.br_annual_purchase_cnt > Enum.Customer.MARIGOLD.TRANSACTION_COUNT_MAX
                    ? Enum.Customer.MARIGOLD.TRANSACTION_COUNT_MAX : currentStage.br_annual_purchase_cnt;
                brandMembership.remainingTransactionCount = currentStage ? currentStage.br_annual_purchase_cnt_for_next_stage : 0;
                brandMembership.level = 2;

                // Determines the stage of the Current membership tier
                if (stageName.toLowerCase() != "white") {
                    if (currentStage.br_annual_purchase_amt == 0 && currentStage.br_annual_purchase_cnt == 0) {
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

    this.memberShip = memberShip;
}

module.exports = { 
    GetMembershipDetail: GetMembershipDetail
};
