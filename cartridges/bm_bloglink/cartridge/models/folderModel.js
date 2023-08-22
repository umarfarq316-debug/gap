'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

/**
 * @module FolderModel
 */
var Site = require('dw/system/Site');
var BlogService = require('*/cartridge/scripts/services/bloglinkServices');
var ContentMgr = require('dw/content/ContentMgr');
var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
var preferences = BlogHelper.getPreferenceSettings();
var cmsHelpers = require('*/cartridge/scripts/bmHelpers/cmsHelpers');
var url = 'https://' + Site.current.httpsHostName + '/s/-/dw/data/v22_10/libraries/' + BlogHelper.getLibraryId();

/**
 * @description Model for FolderModel
 * @typedef {FolderModel} FolderModel
 * @property {string} id
 * @property {string} name
 * @property {string} title
 * @property {string} description
 * @property {string} keywords
 * @property {boolean} online
 * @property {Date} creationDate
 * @property {Date} modificationDate
 * @property {string} template
 */

/**
 * @description Constructor for FolderModel
 * @param {Object} Object Plain object that matches the model properties
 * @constructor FolderModel
 */
function FolderModel(Object) {
    this.id = Object.id;
    this.name = cmsHelpers.normalizeLocalesValue(Object.name);
    this.title = cmsHelpers.normalizeLocalesValue(Object.page_title);
    this.description = cmsHelpers.normalizeLocalesValue(Object.page_description);
    this.keywords = cmsHelpers.normalizeLocalesValue(Object.page_keywords);
    this.online = Object.online;
    this.creationDate = Object.creation_date;
    this.modificationDate = Object.last_modified;
    this.template = Object.template || BlogService.constants.IMPORT_FOLDER_TEMPLATE;
}

FolderModel.getFolder = function (folderID) {
    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/folders/' + folderID
    });
    var responseObject = null;
    if (serviceResponse.ok) {
        responseObject = JSON.parse(serviceResponse.object);
    }
    return responseObject;
};

FolderModel.deleteFolder = function (folderID) {
    var response = {
        success: false
    };
    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'DELETE',
        url: url + '/folders/' + folderID
    });
    if (serviceResponse.ok) {
        response = {
            success: true
        };
    }
    return response;
};

FolderModel.createFolder = function (isTag) {
    var localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
    var requestBody = request.httpParameterMap.requestBodyAsString;
    var response = {
        success: true,
        folderID: null
    };
    var requestObject = cmsHelpers.generateBody(requestBody);
    var OCAPIBody = {};
    OCAPIBody.name = requestObject.name;
    OCAPIBody.page_title = requestObject.title;
    OCAPIBody.page_description = requestObject.description;
    OCAPIBody.page_keywords = requestObject.keywords;
    OCAPIBody.page_url = cmsHelpers.createPageUrlForFolder(requestObject.name[requestObject.locale], isTag);
    OCAPIBody.online = requestObject.online;
    OCAPIBody.parent_folder_id = localFolderID;
    OCAPIBody.c_BlogLinkArticleDate = new Date().toISOString();
    var date = new Date();
    OCAPIBody.c_BlogLinkArticleDateYear = date.getYear();
    OCAPIBody.c_BlogLinkArticleDateMonth = date.getMonth();
    OCAPIBody.c_BlogLinkIsLocal = 1;
    OCAPIBody.c_BlogLinkIsImported = 0;
    OCAPIBody.template = requestObject.template || BlogService.constants.IMPORT_FOLDER_TEMPLATE;
    if (isTag) {
        OCAPIBody.c_isBlogLinkTag = true;
    } else {
        OCAPIBody.c_isBlogLinkTag = false;
    }
    var folderName = requestObject.name && requestObject.name[requestObject.locale] ? requestObject.name[requestObject.locale] : requestObject.name;
    var folderID = cmsHelpers.generateFolderID(localFolderID, isTag, folderName);

    var isLocalFolder = ContentMgr.getFolder(localFolderID);
    if (!isLocalFolder) {
        isLocalFolder = cmsHelpers.createLocalFeedFolder(localFolderID);
    }

    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'PUT',
        url: url + '/folders/' + folderID,
        body: OCAPIBody
    });
    cmsHelpers.handleServiceErrorLog(serviceResponse);

    if (serviceResponse.ok && isLocalFolder) {
        serviceResponse = BlogService.blogLinkJobExecute(BlogService.constants.JOB_CREATE_BLOG_MENU_CACHE, {});
        cmsHelpers.handleServiceErrorLog(serviceResponse);

        response = {
            success: true,
            folderID: folderID
        };
    }

    return response;
};

