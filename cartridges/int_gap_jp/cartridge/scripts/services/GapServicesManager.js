"use strict";

// API includes
var LocalServiceRegistry = require("dw/svc/LocalServiceRegistry");
var Logger = require("dw/system/Logger").getLogger("GapService", "HTTPService");
var Resource = require("dw/web/Resource");

//Constants
var { CONTENT_TYPE_JSON, CONTENT_TYPE_XML,
    CONTENT_TYPE_URLENCODED } = require("*/cartridge/scripts/APIConstants");

/** createRequest callback for a service
 * @param  {dw.svc.HTTPService} service Called service object
 * @param  {Object} data Called service passed data
 * @returns {String} request body
 */
function createHttpRequest(service, data) {
    try {
        var { path, method, headers, body } = data;
        if (path) {
            var thisURL = service.getURL();
            service.setURL(thisURL + path);
        }

        if (headers) {
            Object.keys(headers).forEach(function (header) {
                service.addHeader(header, headers[header]);
            });
        }

        if (method) {
            service.setRequestMethod(method);
        }

        return body;
    } catch (error) {
        Logger.error(Resource.msgf("service.error." + service.configuration.ID, "errors", "{0}", error.toString()));

        return "";
    }
}

/**
 * Filters the log messages to prevent to log sensitive data
 *
 * @param {String} msg
 * @param {String} serviceName
 * @returns {String}
 */
function filterLogMessageByService(msg, serviceName) {
    var APIConstants = require("*/cartridge/scripts/APIConstants");
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var gapServicesManagerHelper = require("*/cartridge/scripts/helpers/gapServicesManagerHelper");
    var msgObj;
    var addresses;

    switch (serviceName) {
        case APIConstants.ADDRESS_GET_SERVICE:
            // Filters response object for get address service
            msgObj = JSONHelper.parse(msg);

            if (msgObj.firstName) {
                return gapServicesManagerHelper.getLogMessageForGetAddressService(msgObj);
            }

            break;
        case APIConstants.ADDRESSES_GET_SERVICE:
            // Filters response object for get addresses service
            msgObj = JSONHelper.parse(msg);

            if (msgObj.addresses) {
                addresses = msgObj.addresses.length ? msgObj.addresses : [msgObj.addresses];
                return gapServicesManagerHelper.getLogMessageForGetAddressesService(addresses);
            }

            break;
        case APIConstants.ADDRESS_POST_SERVICE:
            // Filters request and response object for save address service
            msgObj = JSONHelper.parse(msg);

            if (!empty(msgObj.firstName)) {
                return gapServicesManagerHelper.getLogMessageForSaveAddressService(msgObj);
            }

            break;
        case APIConstants.ADDRESS_UPDATE_SERVICE:
            // Filters request and response object for update address service
            msgObj = JSONHelper.parse(msg);

            if (!empty(msgObj.firstName)) {
                return gapServicesManagerHelper.getLogMessageForUpdateAddressService(msgObj);
            }

            break;
        case APIConstants.CC_SAVE_SERVICE:
            // Filters request and response object for save credit card service
            msgObj = JSONHelper.parse(msg);

            if (!empty(msgObj.lastFourDigits)) {
                return gapServicesManagerHelper.getLogMessageForSaveCreditCardService(msgObj);
            }

            break;
        case APIConstants.CUSTOMER_POST_SERVICE:
            // Filters request and response object for save user profile service
            msgObj = JSONHelper.parse(msg);

            if (!empty(msgObj.firstName)) {
                return gapServicesManagerHelper.getLogMessageForSaveUserProfileService(msgObj);
            }

            break;
    }

    return msg;
}

/**
 *  This function returns the mocked response object
 *  @param   {Object} service service instance
 *  @return  {Object} response Returns the mocked response
 */
function mockCall(service) {
    var ServiceUtil = require("../util/ServiceUtil.js");
    var mockData = ServiceUtil.mock(service);

    return {
        statusCode    : 200,
        statusMessage : "Success",
        text          : mockData ? mockData : "{'message':'No mock data found'}",
    };
}

/**
 * Constructs new GAPService instance with the given serviceName and applies the settings.
 * GapService class uses LocalserviceRegistry to create the underlying dw service instance (can be accessed by GapService.svc)
 *
 * @param {String} serviceName
 * @param {Object} settings
 * @returns {GapService} GapService
 */
function GapService(serviceName, settings) {
    this.serviceName = serviceName;
    this.settings = settings || {};
    this.svc = LocalServiceRegistry.createService(serviceName, {
        createRequest: createHttpRequest,
        parseResponse: function (_, httpClient) {
            return httpClient.text;
        },
        mockCall: mockCall,
        filterLogMessage: function (msg) {
            return filterLogMessageByService(msg, serviceName);
        },
        getRequestLogMessage: function (request) {
            return request;
        },
        getResponseLogMessage: function (response) {
            return response.text;
        }
    });

    this.setPath(this.settings.path);
    this.setRequestMethod(this.settings.method);
    this.setHeaders(this.settings.headers);
    this.appendParams(this.settings.params);
    this.setMaxRetry(this.settings.maxRetry);

    return this;
}

/**
 * This method appends the given endpoint to the underlying dw service url
 *
 * @param {String} path
 * @returns {GapService} GapService
 */
GapService.prototype.setPath = function (path) {
    if (!empty(path)) {
        var thisURL = this.svc.getURL();
        this.svc.setURL(thisURL + path);
        this.svcPath = path;
    }

    return this;
};

