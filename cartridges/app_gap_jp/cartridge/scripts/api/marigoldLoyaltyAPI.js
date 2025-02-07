"use strict";

var ApiConstants = require("*/cartridge/scripts/APIConstants");
var preferences = require("*/cartridge/scripts/helpers/preference");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var Logger = require("dw/system/Logger").getLogger("MarigoldProfile", "OAuth");

function getOAuthMarigoldAPI() {
    try {
        var UrlsHelper = require("*/cartridge/scripts/helpers/url.js");
        var path = UrlsHelper.appendParams(ApiConstants.OAUTH_TOKEN_MARIGOLD_ENDPOINT, null);
        var headers = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED
        };
        
        var requestBody = {
            "grant_type": preferences.getValue("grant_type"),
            "client_id": preferences.getValue("client_id"),
            "client_secret": preferences.getValue("client_secret")
        };
        var response = GapServicesManager.post(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({body: requestBody});

        return response.parseJSON();

    } catch (error) {
        Logger.error("Error during OAuth request: {0}", error.message);
        if (error.response) {
            Logger.error("Response status: {0}, Response body: {1}", error.response.status, error.response.text);
        }

        return {error: true};
    }    
}

function createMarigoldMember(form, memberID, access_token) {
    try {
        var formObject = form.toObject();
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var externalCustomerID = (memberID || AuthHelper.getExternalCustomerID());

        var UrlsHelper = require("*/cartridge/scripts/helpers/url.js");
        var path = UrlsHelper.appendParams(ApiConstants.CREATE_PROFILE_MARIGOLD_ENDPOINT, null);
        var headers = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED
        };

        var requestBody = {
            access_token: access_token,
            first_name: formObject.customer.firstname,
            last_name: formObject.customer.lastname,
            email: formObject.customer.email,
            integration4_id: externalCustomerID
        };

        var response = GapServicesManager.post(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({
                body: requestBody
            });

        return response.parseJSON();
    } catch (error) {
        Logger.error("Error during creating member in marigold: {0}", error.message);

        return {
            error: true
        };
    }
}

function getMarigoldMemberSummary(access_token, memberId) {
    try {
        var member_id = memberId;
        var path = ApiConstants.GET_PROFILE_MARIGOLD_ENDPOINT + "V-000091165" + "/offers/responses" + "?access_token=" + access_token;
        var headers = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED
        };

        var request_body = {
            processing_status: "pending",
            usable: "true",
            sort_by: "effectivity_end"
        };

        var memberSummaryResponse = GapServicesManager.get(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send({
                body: request_body
            });
        
        if (memberSummaryResponse.responseCode === 200) {
            var parsedData = memberSummaryResponse.parseJSON();
            return parsedData;
        }

        return null;

    } catch (error) {
        Logger.error("Error during getting member : {0}", error.message);

        return {
            error: true
        };
    }    
}

function getCouponDetails(access_token, couponID) {
    try {
        var coupon_iD = couponID;
        var path = ApiConstants.GET_OFFER_MARIGOLD_ENDPOINT + "?access_token=" + access_token + "&ids=" + coupon_iD + "&show_layout=" + "true";
        var headers = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED
        };
        
        var response = GapServicesManager.get(ApiConstants.MARIGOLD_OFFERS_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send();

        return response.error ? { error: response.error } : response.parseJSON();

    } catch (error) {
        Logger.error("Error during getting coupon : {0}", error.message);

        return {
            error: true
        };
    }  
}

function getMemberProfile(access_token, integration_id) {
    try {
        var integrationId = integration_id;
        var path = ApiConstants.GET_PROFILE_MARIGOLD_ENDPOINT + "?access_token=" + access_token + "&integration_id=" + integrationId;
        var headers = {
            "Accept": ApiConstants.MARIGOLD_CONTENT_TYPE,
            "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED
        };

        var response = GapServicesManager.get(ApiConstants.MARIGOLD_SERVICE)
            .setPath(path)
            .setHeaders(headers)
            .send();

        return response.error ? { error: response.error } : response.parseJSON();

    } catch (error) {
        Logger.error("Error during getting member profile : {0}", error.message);

        return {
            error: true
        };
    }  
}

module.exports = {
    getOAuthMarigoldAPI: getOAuthMarigoldAPI,
    createMarigoldMember: createMarigoldMember,
    getMarigoldMemberSummary: getMarigoldMemberSummary,
    getCouponDetails: getCouponDetails,
    getMemberProfile: getMemberProfile
};
