"use strict";

var LocalServiceRegistry = require("dw/svc/LocalServiceRegistry");
var Logger = require("dw/system/Logger").getLogger("GapService");
var Resource = require("dw/web/Resource");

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
            service.svcPath = path;
        }

        if (headers) {
            Object.keys(headers).forEach(function (header) {
                service.addHeader(header, header[header]);
            });
        }

        if (method) {
            service.setRequestMethod(method);
        }

        return body ? JSON.stringify(body) : "";
    } catch (error) {
        Logger.error(Resource.msgf("service.error", "errors", null, service.configuration.ID));
        return null;
    }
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
            return msg;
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
    return this;
}

GapService.prototype.setPath = function (path) {
    if (!empty(path)) {
        var thisURL = this.svc.getURL();
        this.svc.setURL(thisURL + path);
        this.svcPath = path;
    }
    return this;
};

GapService.prototype.setRequestMethod = function (method) {
    if (!empty(method)) {
        this.svc.setRequestMethod(method);
    }
    return this;
};

GapService.prototype.setHeaders = function (headers) {
    var self = this;
    if (!empty(headers)) {
        Object.keys(headers).forEach(function (header) {
            self.svc.addHeader(header, header[header]);
        });
    }
    return this;
};

GapService.prototype.send = function (data) {
    this.response = null;
    this.error = null;
    var errorMessage = "";
    try {
        var result = this.svc.call(data);
        if (result.isOk()) {
            this.response = result.object;
        }

        if (result.errorMessage) {
            errorMessage = result.errorMessage;
            Logger.error(errorMessage);
        }
    } catch (error) {
        errorMessage = Resource.msgf("service.generalerror", "error", null, this.serviceName);
        Logger.error(errorMessage + "\r\n" + error);
    }

    if (!empty(errorMessage)) {
        this.error = new Error(errorMessage);
    }

    return this;
};

GapService.prototype.parseJSON = function () {
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    if (this.error != null) {
        return {};
    }
    return JSONHelper.parse(this.response);
};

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
