'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

const BlogServices = {};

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
    JOB_CREATE_BLOGS_FOLDER: 'BlogLINKInitialFolder',
    JOB_CREATE_BLOG_MENU_CACHE: 'BlogLINKCreateMenuCache',
    JOB_CONTENT_SEARCH_INDEX_INCREMENTAL: 'sfcc-search-index-content-incremental-update'
};

/**
 * Groups articles by year and month of publication
 * @return {(string|Object)} returns auth token or error object
 */
function getOCAPIAuthToken() {
    const LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    const StringUtils = require('dw/util/StringUtils');
    const createRequest = function (service) { // NOSONAR
        const OCAPIClientID = service.getConfiguration().getCredential().user;
        const OCAPIClientSecret = service.getConfiguration().getCredential().password;
        const base64Credentials = StringUtils.encodeBase64(OCAPIClientID + ':' + OCAPIClientSecret);
        service.addHeader('Content-Type', 'application/x-www-form-urlencoded');
        service.addHeader('Authorization', 'Basic ' + base64Credentials);
        service.setRequestMethod('POST');

        return 'grant_type=client_credentials';
    };

    const parseResponse = function (service, args) { // NOSONAR
        return args.text;
    };

    const filterLogMessage = function (message) {
        return message;
    };

    const serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };

    const service = LocalServiceRegistry.createService('BlogLinkOCAPIAuth', serviceCallback);

    const response = service.call();

    const responseObj = JSON.parse(response.object);

    if (responseObj) {
        return {
            access_token: responseObj.access_token
        };
    }
    let errorMessage = '';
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
    const LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    const authToken = getOCAPIAuthToken();
    const ocapiBearerToken = 'Bearer ' + authToken.access_token;
    const createRequest = function (service, args) { // NOSONAR
        service.setURL(args.url);
        service.addHeader('Content-Type', 'application/json');
        service.addHeader('Authorization', ocapiBearerToken);
        service.setRequestMethod(args.method);

        let response = null;
        if (!empty(args.body)) {
            response = JSON.stringify(args.body);
        }
        return response;
    };

    const parseResponse = function (_service, args) {
        return args.text;
    };

    const filterLogMessage = function (message) {
        return message;
    };

    const serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };

    if (authToken && !authToken.error) {
        const service = LocalServiceRegistry.createService('BlogLinkOCAPI', serviceCallback);
        return service.call(parameters);
    }
    return {
        error: true,
        message: authToken.message
    };
};

BlogServices.blogLinkJobExecute = function (job, params) {
    const LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    const Site = require('dw/system/Site');
    const authToken = getOCAPIAuthToken();
    const jobExecuteBearerToken = 'Bearer ' + authToken.access_token;
    const createRequest = function (service, args) { // NOSONAR
        service.setURL('https://' + Site.current.httpsHostName + '/s/-/dw/data/v22_10/jobs/' + job + '/executions');
        service.addHeader('Authorization', jobExecuteBearerToken);
        service.setRequestMethod('POST');

        let body = null;
        if (!empty(args.body)) {
            body = JSON.stringify(args.body);
        }
        return body;
    };

    const parseResponse = function (_service, args) {
        return args.text;
    };

    const filterLogMessage = function (message) {
        return message;
    };

    const serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };

    if (authToken && !authToken.error) {
        const service = LocalServiceRegistry.createService('BlogLinkJobExecution', serviceCallback);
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
    const LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    const File = require('dw/io/File');
    const createRequest = function (svc) { // NOSONAR
        svc.setRequestMethod('GET');
    };
    const parseResponse = function (svc, client) {
        return client;
    };
    const filterLogMessage = function (msg) {
        return msg;
    };
    const serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };
    const service = LocalServiceRegistry.createService(this.constants.HTTP_SERVICE, serviceCallback);
    service.URL = url;
    for (let headerIndex = 0; headerIndex < headers.length; headerIndex += 1) {
        let header = headers[headerIndex];
        service.addHeader(header.name, header.value);
    }
    for (let parameterIndex = 0; parameterIndex < parameters.length; parameterIndex += 1) {
        let parameter = parameters[parameterIndex];
        service.addParam(parameter.name, parameter.value);
    }

    if (saveToFile) {
        const separator = File.SEPARATOR;
        const outFilePath = File.IMPEX + separator + 'src' + separator + 'blogLinkServiceResponse.txt';
        const outFile = new File(outFilePath);
        if (outFile.exists()) {
            outFile.remove();
        }

        service.setOutFile(outFile);
    }

    return service.call();
};

BlogServices.validateAuth = function (authHeader) {
    const LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    const createRequest = function (service) { // NOSONAR
        service.addHeader('Content-Type', 'application/x-www-form-urlencoded');
        service.addHeader('Authorization', authHeader);
        service.setRequestMethod('POST');

        return 'grant_type=client_credentials';
    };

    const parseResponse = function (service, args) { // NOSONAR
        return args.text;
    };

    const filterLogMessage = function (message) {
        return message;
    };

    const serviceCallback = {
        createRequest: createRequest,
        parseResponse: parseResponse,
        filterLogMessage: filterLogMessage
    };

    const service = LocalServiceRegistry.createService('BlogLinkOCAPIAuth', serviceCallback);

    const response = service.call();

    const responseObj = JSON.parse(response.object);

    if (responseObj) {
        return {
            auth: responseObj.access_token
        };
    }
    let errorMessage = '';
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
