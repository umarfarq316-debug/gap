'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
/**
 * @module ArticleModel
 */

const Site = require('dw/system/Site');
const BlogService = require('*/cartridge/scripts/services/bloglinkServices');
const Transaction = require('dw/system/Transaction');
const ContentMgr = require('dw/content/ContentMgr');
const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
const LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
const preferences = BlogHelper.getPreferenceSettings();
const cmsHelpers = require('*/cartridge/scripts/bmHelpers/cmsHelpers');
const url = 'https://' + Site.current.httpsHostName + '/s/-/dw/data/v22_10/libraries/' + BlogHelper.getLibraryId();

/**
 * @description function adds missing locales for content to OCAPI Object
 * @param {Object} ocapiObjectArgs Object to be updated
 * @return {Object} Object updated
 */
function normalizeLocalesValueForContent(ocapiObjectArgs) {
    let ocapiObject = ocapiObjectArgs;
    if (empty(ocapiObject)) {
        ocapiObject = {};
    }
    const locales = Site.current.allowedLocales.toArray();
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
    let ocapiObj = ocapiObjectArgs;
    const siteCurrentHostname = Site.current.httpsHostName;
    const libraryID = BlogHelper.getLibraryId();
    const linkTest = new RegExp('"https?://' + siteCurrentHostname + '/on/demandware.static/-/(.*?)' + libraryID + '(.*?)/default/(.*?)/images/bloglink/(.*?)"', 'img');
    ocapiObj = ocapiObj.replace(linkTest, '"images/bloglink/$4?$staticlink$"');
    return ocapiObj;
}

/**
 * @description function that modifies the links for local images to static url in the content
 * @param {Object} ocapiObjectArgs Object to be updated
 * @return {Object} Object updated
 */
function updateStaticImageLinkInContent(ocapiObjectArgs) {
    let ocapiObj = ocapiObjectArgs;
    let objKeys = Object.keys(ocapiObj);
    for (let index = 0; index < objKeys.length; index += 1) {
        let locale = objKeys[index];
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
 * @param {Object} article Plain object that matches the model properties
 * @constructor ArticleModel
 */
function ArticleModel(article) {
    this.id = article.id;
    this.name = cmsHelpers.normalizeLocalesValue(article.name);
    if (article.page_title) {
        this.title = cmsHelpers.normalizeLocalesValue(article.page_title);
    }
    this.description = cmsHelpers.normalizeLocalesValue(article.page_description);
    this.excerpt = cmsHelpers.normalizeLocalesValue(article.description);
    this.keywords = cmsHelpers.normalizeLocalesValue(article.page_keywords);
    this.online = parseInt(article.c_BlogLinkPostOnline, 10);
    this.pdPageId = article.c_BlogLinkPDPageID;
    this.creationDate = article.creation_date;
    this.modificationDate = article.last_modified;
    this.publishDate = article.c_BlogLinkArticleDate;
    if (article.c_body) {
        this.content = normalizeLocalesValueForContent(article.c_body);
    }

    this.featuredMedia = article.c_BlogLinkArticleFeaturedMedia || '';
    this.postMeta = article.c_BlogLinkPostMeta;
    this.locale = article.c_BlogLinkArticleLocale;
    this.template = article.template || BlogService.constants.IMPORT_ARTICLE_TEMPLATE;
}

ArticleModel.getArticle = function (articleID) {
    const serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/content/' + articleID
    });
    let responseObject = null;
    if (serviceResponse.ok) {
        responseObject = JSON.parse(serviceResponse.object);
    }
    return responseObject;
};

ArticleModel.prototype.getFolders = function () {
    const serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/content/' + this.id + '/folders'
    });
    let articleFolders = null;
    if (serviceResponse.ok) {
        articleFolders = {
            tags: [],
            categories: [],
            parentFolderId: ''
        };
        let localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
        let responseObject = JSON.parse(serviceResponse.object);
        for (let index in responseObject.hits) {
            if (Object.prototype.hasOwnProperty.call(responseObject.hits, index)) {
                let hit = responseObject.hits[index];
                let folder = {
                    id: hit.id
                };
                if (folder.id === localFolderID) {
                    folder.id = 'uncategorized';
                }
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
    const serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'DELETE',
        url: url + '/content/' + articleID
    });

    return serviceResponse.ok ? { success: true } : { success: false };
};

