/* eslint-disable no-param-reassign */

'use strict';

var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
var Logger = require('dw/system/Logger');
var _log = Logger.getLogger('xtm'); //eslint-disable-line
var File = require('dw/io/File');
var StringUtils = require('dw/util/StringUtils');
var System = require('dw/system/System');

var xtmProject = LocalServiceRegistry.createService('xtm.project.service', {
    createRequest: function (svc, args) {
        svc.addHeader('Authorization', 'XTM-Basic ' + args.token);
        svc.setRequestMethod(args.method);
        if (args.urlPath) {
            svc.setURL(null);
            var currentURL = svc.getURL();
            var newURL = currentURL + args.urlPath;
            svc.setURL(newURL);
        }

        if (args.projectId) {
            var downloadFolder = new File(File.IMPEX + File.SEPARATOR + 'src/xtm/import' + File.SEPARATOR);
            if (!downloadFolder.exists()) {
                downloadFolder.mkdirs();
            }
            var tempFileName = 'xtm_' + args.siteId + '_' + args.projectId + '_' + args.jobId + '_' + StringUtils.formatCalendar(System.getCalendar(), 'yyyyMMddHHmmssSSS') + '.zip';
            var tmpFile = new File(downloadFolder.getFullPath() + tempFileName);
            svc.setOutFile(tmpFile);
        }
        return args.request;
    },

    parseResponse: function (svc, response) {
        return response;
    },

    filterLogMessage: function (msg) {
        return msg;
    },

    mockCall: function () {
        return {
            statusCode: 200,
            statusMessage: 'OK',
            text: ''
        };
    }
});

var xtmProjectSoap = LocalServiceRegistry.createService('xtm.project.servicesoap', {
    createRequest: function (svc, args) {
        svc.setRequestMethod('POST');
        return args.request;
    },

    parseResponse: function (svc, response) {
        return response;
    },

    filterLogMessage: function (msg) {
        return msg;
    },

    mockCall: function () {
        return {
            statusCode: 200,
            statusMessage: 'OK',
            text: ''
        };
    }
});

var xtmProjectSoapDownload = LocalServiceRegistry.createService('xtm.project.servicesoapdownload', {
    createRequest: function (svc, args) {
        svc.setRequestMethod('GET');
        svc.setURL(null);
        svc.setURL(args.url);
        var downloadFolder = new File(File.IMPEX + File.SEPARATOR + 'src/xtm/import' + File.SEPARATOR);
        if (!downloadFolder.exists()) {
            downloadFolder.mkdirs();
        }
        var tempFileName = 'xtm_' + args.siteId + '_' + args.projectId + '_' + args.jobId + '_' + StringUtils.formatCalendar(System.getCalendar(), 'yyyyMMddHHmmssSSS') + '_' + 'locales-' + args.targetLanguages + '.zip'; //eslint-disable-line
        var tmpFile = new File(downloadFolder.getFullPath() + tempFileName);
        svc.setOutFile(tmpFile);
        return;
    },

    parseResponse: function (svc, response) {
        return response;
    },

    filterLogMessage: function (msg) {
        return msg;
    },

    mockCall: function () {
        return {
            statusCode: 200,
            statusMessage: 'OK',
            text: ''
        };
    }
});

/**
 * Sends translation project request
 *
 * @param {Object} requestObject - xtm project request object
 * @returns {Object} return status of the call
 */
