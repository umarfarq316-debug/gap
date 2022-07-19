"use strict";
/*global request*/

//API Includes
var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");
var Encoding = require("dw/crypto/Encoding");
var Bytes = require("dw/util/Bytes");
var Logger = require("dw/system/Logger").getLogger("CustomerProfile", "OAuth");

//script module includes
var preferences = require("*/cartridge/scripts/helpers/preference");
var JSONHelper = require("*/cartridge/scripts/helpers/json");
var GapServicesManager = require("*/cartridge/scripts/services/GapServicesManager");
var ApiConstants = require("*/cartridge/scripts/APIConstants");

module.exports = {
    /**
     *  This method calls the token service with the authentication code and gets the access token and refresh token.
     *  the refresh token will be stored in session and later will be used to access Customer Profile API.
     *
     * @param {String} oauthProvider
     * @returns {Object} access token and userInfo object
    */
    finalizeOAuthLogin: function (oauthProvider) {
        // Get an access token and fail, if none is provided
        var tokenResponse = this.obtainAccessToken();

        if (tokenResponse.error || empty(tokenResponse.response)) {
            return null;
        }

        try {
            // Parse the response
            var response = tokenResponse.parseJSON();
            response.oauthProviderId = oauthProvider;

            // Persist the access and refresh tokens in the session for use by other
            var authObject = this.setAccessToken(response);

            // User info data
            var userInfoResponse = this.obtainUserInfo(authObject.externalCustomerID, response.access_token);

            return {
                accessTokenResponse : response,
                userInfoResponse : userInfoResponse
            };
        } catch (error) {
            Logger.error(error);

            return null;
        }
    },

    /**
     * Obtains the OAuth access token from the OAuth provider using the authentication code.
     *
     * @param {string} code The authorization code to use.
     * @param {string} redirectUri The redirect URI to use.
     * @return {Object} The access token response from the OAuth provider.
     */
    obtainAccessToken:  function () {
        try {
            var authenticationCode = request.httpParameterMap.code.stringValue;

            if (empty(authenticationCode)) {
                Logger.error(Resource.msg("error.login.authcode.missing", "account", null));
                return { error: true };
            }

            return this.getOAuthTokenRequest().send({
                body: {
                    code: request.httpParameterMap.code.stringValue,
                    grant_type: ApiConstants.OAUTH_TOKEN_GRANT_TYPE,
                    redirect_uri: URLUtils.https("Login-OAuthReentryPost").toString()
                }
            });
        } catch (error) {
            Logger.error(error);

            return { error: true };
        }
    },

    /**
     * Obtains the new access token and extending the validity of token by refreshing the existing token.
     *
     * @param {String} authObj.refreshToken The current access token.
     * @returns {Object} JSON object containing the new access token.
     */
    obtainRefreshToken: function (authObj) {
        try {
            return this.getOAuthTokenRequest()
                .send({
                    body: {
                        refresh_token: authObj.refreshToken,
                        grant_type: ApiConstants.OAUTH_REFRESH_TOKEN_GRANT_TYPE,
                        redirect_uri: URLUtils.https("Login-OAuthReentryPost").toString()
                    }
                })
                .parseJSON();
        } catch (error) {
            Logger.error(error);

            return {};
        }
    },

    /**
     * Obtains the user info from the OAuth provider.
     *
     * @param {string} externalCustomerID external customer ID.
     * @param {string} accessToken The access token to use.
     * @return {Object} The user info response from the OAuth provider.
     */
    obtainUserInfo: function (externalCustomerID, accessToken) {
        try {
            var service = GapServicesManager.get(ApiConstants.OAUTH_USER_INFO_SERVICE)
                .setPath("/" + externalCustomerID)
                .setHeaders({
                    "Authorization": "Bearer " + accessToken,
                    "Content-Type": ApiConstants.CONTENT_TYPE_JSON
                })
                .send({});

            return {
                userInfo : service.error == null ? service.response : null
            };
        } catch (error) {
            Logger.error(error);

            return {
                userInfo : null
            };
        }
    },

    /**
     * Gets the stored OAuth access token from the session privacy cache,
     * Calls the credential endpoint to refresh the token if it has expired.
     *
     * @returns {Object} The OAuth access token response from the Credentials API call.
     */
    getOAuthAccessToken: function () {
        var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};

        if (empty(authObj) || empty(authObj.accessToken)) {
            return null;
        }

        // Current time in seconds
        var currentTime = Math.floor((new Date().getTime()) / 1000);

        //checks if the access token has expired
        if (currentTime >= authObj.expiryTime) {
            var newTokenResponse = this.obtainRefreshToken(authObj);

            if (newTokenResponse.access_token) {
                authObj = this.setAccessToken(newTokenResponse);
            }
        }

        return authObj.accessToken;
    },

    /**
    * Creates the OAuth token request object for the Credentials API call.
     *
     * @returns {Object} The OAuth token request object.
     */
    getOAuthTokenRequest: function () {
        //preferences
        var apiKey = preferences.getValue("gapApigeeApiKey");
        var apiSecret = preferences.getValue("gapApigeeApiSecret");

        var clientCredential = new Bytes(apiKey + ":" + apiSecret);

        return GapServicesManager.post(ApiConstants.OAUTH_TOKEN_SERVICE)
            .setPath(ApiConstants.OAUTH_TOKEN_SERVICE_ENDPOINT)
            .setHeaders({
                "Authorization": "Basic " + Encoding.toBase64(clientCredential),
                "Content-Type": ApiConstants.CONTENT_TYPE_URLENCODED,
                "X-commerce-app": ApiConstants.OAUTH_TOKEN_APP_NAME
            });
    },

    /**
     * Stores the access token to the session.
     *
     * @param {Object} response The access token response from the Credentials API call.
     */
    setAccessToken: function (response) {
        var authObj = session.privacy.auth ? JSONHelper.parse(session.privacy.auth) : {};

        authObj.accessToken = response.access_token;
        authObj.refreshToken = response.refresh_token;
        authObj.expiryTime = Math.floor((new Date().getTime()) / 1000) + response.expires_in;

        if (response.id_token) {
            // sets external customer ID.
            authObj.externalCustomerID = this.parseExternalCustomerID(response);
        }

        // sets the auth object to the session so that it can be used by other scripts.
        session.privacy.auth = JSONHelper.stringify(authObj);

        return authObj;
    },

    /**
     * Decodes the OAuth token response and retrieves the external customer ID
     *
     * @param {Object} response
     * @returns {String} external customer ID
     */
    parseExternalCustomerID: function (response) {
        try {
            // Token ID is a base64 encoded string.
            var tokenID = Encoding.fromBase64(response.id_token).toString();
            var jsonChunks = tokenID.split("}");
            var customerID = "";

            // The decoded string is split into chunks, each chunk is a JSON object.
            for (var chunk of jsonChunks) {
                var obj = JSONHelper.parse(chunk + "}");

                // Gets the external customer ID from the "sub" property.
                if (obj && obj.sub) {
                    customerID = obj.sub;
                    break;
                }
            }

            return customerID;
        } catch (error) {
            Logger.error(error);

            return "";
        }
    }
};
