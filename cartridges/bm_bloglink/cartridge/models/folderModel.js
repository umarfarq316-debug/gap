'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

/**
 * @module FolderModel
 */
const Site = require('dw/system/Site');
const BlogService = require('*/cartridge/scripts/services/bloglinkServices');
const ContentMgr = require('dw/content/ContentMgr');
const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
const preferences = BlogHelper.getPreferenceSettings();
const cmsHelpers = require('*/cartridge/scripts/bmHelpers/cmsHelpers');
const url = 'https://' + Site.current.httpsHostName + '/s/-/dw/data/v22_10/libraries/' + BlogHelper.getLibraryId();

/**
 * Retrieves the localized attribute value from the provided attribute object.
 * If a default locale is specified, it returns the value for that locale.
 * Otherwise, it returns the value for the first attribute name.
 *
 * @param {Object} attribute - The attribute object.
 * @returns {string|null} - The localized attribute value or null if not found.
 */
function getLocalizedAttribute(attribute) {
    let defaultLocale = attribute.default;
    let result = null;
    if (!empty(defaultLocale)) {
        result = defaultLocale;
    } else {
        let attributeNames = Object.keys(attribute);
        result = attribute[attributeNames[0]];
    }
    return result;
}

/**
 * @description Model for FolderModel
 * @typedef {FolderModel} FolderModel
 * @property {string} id
 * @property {string} name
 * @property {string} pdFolderId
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
 * @param {Object} folder Plain object that matches the model properties
 * @constructor FolderModel
 */
function FolderModel(folder) {
    this.id = folder.id;
    this.pdFolderId = folder.c_BlogLinkPdFolderId;
    this.name = cmsHelpers.normalizeLocalesValue(folder.name);
    this.title = cmsHelpers.normalizeLocalesValue(folder.page_title);
    this.description = cmsHelpers.normalizeLocalesValue(folder.page_description);
    this.keywords = cmsHelpers.normalizeLocalesValue(folder.page_keywords);
    this.online = true;
    this.creationDate = folder.creation_date;
    this.modificationDate = folder.last_modified;
    this.template = folder.template || BlogService.constants.IMPORT_FOLDER_TEMPLATE;
}

FolderModel.getFolder = function (folderID) {
    const serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/folders/' + folderID
    });
    let responseObject = null;
    if (serviceResponse.ok) {
        responseObject = JSON.parse(serviceResponse.object);
    }
    return responseObject;
};

