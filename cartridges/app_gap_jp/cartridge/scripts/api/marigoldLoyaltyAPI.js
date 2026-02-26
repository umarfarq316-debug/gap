"use strict";

var ApiConstants = require("*/cartridge/scripts/APIConstants");
var preferences = require("*/cartridge/scripts/helpers/preference");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var Logger = require("dw/system/Logger").getLogger("MarigoldAPI", "OAuth");

var SEPARATOR = "/";
var headers = {
    "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
    "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED
};

function getOAuthMarigoldAPI() {
    try {
        var UrlsHelper = require("*/cartridge/scripts/helpers/url.js");
        var path = UrlsHelper.appendParams(ApiConstants.OAUTH_TOKEN_MARIGOLD_ENDPOINT, null);
        
        var requestBody = {
            "grant_type": preferences.getValue("grant_type"),
            "client_id": preferences.getValue("client_id"),
            "client_secret": preferences.getValue("client_secret")
        };
        var response = GapServicesManager.post(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({body: requestBody});

        var parsedResponse = response.parseJSON();
        if (parsedResponse && parsedResponse.access_token) {
            session.privacy.marigoldAuthToken = parsedResponse.access_token;
        }

        return parsedResponse;

    } catch (error) {
        Logger.error("Error during OAuth request: {0}", error.message);
        
        return {error: true};
    }    
}

/**
 * @description Create the Marigold customer profile
 * @param {SfraFormBase} form
 * @param {String} External memberID
 * @returns {Object} Profile data
 */
function createMarigoldMemberSSO(form, memberID, access_token) {
    try {
        var formObject = form ? form.toObject() : null;
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var externalCustomerID = (memberID || AuthHelper.getExternalCustomerID());
        var path = ApiConstants.SSO_ENDPOINT;
        var requestBody = {};

        if (!empty(formObject)) {
            requestBody = {
                access_token: access_token,
                first_name: formObject.customer.firstname,
                last_name: formObject.customer.lastname,
                email: formObject.customer.email,
                integration_id: externalCustomerID
            }; 
        } else {
            requestBody = {
                access_token: access_token,
                integration_id: externalCustomerID
            };
        }

        var response = GapServicesManager.post(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({
                body: requestBody
            });

        var parsedResponse = response.parseJSON();
        
        if (parsedResponse && parsedResponse.data.access_token) {
            session.privacy.ssoToken = parsedResponse.data.access_token;
        }

        return parsedResponse;
        
    } catch (error) {
        Logger.error("Error during creating member in marigold: {0}", error.message);

        return {
            error: true
        };
    }
}

function updateProfile(form, memberID) {
    try {
        var requestBody;
        var brandsArray;
        var receiveRewardBrands;
        var access_token = session.privacy.ssoToken;
        if (empty(access_token)) {
            var oauthResponse = getOAuthMarigoldAPI();
            // This will internally fetch OAuth token and create SSO token
            var ssoResponse = createMarigoldMemberSSO(form, memberID, oauthResponse.access_token);

            if (!ssoResponse || ssoResponse.error) {
                Logger.error("Failed to obtain Marigold SSO token for profile update");
                return { 
                    error: true 
                };
            }

            access_token = session.privacy.ssoToken;
        }

        var httpHeaders = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "Authorization": "Bearer " + access_token
        };

        var path = ApiConstants.MARIGOLD_UPDATE_PROFILE_ENDPOINT;
        if (form.formType === "formGroup") {
            var formObject = form.toObject();
            receiveRewardBrands = "Both";
            requestBody = {
                birthdate: formObject.customer.birthday,
                receive_reward_brands: receiveRewardBrands
            }; 
        } else {
            receiveRewardBrands = "Both";
            requestBody = {
                receive_reward_brands: receiveRewardBrands
            };
        }

        var response = GapServicesManager.put(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(httpHeaders)
            .send({
                body: requestBody
            });

        return response.parseJSON();

    } catch (error) {
        Logger.error("Error during updating profile in marigold: {0}", error.message);

        return {
            error: true
        };
    }
}

function getAvailablePoints(memberID) {
    try {
        
        var marigoldAuthToken = session.privacy.marigoldAuthToken;

        var newTokenResponse = createMarigoldMemberSSO(null, memberID, marigoldAuthToken);
        if (newTokenResponse && newTokenResponse.error) {
            var authResponse = getOAuthMarigoldAPI();
            newTokenResponse = createMarigoldMemberSSO(null, memberID, authResponse.access_token);
            if (!newTokenResponse || !newTokenResponse.data || !newTokenResponse.data.access_token) {
                Logger.error("Failed to retrieve new SSO token after token refresh.");
                Logger.error("Failed to retrieve SSO token after OAuth refresh.");
                return null;
            }
        }

        if (newTokenResponse && newTokenResponse.data && newTokenResponse.data.access_token) {
            session.privacy.ssoToken = newTokenResponse.data.access_token;
        }
        var access_token = session.privacy.ssoToken;
        
        
        var path = ApiConstants.MARIGOLD_MEMBER_SUMMARY_ENDPOINT + "?with_metric_expiration=" + true;
        var httpHeaders = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "Authorization": "Bearer " + access_token
        };
        var memberSummaryResponse = GapServicesManager.get(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(httpHeaders)
            .send();
        
        return memberSummaryResponse.parseJSON();

    } catch (error) {
        Logger.error("Error during getting member : {0}", error.message);

        return {
            error: true
        };
    }    
}

function getMarigoldRewards(memberID) {
    try {
        
        var marigoldAuthToken = session.privacy.marigoldAuthToken;

        var newTokenResponse = createMarigoldMemberSSO(null, memberID, marigoldAuthToken);
        if (newTokenResponse && newTokenResponse.error) {
            var authResponse = getOAuthMarigoldAPI();
            newTokenResponse = createMarigoldMemberSSO(null, memberID, authResponse.access_token);
            if (!newTokenResponse || !newTokenResponse.data || !newTokenResponse.data.access_token) {
                Logger.error("Failed to retrieve new SSO token after token refresh.");
                Logger.error("Failed to retrieve SSO token after OAuth refresh.");
                return null;
            }
        }

        if (newTokenResponse && newTokenResponse.data && newTokenResponse.data.access_token) {
            session.privacy.ssoToken = newTokenResponse.data.access_token;
        }
        var access_token = session.privacy.ssoToken;
        
        
        var path = ApiConstants.MARIGOLD_REWARDS_ENDPOINT;
        var httpHeaders = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "Authorization": "Bearer " + access_token
        };
        var memberRewardsResponse = GapServicesManager.get(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(httpHeaders)
            .send();
        
        return memberRewardsResponse.parseJSON();

    } catch (error) {
        Logger.error("Error during getting member : {0}", error.message);

        return {
            error: true
        };
    }    
}

function getRewardDetails(rewardID) {
    var access_token = refreshSSOToken(null);
    var reward_ID = rewardID;

    var path = ApiConstants.MARIGOLD_REWARDS_ENDPOINT + SEPARATOR + reward_ID + "?result_with_categories=" + true;
    var httpHeaders = {
        "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
        "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
        "Authorization": "Bearer " + access_token
    };
    var rewardDetail = GapServicesManager.get(ApiConstants.MARIGOLD_SERVICE)
        .setPath(path)
        .setHeaders(httpHeaders)
        .send();
    
    return rewardDetail.parseJSON();
}

/**
 * @description Gets the list of coupon data associated with the Marigold member
 * @param {String} External memberID
 * @returns {Object} Coupon data
 */
function getMarigoldMemberSummary() {
    try {
        var access_token = refreshSSOToken();
        if (!access_token) {
            return;
        }
        var path = ApiConstants.MARIGOLD_OFFER_ENDPOINT + "?processing_status=" + "pending" + "&usable=" + true + "&result_with_categories=" + true;
        var httpHeaders = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "Authorization": "Bearer " + access_token
        };
        var memberSummaryResponse = GapServicesManager.get(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(httpHeaders)
            .send();
        
        return memberSummaryResponse.parseJSON();

    } catch (error) {
        Logger.error("Error during getting member : {0}", error.message);

        return {
            error: true
        };
    }    
}

/**
 * @description Returns the coupon data for the given coupon ID
 * @param {String} couponID
 * @returns {Object} Profile data
 */
function getCouponDetails(couponID) {
    try {
        var access_token = refreshSSOToken();
        if (!access_token) {
            return;
        }
        var coupon_ID = couponID;
        var path = ApiConstants.MARIGOLD_OFFER_ENDPOINT + SEPARATOR + coupon_ID + "?result_with_categories=" + true;
        var httpHeaders = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "Authorization": "Bearer " + access_token
        };

        var response = GapServicesManager.get(ApiConstants.MARIGOLD_OFFERS_SERVICE)
            .setPath(path)
            .setHeaders(httpHeaders)
            .send();

        return response.parseJSON();

    } catch (error) {
        Logger.error("Error during getting coupon : {0}", error.message);

        return {
            error: true
        };
    }  
}

/**
 * @description Retrieves the customer profile data for the given integration ID
 *              by making an HTTP call to the Marigold services
 * @returns {Object} Profile data
 */
function getMemberProfile() {
    try {
        var access_token = refreshSSOToken();
        if (!access_token) {
            return;
        }
        var path = ApiConstants.MARIGOLD_UPDATE_PROFILE_ENDPOINT;
        var httpHeaders = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "Authorization": "Bearer " + access_token
        };

        var response = GapServicesManager.get(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(httpHeaders)
            .send();

        return response.parseJSON();

    } catch (error) {
        Logger.error("Error during getting member profile : {0}", error.message);

        return {
            error: true
        };
    }  
}

/**
 * @description Redeem the coupon code
 * @param {String} couponID offer response's sequence ID
 * @param {String} memberID Marigold member ID
 * @returns {Object} Coupon data
 */
function redeemCoupon(couponID, memberID) {
    try {
        var access_token = session.privacy.ssoToken;
        if (!access_token) {
            var oauthResponse = getOAuthMarigoldAPI();
            var ssoResponse = createMarigoldMemberSSO(null, memberID, oauthResponse.access_token);

            if (!ssoResponse || ssoResponse.error || !session.privacy.ssoToken) {
                return { error: true, message: "SSO token creation failed" };
            }

            access_token = session.privacy.ssoToken;
        }
        
        var coupon_ID = couponID;
        var path = ApiConstants.MARIGOLD_OFFER_ENDPOINT + SEPARATOR + coupon_ID;
        var requestBody = {
            processing_status :"complete"
        };

        var httpHeaders = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "Authorization": "Bearer " + access_token
        };
        var response = GapServicesManager.put(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(httpHeaders)
            .send({
                body: requestBody
            });

        return response.parseJSON();

    } catch (err) {
        Logger.error(err.message + ":" + err.stack);

        return {
            error: err
        };
    }
}

/**
 * @description Returns the Points History data for the customer
 * @param {String} PageNumber
 * @returns {Object} History data
 */
function getPointsHistory(page){
    try {
         var access_token = refreshSSOToken();
        if (!access_token) {
            return;
        }
        var marigoldConfig = preferences.getValue("marigoldPointsHistorySettings");
        if (typeof marigoldConfig === 'string') {
            marigoldConfig = JSON.parse(marigoldConfig);
        }
        var historyPeriod = marigoldConfig.historyPeriod ? marigoldConfig.historyPeriod : '24m';
        var recordsPerPage = marigoldConfig.recordsPerPage ? marigoldConfig.recordsPerPage : 10;
        var path = ApiConstants.MARIGOLD_POINTS_HISTORY_ENDPOINT + "?period=last" + historyPeriod + "&with_metric_change=true&with_detail=false&per_page=" + recordsPerPage + "&page="+page; 
        var httpHeaders = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "Authorization": "Bearer " + access_token
        };
        var memberSummaryResponse = GapServicesManager.get(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(httpHeaders)
            .send();

        return memberSummaryResponse.parseJSON();

    } catch (error) {
        Logger.error("Error while getting customer point history : {0}", error.message);
        return {
            error: true
        };
    } 

}

function getMemberSummary() {
    try {
         var access_token = refreshSSOToken();
        if (!access_token) {
            return;
        }
        var path = ApiConstants.MARIGOLD_MEMBER_SUMMARY_ENDPOINT + "?with_metric_expiration=true";
        var httpHeaders = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
            "Authorization": "Bearer " + access_token
        };
        var memberSummaryResponse = GapServicesManager.get(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(httpHeaders)
            .send();

        return memberSummaryResponse.parseJSON();

    } catch (error) {
        Logger.error("Error while getting customer summary : {0}", error.message);
        return {
            error: true
        };
    } 
}

function refreshSSOToken() {
    if (session.privacy.ssoToken) {
        return session.privacy.ssoToken;
    }

    var marigoldAuthToken = session.privacy.marigoldAuthToken;
    
    var newTokenResponse = createMarigoldMemberSSO(null, null, marigoldAuthToken);

    if (newTokenResponse && newTokenResponse.error) {
        // OAuth refresh
        marigoldAuthToken = getOAuthMarigoldAPI();
        if (!marigoldAuthToken) {
            Logger.error("Failed to refresh OAuth token for Marigold SSO.");
            return null;
        }

        newTokenResponse = createMarigoldMemberSSO(null, null, marigoldAuthToken.access_token);
        if (!newTokenResponse || !newTokenResponse.data || !newTokenResponse.data.access_token) {
            Logger.error("Failed to retrieve SSO token after OAuth refresh.");
            return null;
        }
    }

    if (newTokenResponse && newTokenResponse.data && newTokenResponse.data.access_token) {
        session.privacy.ssoToken = newTokenResponse.data.access_token;
    }

    return (newTokenResponse && newTokenResponse.data && newTokenResponse.data.access_token)
        ? newTokenResponse.data.access_token
        : null;
}


module.exports = {
    getOAuthMarigoldAPI: getOAuthMarigoldAPI,
    createMarigoldMemberSSO: createMarigoldMemberSSO,
    updateProfile: updateProfile,
    getMarigoldRewards: getMarigoldRewards,
    getRewardDetails: getRewardDetails,
    getMarigoldMemberSummary: getMarigoldMemberSummary,
    getAvailablePoints: getAvailablePoints,
    getCouponDetails: getCouponDetails,
    getMemberProfile: getMemberProfile,
    redeemCoupon: redeemCoupon,
    refreshSSOToken: refreshSSOToken,
    getPointsHistory: getPointsHistory,
    getMemberSummary: getMemberSummary
};
