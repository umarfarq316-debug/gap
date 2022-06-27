'use strict';

/**
 * @module controllers/ContentManager
 */
var System = require('dw/system/System');
var Calendar = require('dw/util/Calendar');
var WebDAVClient = require('dw/net/WebDAVClient');
var File = require('dw/io/File');
var URLUtils = require('dw/web/URLUtils');
var logger = require('dw/system/Logger');

/* Script Modules */
var Response = require('Response');
var app = require('~/cartridge/scripts/app');
var guard = require('~/cartridge/scripts/guard');

var config = JSON.parse(System.getPreferences().getCustom()["OCC_bmtools_librarysettings"]);
var ocapiLibrairesPath = '/s/-/dw/data/v20_10/libraries/';


/**
 *
 */
function start() {

    app.getView({
        RealmConfig: config
    }).render('contentmanager/contentmanagerui');
}


/**
 *
 */
function getContent() {
    var contentId = request.httpParameterMap.contentId.value;
    var libraryId = request.httpParameterMap.libraryId.value;
    var realmId = request.httpParameterMap.realmId.value;

    var result = getContentId(contentId, realmId, libraryId);

    Response.renderJSON({
        error: result.error,
        ok: result.ok,
        object: result.object,
        errorMessage: result.errorMessage,
        mockResult: result.mockResult,
        msg: result.msg,
        status: result.status,
        unavailableReason: result.unavailableReason
    });
}


/**
 * Assign content asset to the folder on the target realm
 *
 * @param {String} contentId The content asset id
 * @param {String} folderId The folder id
 * @param {String} libraryId The library id
 * @param {String} realmId target realm id
 *
 * @return {dw.svc.Result} Result of the service.
 */
function assignFolder(contentId, folderId, libraryId, realmId) {
    if (!folderId) {
        return { ok: false, msg: 'folderId not passed' };
    }
    var service = require('service').get(config[realmId].serviceName,
        getConfiguration(realmId, 'PUT', ocapiLibrairesPath + libraryId + '/folder_assignments/' + contentId + '/' + folderId)
    );
    var args = {
        "default": true
    };
    var res = service.call(args);
    if (!res.ok) {
        logger.error("Folders assignation failed - content: {0}, folderId: {1}, realm: {2}", contentId, folderId, realmId);
    }
    return res;
}


/**
 *
 */
function synchronize() {
    var contentId = request.httpParameterMap.contentId.value;
    var libraryId = request.httpParameterMap.libraryId.value;
    var realmId = request.httpParameterMap.realmId.value;
    var async = request.httpParameterMap.async.value;
    var libraryIdReference = request.httpParameterMap.libraryRefId.value;
    var realmIdReference = request.httpParameterMap.realmRefId.value;
    var contentAlreadyExists = request.httpParameterMap.contentAlreadyExists.value;

    var result = getContentId(contentId, realmIdReference, libraryIdReference);

    if (result.ok && !empty(result.object)) {
        var content = JSON.parse(result.object);
        result = syncContentId(content, contentId, libraryId, realmId, contentAlreadyExists);
        if (result.ok) {
            assignFolder(content.id, content.classification_folder_id, libraryId, realmId);
            for (var i in content) {
                var type = typeof content[i];
                if (type === 'object') {
                    if (content[i]["_type"] && content[i]["_type"] === "media_file") {
                        copyImage(async, content[i].path, realmIdReference, libraryIdReference, libraryId, realmId)
                    }
                }
            }
        }
    }

    Response.renderJSON({
        error: result.error,
        ok: result.ok,
        object: result.object,
        errorMessage: result.errorMessage,
        mockResult: result.mockResult,
        msg: result.msg,
        status: result.status,
        unavailableReason: result.unavailableReason
    });
}