/**
* Builds the OCAPI body for the given request object
* @param {Object} requestObject - the request object containing the article details
* @returns {Object} OCAPIBody - the OCAPI body object
*/
function buildOCAPIBody(requestObject) {
    const OCAPIBody = {
        name: requestObject.title,
        page_title: requestObject.title,
        description: requestObject.excerpt,
        page_description: requestObject.description,
        page_keywords: requestObject.keywords,
        page_url: cmsHelpers.createPageUrlForArticle(requestObject.category),
        online: true,
        c_BlogLinkPDPageID: requestObject.pdPageId,
        searchable: true,
        c_BlogLinkPostOnline: requestObject.online,
        c_BlogLinkArticleDate: new Date().toISOString(),
        c_body: updateStaticImageLinkInContent(requestObject.content),
        c_BlogLinkArticleFeaturedMedia: updateStaticImageLink(wrapQuotes(requestObject.featuredMedia)),
        c_BlogLinkPostMeta: requestObject.postMeta,
        c_BlogLinkArticleLocale: requestObject.locale || 'default',
        c_BlogLinkArticleDateYear: new Date().getYear(),
        c_BlogLinkArticleDateMonth: new Date().getMonth(),
        c_BlogLinkArticleDateInMilliseconds: new Date().getTime(),
        template: requestObject.template || BlogService.constants.IMPORT_ARTICLE_TEMPLATE,
        c_BlogLinkIsLocal: 1,
        c_BlogLinkIsImported: 0
    };

    return OCAPIBody;
}

/**
* Checks if an article exists in the CMS
* @param {string} contentID - the content ID of the article
* @returns {boolean} - true if the article exists, false otherwise
*/
function articleExists(contentID) {
    const articleExistsResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: url + '/content/' + contentID
    });

    return articleExistsResponse.ok;
}

/**
* Creates tags and categories for an article
* @param {Array} tags - an array of tags
* @param {Array} categories - an array of categories
* @param {string} contentID - the content ID of the article
* @param {string} localFolderID - the local folder ID of the article
*/
function createTagsAndCategories(tags, categories, contentID, localFolderID) {
    for (let m in tags) {
        if (Object.prototype.hasOwnProperty.call(tags, m)) {
            let tag = tags[m];
            ArticleModel.create(contentID, tag.id);
        }
    }

    for (let n in categories) {
        if (Object.prototype.hasOwnProperty.call(categories, n)) {
            let category = categories[n];
            ArticleModel.create(contentID, category.id);
        }
    }

    if (tags.length < 1 && categories.length < 1) {
        ArticleModel.create(contentID, localFolderID);
    }
}

ArticleModel.createArticle = function () {
    const requestBody = request.httpParameterMap.requestBodyAsString;
    const requestObject = cmsHelpers.generateBody(requestBody);
    const response = {
        success: false,
        articleID: null
    };

    const OCAPIBody = buildOCAPIBody(requestObject);
    const postID = preferences.BlogLinkLatestPostID + 1;
    const contentID = cmsHelpers.generateArticleID(preferences.BlogLinkLocalBlogName.toLowerCase(), preferences.BlogLinkLatestPostID + 1, requestObject.name);

    if (articleExists(contentID)) {
        response.articleID = contentID;
        return response;
    }

    const localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
    let isLocalFolder = ContentMgr.getFolder(localFolderID);
    if (!isLocalFolder) {
        isLocalFolder = cmsHelpers.createLocalFeedFolder(localFolderID);
    }

    let serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'PUT',
        url: url + '/content/' + contentID,
        body: OCAPIBody
    });
    cmsHelpers.handleServiceErrorLog(serviceResponse);

    if (serviceResponse.ok && isLocalFolder) {
        if (contentID.indexOf(BlogHelper.static.articlePrefix) !== -1) {
            Transaction.wrap(function () {
                if (session.getUserName() !== 'storefront') {
                    preferences.BlogLinkLatestPostID = postID;
                }
            });
        }

        createTagsAndCategories(requestObject.tags, requestObject.category, contentID, localFolderID);

        serviceResponse = BlogService.blogLinkJobExecute(BlogService.constants.JOB_CONTENT_SEARCH_INDEX_INCREMENTAL, {
            body: {
                site_scope: [Site.current.ID]
            }
        });
        cmsHelpers.handleServiceErrorLog(serviceResponse);

        serviceResponse = BlogService.blogLinkJobExecute(BlogService.constants.JOB_CREATE_BLOG_MENU_CACHE, {});
        cmsHelpers.handleServiceErrorLog(serviceResponse);

        response.success = true;
        response.articleID = contentID;
    }

    return response;
};

