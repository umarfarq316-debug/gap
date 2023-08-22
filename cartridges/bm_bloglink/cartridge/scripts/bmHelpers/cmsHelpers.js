'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */


var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
var Logger = require('dw/system/Logger');
var bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
/**
 * @description Get resources files in Client application
 * @returns {string} Resource translations to be passed to application
 */
function getResourcesJSON() {
    var Resource = require('dw/web/Resource');
    var Locale = require('dw/util/Locale');
    var Site = require('dw/system/Site');
    var allowedLocales = Site.getCurrent().getAllowedLocales();
    var locale = {};
    for (let index = 0; index < allowedLocales.length; index++) {
        var lc = allowedLocales[index];
        locale[lc] = Locale.getLocale(lc).displayName + '-' + lc;
    }
    var translations = {

        locale: locale,
        form: {
            placeholderArticleTitle: Resource.msg('form.placeholderArticleTitle', 'cms', null),
            placeholderArticleName: Resource.msg('form.placeholderArticleName', 'cms', null),
            placeholderArticleDescription: Resource.msg('form.placeholderArticleDescription', 'cms', null),
            placeholderArticleExcerpt: Resource.msg('form.placeholderArticleExcerpt', 'cms', null),
            placeholderArticleId: Resource.msg('form.placeholderArticleId', 'cms', null),
            placeholderArticleMeta: Resource.msg('form.placeholderArticleMeta', 'cms', null),
            placeholderCategoryId: Resource.msg('form.placeholderCategoryId', 'cms', null),
            placeholderCategoryTitle: Resource.msg('form.placeholderCategoryTitle', 'cms', null),
            placeholderCategoryName: Resource.msg('form.placeholderCategoryName', 'cms', null),
            placeholderCategoryDescription: Resource.msg('form.placeholderCategoryDescription', 'cms', null),
            placeholderTagId: Resource.msg('form.placeholderTagId', 'cms', null),
            placeholderTagTitle: Resource.msg('form.placeholderTagTitle', 'cms', null),
            placeholderTagName: Resource.msg('form.placeholderTagName', 'cms', null),
            placeholderTagDescription: Resource.msg('form.placeholderTagDescription', 'cms', null),
            placeholderBlogName: Resource.msg('form.placeholderBlogName', 'cms', null),
            placeholderBlogDescription: Resource.msg('form.placeholderBlogDescription', 'cms', null),
            placeholderMultiLanguages: Resource.msg('form.placeholderMultiLanguages', 'cms', null),
            placeholderFeaturedArticle: Resource.msg('form.placeholderFeaturedArticle', 'cms', null),
            labelTitle: Resource.msg('form.labelTitle', 'cms', null),
            labelContent: Resource.msg('form.labelContent', 'cms', null),
            labelSearchable: Resource.msg('form.labelSearchable', 'cms', null),
            labelIgnorable: Resource.msg('form.labelIgnorable', 'cms', null),
            labelOnline: Resource.msg('form.labelOnline', 'cms', null),
            labelOffline: Resource.msg('form.labelOffline', 'cms', null),
            labelLocale: Resource.msg('form.labelLocale', 'cms', null),
            labelId: Resource.msg('form.labelId', 'cms', null),
            labelSeo: Resource.msg('form.labelSeo', 'cms', null),
            labelName: Resource.msg('form.labelName', 'cms', null),
            labelDescription: Resource.msg('form.labelDescription', 'cms', null),
            labelExcerpt: Resource.msg('form.labelExcerpt', 'cms', null),
            labelshopThis: Resource.msg('form.labelshopThis', 'cms', null),
            labelpostMeta: Resource.msg('form.labelpostMeta', 'cms', null),
            labelFeaturedMedia: Resource.msg('form.labelFeaturedMedia', 'cms', null),
            labelCategory: Resource.msg('form.labelCategory', 'cms', null),
            labelTags: Resource.msg('form.labelTags', 'cms', null),
            labelKeywords: Resource.msg('form.labelKeywords', 'cms', null),
            labelEnabledBlogLink: Resource.msg('form.labelEnabledBlogLink', 'cms', null),
            labelBlogName: Resource.msg('form.labelBlogName', 'cms', null),
            labelBlogDescription: Resource.msg('form.labelBlogDescription', 'cms', null),
            labelMultiLanguages: Resource.msg('form.labelMultiLanguages', 'cms', null),
            labelSharedLibraryId: Resource.msg('form.labelSharedLibraryId', 'cms', null),
            labelFolderId: Resource.msg('form.labelFolderId', 'cms', null),
            labelfeaturedArticle: Resource.msg('form.labelfeaturedArticle', 'cms', null),

            required: Resource.msg('form.required', 'cms', null)
        },
        sorting: {
            sort: Resource.msg('sorting.sort', 'cms', null),
            asc: Resource.msg('sorting.asc', 'cms', null),
            desc: Resource.msg('sorting.desc', 'cms', null),
            recent: Resource.msg('sorting.recent', 'cms', null)
        },
        navigation: {
            articles: Resource.msg('navigation.articles', 'cms', null),
            allArticles: Resource.msg('navigation.allArticles', 'cms', null),
            newArticle: Resource.msg('navigation.newArticle', 'cms', null),
            editArticle: Resource.msg('navigation.editArticle', 'cms', null),
            categories: Resource.msg('navigation.categories', 'cms', null),
            tags: Resource.msg('navigation.tags', 'cms', null),
            manageMedia: Resource.msg('navigation.manageMedia', 'cms', null),
            settings: Resource.msg('navigation.settings', 'cms', null)
        },
        global: {
            ctaYes: Resource.msg('global.ctaYes', 'cms', null),
            ctaNo: Resource.msg('global.ctaNo', 'cms', null),
            ctaDelete: Resource.msg('global.ctaDelete', 'cms', null),
            ctaManage: Resource.msg('global.ctaManage', 'cms', null),
            ctaCancel: Resource.msg('global.ctaCancel', 'cms', null),
            ctaAddNew: Resource.msg('global.ctaAddNew', 'cms', null),
            ctaLoadMore: Resource.msg('global.ctaLoadMore', 'cms', null),
            ctaPublish: Resource.msg('global.ctaPublish', 'cms', null),
            ctaActions: Resource.msg('global.ctaActions', 'cms', null),
            ctaSave: Resource.msg('global.ctaSave', 'cms', null),
            ctaEdit: Resource.msg('global.ctaEdit', 'cms', null),
            ctaCopy: Resource.msg('global.ctaCopy', 'cms', null),
            ctaUploading: Resource.msg('global.ctaUploading', 'cms', null),
            ctaStartUpload: Resource.msg('global.ctaStartUpload', 'cms', null),
            ctaSelectAllImages: Resource.msg('global.ctaSelectAllImages', 'cms', null),
            logoAlt: Resource.msg('global.logoAlt', 'cms', null),
            loading: Resource.msg('global.loading', 'cms', null),
            notificationCms: Resource.msg('global.notificationCms', 'cms', null),
            warningCms: Resource.msg('global.warningCms', 'cms', null),
            idCopiedWithSuccess: Resource.msg('global.idCopiedWithSuccess', 'cms', null),
            errorSpecialCharacters: Resource.msg('global.errorSpecialCharacters', 'cms', null)
        },
        articles: {
            pageTitle: Resource.msg('articles.pageTitle', 'cms', null),
            pageTitleEdit: Resource.msg('articles.pageTitleEdit', 'cms', null),
            pageTitleAdd: Resource.msg('articles.pageTitleAdd', 'cms', null),
            notificationDelete: Resource.msg('articles.notificationDelete', 'cms', null),
            notificationAdded: Resource.msg('articles.notificationAdded', 'cms', null),
            notificationUpdated: Resource.msg('articles.notificationUpdated', 'cms', null),
            confirmationDelete: Resource.msg('articles.confirmationDelete', 'cms', null),
            tableColumnId: Resource.msg('articles.tableColumnId', 'cms', null),
            tableColumnTitle: Resource.msg('articles.tableColumnTitle', 'cms', null),
            tableColumnCategories: Resource.msg('articles.tableColumnCategories', 'cms', null),
            tableColumnTags: Resource.msg('articles.tableColumnTags', 'cms', null),
            tableColumnPublishDate: Resource.msg('articles.tableColumnPublishDate', 'cms', null),
            totalArticles: Resource.msg('articles.totalArticles', 'cms', null),
            searchArticle: Resource.msg('articles.searchArticle', 'cms', null),
            ctaArticleSettings: Resource.msg('articles.ctaArticleSettings', 'cms', null),
            drawerTitle: Resource.msg('articles.drawerTitle', 'cms', null),
            errorNameMissing: Resource.msg('articles.errorNameMissing', 'cms', null),
            errorContentMissing: Resource.msg('articles.errorContentMissing', 'cms', null),
            errorArticleNotAssigned: Resource.msg('articles.errorArticleNotAssigned', 'cms', null),
            confirmationSaveTitle: Resource.msg('articles.confirmationSaveTitle', 'cms', null),
            confirmationSaveDescription: Resource.msg('articles.confirmationSaveDescription', 'cms', null),
            featuredMediaHelp: Resource.msg('articles.featuredMediaHelp', 'cms', null),
            shopThisStoryPlaceholder: Resource.msg('articles.shopThisStoryPlaceholder', 'cms', null),
            shopThisStoryHelp: Resource.msg('articles.shopThisStoryHelp', 'cms', null),
            shopThisStoryProductDefaultText: Resource.msg('articles.shopThisStoryProductDefaultText', 'cms', null),
            onFinishFailed: Resource.msg('articles.onFinishFailed', 'cms', null),
            keywordsHelp: Resource.msg('articles.keywordsHelp', 'cms', null)
        },
        visualBuilder: {
            viewDesktop: Resource.msg('builderui.viewDesktop', 'cms', null),
            viewTablet: Resource.msg('builderui.viewTablet', 'cms', null),
            viewMobile: Resource.msg('builderui.viewMobile', 'cms', null),
            categoryBasic: Resource.msg('builderui.categoryBasic', 'cms', null),
            categoryExtra: Resource.msg('builderui.categoryExtra', 'cms', null),
            labelCustomCode: Resource.msg('builderui.labelCustomCode', 'cms', null),
            labelInsertCode: Resource.msg('builderui.labelInsertCode', 'cms', null),
            labelColumn1: Resource.msg('builderui.labelColumn1', 'cms', null),
            labelColumn2: Resource.msg('builderui.labelColumn2', 'cms', null),
            labelColumn3: Resource.msg('builderui.labelColumn3', 'cms', null),
            labelText: Resource.msg('builderui.labelText', 'cms', null),
            labelLink: Resource.msg('builderui.labelLink', 'cms', null),
            labelImage: Resource.msg('builderui.labelImage', 'cms', null),
            labelVideo: Resource.msg('builderui.labelVideo', 'cms', null),
            labelMap: Resource.msg('builderui.labelMap', 'cms', null)
        },
        categories: {
            pageTitle: Resource.msg('categories.pageTitle', 'cms', null),
            pageTitleEdit: Resource.msg('categories.pageTitleEdit', 'cms', null),
            pageTitleAdd: Resource.msg('categories.pageTitleAdd', 'cms', null),
            notificationDelete: Resource.msg('categories.notificationDelete', 'cms', null),
            confirmationDelete: Resource.msg('categories.confirmationDelete', 'cms', null),
            tableColumnId: Resource.msg('categories.tableColumnId', 'cms', null),
            tableColumnTitle: Resource.msg('categories.tableColumnTitle', 'cms', null),
            tableColumnArticleCount: Resource.msg('categories.tableColumnArticleCount', 'cms', null),
            notificationAdded: Resource.msg('categories.notificationAdded', 'cms', null),
            notificationUpdated: Resource.msg('categories.notificationUpdated', 'cms', null),
            totalCategories: Resource.msg('categories.totalCategories', 'cms', null),
            searchCategory: Resource.msg('categories.searchCategory', 'cms', null)
        },
        tags: {
            pageTitle: Resource.msg('tags.pageTitle', 'cms', null),
            pageTitleEdit: Resource.msg('tags.pageTitleEdit', 'cms', null),
            pageTitleAdd: Resource.msg('tags.pageTitleAdd', 'cms', null),
            notificationDelete: Resource.msg('tags.notificationDelete', 'cms', null),
            confirmationDelete: Resource.msg('tags.confirmationDelete', 'cms', null),
            tableColumnId: Resource.msg('tags.tableColumnId', 'cms', null),
            tableColumnTitle: Resource.msg('tags.tableColumnTitle', 'cms', null),
            tableColumnArticleCount: Resource.msg('tags.tableColumnArticleCount', 'cms', null),
            notificationAdded: Resource.msg('tags.notificationAdded', 'cms', null),
            notificationUpdated: Resource.msg('tags.notificationUpdated', 'cms', null),
            totalTags: Resource.msg('tags.totalTags', 'cms', null),
            searchTag: Resource.msg('tags.searchTag', 'cms', null)
        },
        media: {
            pageTitle: Resource.msg('managemedia.pageTitle', 'cms', null),
            notificationUploadFail: Resource.msg('managemedia.notificationUploadFail', 'cms', null),
            notificationUploadNoName: Resource.msg('managemedia.notificationUploadNoName', 'cms', null),
            notificationAlreadyExists: Resource.msg('managemedia.notificationAlreadyExists', 'cms', null),
            notificationUpload: Resource.msg('managemedia.notificationUpload', 'cms', null),
            notificationDelete: Resource.msg('managemedia.notificationDelete', 'cms', null),
            confirmationDelete: Resource.msg('managemedia.confirmationDelete', 'cms', null),
            notificationDeleteFail: Resource.msg('managemedia.notificationDeleteFail', 'cms', null),
            uploadText: Resource.msg('managemedia.uploadText', 'cms', null),
            uploadHint: Resource.msg('managemedia.uploadHint', 'cms', null),
            selectImage: Resource.msg('managemedia.selectImage', 'cms', null),
            addImage: Resource.msg('managemedia.addImage', 'cms', null),
            imageUrlPlaceholder: Resource.msg('managemedia.imageUrlPlaceholder', 'cms', null),
            notificationImageRemoveCheck: Resource.msg('managemedia.notificationImageRemoveCheck', 'cms', null)
        },
        sort: {
            newest: Resource.msg('sort.recent', 'cms', null),
            asc: Resource.msg('sort.asc', 'cms', null),
            desc: Resource.msg('sort.desc', 'cms', null)
        }
    };

    return JSON.stringify(translations, null, 4);
}