function sendProject(requestObject) {
    var token = require('*/cartridge/scripts/services/xtmAuthServiceInit').getAuthToken();

    /* eslint-disable */
    if (empty(token)) {
        _log.error('Error retrieving auth token from XTM. Check XTM site preference credentials.');
        return {
            success: false
        };
    }

    requestObject.token = token;
    requestObject.method = 'POST';
    var multipart = [];
    var translationFile = new dw.io.File(requestObject.fileName);
    multipart.push(new dw.net.HTTPRequestPart('customerId', requestObject.customerId));
    multipart.push(new dw.net.HTTPRequestPart('name', buildProjectName(requestObject)));
    multipart.push(new dw.net.HTTPRequestPart('translationFiles[0].file', translationFile));
    multipart.push(new dw.net.HTTPRequestPart('sourceLanguage', requestObject.sourceLanguage));
    multipart.push(new dw.net.HTTPRequestPart('targetLanguages', requestObject.targetLanguages));

    if (requestObject.dueDate) {
        multipart.push(new dw.net.HTTPRequestPart('dueDate', requestObject.dueDate));
    }

    if (requestObject.templateId) {
        multipart.push(new dw.net.HTTPRequestPart('templateId', requestObject.templateId));
    }

    if (requestObject.projectCallbackURL) {
        multipart.push(new dw.net.HTTPRequestPart('callbacks.projectFinishedCallback', requestObject.projectCallbackURL));
    } else {
        multipart.push(new dw.net.HTTPRequestPart('callbacks.jobFinishedCallback', requestObject.callbackURL));
    }

    if (requestObject.analysisCallbackURL) {
        multipart.push(new dw.net.HTTPRequestPart('callbacks.analysisFinishedCallback', requestObject.analysisCallbackURL));
    }

    requestObject.request = multipart;
    /* eslint-enable */

    var response;
    try {
        response = xtmProject.call(requestObject);
        return {
            success: true,
            response: response.object.text
        };
    } catch (e) {
        _log.error('Error sending xtm project: ' + e.message);
        var errorMsg = 'Error while sending project for translation.';
        if (response && response.errorMessage) {
            var parsedResponseError = JSON.parse(response.errorMessage);
            errorMsg = parsedResponseError.reason;
            if (parsedResponseError.incorrectParameters) {
                errorMsg += ': ' + parsedResponseError.incorrectParameters;
            }
        }
        return {
            success: false,
            errMsg: errorMsg
        };
    }
}

/**
 * Get translation projects request
 * @param {Object} requestObject xtm project request object
 * @returns {Object} return response of the call
 */
function getProjects(requestObject) {
    var token = require('*/cartridge/scripts/services/xtmAuthServiceInit').getAuthToken();
    var currentSite = require('dw/system/Site').getCurrent();
    var siteCustomerIds = currentSite.getCustomPreferenceValue('xtmCustomerIDs');
    var xtmCustomerIds = [];

    //eslint-disable-next-line
    if (empty(token)) {
        _log.error('Error retrieving auth token from XTM. Check XTM site preference credentials.');
        return {
            success: false
        };
    }

    requestObject.token = token;
    requestObject.method = 'GET';
    requestObject.urlPath = null;
    requestObject.urlPath = '?page=' + requestObject.page + '&pageSize=' + requestObject.pageSize;

    for (var i = 0; i < siteCustomerIds.length; i++) {
        var customerId = siteCustomerIds[i].split('|');
        xtmCustomerIds.push(customerId[0]);
    }

    if (xtmCustomerIds.length) {
        requestObject.urlPath += '&customerIds=' + xtmCustomerIds.join(',');
    }

    var response;
    try {
        response = xtmProject.call(requestObject);
    } catch (e) {
        _log.error('Error sending xtm project: ' + e.message);
        return {
            success: false
        };
    }

    return {
        success: true,
        response: response.object.text,
        count: response.object.responseHeaders.get('xtm-total-items-count')[0]
    };
}

/**
 * Get translation projects files
 * @param {Object} requestObject xtm project request object
 * @returns {Object} return response of the call
 */
function getProjectFiles(requestObject) {
    var token = require('*/cartridge/scripts/services/xtmAuthServiceInit').getAuthToken();

    //eslint-disable-next-line
    if (empty(token)) {
        _log.error('Error retrieving auth token from XTM. Check XTM site preference credentials.');
        return {
            success: false
        };
    }

    requestObject.token = token;
    requestObject.method = 'GET';
    requestObject.urlPath = null;
    requestObject.urlPath = '/' + requestObject.projectId + '/files/download?fileScope=JOB&fileType=TARGET';

    var response;
    try {
        if (requestObject.jobId !== 'projectOnly') {
            requestObject.urlPath += '&jobIds=' + requestObject.jobId;
        }
        response = xtmProject.call(requestObject);
    } catch (e) {
        _log.error('Error sending xtm project: ' + e.message);
        return {
            success: false
        };
    }

    return {
        success: !!response.object,
        response: !!response.object ? response.object.text : null //eslint-disable-line
    };
}

