'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
/**
 * @module ArticleModel
 */

var Site = require('dw/system/Site');
var BlogService = require('*/cartridge/scripts/services/bloglinkServices');
var Transaction = require('dw/system/Transaction');
var ContentMgr = require('dw/content/ContentMgr');
var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
var preferences = BlogHelper.getPreferenceSettings();
var cmsHelpers = require('*/cartridge/scripts/bmHelpers/cmsHelpers');
var url = 'https://' + Site.current.httpsHostName + '/s/-/dw/data/v22_10/libraries/' + BlogHelper.getLibraryId();
var Logger = require('dw/system/Logger');
var bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');

/**
 * @description function adds missing locales for content to OCAPI Object
 * @param {Object} ocapiObjectArgs Object to be updated
 * @return {Object} Object updated
 */
function normalizeLocalesValueForContent(ocapiObjectArgs) {
    var ocapiObject = ocapiObjectArgs;
    if (empty(ocapiObject)) {
        ocapiObject = {};
    }
    var locales = Site.current.allowedLocales.toArray();
    locales.forEach(function (locale) {
        if (!Object.prototype.hasOwnProperty.call(ocapiObject, locale)) {
            ocapiObject[locale] = {
                _type: 'markup_text',
                markup: '',
                source: ''
            };
        }
    });
    return ocapiObject;
}

/**
 * @description function that modifies the links for local images to static url
 * @param {Object} ocapiObjectArgs Object to be updated
 * @return {Object} Object updated
 */
function updateStaticImageLink(ocapiObjectArgs) {
    var ocapiObj = ocapiObjectArgs;
    var siteCurrentHostname = Site.current.httpsHostName;
    var libraryID = BlogHelper.getLibraryId();
    var linkTest = new RegExp('"https?://' + siteCurrentHostname + '/on/demandware.static/-/(.*?)' + libraryID + '(.*?)/default/(.*?)/images/bloglink/(.*?)"', 'img');
    ocapiObj = ocapiObj.replace(linkTest, '"images/bloglink/$4?$staticlink$"');
    return ocapiObj;
}

/**
 * @description function that modifies the links for local images to static url in the content
 * @param {Object} ocapiObjectArgs Object to be updated
 * @return {Object} Object updated
 */
function updateStaticImageLinkInContent(ocapiObjectArgs) {
    var ocapiObj = ocapiObjectArgs;
    var objKeys = Object.keys(ocapiObj);
    for (var index = 0; index < objKeys.length; index++) {
        var locale = objKeys[index];
        ocapiObj[locale].source = updateStaticImageLink(ocapiObj[locale].source);
    }
    return ocapiObj;
}

/**
 * @description function that modifies the links for local images to static url
 * @param {Object} stringToWrap Object to be updated
 * @return {Object} Object updated
 */
function wrapQuotes(stringToWrap) {
    if (!empty(stringToWrap) && stringToWrap.charAt(0) !== '"') {
        return '"' + stringToWrap + '"';
    }
    return stringToWrap;
}

/**
 * @description Model for ArticleModel
 * @typedef {ArticleModel} ArticleModel
 * @property {string} id
 * @property {string} name
 * @property {string} title
 * @property {string} description
 * @property {string} keywords
 * @property {boolean} online
 * @property {Date} creationDate
 * @property {Date} modificationDate
 * @property {Date} publishDate
 * @property {string} content
 * @property {string} featuredMedia
 * @property {string} postMeta
 * @property {string} locale
 * @property {string} template
 */

/**
 * @description Constructor for ArticleModel
 * @param {Object} Object Plain object that matches the model properties
 * @constructor ArticleModel
 */
