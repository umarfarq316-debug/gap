"use strict";

// dw scripts
var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var ContentMgr = require("dw/content/ContentMgr");
var Logger = require("dw/system/Logger").getLogger("GapTech", "CRMProfile");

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
 * Constructs the CRM profile object for the given member ID
 *
 * @constructor CRMProfile
 * @param {String} memberID
 * @param {Boolean} sqrcIMG
 */
function CRMProfile(memberID, sqrcIMG) {
    var AuthHelper = require("*/cartridge/scripts/login/auth");

    this.empty = true;
    this.raw = null;
    this.active = false;
    this.memberID = memberID || AuthHelper.getExternalCustomerID();
    this.hasSqrcImg = sqrcIMG;

    this.init();
}

// Initializes the CRMProfile object and sets the properties based on the API response
CRMProfile.prototype.init = function () {
    try {
        var activeBrand = session.custom.brand.toUpperCase();

        this.getProfileFromAPI();
        this.activeBrand = activeBrand;

        if (!empty(this.raw)) {
            var customerProfile = this.raw;
            this.empty = false;
            this.active = customerProfile && empty(customerProfile.deactivatedAt);
            this.email = customerProfile.emailAddress;
            this.firstName = customerProfile.firstName;
            this.lastName = customerProfile.lastName;
            this.firstNameKana = customerProfile.firstNameKatakana || "";
            this.lastNameKana = customerProfile.lastNameKatakana || "";
            this.fullName = customerProfile.firstName + " " + customerProfile.lastName;
            this.fullNameKana = customerProfile.lastNameKatakana + " " + customerProfile.firstNameKatakana + " " + "様";
            this.fullNameKanaFormatted = this.fullNameKana.length > 15
                ? (this.fullNameKana.slice(0, 15) + "...") : this.fullNameKana;
            this.gender = customerProfile.gender || "";
            this.phone = customerProfile.phoneNumber || "";
            this.address = customerProfile.address || {};
            this.birthDate = customerProfile.birthdate || "";
            this.membershipNumber = customerProfile.membershipNumber || "";
            this.formattedBirthDate = Resource.msgf("profile.birthdate.format", "account", null, this.birthDate.split("-"));
            this.formattedMemberID = Resource.msgf("format.member.id", "account", null, this.membershipNumber.split(""));
            this.dmSubscribed = customerProfile.dm && customerProfile.dm.isSubscribe;
            this.sqrcImg = customerProfile.membershipNumberSqrcImageUrl && customerProfile.membershipNumberSqrcImageUrl.indexOf("https") != -1
                ? customerProfile.membershipNumberSqrcImageUrl : ("https://" + customerProfile.membershipNumberSqrcImageUrl);

            var formattedBrand = [];
            customerProfile.receiveRewardBrands.forEach(function (brand) { formattedBrand.push(Enum.Brand.NAMESPACE[brand]); });

            // Reverse the order of the brands if the active brand is not the first in the list
            // or if the entry brand is not the first in the list
            if (formattedBrand.length > 1) {
                if (formattedBrand.indexOf(activeBrand) != 0) {
                    customerProfile.receiveRewardBrands.reverse();
                    formattedBrand.reverse();
                }
            }

            if (customerProfile.address) {
                this.address.zipCode = StringHelpers.insertAt((customerProfile.address.zipCode || ""), 3, "-");
            }

            this.registeredBrands = formattedBrand;
            this.receiveRewardBrands = customerProfile.receiveRewardBrands;
            this.livesWith = customerProfile.familyLivingTogethers;

            this.news = [];

            if (customerProfile.gap.gapMailNews.isSubscribe) {
                this.news.push(Resource.msg("gap.news.profile", "account", null));
            }

            if (customerProfile.bananaRepublic.brMailNews.isSubscribe) {
                this.news.push(Resource.msg("br.news.profile", "account", null));
            }

            if (customerProfile.bananaRepublic.brfsMailNews.isSubscribe) {
                this.news.push(Resource.msg("brfs.news.profile", "account", null));
            }

            this.getMembershipDetails(customerProfile);
            this.getMembershipDetail(customerProfile);
        }
    } catch (error) {
        Logger.error("Error in CRMProfile.init: {0}", error);
    }

    return this;
};

