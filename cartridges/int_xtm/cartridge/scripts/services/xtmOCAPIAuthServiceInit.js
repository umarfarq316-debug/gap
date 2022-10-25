'use strict';

var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
var StringUtils = require('dw/util/StringUtils');
var Logger = require('dw/system/Logger');
// eslint-disable-next-line no-underscore-dangle
var _log = Logger.getLogger('xtm');

var xtmAuthService = LocalServiceRegistry.createService('xtm.ocapi.token.get', {
    createRequest: function (svc) {
        var serviceCredentials = svc.getConfiguration().credential;
        var authHash = StringUtils.encodeBase64(serviceCredentials.user + ':' + serviceCredentials.password);
        svc.addHeader('Authorization', 'Basic ' + authHash);
        svc.addHeader('Content-Type', 'application/x-www-form-urlencoded');
        svc.addParam('grant_type', 'client_credentials');
    },

    parseResponse: function (svc, response) {
        return JSON.parse(response.text);
    },

    filterLogMessage: function (msg) {
        return msg;
    },

    mockCall: function () {
        return {
            statusCode: 200,
            statusMessage: 'OK',
            text: JSON.stringify({ access_token: 'testtoken' })
        };
    }
});

/**
 * Get auth token for OCAPI
 * @return {string | null} returns auth token
 */
function getAuthToken() {
    try {
        var response = xtmAuthService.call();
        return response.object.access_token;
    } catch (e) {
        _log.error('Error retrieving auth token: ' + e.message);
        return null;
    }
}

module.exports = {
    getAuthToken: getAuthToken
};
