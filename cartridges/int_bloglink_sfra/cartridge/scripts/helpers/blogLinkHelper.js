/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

'use strict';

var SearchModel = require('*/cartridge/models/searchModel');
var Site = require('dw/system/Site');
var Resource = require('dw/web/Resource');
var Logger = require('dw/system/Logger');
var bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
var ContentSearchModel = require('dw/content/ContentSearchModel');
var URLUtils = require('dw/web/URLUtils');
var ContentMgr = require('dw/content/ContentMgr');
var ArrayList = require('dw/util/ArrayList');
var PreferenceModel = require('*/cartridge/models/preference');

var staticText = {
    baseFolder: 'Blogs',
    cleanUpFolder: 'BlogLinkDeleteContents',
    folderTypeForTag: '-t-',
    folderTypeForCategory: '-c-',
    months: [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December'
    ],
    sortOptions: [
        'newest',
        'oldest',
        'name-ascending',
        'name-descending'
    ],
    articlePrefix: 'blog-article-'
};

/**
 * Check if current multi-language folder is the appropriate for the locale
 * @param {Object} folder - multi-language folder
 * @param {string} locale - current storefront locale
 * @returns {boolean} returns if Locale exists or not.
 */
function checkLocale(folder, locale) {
    return !!(folder.locale === locale || locale.indexOf(folder.locale) > -1);
}
/**
 * Check if there's an WordPress folder for the current locale
 * @param {Array} folderArr - multi-language folder array
 * @param {string} locale - current storefront locale
 * @returns {boolean} returns folder of Locale is exists
 */