function syncContentId(content, contentId, libraryId, realmId, contentAlreadyExists) {
    var requestMethod = 'PUT';
    if (contentAlreadyExists === 'true') {
        requestMethod = 'PATCH'; // If content assetexists in target realm change request method to PATCH
    }

    var service = require('service').get(config[realmId].serviceName,
        getConfiguration(realmId, requestMethod, ocapiLibrairesPath + libraryId + '/content/' + contentId)
    );
    var contentData = content;
    delete contentData._resource_state;
    delete contentData.classification_folder_link;
    delete contentData.link;

    return service.call(contentData);
}

function getContentId(contentId, realmId, libraryId) {

    var service = require('service').get(config[realmId].serviceName,
        getConfiguration(realmId, 'GET', ocapiLibrairesPath + libraryId + '/content/' + contentId)
    );

    return service.call();
}

function getConfiguration(realmId, method, path) {
    var configuration = {
        createRequest: function (svc, args) {

            svc.setRequestMethod(method);
            svc.setURL(encodeURI(svc.getURL() + path));

            var accessToken = getOauthToken(realmId);

            svc.addHeader('Authorization', 'Bearer ' + accessToken);
            svc.addHeader('Content-Type', 'application/json');

            return JSON.stringify(args);
        },
        parseResponse: function (svc, client) {
            return client.text;
        },
        filterLogMessage: function (msg) {
            return msg;
        }
    };

    return configuration;
}

function copyImage(async, path, realmIdReference, libraryIdReference, libraryId, realmId) {
    var FileHelper = require('*/cartridge/scripts/file/FileHelper');
    var constDef = '/default/';
    var serviceReference = require('service').get(config[realmIdReference].serviceName, getConfiguration(realmIdReference, 'GET', ''));
    var hostReference = serviceReference.getURL();

    var service = require('service').get(config[realmId].serviceName, getConfiguration(realmIdReference, 'GET', ''));
    var host = service.getURL();

    var webdavLibPath = 'on/demandware.servlet/webdav/Sites/Libraries/';
    var webDavReference = new WebDAVClient(hostReference + webdavLibPath + libraryIdReference + constDef, session.privacy.login, session.privacy.password);
    var webDav = new WebDAVClient(host + webdavLibPath + libraryId + constDef, session.privacy.login, session.privacy.password);

    var tempFolder = File.IMPEX + '/Temp/contentSynchronizator/';
    var subfolders = path.substring(0, path.lastIndexOf('/'));
    // Creating(if not exist) Impex/Temp/contentSynchronizator folder + subfolders in the instance where the Content Manager runs
    // Because this folders will be used to store the temporary files before uploading them into the destination instance
    FileHelper.createDirectory(tempFolder + subfolders);

    var image = new File(tempFolder + path);
    var message;
    var isGetBinarySucceeded = true;
    // first call is not async to let the image being downloaded
    if (async === "false") {
        // Reads the content of a remote file and creates a local copy in the file "image"
        webDavReference.getBinary(path, image);

        if (webDavReference.succeeded()) {
            message = webDavReference.statusText;
        }
        else {
            isGetBinarySucceeded = false;
            // error handling
            message = "An error occured with status code " + webDavReference.statusCode;
            logger.error("Error occured on webDavReference.getBinary, status code: " + webDavReference.statusCode);
        }
    }

    if (isGetBinarySucceeded) {
        // All folders/subfolders present in the 'path' should exist in the destination instance
        // Otherwise the upload will fail
        webDav.put(path, image);

        if (webDav.succeeded()) {
            webDav = webDav.statusText;
        }
        else {
            // error handling
            message = "An error occured with status code " + webDav.statusCode;
            logger.error("Error occured on webdav.put, status code: " + webDav.statusCode);
        }
    }

    return message;
}