function ArticleModel(Object) {
    this.id = Object.id;
    this.name = cmsHelpers.normalizeLocalesValue(Object.name);
    if (Object.page_title) {
        this.title = cmsHelpers.normalizeLocalesValue(Object.page_title);
    }
    this.description = cmsHelpers.normalizeLocalesValue(Object.page_description);
    this.excerpt = cmsHelpers.normalizeLocalesValue(Object.description);
    this.keywords = cmsHelpers.normalizeLocalesValue(Object.page_keywords);
    this.online = parseInt(Object.c_BlogLinkPostOnline, 10);
    this.creationDate = Object.creation_date;
    this.modificationDate = Object.last_modified;
    this.publishDate = Object.c_BlogLinkArticleDate;
    if (Object.c_body) {
        this.content = normalizeLocalesValueForContent(Object.c_body);
    }

    this.featuredMedia = Object.c_BlogLinkArticleFeaturedMedia || '';
    this.postMeta = Object.c_BlogLinkPostMeta;
    this.locale = Object.c_BlogLinkArticleLocale;
    this.template = Object.template || BlogService.constants.IMPORT_ARTICLE_TEMPLATE;
}

ArticleModel.getArticle = function (articleID) {
    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/content/' + articleID
    });
    var responseObject = null;
    if (serviceResponse.ok) {
        responseObject = JSON.parse(serviceResponse.object);
    }
    return responseObject;
};

ArticleModel.prototype.getFolders = function () {
    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/content/' + this.id + '/folders'
    });
    var articleFolders = null;
    if (serviceResponse.ok) {
        articleFolders = {
            tags: [],
            categories: [],
            parentFolderId: ''
        };
        var responseObject = JSON.parse(serviceResponse.object);
        for (var index in responseObject.hits) {
            if (Object.prototype.hasOwnProperty.call(responseObject.hits, index)) {
                var hit = responseObject.hits[index];
                var folder = {
                    id: hit.id
                };
                if (hit.id.indexOf('-t-') > -1) {
                    articleFolders.tags.push(folder);
                } else {
                    articleFolders.categories.push(folder);
                }
                articleFolders.parentFolderId = hit.parent_folder_id;
            }
        }
    }
    return articleFolders;
};

ArticleModel.create = function (contentId, folderId) {
    BlogService.blogLinkCMSOCAPICall({
        method: 'PUT',
        url: url + '/folder_assignments/' + contentId + '/' + folderId
    });
};

ArticleModel.delete = function (contentId, folderId) {
    BlogService.blogLinkCMSOCAPICall({
        method: 'DELETE',
        url: url + '/folder_assignments/' + contentId + '/' + folderId
    });
};


ArticleModel.deleteArticle = function (articleID) {
    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'DELETE',
        url: url + '/content/' + articleID
    });

    return serviceResponse.ok ? { success: true } : { success: false };
};