function checkLocaleArray(folderArr, locale) {
    try {
        for (let i = 0; i < folderArr.length; i++) {
            var folder = folderArr[i];
            if (checkLocale(folder, locale)) {
                return true;
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in checkLocaleArray at line {0}: {1}', error.lineNumber, error);
    }
    return false;
}

/**
 * Uppercase first letter
 * @param {string} stringValue - a string to be uppercased
 * @return {string} - original string value but uppercased
 */
function ucFirst(stringValue) {
    var firstLetter = stringValue.slice(0, 1).toUpperCase();
    return firstLetter + stringValue.substr(1);
}

/**
 * Checks if value exists in multidimensional array.
 * @param {string} value - value to search for
 * @param {Array.<Object>} searchArray - the array to search in
 * @param {string} key - the key of the array to search in
 * @return {boolean} Whether the item being search for is contained in the array.
 */
function checkInArray(value, searchArray, key) {
    try {
        for (let i = 0; i < searchArray.length; i++) {
            if (searchArray[i][key] === value) {
                return true;
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in checkInArray at line {0}: {1}', error.lineNumber, error);
    }

    return false;
}

/**
 * Gets settings from custom preferences
 * @return {number} Returns the result of sorting function.
 */
function getPreferenceSettings() {
    var settings = new PreferenceModel();
    return settings;
}

/**
 * Get the list of blog feeds
 * @returns {BlogFeeds} returns blog feeds.
 */
function getBlogFeeds() {
    var preferences = getPreferenceSettings();
    var parentFolderId = preferences.BlogLinkFolderId;
    var wpUrlsJson = preferences.BlogLinkSetOfFeedUrl;
    var mlUrlsJson = preferences.BlogLinkMultiLanguage;
    var currentLocale = request.locale.toLowerCase();
    var wpReadyFeeds = [];
    var mlReadyFeeds = [];
    var folderIdArray = [];
    var activeFolderIds = [];

    try {
        if (!empty(wpUrlsJson)) {
            for (let i = 0; i < wpUrlsJson.length; i++) {
                var wpUrl = wpUrlsJson[i];
                var currentFeed = JSON.parse(wpUrl);
                var name = currentFeed.name.toLowerCase();
                name = name.replace(/\s/g, '-');
                var folderId = parentFolderId + '-' + name;

                if (folderIdArray.indexOf(folderId) >= 0) {
                    throw new Error(Resource.msg('blog.invalidrootfolder', 'bloglink', null));
                } else {
                    folderIdArray.push(folderId);
                    wpReadyFeeds.push(currentFeed);
                    activeFolderIds.push(folderId);
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getBlogFeeds at line {0}: {1}', error.lineNumber, error);
    }

    try {
        if (!empty(mlUrlsJson)) {
            for (let k = 0; k < mlUrlsJson.length; k++) {
                var mlUrl = mlUrlsJson[k];
                var currentFeedMl = JSON.parse(mlUrl);

                var nameMl = currentFeedMl.name.toLowerCase();
                nameMl = nameMl.replace(/\s/g, '-');
                var locale = currentFeedMl.locale.toLowerCase();
                var folderIdMl = parentFolderId + '-' + nameMl + '-' + locale;

                var isSameName = false;
                for (let j = 0; j < folderIdArray.length; j++) {
                    if (folderIdArray[j] === folderIdMl) {
                        isSameName = true;
                        break;
                    }
                }
                if (!isSameName) {
                    if (folderIdArray.indexOf(folderIdMl) >= 0) {
                        throw new Error(Resource.msg('blog.invalidrootfolder', 'bloglink', null));
                    } else {
                        folderIdArray.push(folderIdMl);
                        mlReadyFeeds.push(currentFeedMl);
                        if (currentLocale === locale) {
                            activeFolderIds.push(folderIdMl);
                        }
                    }
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getBlogFeeds at line {0}: {1}', error.lineNumber, error);
    }
    return {
        wpReadyFeeds: wpReadyFeeds,
        mlReadyFeeds: mlReadyFeeds,
        folderIdArray: folderIdArray,
        activeFolderIds: activeFolderIds
    };
}

/**
 * Return all WordPress folder ids content
 * @param {boolean} ignoreSearchParams - determines of the search parameter should be ignored
 * @return {dw.content.Content[]} - array of Content Assets from all WordPress blogs
 */
function getWpContentAssets(ignoreSearchParams) {
    var allContentAssets;
    var locale = request.locale || request.viewData.locale || null;
    var params = ignoreSearchParams ? {} : request.httpParameterMap;
    var apiContentSearch = SearchModel.constructSearch(params);
    var defaultLocale = Site.current.getDefaultLocale();
    var blogFeeds = getBlogFeeds();

    apiContentSearch.addRefinementValues('BlogLinkPostOnline', 1);
    if (Object.prototype.hasOwnProperty.call(params, 'fdid') && params.fdid.stringValue !== null && params.fdid.intValue !== 0) {
        apiContentSearch.setFolderID(params.fdid.stringValue);
        apiContentSearch.search();
        allContentAssets = apiContentSearch.content.asList();
    } else {
        apiContentSearch.setFolderID('Blogs');
        if (!empty(blogFeeds.mlReadyFeeds) && locale !== defaultLocale && checkLocaleArray(blogFeeds.mlReadyFeeds, locale)) {
            apiContentSearch.addRefinementValues('BlogLinkArticleLocale', locale);
        }
        if (!empty(blogFeeds.wpReadyFeeds) || !empty(ContentMgr.getFolder(staticText.baseFolder))) {
            apiContentSearch.addRefinementValues('BlogLinkArticleLocale', 'default|' + defaultLocale + '|' + defaultLocale.substr(0, 2));
        }

        apiContentSearch.search();
        allContentAssets = apiContentSearch.content.asList();
    }

    return allContentAssets;
}

/**
 * Gets the main category library folders as defined in Custom Site Preferences
 * @return {BlogMenuCategoryItem[]} - array of blog category items to be displayed in blog menu
 */
function getMainCategories() {
    var categories = [];
    var preferences = getPreferenceSettings();
    var mainCategories = preferences.BlogLinkMainCategories;
    var blogFeeds = getBlogFeeds();
    var activeBlogFolders = blogFeeds.activeFolderIds;
    if (preferences.BlogLinkLocalBlogName) {
        var localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
        activeBlogFolders.push(localFolderID);
    }
    try {
        if (!empty(mainCategories) && mainCategories.length > 0) {
            for (let i = 0; i < mainCategories.length; i++) {
                // Limit the results to no more than four categories.
                if (categories.length === 4) {
                    break;
                }
                var folderId = mainCategories[i];
                var folder = ContentMgr.getFolder(folderId);

                // add the folder to the array only if its parent is the WordPress folder and if it isn't a tag
                var isInElement = !empty(folder) && activeBlogFolders.indexOf(folder.parent.ID) > -1;
                var isTag = isInElement && !empty(folder.custom.isBlogLinkTag) && folder.custom.isBlogLinkTag;
                if (!isTag && isInElement) {
                    categories.push({
                        id: folder.ID,
                        name: folder.displayName
                    });
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getMainCategories at line {0}: {1}', error.lineNumber, error);
    }

    return categories;
}

/**
 * Groups articles by year and month of publication
 * @param {dw.content.Content[]} articles - contains the article content asset objects
 * @return {BlogArchiveArticles} archive - contains the article content asset objects grouped by year and month
 */
function archiveArticles(articles) {
    var archive = {
        months: [],
        years: []
    };
    var contentAsset = null;
    var year = null;
    var month = null;

    try {
        for (let i = 0; i < articles.length; i++) {
            contentAsset = articles[i];
            year = contentAsset.custom.BlogLinkArticleDateYear;
            month = staticText.months[parseInt(contentAsset.custom.BlogLinkArticleDateMonth, 10)];

            // store the years and months in arrays so they can be looped through in the template
            if (!Object.prototype.hasOwnProperty.call(year, archive)) {
                if (!Array.isArray(archive[year])) {
                    archive[year] = [];
                }
                if (archive.years.indexOf(year) === -1) {
                    archive.years.push(year);
                }
            }

            if (!Object.prototype.hasOwnProperty.call(archive[year], month)) {
                if (!Array.isArray(archive[year][month])) {
                    archive[year][month] = [];
                }
                if (!(Object.prototype.hasOwnProperty.call(archive.months, year))) {
                    if (!Array.isArray(archive.months[year])) {
                        archive.months[year] = [];
                    }
                }
                if (archive.months[year].indexOf(month) === -1) {
                    archive.months[year].push(month);
                }
            }

            // store the articles in a multidimensional array, with the year and month as keys
            archive[year][month].push(contentAsset);
        }
    } catch (error) {
        bloglinkLogger.error('Error in archiveArticles at line {0}: {1}', error.lineNumber, error);
    }

    return archive;
}

/**
 * Gets the latest articles sorted by the publish date in descending order by default.
 * @param {Object} articleOptions Contains the function parameters.
 * @param {number} options.startFrom The position to start from.
 * @param {number} options.articleCount Number of articles to retrieve.
 * @param {string} options.excludedArticle The ID of the article to be excluded, necessary so that
 * the featured article isn't included twice in the page.
 * @param {string} options.fdid The ID of the category to retrieve articles from; if the value is 0
 * or undefined, then articles from all categories will be returned.
 * @param {boolean} options.archive Specifies whether to retrieve the articles in archive format.
 * @return {BlogLatestArticles} Object containing an array of content assets
 */
function getLatestArticles(articleOptions) {
    var contentAsset = null;
    var options = articleOptions;
    var latestArticles = {};
    latestArticles.content = new ArrayList();

    var onlineContent = getWpContentAssets(false);
    var length = onlineContent.length;

    // adjust the loop parameters
    options.startFrom = parseInt(options.startFrom, 10);
    options.articleCount = parseInt(options.articleCount, 10);

    if (options.startFrom > length) {
        options.startFrom = length;
    }

    options.articleCount += options.startFrom;
    if (options.articleCount > length) {
        options.articleCount = length;
    }
    var preferences = getPreferenceSettings();
    var excludedArticleID = options.excludedArticleID || '';
    if (preferences.BlogLinkFeaturedArticle && options.action === 'BlogLink-Home') {
        excludedArticleID += preferences.BlogLinkFeaturedArticle;
    }
    // add the latest content assets to the array
    try {
        for (let j = options.startFrom; j < options.articleCount; j++) {
            if (j < onlineContent.length) {
                contentAsset = onlineContent[j];
                if (contentAsset.ID !== options.excludedArticle && !excludedArticleID.indexOf(contentAsset.ID) > -1) {
                    latestArticles.content.push(contentAsset);
                    excludedArticleID += contentAsset.ID;
                } else {
                    options.articleCount++;
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getLatestArticles at line {0}: {1}', error.lineNumber, error);
    }
    latestArticles.excludedArticleID = excludedArticleID;
    // archive articles if specified
    if (options.archive) {
        latestArticles.content = archiveArticles(latestArticles.content);
    }
    // check if there are any more content assets left
    try {
        if (options.articleCount <= length) {
            for (let k = options.articleCount; k < length; k++) {
                if (Object.prototype.hasOwnProperty.call(onlineContent, k) && onlineContent[k].ID !== options.excludedArticle && !excludedArticleID.indexOf(onlineContent[k].ID) > -1) {
                    latestArticles.loadMore = true;
                    break;
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getLatestArticles at line {0}: {1}', error.lineNumber, error);
    }

    return latestArticles;
}

/**
 * Gets the featured article from the WordPress library folder.
 * The featured article asset ID is retrieved from Custom Site Preferences.
 * If a valid content asset ID is not set, then the latest article is retrieved.
* @param {string} excludedArticleID - The ID of the article to exclude.
 * @return {dw.content.Content} Object containing the featured article data.
 */
function getFeaturedArticle(excludedArticleID) {
    var preferences = getPreferenceSettings();
    var featuredArticleAssetId = preferences.BlogLinkFeaturedArticle;
    var featuredArticle = null;

    if (!empty(featuredArticleAssetId)) {
        featuredArticle = ContentMgr.getContent(featuredArticleAssetId);
    }

    if (!empty(featuredArticle) && featuredArticle.custom.BlogLinkPostOnline === 1) {
        return featuredArticle;
    }

    var latestArticlesOptions = {
        startFrom: 0,
        articleCount: 1,
        excludedArticleID: excludedArticleID
    };
    var latestArticles = getLatestArticles(latestArticlesOptions);
    if (latestArticles.content.length > 0) {
        featuredArticle = latestArticles.content[0];
    }
    return featuredArticle;
}

/**
 * Gets all the category library folders from the WordPress parent folders and groups them for column rendering
 * @return {BlogMenuBlogCategories[]} Array of blogs categories objects
 */
function getCategories() {
    var categoriesSites = [];
    var blogFeeds = getBlogFeeds();
    var preferences = getPreferenceSettings();
    var activeBlogFolders = blogFeeds.activeFolderIds;
    if (preferences.BlogLinkLocalBlogName) {
        var localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
        activeBlogFolders.push(localFolderID);
    }

    try {
        if (!empty(activeBlogFolders)) {
            for (let i = 0; i < activeBlogFolders.length; i++) {
                var folderId = activeBlogFolders[i];
                var parentFolder = ContentMgr.getFolder(folderId);

                if (!empty(parentFolder)) {
                    var folderDescription = JSON.parse(parentFolder.description) || [];
                    for (let j = 0; j < folderDescription.length; j++) {
                        categoriesSites.push(folderDescription[j]);
                    }
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getCategories at line {0}: {1}', error.lineNumber, error);
    }

    return categoriesSites;
}

/**
 * Gets the popular posts Content Assets specified in Custom Site Preferences.
 * @param {dw.system.SitePreferences} preferences custom site preferences
 * @return {dw.content.Content[]} Array containing the popular posts content objects.
 */
function getPopularPosts(preferences) {
    var popularPosts = [];
    var definedPopularPosts = [];
    var contentAsset = null;

    definedPopularPosts = preferences.BlogLinkPopularPosts;
    if (definedPopularPosts.length === 0) {
        return popularPosts;
    }

    var popularPostCount = definedPopularPosts.length;

    // retrieve the specified number of popular posts
    try {
        for (let i = 0; i < popularPostCount; i++) {
            contentAsset = ContentMgr.getContent(definedPopularPosts[i]);
            if (!empty(contentAsset) && !empty(contentAsset.name)) {
                if (contentAsset.custom.BlogLinkPostOnline === 1) {
                    popularPosts.push(contentAsset);
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getPopularPosts at line {0}: {1}', error.lineNumber, error);
    }

    return popularPosts;
}

/**
 * Gets the years and months of publication for all articles
 * @return {Array} Array that contains the distinct years and months of publication for all articles
 */
function getArchiveMenu() {
    var blogsFolder = ContentMgr.getFolder('Blogs');
    var archiveMenu = JSON.parse(blogsFolder.description);

    return archiveMenu;
}

/**
 * Retrieves a list of sorting options available
 * @param {string} action - the action to use
 * @example
 * @returns {BlogSortOption[]} Sort Options Objects containing id, name and url.
 */
function getSortOptions(action) {
    var params = request.httpParameterMap;
    var sortOptions = [];
    var fdid = Object.prototype.hasOwnProperty.call(params, 'fdid') && params.fdid !== null ? params.fdid.value : '';
    var searchPhrase = Object.prototype.hasOwnProperty.call(params, 'q') && params.q !== null ? params.q.value : '';

    try {
        for (let index = 0; index < staticText.sortOptions.length; index++) {
            var sortOption = staticText.sortOptions[index];
            var urlForFolder = fdid ? ContentSearchModel.urlForFolder('BlogLink-Category', fdid) : URLUtils.url(action);
            urlForFolder.append('srule', sortOption);
            if (searchPhrase) {
                urlForFolder.append('q', searchPhrase);
            }
            sortOptions.push({
                id: sortOption,
                name: ucFirst(sortOption.replace('-', ' ')),
                url: urlForFolder.toString()
            });
        }
    } catch (error) {
        bloglinkLogger.error('Error in getSortOptions at line {0}: {1}', error.lineNumber, error);
    }
    return sortOptions;
}

/**
 * Get the IDs of tag library folders for a specified article
 * @param {dw.content.Content} article - the article for which to retrieve the tags
 * @return {string[]} tags - the folder IDs of the article tags
 */
function getArticleTagIds(article) {
    var tags = [];

    try {
        for (let i = 0; i < article.folders.length; i++) {
            var folder = article.folders[i];
            if (folder.custom.isBlogLinkTag !== null) {
                tags.push(folder.ID);
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getArticleTagIds at line {0}: {1}', error.lineNumber, error);
    }

    return tags;
}

/**
 * Computes the percentage of elements in the first array that are also present in the second array.
 * If all of the elements of the first array are present in the second one, for example, the result is 100.
 * @param {Object[]} arr1 The reference array.
 * @param {Object[]} arr2 The array which may have some common elements.
 * @return {number} The percentage of common elements.
 */
function calculateIntersectPercentage(arr1, arr2) {
    if (arr1.length === 0 || arr2.length === 0) {
        return 0;
    }

    var intersection = arr1.filter(function (el) {
        return arr2.indexOf(el) !== -1;
    });

    var result = (intersection.length / arr1.length) * 100;
    return result;
}

/**
 * Gets the related posts for an article.
 * @param {string} articleId The ID of the article for which the related posts are retrieved.
 * @return {dw.content.Content[]} Array containing the related posts content objects.
 */
function getRelatedPosts(articleId) {
    var currentArticle = ContentMgr.getContent(articleId);
    var relatedPosts = [];
    if (currentArticle === null) {
        return relatedPosts;
    }
    var currentArticleTags = getArticleTagIds(currentArticle);
    var preferences = getPreferenceSettings();
    var articles = [];
    var tagPercentage = preferences.BlogLinkRelatedTagPercentageThreshhold;
    var intersectPercentage = 0;
    var relatedPostCount = parseInt(preferences.BlogLinkRelatedPostCount, 10) || 3;
    var contentAssets = getWpContentAssets(false);

    try {
        for (let i = 0; i < contentAssets.length; i++) {
            var contentAsset = contentAssets[i];
            if (contentAsset.ID !== articleId) {
                intersectPercentage = calculateIntersectPercentage(currentArticleTags, getArticleTagIds(contentAsset));
                if (intersectPercentage >= tagPercentage) {
                    if (!checkInArray(contentAsset.ID, articles, 'contentAssetId')) {
                        articles.push({
                            date: contentAsset.custom.BlogLinkArticleDate,
                            tagIntersectPercentage: intersectPercentage,
                            contentAssetId: contentAsset.ID,
                            contentAsset: contentAsset
                        });
                    }
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getRelatedPosts at line {0}: {1}', error.lineNumber, error);
    }

    if (relatedPostCount > articles.length) {
        relatedPostCount = articles.length;
    }

    for (let j = 0; j < relatedPostCount; j++) {
        relatedPosts.push(articles[j].contentAsset);
    }

    return relatedPosts;
}

/**
 * Recursively searches for root price book of the products
 * @param {dw.catalog.PriceBook} priceBook Price book assigned to product price model
 * @return {dw.catalog.PriceBook} Root price book of the product
 */
function getRootPriceBook(priceBook) {
    var rootPriceBook = priceBook;
    while (rootPriceBook.parentPriceBook) {
        rootPriceBook = rootPriceBook.parentPriceBook;
    }
    return rootPriceBook;
}

/**
 * Retrieves list of products that associated with article via Shop This Story feature
 * @param {dw.content.Content} article Article content asset
 * @return {Array} Array of products
 */
function getArticlesProducts(article) {
    var ProductMgr = require('dw/catalog/ProductMgr');
    var products = [];
    var productIds = [];
    try {
        var postMeta = JSON.parse(article.custom.BlogLinkPostMeta);
        if (!empty(postMeta) && !empty(postMeta.products)) {
            productIds = postMeta.products;
        }
    } catch (e) {
        var error = e;
        bloglinkLogger.error(error.toString());
    }

    try {
        for (let productIndex = 0; productIndex < productIds.length; productIndex++) {
            var productId = productIds[productIndex].productid;
            var product = ProductMgr.getProduct(productId);
            if (!empty(product) && product.isAssignedToSiteCatalog()) {
                var prodObj = {};
                var priceModel;
                var productImage;
                var productvariation = product.variationModel;
                if (product.master || product.variationGroup) {
                    priceModel = productvariation.variants[0].priceModel;
                    productImage = productvariation.defaultVariant.getImage('medium', 0);
                } else {
                    priceModel = product.priceModel;
                    productImage = product.getImage('medium', 0);
                }
                var salesPrice = priceModel.price;
                if (priceModel.priceInfo) {
                    var priceBook = getRootPriceBook(priceModel.priceInfo.priceBook);
                    var listPrice = priceModel.getPriceBookPrice(priceBook.ID);
                    prodObj.listPrice = listPrice;
                }
                if (product.productSet) {
                    var minPrice = priceModel.minPrice;
                    prodObj.minPrice = minPrice;
                }
                var url = URLUtils.abs('Product-Show', 'pid', productId);
                prodObj.url = url;
                prodObj.salesPrice = salesPrice;
                prodObj.name = product.name;
                prodObj.productImage = productImage;
                prodObj.productID = productId;
                products.push(prodObj);
            }
        }
    } catch (err) {
        bloglinkLogger.error('Error in getArticlesProducts at line {0}: {1}', err.lineNumber, err);
    }
    return products;
}

/**
 * This retrieves the blog articles
 * @param {boolean} blogArchive blogArchive
 * @param {string} action - action parameter
 * @returns {{
 *  articleTileTemplate: string,
 *  template: string,
 *  archiveMenu: any[],
 *  featuredArticle: {},
 *  popularPosts: [],
 *  articles: [],
 *  srule: string,
 *  category: {
 *      id: string,
 *      name: string
 * }
 *}} blog
 */
function getArticles(blogArchive, action) {
    var preferences = getPreferenceSettings();
    var params = request.httpParameterMap;
    var startFrom = Object.prototype.hasOwnProperty.call(params, 'start_from') &&
        params.start_from.intValue ? params.start_from.intValue : 0;
    var articleLoadCount = Object.prototype.hasOwnProperty.call(params, 'count') &&
        params.count.intValue ? params.count.intValue : 0;
    var fdid = Object.prototype.hasOwnProperty.call(params, 'fdid') &&
        params.fdid.stringValue ? params.fdid.stringValue : '0';
    var excludedArticleID = params.excludedArticleID.stringValue;
    var latestArticlesOptions = {};
    var featuredArticleId = null;
    var blog = {
        setPageMetadata: function (pageTitle, pageDescription, pageKeywords) { // NOSONAR
            this.pageTitle = pageTitle;
            this.pageDescription = pageDescription;
            this.pageKeywords = pageKeywords;
            return this;
        }
    };

    try {
        var articleTileType = 'articleTile1';
        var articleCount;
        if (blogArchive) {
            articleCount = articleLoadCount || parseInt(preferences.BlogLinkArchiveArticleCount, 10);
            if (!empty(articleTileType)) {
                articleTileType = preferences.BlogLinkArchiveArticleTileType;
            }
            blog.articleTileTemplate = 'components/article/' + articleTileType;
            blog.months = staticText.months;
            blog.template = 'content/archiveLandingPage';
            blog.archiveMenu = getArchiveMenu();
            /**
             * Set the default articleCount at five articles
             */
            if (!articleCount || articleCount === null || articleCount === 0) {
                articleCount = 0;
            }

            blog.setPageMetadata(
                preferences.BlogLinkBlogName + ' ' + Resource.msg('blog.archive', 'bloglink', null),
                Resource.msg('blog.archive', 'bloglink', null) + ' ' + preferences.BlogLinkBlogDescription,
                preferences.BlogLinkBlogName + ', ' + Resource.msg('blog.archive', 'bloglink', null)
            );
        } else {
            blog.template = 'content/homeLandingPage';
            if (fdid === '0') {
                if (!empty(articleTileType)) {
                    articleTileType = preferences.BlogLinkHomeArticleTileType;
                }
                blog.articleTileTemplate = 'components/article/' + articleTileType;
                blog.featuredArticle = getFeaturedArticle(excludedArticleID);

                featuredArticleId = '';
                if (blog.featuredArticle) {
                    featuredArticleId = blog.featuredArticle.ID;
                }
                blog.setPageMetadata(
                    preferences.BlogLinkBlogName,
                    blog.pageDescription = preferences.BlogLinkBlogDescription,
                    blog.pageKeywords = preferences.BlogLinkBlogName
                );
            } else {
                if (!empty(articleTileType)) {
                    articleTileType = preferences.BlogLinkCategoryArticleTileType;
                }
                blog.articleTileTemplate = 'components/article/' + articleTileType;
                var category = [];
                var folder = ContentMgr.getFolder(fdid);
                var pageDescription = [];
                var pageKeywords = [];
                var articleTags = [];
                var throwMessage = 'Category ID is not a valid WordPress folder.';
                if (folder) {
                    var checkOnline = folder.parent.ID === preferences.BlogLinkBlogName || folder.ID === preferences.BlogLinkBlogName;
                    if (folder.parent.ID.indexOf(preferences.BlogLinkFolderId) === -1 && folder.parent.ID.indexOf(preferences.BlogLinkBlogName) === -1) {
                        throw (throwMessage);
                    }

                    category.id = folder.ID;
                    category.name = folder.displayName;
                    blog.category = category;
                    var contentArr = folder.onlineContent.toArray();
                    // set page meta data
                    for (let i = 0; i < contentArr.length; i++) {
                        var contentAsset = contentArr[i];
                        if (!checkOnline || (checkOnline && contentAsset.custom.BlogLinkPostOnline === 1)) {
                            pageDescription.push(contentAsset.name);
                            articleTags = getArticleTagIds(contentAsset);

                            for (let j = 0; j < articleTags.length; j++) {
                                var articleTag = articleTags[j];
                                pageKeywords.push(articleTag);
                            }
                        }
                    }
                    blog.setPageMetadata(
                        !empty(folder.pageTitle) ? folder.pageTitle : category.name,
                        !empty(folder.pageDescription) ? folder.pageDescription : pageDescription.join(', ').substr(0, 155),
                        !empty(folder.pageKeywords) ? folder.pageKeywords : pageKeywords.join(', ')
                    );
                }
            }
            articleCount = articleLoadCount || parseInt(preferences.BlogLinkPageArticleCount, 10);
            if (articleCount === null || articleCount === 0) {
                articleCount = 3;
            }
        }
        latestArticlesOptions = {
            archive: blogArchive,
            articleCount: articleCount,
            excludedArticle: featuredArticleId,
            fdid: fdid,
            startFrom: startFrom,
            excludedArticleID: excludedArticleID,
            action: action
        };
        blog.popularPosts = getPopularPosts(preferences);
        blog.articles = getLatestArticles(latestArticlesOptions);
        blog.srule = Object.prototype.hasOwnProperty.call(params, 'srule') && params.srule.value ? params.srule.value : '';
        return blog;
    } catch (e) {
        var error = e;
        bloglinkLogger.error(error.toString());
        return error;
    }
}

/**
 * Checks if value exists in multidimensional array.
 * @param {boolean} blogArchive - specify whether archive blog
 * @param {string} action - action parameter
 * @return {Object} return all blog data
 */
function getBlogContent(blogArchive, action) {
    var blogData = getArticles(blogArchive, action);
    var sOpt = getSortOptions(action);
    blogData.sortOptions = sOpt;
    var blogMainCategories = getMainCategories();
    var sitesCategories = getCategories();

    return {
        blogData: blogData,
        blogMainCategories: blogMainCategories,
        sitesCategories: sitesCategories
    };
}

/**
 * Checks if value exists in multidimensional array.
 * @param {Object} blogData - blog data
 */
function setBLogMetadata(blogData) {
    var meta = request.getPageMetaData();
    meta.setDescription(blogData.pageDescription);
    meta.setKeywords(blogData.pageKeywords);
    meta.setTitle(blogData.pageTitle);
}

/**
 * Returns an array of products
 *
 * @return {string} library ID
 */
function getLibraryId() {
    var libraryID = getPreferenceSettings().BlogLinkImportLibraryId;
    if (empty(libraryID)) {
        libraryID = Site.current.ID;
    }

    return libraryID;
}

/**
 * @description function adds missing locales to OCAPI Object
 * @param {string} imageAspectRatio Object to be updated
 * @return {number} Object updated
 */
function getImageAspectRatio(imageAspectRatio) {
    var imageAspectRatioVal;

    if (imageAspectRatio) {
        switch (imageAspectRatio) {
            case 'aspectratio11':
                imageAspectRatioVal = 1;
                break;
            case 'aspectratio43':
                imageAspectRatioVal = 4 / 3;
                break;
            case 'aspectratio169':
                imageAspectRatioVal = 16 / 9;
                break;
            default:
                imageAspectRatioVal = imageAspectRatio;
                break;
        }
    }

    return imageAspectRatioVal;
}

/**
 * @description function that parses static link
 * @param {string} staticLink string to be parsed
 * @return {string} parsed link
 */
function parseStaticLink(staticLink) {
    var parsedString = staticLink;
    if (!empty(parsedString) && parsedString.charAt(0) === '"') {
        parsedString = parsedString.substring(1, parsedString.length - 1);
    }
    if (!empty(parsedString) && parsedString.indexOf('$staticlink$') > -1) {
        parsedString = parsedString.replace('?$staticlink$', '');
        parsedString = URLUtils.httpsStatic(URLUtils.CONTEXT_LIBRARY, getLibraryId(), parsedString).toString();
    }
    return parsedString;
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
 * @param {number} a first number
 * @param {number} b second number
 * @return {number} Returns the result of sorting function.
 */
function sortingFunction(a, b) {
    return b - a;
}

module.exports = {
    static: staticText,
    getPreferenceSettings: getPreferenceSettings,
    getRelatedPosts: getRelatedPosts,
    getArticles: getArticles,
    getBlogFeeds: getBlogFeeds,
    checkInArray: checkInArray,
    getArticlesProducts: getArticlesProducts,
    getBlogContent: getBlogContent,
    setBLogMetadata: setBLogMetadata,
    getWpContentAssets: getWpContentAssets,
    getLibraryId: getLibraryId,
    getImageAspectRatio: getImageAspectRatio,
    parseStaticLink: parseStaticLink,
    sanitizeString: sanitizeString,
    sortingFunction: sortingFunction
};