FolderModel.deleteFolder = function (folderID) {
    let response = {
        success: false
    };
    const serviceResponse = BlogService.blogLinkCMSOCAPICall({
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
    const localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
    const requestBody = request.httpParameterMap.requestBodyAsString;
    let response = {
        success: true,
        folderID: null
    };
    const requestObject = cmsHelpers.generateBody(requestBody);
    let OCAPIBody = {};
    OCAPIBody.name = requestObject.name;
    OCAPIBody.page_title = requestObject.title;
    OCAPIBody.page_description = requestObject.description;
    OCAPIBody.page_keywords = requestObject.keywords;
    OCAPIBody.page_url = cmsHelpers.createPageUrlForFolder(requestObject.name[requestObject.locale], isTag);
    OCAPIBody.online = true;
    OCAPIBody.parent_folder_id = localFolderID;
    OCAPIBody.c_BlogLinkArticleDate = new Date().toISOString();
    const date = new Date();
    OCAPIBody.c_BlogLinkArticleDateYear = date.getYear();
    OCAPIBody.c_BlogLinkArticleDateMonth = date.getMonth();
    OCAPIBody.c_BlogLinkIsLocal = 1;
    OCAPIBody.c_BlogLinkIsImported = 0;
    OCAPIBody.c_BlogLinkPdFolderId = requestObject.pdFolderId || '';
    OCAPIBody.template = requestObject.template || BlogService.constants.IMPORT_FOLDER_TEMPLATE;
    if (isTag) {
        OCAPIBody.c_isBlogLinkTag = true;
    } else {
        OCAPIBody.c_isBlogLinkTag = false;
    }
    const folderName = requestObject.name && requestObject.name[requestObject.locale] ? requestObject.name[requestObject.locale] : requestObject.name;
    let folderID = cmsHelpers.generateFolderID(localFolderID, isTag, folderName);

    const folderExists = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/folders/' + folderID
    });

    if (folderExists.ok) {
        response = {
            success: false,
            categoryID: folderID
        };
        return response;
    }

    let isLocalFolder = ContentMgr.getFolder(localFolderID);
    if (!isLocalFolder) {
        isLocalFolder = cmsHelpers.createLocalFeedFolder(localFolderID);
    }

    let serviceResponse = BlogService.blogLinkCMSOCAPICall({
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
    const requestBody = request.httpParameterMap.requestBodyAsString;
    let response = {
        success: false,
        ID: ''
    };
    const requestObject = cmsHelpers.generateBody(requestBody);
    let OCAPIBody = {};
    OCAPIBody.name = requestObject.name;
    OCAPIBody.page_title = requestObject.title;
    OCAPIBody.page_description = requestObject.description;
    OCAPIBody.page_keywords = requestObject.keywords;
    OCAPIBody.online = true;
    OCAPIBody.template = requestObject.template || BlogService.constants.IMPORT_FOLDER_TEMPLATE;
    OCAPIBody.c_BlogLinkPdFolderId = requestObject.pdFolderId || '';
    let patchUrl = url + '/folders/' + folderID;
    if (requestObject.prevId) {
        patchUrl = url + '/folders/' + requestObject.prevId;
        OCAPIBody.id = folderID;
    }
    let serviceResponse = BlogService.blogLinkCMSOCAPICall({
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

/**
* Sorts an array of objects based on the given sort parameter
* @param {Object} a - The first object to compare
* @param {Object} b - The second object to compare
* @param {string} sort - The sorting parameter (name-ascending, name-descending, date-recent)
* @returns {number} - The result of the comparison (1, -1, 0)
*/
function sorterFunction(a, b, sort) {
    if (sort === 'name-ascending') {
        if (getLocalizedAttribute(a.name).toUpperCase() > getLocalizedAttribute(b.name).toUpperCase()) {
            return 1;
        } else if (getLocalizedAttribute(a.name).toUpperCase() < getLocalizedAttribute(b.name).toUpperCase()) {
            return -1;
        }
        return 0;
    }
    if (sort === 'name-descending') {
        if (getLocalizedAttribute(a.name).toUpperCase() < getLocalizedAttribute(b.name).toUpperCase()) {
            return 1;
        } else if (getLocalizedAttribute(a.name).toUpperCase() > getLocalizedAttribute(b.name).toUpperCase()) {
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
}

FolderModel.searchFolder = function (isTag) {
    const params = request.httpParameterMap;
    const folderLoadCount = Object.prototype.hasOwnProperty.call(params, 'count') &&
        params.count.intValue ? params.count.intValue : 0;
    const localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
    const query = params.q.stringValue && !empty(params.q) && params.q !== null ? params.q.stringValue : '';
    const sort = params.sort.stringValue && !empty(params.sort) && params.sort !== null ? params.sort.stringValue : '';
    const start = params.start.intValue ? params.start.intValue : 0;
    let size = folderLoadCount || (params.size.intValue ? params.size.intValue : 10);
    size--;
    let response;
    const serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/folders/' + localFolderID + '/sub_folders'
    });
    if (serviceResponse.ok) {
        const responseObject = JSON.parse(serviceResponse.object);
        let sorterFolder = [];
        if (responseObject.hits) {
            const filterFolder = responseObject.hits.filter(function (element) {
                const tagsStatus = !empty(element.c_isBlogLinkTag) ? element.c_isBlogLinkTag : false;
                const queryStatus = query.split(' ').map(function (value) {
                    return getLocalizedAttribute(element.name).toLowerCase().indexOf(value.toLowerCase()) > -1;
                }).reduce(function (acumulate, value) {
                    return acumulate || value;
                });
                return (tagsStatus === isTag && queryStatus);
            });

            sorterFolder = filterFolder.sort(function (a, b) {
                return sorterFunction(a, b, sort);
            });
        }
        const end = start + size;
        const folder = sorterFolder.slice(start - 1, end);

        response = {
            folder: folder,
            total: sorterFolder.length
        };
    }
    return response;
};

module.exports = FolderModel;