/**
 * @description Get urls in Client application
 * @returns {string} Global Urls to be passed to application
 */
function getRoutesJSON() {
    var URLUtils = require('dw/web/URLUtils');
    var urls = {
        articleSearch: URLUtils.https('BlogLinkCMS-ArticleSearch').toString(),
        showArticle: URLUtils.https('BlogLinkCMS-ShowArticle').toString(),
        addArticle: URLUtils.https('BlogLinkCMS-CreateArticle').toString(),
        updateArticle: URLUtils.https('BlogLinkCMS-UpdateArticle').toString(),
        deleteArticle: URLUtils.https('BlogLinkCMS-DeleteArticle').toString(),
        tagSearch: URLUtils.https('BlogLinkCMS-TagSearch').toString(),
        getTag: URLUtils.https('BlogLinkCMS-ShowTag').toString(),
        addTag: URLUtils.https('BlogLinkCMS-CreateTag').toString(),
        updateTag: URLUtils.https('BlogLinkCMS-UpdateTag').toString(),
        deleteTag: URLUtils.https('BlogLinkCMS-DeleteTag').toString(),
        categorySearch: URLUtils.https('BlogLinkCMS-CategorySearch').toString(),
        getCategory: URLUtils.https('BlogLinkCMS-ShowCategory').toString(),
        addCategory: URLUtils.https('BlogLinkCMS-CreateCategory').toString(),
        updateCategory: URLUtils.https('BlogLinkCMS-UpdateCategory').toString(),
        deleteCategory: URLUtils.https('BlogLinkCMS-DeleteCategory').toString(),
        getMedia: URLUtils.https('BlogLinkCMS-GetLibraryImages').toString(),
        uploadMedia: URLUtils.https('BlogLinkCMS-UploadImage').toString(),
        deleteMedia: URLUtils.https('BlogLinkCMS-DeleteImage').toString(),
        findProduct: URLUtils.https('BlogLinkCMS-FindProduct').toString()
    };

    return JSON.stringify(urls);
}

