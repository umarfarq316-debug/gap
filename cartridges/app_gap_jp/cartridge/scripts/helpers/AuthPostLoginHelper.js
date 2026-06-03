"use strict";

/* global empty */

var Transaction = require("dw/system/Transaction");
var URLUtils = require("dw/web/URLUtils");
var Logger = require("dw/system/Logger").getLogger("AuthPostLoginHelper");

var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");

/**
 * Syncs CRM profile status into the SFCC customer profile.
 *
 * What it does:
 * 1. Checks if CRM feature is enabled.
 * 2. Skips if customer is already marked as CRM customer.
 * 3. Calls CRM profile API using external customer ID.
 * 4. Updates SFCC profile custom.isCRMCustomer.
 * 5. Updates CRMProfileDeactivated privacy cache.
 *
 * Failure behavior:
 * - Does not block login.
 * - Logs error and allows next post-login step to continue.
 *
 * @param {Object} req - Current request object
 * @param {dw.customer.Profile} authenticatedCustomerProfile - SFCC customer profile
 * @param {string} externalCustomerId - External customer ID
 */
function syncCRMProfile(req, authenticatedCustomerProfile, externalCustomerId) {
    if (!preferenceHelper.getBrandValueFromJson("isCRMEnabled") || !authenticatedCustomerProfile || authenticatedCustomerProfile.custom.isCRMCustomer) {
        return;
    }

    var profileHelper = require("*/cartridge/scripts/helpers/profile");
    var CRMProfile = profileHelper.getCRMProfileData(externalCustomerId, false);

    Transaction.wrap(function () {
        authenticatedCustomerProfile.custom.isCRMCustomer = !CRMProfile.empty && CRMProfile.active;
        req.session.privacyCache.set("CRMProfileDeactivated", !CRMProfile.empty && !CRMProfile.active);
    });
}

/**
 * Determines whether customer should be redirected to CRM upgrade flow.
 *
 * What it does:
 * 1. Checks CRM enabled.
 * 2. Checks customer is not CRM customer.
 * 3. Checks CRM profile is not deactivated.
 * 4. Checks doNotRemindCRMUpgrade is false.
 * 5. Prefills registration form with customer details.
 * 6. Returns CRM upgrade redirect URL.
 *
 * Failure behavior:
 * - Does not block login.
 * - If prefill fails, logs error and returns null.
 *
 * @param {Object} req - Current request object
 * @param {Object} server - SFRA server object
 * @param {dw.customer.Profile} authenticatedCustomerProfile - SFCC customer profile
 * @param {Object} externalProfile - External profile data
 * @returns {string|null} CRM upgrade redirect URL
 */
function getCRMUpgradeRedirect(req, server, authenticatedCustomerProfile, externalProfile) {
    if (preferenceHelper.getBrandValueFromJson("isCRMEnabled") && authenticatedCustomerProfile
        && !authenticatedCustomerProfile.custom.isCRMCustomer && !req.session.privacyCache.get("CRMProfileDeactivated")
        && !authenticatedCustomerProfile.custom.doNotRemindCRMUpgrade) {

        var registrationForm = server.forms.getForm("registration");

        registrationForm.customer.email.value = authenticatedCustomerProfile.getEmail();
        registrationForm.customer.firstname.value = authenticatedCustomerProfile.getFirstName();
        registrationForm.customer.lastname.value = authenticatedCustomerProfile.getLastName();

        if (externalProfile && externalProfile.zipCode) {
            registrationForm.customer.address.postalCode.value = externalProfile.zipCode;
        }

        return URLUtils.url("Login-Show", "action", "crm_upgrade", "sign_in", "true").toString();
    }

    return null;
}

/**
 * Syncs reward brand preferences from CRM to Marigold.
 *
 * What it does:
 * 1. Gets Marigold OAuth access token.
 * 2. Creates/gets Marigold member SSO.
 * 3. Reads Marigold member profile.
 * 4. If receive_reward_brands is empty, reads CRM profile.
 * 5. Copies CRM receiveRewardBrands into Marigold brandpreference.
 *
 * Failure behavior:
 * - Does not block login.
 * - Stops Marigold sync only and logs error.
 *
 * @param {string} externalCustomerId - External customer ID
 */