ArticleModel.createArticle = function () {
    var requestBody = request.httpParameterMap.requestBodyAsString;
    var requestObject = cmsHelpers.generateBody(requestBody);
    var response = {
        success: false,
        articleID: null
    };

    var OCAPIBody = {};
    OCAPIBody.name = requestObject.name;
    OCAPIBody.page_title = requestObject.title;
    OCAPIBody.description = requestObject.excerpt;
    OCAPIBody.page_description = requestObject.description;
    OCAPIBody.page_keywords = requestObject.keywords;
    OCAPIBody.page_url = cmsHelpers.createPageUrlForArticle(requestObject.category);
    OCAPIBody.online = true;
    OCAPIBody.searchable = true;
    OCAPIBody.c_BlogLinkPostOnline = requestObject.online;
    OCAPIBody.c_BlogLinkArticleDate = new Date().toISOString();
    OCAPIBody.c_body = updateStaticImageLinkInContent(requestObject.content);
    OCAPIBody.c_BlogLinkArticleFeaturedMedia = updateStaticImageLink(wrapQuotes(requestObject.featuredMedia));
    OCAPIBody.c_BlogLinkPostMeta = requestObject.postMeta;
    OCAPIBody.c_BlogLinkArticleLocale = requestObject.locale || 'default';
    var date = new Date();
    OCAPIBody.c_BlogLinkArticleDateYear = date.getYear();
    OCAPIBody.c_BlogLinkArticleDateMonth = date.getMonth();
    OCAPIBody.c_BlogLinkArticleDateInMilliseconds = date.getTime();
    OCAPIBody.template = requestObject.template || BlogService.constants.IMPORT_ARTICLE_TEMPLATE;
    OCAPIBody.c_BlogLinkIsLocal = 1;
    OCAPIBody.c_BlogLinkIsImported = 0;
    var lowerCaseFeedName = preferences.BlogLinkLocalBlogName.toLowerCase();
    var postID = preferences.BlogLinkLatestPostID + 1;

    var contentID = cmsHelpers.generateArticleID(lowerCaseFeedName, postID, requestObject.name);

    var localFolderID = preferences.BlogLinkFolderId + '-' + lowerCaseFeedName;
    var isLocalFolder = ContentMgr.getFolder(localFolderID);
    if (!isLocalFolder) {
        isLocalFolder = cmsHelpers.createLocalFeedFolder(localFolderID);
    }

    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'PUT',
        url: url + '/content/' + contentID,
        body: OCAPIBody
    });
    cmsHelpers.handleServiceErrorLog(serviceResponse);

    if (serviceResponse.ok && isLocalFolder) {
        if (contentID.indexOf(BlogHelper.static.articlePrefix) === -1) {
            Transaction.wrap(function () {
                try {
                    preferences.BlogLinkLatestPostID = postID;
                } catch (error) {
                    bloglinkLogger.error(error.toString());
                }
            });
        }

        for (var m in requestObject.tags) {
            if (Object.prototype.hasOwnProperty.call(requestObject.tags, m)) {
                var tag = requestObject.tags[m];
                this.create(contentID, tag.id);
            }
        }

        for (var n in requestObject.category) {
            if (Object.prototype.hasOwnProperty.call(requestObject.category, n)) {
                var category = requestObject.category[n];
                this.create(contentID, category.id);
            }
        }

        serviceResponse = BlogService.blogLinkJobExecute(BlogService.constants.JOB_CONTENT_SEARCH_INDEX_INCREMENTAL, {
            body: {
                site_scope: [Site.current.ID]
            }
        });
        cmsHelpers.handleServiceErrorLog(serviceResponse);

        serviceResponse = BlogService.blogLinkJobExecute(BlogService.constants.JOB_CREATE_BLOG_MENU_CACHE, {});
        cmsHelpers.handleServiceErrorLog(serviceResponse);

        response = {
            success: true,
            articleID: contentID
        };
    }
    return response;
};

ArticleModel.updateArticle = function (articleID) {
    var requestBody = request.httpParameterMap.requestBodyAsString;
    var requestObject = cmsHelpers.generateBody(requestBody);
    var response = {
        success: false,
        tags: [],
        category: [],
        articleID: null
    };

    var OCAPIBody = {};
    OCAPIBody.id = requestObject.id;
    OCAPIBody.name = requestObject.name;
    OCAPIBody.page_title = requestObject.title;
    OCAPIBody.description = requestObject.excerpt;
    OCAPIBody.page_description = requestObject.description;
    OCAPIBody.page_keywords = requestObject.keywords;
    OCAPIBody.c_BlogLinkPostOnline = requestObject.online;
    OCAPIBody.c_BlogLinkArticleDate = new Date().toISOString();
    OCAPIBody.c_BlogLinkArticleDateInMilliseconds = new Date().getTime();
    var date = new Date();
    OCAPIBody.c_BlogLinkArticleDateYear = date.getYear();
    OCAPIBody.c_BlogLinkArticleDateMonth = date.getMonth();
    OCAPIBody.c_body = updateStaticImageLinkInContent(requestObject.content);
    OCAPIBody.c_BlogLinkArticleFeaturedMedia = updateStaticImageLink(wrapQuotes(requestObject.featuredMedia));
    OCAPIBody.c_BlogLinkPostMeta = requestObject.postMeta;
    OCAPIBody.c_BlogLinkArticleLocale = requestObject.locale;
    var tags = requestObject.tags;
    var category = requestObject.category;
    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'PATCH',
        url: url + '/content/' + articleID,
        body: OCAPIBody
    });
    if (serviceResponse.ok) {
        serviceResponse = BlogService.blogLinkJobExecute(BlogService.constants.JOB_CONTENT_SEARCH_INDEX_INCREMENTAL, {
            body: {
                site_scope: [Site.current.ID]
            }
        });
        cmsHelpers.handleServiceErrorLog(serviceResponse);

        serviceResponse = BlogService.blogLinkJobExecute(BlogService.constants.JOB_CREATE_BLOG_MENU_CACHE, {});
        cmsHelpers.handleServiceErrorLog(serviceResponse);

        response = {
            success: true,
            tags: tags,
            category: category,
            articleID: OCAPIBody.id
        };
    }
    return response;
};