/**
 * @description function checks if the credentials for the CMS module are provided
 * @return {boolean} Whether the credentials for CMS module are provided or not
 */
function hasOcapiCredentials() {
    var BlogService = require('*/cartridge/scripts/services/bloglinkServices');
    var LocalServiceRegistry = require('dw/svc/LocalServiceRegistry');
    var serviceCallback = BlogService.blogLinkCMSOCAPICall();
    var service = LocalServiceRegistry.createService('BlogLinkOCAPIAuth', serviceCallback);
    var clientId = service.getConfiguration().getCredential().user;
    var clientSecret = service.getConfiguration().getCredential().password;
    var hasCredentials = true;
    if (empty(clientId) || empty(clientSecret)) {
        hasCredentials = false;
    }
    return hasCredentials;
}

/**
 * @description Get BlogLink Settings
 * @returns {string} BlogLink Settings
 */
function getBlogSettings() {
    var settingsObject = BlogHelper.getPreferenceSettings();
    var ocapiCredentials = hasOcapiCredentials();

    var settings = {
        folderID: settingsObject.BlogLinkFolderId,
        localBlogName: settingsObject.BlogLinkLocalBlogName,
        ocapiCredentials: ocapiCredentials,
        pageSizeArticle: settingsObject.BlogLinkPaginationArticle,
        pageSizeCategory: settingsObject.BlogLinkPaginationCategory,
        pageSizeTag: settingsObject.BlogLinkPaginationTag
    };

    return JSON.stringify(settings);
}