/**
 * Get project files SOAP
 * @param {Object} requestObject xtm project request object
 * @returns {Object} return response of the call
 */
function getProjectFilesSoap(requestObject) {
    var currentSite = require('dw/system/Site').getCurrent();

    requestObject.request = '<soapenv:Envelope xmlns:soapenv=\'http://schemas.xmlsoap.org/soap/envelope/\' ' +
        'xmlns:pm=\'http://pm.v2.webservice.projectmanagergui.xmlintl.com/\'>\n  ' +
        ' <soapenv:Header/>\n <soapenv:Body>\n <pm:downloadProjectURL>\n <loginAPI>\n' +
        '<client>' + currentSite.getCustomPreferenceValue('xtmClientId') + '</client>\n' +
        '<password>' + currentSite.getCustomPreferenceValue('xtmAuthPassword') + '</password>\n' +
        '<userId>' + currentSite.getCustomPreferenceValue('xtmUserId') + '</userId>\n' +
        '</loginAPI>\n <project>\n' +
        '<id>' + requestObject.projectId + '</id>\n' +
        '</project>\n <options>\n ' +
        '<fileSource>UPLOADED</fileSource>\n </options>\n' +
        '</pm:downloadProjectURL>\n </soapenv:Body>\n</soapenv:Envelope>\n';

    try {
        var response = xtmProjectSoap.call(requestObject);
        if (response && response.object && response.object.text) {
            var soapRegexp = new RegExp('<soap:(.*)<\/soap:Envelope>', 'gm'); //eslint-disable-line
            var regexMatchArray = soapRegexp.exec(response.object.text);
            if (regexMatchArray.length) {
                var parsedBodyXml = regexMatchArray[0];
                var dd = new XML(parsedBodyXml);
                var ns = new Namespace(
                    "http://schemas.xmlsoap.org/soap/envelope/");
                var ns1 = new Namespace(
                    "http://pm.v2.webservice.projectmanagergui.xmlintl.com/");
                var jobsElements = dd.ns::Body.ns1::downloadProjectURLResponse.return.project.jobs;
                var jobElementsLength = jobsElements.length();
                var projectId = requestObject.projectId;
                if (jobElementsLength) {
                    for (var i = 0; i < jobElementsLength; i++) {
                        var jobElement = jobsElements[i];
                        requestObject['url'] = jobElement.fileURL.toString().replace(/\s/g, '%20');
                        requestObject.projectId = projectId + '-' + i;
                        requestObject.targetLanguages = jobElement.targetLanguage.toString();
                        var downloadImagesResponse = xtmProjectSoapDownload.call(requestObject);
                    }
                }
            }
        }
    } catch (e) {
        _log.error('Error sending xtm project: ' + e.message);
        return {
            success: false
        };
    }

    return {
        success: !!response.object,
        response: !!response.object ? response.object.text : null //eslint-disable-line
    };
}

/**
 * Delete project
 * @param {Object} requestObject xtm project request object
 * @returns {Object} return response of the call
 */
function deleteProject(requestObject) {
    var token = require('*/cartridge/scripts/services/xtmAuthServiceInit').getAuthToken();

    //eslint-disable-next-line
    if (empty(token)) {
        _log.error('Error retrieving auth token from XTM. Check XTM site preference credentials.');
        return {
            success: false
        };
    }

    requestObject.token = token;
    requestObject.method = 'DELETE';
    requestObject.urlPath = null;
    requestObject.urlPath = '/' + requestObject.id;

    var response;
    try {
        response = xtmProject.call(requestObject);
    } catch (e) {
        _log.error('Error sending xtm project: ' + e.message);
        return {
            success: false
        };
    }

    return {
        success: true,
        response: response.object.text
    };
}