ArticleModel.searchArticle = function () {
    var params = request.httpParameterMap;
    var articleLoadCount = Object.prototype.hasOwnProperty.call(params, 'count') &&
        params.count.intValue ? params.count.intValue : 0;
    var query = params.q.stringValue && !empty(params.q) && params.q !== null ? params.q.stringValue : '';
    var sort = params.sort.stringValue && !empty(params.sort) && params.sort !== null ? params.sort.stringValue : '';
    var start = params.start.intValue ? params.start.intValue : 0;
    var size = articleLoadCount || (params.size.intValue ? params.size.intValue : 10);
    var language = params.language.stringValue && !empty(params.language) && params.language !== null ? params.language.stringValue : '';
    var response = null;
    var serviceCallback = BlogService.blogLinkCMSOCAPICall();
    var service = LocalServiceRegistry.createService('BlogLinkOCAPIAuth', serviceCallback);
    var clientId = service.getConfiguration().getCredential().user;
    var localFolderID;
    if (preferences.BlogLinkLocalBlogName) {
        localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
    }
    var shopUrl = 'https://' + Site.current.httpsHostName + '/s/' + Site.current.ID + '/dw/shop/v20_10/content_search?refine=fdid=' + localFolderID + '&client_id=' + clientId;
    size--;
    if (query) {
        shopUrl = shopUrl + '&q=' + query.replace(/\s/g, '+');
    }

    if (query && language) {
        shopUrl = shopUrl + '&locale=' + language;
    }

    var serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: shopUrl
    });

    if (serviceResponse.ok) {
        var responseObject = JSON.parse(serviceResponse.object);
        var articles = [];
        if (responseObject.count && responseObject.count > 0) {
            var sorter = responseObject.hits.sort(function (a, b) {
                if (sort === 'asc') {
                    if (a.id.toUpperCase() > b.id.toUpperCase()) {
                        return 1;
                    } else if (a.id.toUpperCase() < b.id.toUpperCase()) {
                        return -1;
                    }
                    return 0;
                }
                if (sort === 'desc') {
                    if (a.id.toUpperCase() < b.id.toUpperCase()) {
                        return 1;
                    } else if (a.id.toUpperCase() > b.id.toUpperCase()) {
                        return -1;
                    }
                    return 0;
                }
                if (sort === 'recent') {
                    if (a.c_BlogLinkArticleDate < b.c_BlogLinkArticleDate) {
                        return 1;
                    } else if (a.c_BlogLinkArticleDate > b.c_BlogLinkArticleDate) {
                        return -1;
                    }
                    return 0;
                }
                return 0;
            });
            var end = start + size;
            articles = sorter.slice(start - 1, end);
            response = {
                hits: articles,
                total: sorter.length
            };
        } else {
            response = {
                hits: articles,
                total: 0
            };
        }
    }

    return response;
};

module.exports = ArticleModel;