/**

 * Returns an array of products
 *
 * @param {string} key key
 * @returns {Array} products
 */
function findProductByKey(key) {
    var ProductSearchModel = require('dw/catalog/ProductSearchModel');
    var ProductMgr = require('dw/catalog/ProductMgr');
    var productSearchModel = new ProductSearchModel();
    productSearchModel.setRecursiveCategorySearch(true);
    productSearchModel.setSearchPhrase(key);
    productSearchModel.search();
    var mappingObjects = productSearchModel.getProductSearchHits();
    var products = [];
    var isAssignedToCatalog = false;

    if (key !== '') {
        var product = ProductMgr.getProduct(key);
        if (product && product.variant && product.isAssignedToSiteCatalog() === true) {
            products.push({
                ID: product.ID,
                name: product.name,
                image: product.getImage('large', 0).getImageURL({ scaleWidth: 100, format: 'jpg' })
            });
        }
    }

    while (mappingObjects.hasNext()) {
        var obj = mappingObjects.next();
        isAssignedToCatalog = obj.product.isAssignedToSiteCatalog();

        if (isAssignedToCatalog === true) {
            products.push({
                ID: obj.product.ID,
                name: obj.product.name,
                image: (obj.product.getImage('large', 0).getImageURL({ scaleWidth: 100, format: 'jpg' })).toString()
            });
        }
    }
    return products;
}