ArticleModel.updateArticle = function (articleID) {
    const requestBody = request.httpParameterMap.requestBodyAsString;
    const requestObject = cmsHelpers.generateBody(requestBody);
    let response = {
        success: false,
        tags: [],
        category: [],
        articleID: null
    };

    const OCAPIBody = {};
    OCAPIBody.id = requestObject.id;
    OCAPIBody.name = requestObject.name;
    OCAPIBody.page_title = requestObject.title;
    OCAPIBody.description = requestObject.excerpt;
    OCAPIBody.page_description = requestObject.description;
    OCAPIBody.page_keywords = requestObject.keywords;
    OCAPIBody.c_BlogLinkPDPageID = requestObject.pdPageId;
    OCAPIBody.c_BlogLinkPostOnline = requestObject.online;
    OCAPIBody.c_BlogLinkArticleDate = new Date().toISOString();
    OCAPIBody.c_BlogLinkArticleDateInMilliseconds = new Date().getTime();
    const date = new Date();
    OCAPIBody.c_BlogLinkArticleDateYear = date.getYear();
    OCAPIBody.c_BlogLinkArticleDateMonth = date.getMonth();
    OCAPIBody.c_body = updateStaticImageLinkInContent(requestObject.content);
    OCAPIBody.c_BlogLinkArticleFeaturedMedia = updateStaticImageLink(wrapQuotes(requestObject.featuredMedia));
    OCAPIBody.c_BlogLinkPostMeta = requestObject.postMeta;
    OCAPIBody.c_BlogLinkArticleLocale = requestObject.locale;
    const tags = requestObject.tags;
    const category = requestObject.category;
    let serviceResponse = BlogService.blogLinkCMSOCAPICall({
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

ArticleModel.setPublished = function (articleID) {
    const requestBody = request.httpParameterMap.requestBodyAsString;
    const requestObject = cmsHelpers.generateBody(requestBody);
    let response = {
        success: false,
        articleID: null,
        online: null
    };

    const OCAPIBody = {};
    OCAPIBody.id = requestObject.id;
    OCAPIBody.c_BlogLinkPostOnline = requestObject.online;
    OCAPIBody.c_BlogLinkPDPageID = requestObject.pdPageId;
    OCAPIBody.c_BlogLinkArticleDate = new Date().toISOString();
    OCAPIBody.c_BlogLinkArticleDateInMilliseconds = new Date().getTime();
    const date = new Date();
    OCAPIBody.c_BlogLinkArticleDateYear = date.getYear();
    OCAPIBody.c_BlogLinkArticleDateMonth = date.getMonth();
    const online = requestObject.online;
    let serviceResponse = BlogService.blogLinkCMSOCAPICall({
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
            articleID: OCAPIBody.id,
            online: online
        };
    }
    return response;
};

/**
* Builds the shop URL for the blog link
* @param {string} query - the search query
* @param {string} language - the language of the search query
* @returns {string} the shop URL
*/
function buildShopUrl(query, language, sortingRule) {
    const localFolderID = preferences.BlogLinkLocalBlogName ? preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase() : '';
    const clientId = LocalServiceRegistry.createService('BlogLinkOCAPIAuth', BlogService.blogLinkCMSOCAPICall()).getConfiguration().getCredential().user;
    let shopUrl = 'https://' + Site.current.httpsHostName + '/s/' + Site.current.ID + '/dw/shop/v20_10/content_search?refine=fdid=' + localFolderID + '&client_id=' + clientId;

    if (query) {
        shopUrl += '&q=' + query;
    }

    if (query && language) {
        shopUrl += '&locale=' + language;
    }

    if (sortingRule) {
        shopUrl += '&sort=' + sortingRule;
    }

    return shopUrl;
}

/**
* Sorts the given articles according to the specified sort criteria
* @param {Array} articles - the array of articles to be sorted
* @param {string} sort - the sort criteria (asc, desc, recent)
* @returns {Array} - the sorted array of articles
*/
function sortArticles(articles, sort) {
    return articles.sort(function (a, b) {
        if (sort === 'asc') {
            return a.id.toUpperCase().localeCompare(b.id.toUpperCase());
        }
        if (sort === 'desc') {
            return b.id.toUpperCase().localeCompare(a.id.toUpperCase());
        }
        if (sort === 'recent') {
            return b.c_BlogLinkArticleDate.localeCompare(a.c_BlogLinkArticleDate);
        }
        return 0;
    });
}

ArticleModel.searchArticle = function () {
    const params = request.httpParameterMap;
    const articleLoadCount = params.count.intValue || 0;
    const query = params.q && !empty(params.q) ? params.q.stringValue : '';
    const sort = params.sort && !empty(params.sort) ? params.sort.stringValue : '';
    const start = params.start.intValue || 0;
    let size = articleLoadCount || (params.size.intValue || 10);
    const language = params.language && !empty(params.language) ? params.language.stringValue : '';
    let response = null;

    let sortingRule = sort == 'desc' ? 'ID=desc' : 'ID=asc';
    if (sort == 'recent') {
        sortingRule = 'lastModified=desc';
    }

    const shopUrl = buildShopUrl(query, language, sortingRule);
    const serviceResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'GET',
        url: shopUrl
    });

    if (serviceResponse.ok) {
        const responseObject = JSON.parse(serviceResponse.object);
        let articles = [];
        if (responseObject.count && responseObject.count > 0) {
            const sorter = sortArticles(responseObject.hits, sort);
            const end = start + size;
            articles = sorter.slice(start, end);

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
