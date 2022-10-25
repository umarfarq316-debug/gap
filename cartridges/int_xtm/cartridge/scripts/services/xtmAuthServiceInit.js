'use strict';

var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');

var Logger = require('dw/system/Logger');
// eslint-disable-next-line no-underscore-dangle
var log = Logger.getLogger('xtm');

var xtmAuthService = LocalServiceRegistry.createService('xtm.auth.service', {
    createRequest: function (svc) {
        var currentSite = require('dw/system/Site').getCurrent();
        svc.addHeader('Content-Type', 'application/json; charset=utf-8');
        svc.setRequestMethod('POST');

        return JSON.stringify({
            client: currentSite.getCustomPreferenceValue('xtmClientId'),
            password: currentSite.getCustomPreferenceValue('xtmAuthPassword'),
            userId: currentSite.getCustomPreferenceValue('xtmUserId'),
            integrationKey: currentSite.getCustomPreferenceValue('xtmIntegrationKey')
        });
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
 * Get auth token from XTM
 * @return {string | null} returns auth token
 */
function getAuthToken() {
    try {
        var response = xtmAuthService.call();
        return response.object.token;
    } catch (e) {
        log.error('Error retrieving auth token: ' + e.message);
        return null;
    }
}

module.exports = {
    getAuthToken: getAuthToken
};