/**
 * Map articles
 * @param {boolean} isTag whether folder is tag
 * @return {array} articles
 */
function searchFolders(isTag) {
    var FolderModel = require('*/cartridge/models/folderModel');
    var ContentMgr = require('dw/content/ContentMgr');
    var searchedFolders = FolderModel.searchFolder(isTag);
    var response = {
        success: false,
        data: searchedFolders,
        loadMore: false
    };
    var folders = [];
    if (!searchedFolders.folder) {
        return searchedFolders;
    }
    if (searchedFolders.folder && searchedFolders.folder.length) {
        if (searchedFolders.folder.length < searchedFolders.total) {
            response.loadMore = true;
        }
        for (let i = 0; i < searchedFolders.folder.length; i++) {
            var folderModelHit = new FolderModel(searchedFolders.folder[i]);
            var folder = ContentMgr.getFolder(folderModelHit.id);

            var folderData = {
                id: folderModelHit.id,
                title: folderModelHit.title,
                name: folderModelHit.name,
                publishDate: folderModelHit.publishDate,
                articleCount: folder.content.length,
                articles: []
            };
            folder.content.toArray().forEach(function (article) {
                folderData.articles.push({ id: article.ID, name: article.name });
            });
            folders.push(folderData);
        }

        response = {
            success: true,
            data: {
                foldersData: folders,
                total: searchedFolders.total,
                loadMore: response.loadMore
            }
        };
    }
    return response;
}

