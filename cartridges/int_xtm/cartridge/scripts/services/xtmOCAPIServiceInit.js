/* eslint no-param-reassign: ["error", { "props": false }] */
'use strict';

var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');

/**
 * List files in the Site library
 * @param {string} url url string
 * @param {string} paramPair param pair string
 * @returns {string} appended url
 */
function appendToURL(url, paramPair) {
    var appendChar = '?';
    if (url.indexOf('?') > -1) {
        appendChar = '&';
    }
    return url + appendChar + paramPair;
}

var xtmOcapiService = LocalServiceRegistry.createService('xtm.ocapi.service', {
    createRequest: function (svc, args) { //eslint-disable-line
        if (args.url) {
            if (args.type === 'product' || args.type === 'category' || args.type === 'contentasset') {
                var serviceCredentials = svc.getConfiguration().credential;
                args.url = appendToURL(args.url, 'client_id=' + serviceCredentials.user);
            }

            if (args.locale) {
                args.url = appendToURL(args.url, 'locale=' + args.locale);
            }

            svc.setURL(args.url);
        }
        if (args.overwrite) {
            svc.addHeader('x-dw-http-method-override', 'PATCH');
        }

        if (args.authToken) {
            svc.addHeader('Authorization', 'Bearer ' + args.authToken);
        }

        if (args.method) {
            svc.setRequestMethod(args.method);
        }
        if (args.reqData) {
            return JSON.stringify(args.reqData);
        }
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

module.exports = xtmOcapiService;