/**
* This methods sets the request method to the underlying dw service instance

 * @param {String} method
 * @returns {GapService} GapService
 */
GapService.prototype.setRequestMethod = function (method) {
    if (!empty(method)) {
        this.svc.setRequestMethod(method);
    }

    return this;
};

/**
 * This methods Adds HTTP headers to the underlying dw service instance
 *
 * @param {Object} headers
 * @returns {GapService} GapService
 */
GapService.prototype.setHeaders = function (headers) {
    var self = this;
    if (!empty(headers)) {
        Object.keys(headers).forEach(function (header) {
            self.svc.addHeader(header, headers[header]);
        });
        this.settings.headers = headers;
    }

    return this;
};

/**
* Adds the QueryParams to the underlying dw service instance and this will be later appended to the URL
 *
 * @param {Object} params
 * @returns {GapService} GapService
 */
GapService.prototype.appendParams = function (params) {
    var self = this;
    if (!empty(params)) {
        Object.keys(params).forEach(function (key) {
            self.svc.addParam(key, params[key]);
        });
        this.settings.params = params;
    }

    return this;
};

/**
* Sets the maximum number of retries for the service.
* If no values passed, the default value of 0 will be used.
* @param {Number} maxRetry
* @returns {GapService} GapService
*/
GapService.prototype.setMaxRetry = function (maxRetry) {
    var retryCount = maxRetry;

    // checks if value set while creating service callback, if not then get value from service profile configuration.
    if (empty(retryCount)) {
        var svcProfile = this.svc.configuration.profile;

        // checks if max retry value set in service profile, if not, then defaults to 0.
        retryCount = "maxRetryCalls" in svcProfile.custom
            && !empty(svcProfile.custom.maxRetryCalls) ? svcProfile.custom.maxRetryCalls : 0;
    }

    this.settings.maxRetry = retryCount;

    return this;
};

/**
 * Prepares the request body before making actual call to the underlying dw service.
 * This converts the request body into the required format for the service call based on the content type set.
 *
 * @param {Object} data
 * @return {Object} requestData
 */
GapService.prototype.prepareRequestData = function (data) {
    var requestData = data || {};
    try {
        var rawBody = !empty(requestData) && !empty(requestData.body) ? requestData.body : "";
        var contentType = this.settings.headers ? this.settings.headers["Content-Type"] : null;

        switch (contentType) {
            case CONTENT_TYPE_JSON:
                requestData.body = JSON.stringify(rawBody);
                break;

            case CONTENT_TYPE_XML:
                requestData.body = new XML(rawBody).toXMLString(); //eslint-disable-line
                break;

            case CONTENT_TYPE_URLENCODED:
                requestData.body = Object.keys(requestData.body).map(function (key) {
                    return encodeURIComponent(key) + "=" + encodeURIComponent(requestData.body[key]);
                }).join("&");
                break;

            default:
                requestData.body = rawBody || "";
                break;
        }
    } catch (error) {
        Logger.error(error);
        requestData.body = "";
    }

    return requestData;
};

/**
* Calls the underlying dw service.
 *
 * @param {Object} data
 * @returns {GapService} GapService
 */
GapService.prototype.send = function (data) {
    var JSONHelper = require("*/cartridge/scripts/helpers/json");

    this.response = null;
    this.error = null;
    var errorMessage = "";
    try {
        var finalRequestData = this.prepareRequestData(data);
        var result = this.svc.call(finalRequestData);

        //checks if http response is OK, then returns the response object
        if (result.isOk()) {
            this.response = result.object;
        } else if (this.settings.maxRetry > 0) {//if service call failed and maxRetry count is not 0, then calls the service again
            this.settings.maxRetry--;

            return this.send(data);
        }

        if (result.errorMessage || !result.isOk()) {
            errorMessage = result.errorMessage || result.msg;
            Logger.error(errorMessage);
        }

        // Return mock result error message if there is any and the service mode is mocked
        if (result.mockResult && !empty(result.object)) {
            var mockResult = JSONHelper.parse(result.object);

            if (!empty(mockResult.errorMessage)) {
                this.error = new Error(JSONHelper.stringify(mockResult.errorMessage));
            }
        }
    } catch (e) {
        errorMessage = Resource.msgf("service.error." + this.serviceName, "errors", "{0}", e.toString());
        Logger.error(errorMessage);
    }

    if (!empty(errorMessage)) {
        this.error = new Error(errorMessage);
    }

    return this;
};

/**
 * This method parses the JSON response into ES object.
 *
 * @returns {Object}
 */
GapService.prototype.parseJSON = function () {
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    if (this.error != null) {
        return {};
    }

    return JSONHelper.parse(this.response);
};

// global exports
module.exports = {
    createInstance: function (serviceName, settings, method) {
        var svcSettings = settings || {};
        if (empty(svcSettings.method)) {
            svcSettings.method = method || "GET";
        }

        return new GapService(serviceName, svcSettings);
    },
    get: function (serviceName, settings) {
        return this.createInstance(serviceName, settings, "GET");
    },
    post: function (serviceName, settings) {
        return this.createInstance(serviceName, settings, "POST");
    },
    put: function (serviceName, settings) {
        return this.createInstance(serviceName, settings, "PUT");
    },
    delete: function (serviceName, settings) {
        return this.createInstance(serviceName, settings, "DELETE");
    },
    patch: function (serviceName, settings) {
        return this.createInstance(serviceName, settings, "PATCH");
    }
};