/**
 * Map articles
 * @return {array} articles
 */
function searchArticles() {
    var ArticleModel = require('*/cartridge/models/articleModel');
    var searchedArticles = ArticleModel.searchArticle();
    var response = {
        articles: [],
        total: 0,
        loadMore: false
    };

    if (searchedArticles.total > 0 && searchedArticles.hits) {
        if (searchedArticles.hits.length < searchedArticles.total) {
            response.loadMore = true;
        }
        var activeArticlesTotal = 0;
        for (let i = 0; i < searchedArticles.hits.length; i++) {
            var articleModelHit = new ArticleModel(searchedArticles.hits[i]);
            var folders = articleModelHit.getFolders();

            var articleData = {
                id: articleModelHit.id,
                title: articleModelHit.title,
                publishDate: articleModelHit.publishDate,
                categories: folders.categories,
                tags: folders.tags
            };
            response.articles.push(articleData);
            activeArticlesTotal += 1;
        }
        response.total = activeArticlesTotal;
    }
    return response;
}

/**
 * Determins if the BlogLINK license is valid
 * @return {boolean} false/true
 */
function hasValidLicense() {
    try {
        var OSFLicenseManager = require('*/cartridge/scripts/utils/osfLicenseManager');
        return OSFLicenseManager.getLicenseStatus('DWWPI').isValid;
    } catch (error) {
        return false;
    }
}


/**
 * Create page-url element for a cms post.
 * @param {BlogPostCategory[]} categories An array of objects with post category data.
* @returns {string} The page-url element value.
 */
function createPageUrlForArticle(categories) {
    var preferences = BlogHelper.getPreferenceSettings();
    var populate = preferences.BlogLinkPopulateArticlePageUrl.value;
    var pageURL = '';
    if (populate !== 'no' && !empty(categories)) {
        pageURL = categories[0].id.split('-c-')[1].toLowerCase();
    }
    return pageURL;
}

/**
 * Create page-url element for a category/tag
 * @param {string} categoryName name of the category
 * @param {boolean} isTag tag or category
 * @returns {string} The page-url element value.
 */
function createPageUrlForFolder(categoryName, isTag) {
    var preferences = BlogHelper.getPreferenceSettings();
    var populate = preferences.BlogLinkPopulateCategoryPageUrl.value;
    var pageURL = '';
    if (populate !== 'no' && !empty(categoryName)) {
        pageURL = (isTag ? 'tags' : 'categories') + '/' + categoryName.replace(' ', '-', 'g').toString().toLowerCase();
    }
    return pageURL;
}

/**
 * @description function adds missing locales to OCAPI Object
 * @param {Object} ocapiObjectArgs Object to be updated
 * @return {Object} Object updated
 */
function normalizeLocalesValue(ocapiObjectArgs) {
    var Site = require('dw/system/Site');
    var ocapiObject = ocapiObjectArgs;
    if (empty(ocapiObject)) {
        ocapiObject = {};
    }
    var locales = Site.current.allowedLocales.toArray();
    locales.forEach(function (locale) {
        if (!Object.prototype.hasOwnProperty.call(ocapiObject, locale)) {
            ocapiObject[locale] = '';
        }
    });
    return ocapiObject;
}

/**
 * Returns an array of products
 *
 * @param {string} serviceResponse service response
 */
function handleServiceErrorLog(serviceResponse) {
    if (!serviceResponse.ok) {
        var errMsg = JSON.parse(serviceResponse.errorMessage);
        var errorMessage = errMsg && errMsg.fault && errMsg.fault.message;
        bloglinkLogger.error(errorMessage);
    }
}