FolderModel.updateFolder = function (folderID) {
    var requestBody = request.httpParameterMap.requestBodyAsString;
    var response = {
        success: false,
        ID: ''
    };
    var requestObject = cmsHelpers.generateBody(requestBody);
    var OCAPIBody = {};
    OCAPIBody.name = requestObject.name;
    OCAPIBody.page_title = requestObject.title;
    OCAPIBody.page_description = requestObject.description;
    OCAPIBody.page_keywords = requestObject.keywords;
    OCAPIBody.online = requestObject.online;
    OCAPIBody.template = requestObject.template || BlogService.constants.IMPORT_FOLDER_TEMPLATE;
    var patchUrl = url + '/folders/' + folderID;
    if (requestObject.prevId) {
        patchUrl = url + '/folders/' + requestObject.prevId;
        OCAPIBody.id = folderID;
    }
    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'PATCH',
        url: patchUrl,
        body: OCAPIBody
    });

    if (serviceResponse.ok) {
        serviceResponse = BlogService.blogLinkJobExecute(BlogService.constants.JOB_CREATE_BLOG_MENU_CACHE, {});
        cmsHelpers.handleServiceErrorLog(serviceResponse);

        response = {
            success: true,
            ID: folderID
        };
    }

    return response;
};

FolderModel.searchFolder = function (isTag) {
    var params = request.httpParameterMap;
    var folderLoadCount = Object.prototype.hasOwnProperty.call(params, 'count') &&
        params.count.intValue ? params.count.intValue : 0;
    var localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
    var query = params.q.stringValue && !empty(params.q) && params.q !== null ? params.q.stringValue : '';
    var sort = params.sort.stringValue && !empty(params.sort) && params.sort !== null ? params.sort.stringValue : '';
    var start = params.start.intValue ? params.start.intValue : 0;
    var size = folderLoadCount || (params.size.intValue ? params.size.intValue : 10);
    size--;
    var response;
    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/folders/' + localFolderID + '/sub_folders'
    });
    if (serviceResponse.ok) {
        var responseObject = JSON.parse(serviceResponse.object);
        var filterFolder = responseObject.hits.filter(function (element) {
            var tagsStatus = !empty(element.c_isBlogLinkTag) ? element.c_isBlogLinkTag : false;
            var queryStatus = query.split(' ').map(function (value) {
                return element.name.default.toLowerCase().indexOf(value.toLowerCase()) > -1;
            }).reduce(function (acumulate, value) {
                return acumulate || value;
            });
            return (tagsStatus === isTag && queryStatus);
        });
        var sorterFolder = filterFolder.sort(function (a, b) {
            if (sort === 'name-ascending') {
                if (a.name.default.toUpperCase() > b.name.default.toUpperCase()) {
                    return 1;
                } else if (a.name.default.toUpperCase() < b.name.default.toUpperCase()) {
                    return -1;
                }
                return 0;
            }
            if (sort === 'name-descending') {
                if (a.name.default.toUpperCase() < b.name.default.toUpperCase()) {
                    return 1;
                } else if (a.name.default.toUpperCase() > b.name.default.toUpperCase()) {
                    return -1;
                }
                return 0;
            }
            if (sort === 'date-recent') {
                if (a.last_modified < b.last_modified) {
                    return 1;
                } else if (a.last_modified > b.last_modified) {
                    return -1;
                }
                return 0;
            }
            return 0;
        });
        var end = start + size;
        var folder = sorterFolder.slice(start - 1, end);
        response = {
            folder: folder,
            total: sorterFolder.length
        };
    }
    return response;
};

module.exports = FolderModel;