function getOauthToken(realmId, login, password) {
    var accessToken = '';

    if (!empty(session.privacy[realmId + '_token']) && !empty(session.privacy[realmId + '_expiricydate'])) {
        var expireInCalendar = new Calendar(new Date(session.privacy[realmId + '_expiricydate']));
        var currentCalendar = new Calendar();
        if (currentCalendar.before(expireInCalendar)) {
            accessToken = session.privacy[realmId + '_token'];
        }
    }

    if (empty(accessToken)) {
        var jsonToken = getAccessToken(realmId, login, password);
        if (jsonToken && jsonToken.data) {
            accessToken = jsonToken.data.access_token;
            session.privacy[realmId + '_token'] = accessToken;
            session.privacy[realmId + '_expiricydate'] = Date.now() + jsonToken.data.expires_in * 1000;
        }
        else {
            session.privacy[realmId] = false;
        }
    }

    return accessToken;
}

function getAccessTokenService(realmId) {

    const accesTokenService = require('service').get(config[realmId].serviceName, {

        /**
          * @function
          * @description Create the request for the authentication service
          * @param svc {Service} - The service instance
          * @param args {String} - args pass in the service call
          */
        createRequest: function (svc, args) {

            const serviceConfiguration = svc.getConfiguration();
            const client_id = serviceConfiguration.credential.user;
            const client_secret = serviceConfiguration.credential.password;

            svc.setRequestMethod("POST");
            svc.setURL(encodeURI(svc.getURL() + 'dw/oauth2/access_token?client_id=' + client_id));
            var login = args.login;
            var password = args.password;
            var authorization = require("dw/util/StringUtils").encodeBase64(login + ":" + password + ":" + client_secret);

            svc.addHeader('Content-Type', 'application/x-www-form-urlencoded');
            svc.addHeader('Authorization', 'Basic ' + authorization);
            var body = 'grant_type=urn:demandware:params:oauth:grant-type:client-id:dwsid:dwsecuretoken';

            return body;
        },
        parseResponse: function (svc, response) {
            try {
                var result = JSON.parse(response.text);
                return result;
            } catch (e) {
                //logger.error("Error in service " + serviceName + " : " + e);
            }
        },
        filterLogMessage: function (msg) {
            return msg;
        }
    });

    return accesTokenService;
}

function getAccessToken(realmId, login, password) {

    try {
        var result = getAccessTokenService(realmId).call({ login: login, password: password });

        // Handle Error in response
        if (!result.ok) {
            //logger.error("Error in service " + serviceName + " : " + result.status + '\n' + result.msg);
            return {
                error: true,
                data: null
            };
        }
        return {
            error: false,
            data: result.object
        };
    } catch (e) {
        logger.error("Error in service Access Token for realm {0} : {1} ", realmId, e);
    }
    return {
        error: true,
        data: null
    };

}

function connect() {
    var login = request.httpParameterMap.login.value;
    var password = request.httpParameterMap.password.value;
    session.privacy.login = request.httpParameterMap.login.value;
    session.privacy.password = request.httpParameterMap.password.value;
    for (var realmId in config) {

        var token = getOauthToken(realmId, login, password);

        if (token) {
            session.privacy[realmId] = true;
        }
    }

    response.redirect(URLUtils.https('ContentManager-Start'));
}

function reset() {

    for (var sessionAttr in session.privacy) {
        session.privacy[sessionAttr] = null;
    }

    response.redirect(URLUtils.https('ContentManager-Start'));
}


/*
* Web exposed methods
*/
/** Renders the general TFD page
 * @see {@link module:controllers/ContentManager~start} */
exports.Start = guard.ensure(['get', 'https'], start);

/** Renders the Local File System portion of the TFD page.
 * @see {@link module:controllers/ContentManager~Retrieve} */
exports.GetContent = guard.ensure(['post', 'https'], getContent);

/** Renders the Local File System portion of the TFD page.
 * @see {@link module:controllers/ContentManager~localFS} */
exports.Synchronize = guard.ensure(['post', 'https'], synchronize);

/** Connect the user to the OCAPI of each configured realm.
 * @see {@link module:controllers/ContentManager~connect} */
exports.Connect = guard.ensure(['post', 'https'], connect);

/** reset the user connection to the OCAPI.
 * @see {@link module:controllers/ContentManager~connect} */
exports.Reset = guard.ensure(['post', 'https'], reset);