/**
 * @param {string} feedName feed name
 * @return {boolean} whether folder successfully created or not
 */
function createLocalFeedFolder(feedName) {
    var Site = require('dw/system/Site');
    var BlogService = require('*/cartridge/scripts/services/bloglinkServices');
    var url = 'https://' + Site.current.httpsHostName + '/s/-/dw/data/v22_10/libraries/' + BlogHelper.getLibraryId();
    var requestBody = {
        name: feedName,
        parent_folder_id: BlogHelper.static.baseFolder,
        c_BlogLinkIsLocal: 1,
        c_BlogLinkIsImported: 0,
        online: true
    };
    var createdFolderResponse = BlogService.blogLinkCMSOCAPICall({
        method: 'PUT',
        url: url + '/folders/' + feedName,
        body: requestBody
    });

    handleServiceErrorLog(createdFolderResponse);

    if (createdFolderResponse.ok) {
        return true;
    }
    return false;
}

/**
 * Checks if value exists in multidimensional array.
 * @param {string} feedName - feed name
 * @param {string} postID - post id
 * @param {string} title - title
 * @return {string} article id
 */
function generateArticleID(feedName, postID, title) {
    var blogLinkUrlDisplay = BlogHelper.getPreferenceSettings().BlogLinkUrlDisplay;
    var articleID = '';
    if (blogLinkUrlDisplay.value === 'title' && !empty(title.default)) {
        articleID = title.default.toLowerCase().replace(/&#038;/g, '&').replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-');
    } else {
        articleID = BlogHelper.static.articlePrefix + feedName + '-' + postID;
    }
    return articleID;
}

/**
 * Sanitizes a string.
 * @private
 * @param {string} input The string to be sanitized.
 * @return {string} The resulting, sanitized string.
 */
function sanitizeString(input) {
    return input.replace(/&(r|l)squo;/g, '\'')
        .replace(/&laquo;/g, '&#171;')
        .replace(/&raquo;/g, '&#187;')
        .replace(/&rsaquo;/g, '&#8250;')
        .replace(/&lsaquo;/g, '&#8249;')
        .replace(/&nbsp;/g, ' ')
        .replace(/&reg;/g, '&#174;')
        .replace(/&hellip;/g, '...');
}

/**
 * Checks if value exists in multidimensional array.
 * @param {string} feedName - folder name
 * @param {boolean} isTag - shows if folder is tag
 * @param {string} name - folder name
 * @return {string} folder id
 */
function generateFolderID(feedName, isTag, name) {
    var folderID = '';
    if (isTag) {
        folderID = feedName + '-t-' + sanitizeString(name.toLowerCase().replace(/&#038;/g, '&').replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-'));
    } else {
        folderID = feedName + '-c-' + sanitizeString(name.toLowerCase().replace(/&#038;/g, '&').replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-'));
    }
    return folderID;
}

/**
 * Checks if value exists in multidimensional array.
 * @param {string} requestBody - stringified request body
 * @return {Object} parsed request body object
 */
function generateBody(requestBody) {
    var Resource = require('dw/web/Resource');
    var requestObject = {};
    try {
        requestObject = JSON.parse(requestBody);
    } catch (error) {
        var errorMessage = Resource.msg('blog.error.generatebody', 'bloglink', null);
        bloglinkLogger.error(errorMessage);
    }
    return requestObject;
}

module.exports = {
    getResourcesJSON: getResourcesJSON,
    getRoutesJSON: getRoutesJSON,
    getBlogSettings: getBlogSettings,
    searchFolders: searchFolders,
    searchArticles: searchArticles,
    findProductByKey: findProductByKey,
    hasValidLicense: hasValidLicense,
    createPageUrlForArticle: createPageUrlForArticle,
    createPageUrlForFolder: createPageUrlForFolder,
    normalizeLocalesValue: normalizeLocalesValue,
    createLocalFeedFolder: createLocalFeedFolder,
    handleServiceErrorLog: handleServiceErrorLog,
    generateBody: generateBody,
    sanitizeString: sanitizeString,
    generateFolderID: generateFolderID,
    generateArticleID: generateArticleID
};