/**
 * Get translation analysis templates
 *
 * @param {string} customerId customerId
 * @returns {Object} return response of the call
 */
function getTemplates(customerId) {
    var token = require('*/cartridge/scripts/services/xtmAuthServiceInit').getAuthToken();
    var currentSite = require('dw/system/Site').getCurrent();
    var siteCustomerIds = currentSite.getCustomPreferenceValue('xtmCustomerIDs');
    var defaultTemplateId = null;
    var requestObject = {};

    //eslint-disable-next-line
    if (empty(token)) {
        _log.error('Error retrieving auth token from XTM. Check XTM site preference credentials.');
        return {
            errMsg: 'Error retrieving auth token from XTM. Check XTM site preference credentials.'
        };
    }

    requestObject.token = token;
    requestObject.method = 'GET';
    requestObject.urlPath = null;
    requestObject.urlPath = '/templates';

    if (customerId) {
        requestObject.urlPath += '?customerIds=' + customerId + '&scope=CUSTOMERS';
    } else {
        requestObject.urlPath += '?scope=GLOBAL';
    }

    var response;
    try {
        response = xtmProject.call(requestObject);
    } catch (e) {
        _log.error('Error sending xtm project: ' + e.message);
        return {
            success: false
        };
    }

    for (var i = 0; i < siteCustomerIds.length; i++) {
        var siteCustomerId = siteCustomerIds[i];
        var siteCustomerIdData = siteCustomerId.split('|');
        if (siteCustomerIdData.length > 2 && siteCustomerIdData[2] && siteCustomerIdData[0] === customerId) {
            defaultTemplateId = siteCustomerIdData[2];
        }
    }

    return {
        success: true,
        defaultTemplate: defaultTemplateId,
        response: response.object.text
    };
}

/**
 * Generate target files
 * @param {Object} requestObject xtm project request object
 * @returns {Object} return response of the call
 */
function generateTargetFiles(requestObject) {
    var token = require('*/cartridge/scripts/services/xtmAuthServiceInit').getAuthToken();

    //eslint-disable-next-line
    if (empty(token)) {
        _log.error('Error retrieving auth token from XTM. Check XTM site preference credentials.');
        return {
            success: false
        };
    }

    requestObject.token = token;
    requestObject.method = 'POST';
    requestObject.urlPath = null;
    requestObject.urlPath = '/' + requestObject.projectID + '/files/generate?fileType=TARGET';

    var response;
    try {
        response = xtmProject.call(requestObject);
    } catch (e) {
        _log.error('Error generating target files' + e.message);
        return {
            success: false
        };
    }

    return {
        success: !!response.object,
        response: !!response.object ? response.object.text : null //eslint-disable-line
    };
}

/**
 * Generate target files
 * @param {Object} requestObject xtm project request object
 * @returns {Array} returns project information array.
 */
function buildProjectName(requestObject) {
    var name = [];
    var customerName = requestObject.customerId;
    var currentSite = require('dw/system/Site').getCurrent();
    var customerNames = currentSite.getCustomPreferenceValue('xtmCustomerIDs');

    for (var i = 0; i < customerNames.length; i++) {
        customerName = customerNames[i];
        if (customerName.split('|')[0] === requestObject.customerId) {
            customerName = customerName.split('|')[1] || 'missing_customername';
            break;
        }
    }
    name.push(customerName);
    name.push(currentSite.ID);
    name.push(requestObject.type);
    name.push(requestObject.projectName);
    return name.join('_');
}

module.exports = {
    sendProject: sendProject,
    getProjects: getProjects,
    getProjectFiles: getProjectFiles,
    deleteProject: deleteProject,
    getTemplates: getTemplates,
    getProjectFilesSoap: getProjectFilesSoap,
    generateTargetFiles: generateTargetFiles
};
