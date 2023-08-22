'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

var BlogServices = {};

/**
 * Script that exports an object with the constants information related with OSF license validation.
 */
BlogServices.constants = {
    HTTP_SERVICE: 'BlogLink.http.get',
    RSS_SUFIX: '?feed=rss2',
    API_SUFIX_V1: '?json=1',
    API_SUFIX_V2_POSTS: '/wp-json/wp/v2/posts',
    API_SUFIX_V2_CATEGORIES: '/wp-json/wp/v2/categories',
    API_SUFIX_V2_TAGS: '/wp-json/wp/v2/tags',
    API_SUFIX_V2_USERS: '/wp-json/wp/v2/users',
    API_SUFIX_V2_MEDIA: '/wp-json/wp/v2/media',
    API_COM_V2_POSTS: 'https://public-api.wordpress.com/wp/v2/sites/{siteName}/posts',
    API_COM_V2_CATEGORIES: 'https://public-api.wordpress.com/wp/v2/sites/{siteName}/categories',
    API_COM_V2_TAGS: 'https://public-api.wordpress.com/wp/v2/sites/{siteName}/tags',
    API_COM_V2_USERS: 'https://public-api.wordpress.com/wp/v2/sites/{siteName}/users',
    API_COM_V2_MEDIA: 'https://public-api.wordpress.com/wp/v2/sites/{siteName}/media',
    IMPORT_ARTICLE_TEMPLATE: 'content/content/blogPageContent.isml',
    IMPORT_FOLDER_TEMPLATE: 'content/categoryLandingPage.isml',
    JOB_CREATE_BLOGS_FOLDER: 'BlogLinkInitialFolder',
    JOB_CREATE_BLOG_MENU_CACHE: 'CreateMenuCache',
    JOB_CONTENT_SEARCH_INDEX_INCREMENTAL: 'sfcc-search-index-content-incremental-update'
};

/**
 * Groups articles by year and month of publication
 * @return {(string|Object)} returns auth token or error object
 */
function getOCAPIAuthToken() {
    var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    var StringUtils = require('dw/util/StringUtils');
    var createRequest = function (service) { // NOSONAR
        var OCAPIClientID = service.getConfiguration().getCredential().user;
        var OCAPIClientSecret = service.getConfiguration().getCredential().password;
        var base64Credentials = StringUtils.encodeBase64(OCAPIClientID + ':' + OCAPIClientSecret);
        service.addHeader('Content-Type', 'application/x-www-form-urlencoded');
        service.addHeader('Authorization', 'Basic ' + base64Credentials);
        service.setRequestMethod('POST');

        return 'grant_type=client_credentials';
    };

    var parseResponse = function (service, args) { // NOSONAR
        return args.text;
    };

    var filterLogMessage = function (message) {
        return message;
    };

    var serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };

    var service = LocalServiceRegistry.createService('BlogLinkOCAPIAuth', serviceCallback);

    var response = service.call();

    var responseObj = JSON.parse(response.object);

    if (responseObj) {
        return responseObj.access_token;
    }
    var errorMessage = '';
    try {
        errorMessage = JSON.parse(response.errorMessage).error_description;
    } catch (error) {
        errorMessage = response.errorMessage;
    }
    return {
        error: true,
        message: errorMessage
    };
}

BlogServices.blogLinkCMSOCAPICall = function (parameters) {
    var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    var authToken = getOCAPIAuthToken();
    var createRequest = function (service, args) { // NOSONAR
        service.setURL(args.url);
        service.addHeader('Content-Type', 'application/json');
        service.addHeader('Authorization', 'Bearer ' + authToken);
        service.setRequestMethod(args.method);

        var response = null;
        if (!empty(args.body)) {
            response = JSON.stringify(args.body);
        }
        return response;
    };

    var parseResponse = function (_service, args) {
        return args.text;
    };

    var filterLogMessage = function (message) {
        return message;
    };

    var serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };

    if (authToken && !authToken.error) {
        var service = LocalServiceRegistry.createService('BlogLinkOCAPI', serviceCallback);
        return service.call(parameters);
    }
    return {
        error: true,
        message: authToken.message
    };
};


BlogServices.blogLinkJobExecute = function (job, params) {
    var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    var Site = require('dw/system/Site');
    var authToken = getOCAPIAuthToken();
    var createRequest = function (service, args) { // NOSONAR
        service.setURL('https://' + Site.current.httpsHostName + '/s/-/dw/data/v22_10/jobs/' + job + '/executions');
        service.addHeader('Authorization', 'Bearer ' + authToken);
        service.setRequestMethod('POST');

        var body = null;
        if (!empty(args.body)) {
            body = JSON.stringify(args.body);
        }
        return body;
    };

    var parseResponse = function (_service, args) {
        return args.text;
    };

    var filterLogMessage = function (message) {
        return message;
    };

    var serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };

    if (authToken && !authToken.error) {
        var service = LocalServiceRegistry.createService('BlogLinkJobExecution', serviceCallback);
        return service.call(params);
    }
    return {
        error: true,
        message: authToken.message
    };
};

/**
 * Performes service call for retriving blog information
 * @param {string} url Service URL
 * @param {BlogRequestNameValuePair[]} headers Service headers
 * @param {BlogRequestNameValuePair[]} parameters Service parameters
 * @param {boolean} saveToFile Determines whether service response should be stored in WebDav
 * @return {string} Returns service call.
 */
BlogServices.wpServiceCall = function (url, headers, parameters, saveToFile) {
    var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    var File = require('dw/io/File');
    var createRequest = function (svc) { // NOSONAR
        svc.setRequestMethod('GET');
    };
    var parseResponse = function (svc, client) {
        return client;
    };
    var filterLogMessage = function (msg) {
        return msg;
    };
    var serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };
    var service = LocalServiceRegistry.createService(this.constants.HTTP_SERVICE, serviceCallback);
    service.URL = url;
    for (let headerIndex = 0; headerIndex < headers.length; headerIndex++) {
        var header = headers[headerIndex];
        service.addHeader(header.name, header.value);
    }
    for (let parameterIndex = 0; parameterIndex < parameters.length; parameterIndex++) {
        var parameter = parameters[parameterIndex];
        service.addParam(parameter.name, parameter.value);
    }

    if (saveToFile) {
        var separator = File.SEPARATOR;
        var outFilePath = File.IMPEX + separator + 'src' + separator + 'blogLinkServiceResponse.txt';
        var outFile = new File(outFilePath);
        if (outFile.exists()) {
            outFile.remove();
        }

        service.setOutFile(outFile);
    }

    return service.call();
};

BlogServices.validateAuth = function (authHeader) {
    var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    var createRequest = function (service) { // NOSONAR
        service.addHeader('Content-Type', 'application/x-www-form-urlencoded');
        service.addHeader('Authorization', authHeader);
        service.setRequestMethod('POST');

        return 'grant_type=client_credentials';
    };

    var parseResponse = function (service, args) { // NOSONAR
        return args.text;
    };

    var filterLogMessage = function (message) {
        return message;
    };

    var serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };

    var service = LocalServiceRegistry.createService('BlogLinkOCAPIAuth', serviceCallback);

    var response = service.call();

    var responseObj = JSON.parse(response.object);

    if (responseObj) {
        return responseObj.access_token;
    }
    var errorMessage = '';
    try {
        errorMessage = JSON.parse(response.errorMessage).error_description;
    } catch (error) {
        errorMessage = response.errorMessage;
    }
    return {
        error: true,
        message: errorMessage
    };
};

module.exports = BlogServices;