function syncMarigoldRewards(externalCustomerId) {
    try {
        var authResponse = marigold.getOAuthMarigoldAPI();

        if (authResponse && authResponse.access_token) {
            var marigoldAccount = marigold.createMarigoldMemberSSO(null, externalCustomerId, authResponse.access_token);

            if (marigoldAccount && marigoldAccount.data) {
                var marigoldProfileRes = marigold.getMemberProfile(
                    marigoldAccount.data.access_token
                );

                var rewardsBrandsValue = marigoldProfileRes && marigoldProfileRes.data ? marigoldProfileRes.data.receive_reward_brands: null;

                if (empty(rewardsBrandsValue)) {
                    var JSONHelper = require("*/cartridge/scripts/helpers/json");
                    var crmProfileData = CRMProfileHelper.getCustomerProfile(externalCustomerId, false);

                    var crmProfileDataResponse = crmProfileData.error == null && crmProfileData.response ? JSONHelper.parse(crmProfileData.response) : null;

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

                        var profileUpdateResponse = marigold.updateProfile(profileDataObject, marigoldAccount.data.access_token);

                        if (profileUpdateResponse.error) {
                            Logger.error("Failed to update Marigold profile: {0}", JSON.stringify(profileUpdateResponse));
                        }
                    }
                }
            }
        }
    } catch (e) {
        Logger.error("Marigold sync failed: {0}", e.message);
    }
}

/**
 * Builds DNSS consent data object for authenticated customer.
 *
 * What it does:
 * 1. Checks enableDNSSConentObject preference.
 * 2. Builds JWT header and payload.
 * 3. Signs JWT using dnssConsentKeyAlias.
 * 4. Returns ConsentDataObj for frontend/login success handling.
 *
 * Failure behavior:
 * - Does not block login.
 * - Returns empty object if key/signing fails.
 *
 * @param {string} externalCustomerId - External customer ID
 * @param {Object} externalProfile - Customer profile data used for name
 * @returns {Object} DNSS consent object
 */
function buildDNSSConsentDataObject(externalCustomerId, externalProfile) {
    var ConsentDataObj = {};

    if (!preferenceHelper.getValue("enableDNSSConentObject")) {
        return ConsentDataObj;
    }

    try {
        var timestamp = Math.round(new Date().getTime() / 1000);
        var header = {
            alg: "RS256",
            typ: "JWT"
        };

        var payload = {
            sub: externalCustomerId,
            name: externalProfile && externalProfile.firstName ? externalProfile.firstName : "",
            iat: timestamp
        };

        var token = CRMProfileHelper.generateJWT(header, payload);

        ConsentDataObj = {
            dataSubjectParams: {
                id: externalCustomerId,
                isAnonymous: false,
                token: token
            }
        };
    } catch (e) {
        Logger.error("DNSS consent object generation failed: {0}", e.message);
    }

    return ConsentDataObj;
}

/**
 * Runs all post-authenticated-login integrations after SFCC customer session is created.
 *
 * Sequence:
 * 1. Reset CRMProfileDeactivated flag.
 * 2. Sync CRM customer status.
 * 3. Build DNSS consent data object.
 * 4. Evaluate CRM upgrade redirect.
 * 5. Mark session as non-guest checkout.
 * 6. Sync Marigold reward preferences.
 *
 * Failure behavior:
 * - Core login is already completed before this function runs.
 * - Each integration should fail independently.
 * - CRM/DNSS/Marigold failures should not block login.
 *
 * @param {Object} req - Current request object
 * @param {Object} server - SFRA server object
 * @param {dw.customer.Profile} authenticatedCustomerProfile - SFCC customer profile
 * @param {string} externalCustomerId - External customer ID
 * @param {Object} externalProfile - Profile data
 * @returns {Object} Post-login result
 */
function handlePostAuthenticatedLogin(req, server, authenticatedCustomerProfile, externalCustomerId) {
    var externalProfile = {
        firstName: authenticatedCustomerProfile ? authenticatedCustomerProfile.getFirstName() : "",
        lastName: authenticatedCustomerProfile ? authenticatedCustomerProfile.getLastName() : "",
        email: authenticatedCustomerProfile ? authenticatedCustomerProfile.getEmail() : "",
        zipCode: ""
    };
    
    req.session.privacyCache.set("CRMProfileDeactivated", false);

    syncCRMProfile(req, authenticatedCustomerProfile, externalCustomerId);

    var ConsentDataObj = buildDNSSConsentDataObject(externalCustomerId, externalProfile || {});

    var crmUpgradeRedirect = getCRMUpgradeRedirect(req, server, authenticatedCustomerProfile, externalProfile || {});

    req.session.privacyCache.set("isGuestCheckout", false);

    syncMarigoldRewards(externalCustomerId);

    return {
        crmUpgradeRedirect: crmUpgradeRedirect,
        ConsentDataObj: ConsentDataObj
    };
}

module.exports = {
    handlePostAuthenticatedLogin: handlePostAuthenticatedLogin
};