// Get the customer's membership details
// @param {Object} customerProfile - The customer's profile
// @return {Object} - The customer's membership details
// @private
CRMProfile.prototype.getMembershipDetails = function (customerProfile) {
    var memberShip = [];

    try {
        this.receiveRewardBrands.forEach(function (brand) {
            var brandCode = Enum.Brand.NAMESPACE[brand];
            var memberShipBrand = customerProfile[StringHelpers.toCamelCase(brand)];

            var brandMembership = {};
            brandMembership.brandLogo = createIconUrl(brandCode + "-coupon");
            brandMembership.brandID = brandCode;

            var currentStage = memberShipBrand.stage;
            var description = null;

            if (!empty(currentStage)) {
                var stageName = currentStage.current;
                var annualPurchase = currentStage.annualPurchase;
                var nextStage = annualPurchase.remainingForNextStage;

                var date = new Date();
                var currentYear = date.getFullYear();

                // Fiscal year always between Feb 01, XXXX - Jan 31, XXXX + 1
                var endOfFiscalYear = (new Date(currentYear, 0, 31) <= date)
                    ? new Date(currentYear + 1, 0, 31) : new Date(currentYear, 0, 31);

                brandMembership.stage = stageName;
                brandMembership.memberLogo = createIconUrl(brandCode + "-membership-" + stageName);
                brandMembership.subSectionLabel = Resource.msg("label.membership." + brandCode.toLowerCase() + "." + stageName.toLowerCase(), "account", null);
                brandMembership.moneyAmount = annualPurchase.moneyAmount;
                brandMembership.remainingMoneyAmount = nextStage ? nextStage.moneyAmount : 0;
                brandMembership.transactionCount = annualPurchase.transactionCount > Enum.Customer.CRM.TRANSACTION_COUNT_MAX
                    ? Enum.Customer.CRM.TRANSACTION_COUNT_MAX : annualPurchase.transactionCount;
                brandMembership.remainingTransactionCount = nextStage ? nextStage.transactionCount : 0;
                brandMembership.level = 2;

                // Determines the stage of the Current membership tier
                if (stageName.toLowerCase() != "white") {
                    if (annualPurchase.moneyAmount == 0 && annualPurchase.transactionCount == 0) {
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
                brandMembership.totalTransactions = brandMembership.totalTransactions > Enum.Customer.CRM.TRANSACTION_COUNT_MAX ?
                    Enum.Customer.CRM.TRANSACTION_COUNT_MAX : brandMembership.totalTransactions;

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
        Logger.error("Error in CRMProfile.getMembershipDetails: {0}", error);
    }

    this.memberShip = memberShip;
};

CRMProfile.prototype.getMembershipDetail = function (customerProfile) {
    var memberShip = [];

    try {
        this.receiveRewardBrands.forEach(function (brand) {
            var brandCode = Enum.Brand.NAMESPACE[brand];
            var memberShipBrand = customerProfile[StringHelpers.toCamelCase(brand)];

            var brandMembership = {};
            brandMembership.brandLogo = createIconUrl(brandCode + "-coupon");
            brandMembership.brandID = brandCode;

            var currentStage = memberShipBrand.stage;
            var description = null;

            if (!empty(currentStage)) {
                var stageName = currentStage.current;
                var annualPurchase = currentStage.annualPurchase;
                var nextStage = annualPurchase.remainingForNextStage;

                var date = new Date();
                var currentYear = date.getFullYear();

                // Fiscal year always between Feb 01, XXXX - Jan 31, XXXX + 1
                var endOfFiscalYear = (new Date(currentYear, 0, 31) <= date)
                    ? new Date(currentYear + 1, 0, 31) : new Date(currentYear, 0, 31);

                brandMembership.stage = stageName;
                brandMembership.memberLogo = createIconUrl(brandCode + "-membership-" + stageName);
                brandMembership.subSectionLabel = Resource.msg("label.membership." + brandCode.toLowerCase() + "." + stageName.toLowerCase(), "account", null);
                brandMembership.moneyAmount = annualPurchase.moneyAmount;
                brandMembership.remainingMoneyAmount = nextStage ? nextStage.moneyAmount : 0;
                brandMembership.transactionCount = annualPurchase.transactionCount > Enum.Customer.CRM.TRANSACTION_COUNT_MAX
                    ? Enum.Customer.CRM.TRANSACTION_COUNT_MAX : annualPurchase.transactionCount;
                brandMembership.remainingTransactionCount = nextStage ? nextStage.transactionCount : 0;
                brandMembership.level = 2;

                // Determines the stage of the Current membership tier
                if (stageName.toLowerCase() != "white") {
                    if (annualPurchase.moneyAmount == 0 && annualPurchase.transactionCount == 0) {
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
                brandMembership.totalTransactions = brandMembership.totalTransactions > Enum.Customer.CRM.TRANSACTION_COUNT_MAX ?
                    Enum.Customer.CRM.TRANSACTION_COUNT_MAX : brandMembership.totalTransactions;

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
        Logger.error("Error in CRMProfile.getMembershipDetails: {0}", error);
    }

    this.memberShip = memberShip;
};

// Returns the CRM API response for the current logged in customer
CRMProfile.prototype.getProfileFromAPI = function () {
    var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
    var marigoldAPI = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
    var Transaction = require("dw/system/Transaction");
    try {
        // If customer is not logged in, return null/fallback to default value
        if (session.customer && session.customer.authenticated) {
            var apiResponse = CRMProfileHelper.getCustomerProfile(this.memberID, this.hasSqrcImg);
            this.error = apiResponse.error?apiResponse.error:null;
            var profile = !apiResponse.error ? apiResponse.parseJSON() : null;
            this.raw = profile && !profile.error && !empty(profile.message) ? profile.message : null;
            Transaction.wrap(function () {
                var customerProfile = session.customer.profile;
                customerProfile.custom.CRMResponse = !apiResponse.error && apiResponse.response ? apiResponse.response : null;
                if ((!apiResponse.error && apiResponse.response) && (customerProfile.email !==  profile.message.emailAddress)) {
                    customerProfile.email = profile.message.emailAddress;
                }

                // If the response code is 404, then the customer is not a CRM/Integrated customer
                // and the isCRMCustomer flag is set to false.
                if (apiResponse.responseCode == 404) {
                    customerProfile.custom.isCRMCustomer = false;
                }
            });
            var marigoldAuthResponse = marigoldAPI.getOAuthMarigoldAPI();
            var marigoldapiResponse = marigoldAPI.getMemberProfile(marigoldAuthResponse.access_token, this.memberID);
            this.apiError = marigoldapiResponse.error ? marigoldapiResponse.error : null;
            var marigoldProfile = !marigoldapiResponse.error ?marigoldapiResponse.parseJSON() : null;
            this.rawProfile = marigoldProfile && !marigoldProfile.error && (!marigoldProfile.data) ? marigoldProfile.data : null;
        }
    } catch (error) {
        Logger.error("Error in CRMProfile.get: {0}", error);

        return this;
    }
};

module.exports = CRMProfile;
