/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

'use strict';

const SearchModel = require('*/cartridge/models/searchModel');
const Site = require('dw/system/Site');
const Resource = require('dw/web/Resource');
const Logger = require('dw/system/Logger');
const bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
const ContentSearchModel = require('dw/content/ContentSearchModel');
const URLUtils = require('dw/web/URLUtils');
const ContentMgr = require('dw/content/ContentMgr');
const ArrayList = require('dw/util/ArrayList');
const PreferenceModel = require('*/cartridge/models/preference');

const staticText = {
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
 * Uppercase first letter
 * @param {string} stringValue - a string to be uppercased
 * @return {string} - original string value but uppercased
 */
function ucFirst(stringValue) {
    const firstLetter = stringValue.slice(0, 1).toUpperCase();
    return firstLetter + stringValue.substring(1);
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
        for (let i = 0; i < searchArray.length; i += 1) {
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
    const settings = new PreferenceModel();
    return settings;
}

/**
 * Get the list of blog feeds
 * @returns {BlogFeeds} returns blog feeds.
 */
function getBlogFeeds() {
    const preferences = getPreferenceSettings();
    const parentFolderId = preferences.BlogLinkFolderId;
    const wpUrlsJson = preferences.BlogLinkSetOfFeedUrl;
    const mlUrlsJson = preferences.BlogLinkMultiLanguage;
    const currentLocale = request.locale.toLowerCase();
    const wpReadyFeeds = [];
    const mlReadyFeeds = [];
    const folderIdArray = [];
    const activeFolderIds = [];

    /**
    * Fills the active folder array with the folder ids of the blog feeds
    */
    function fillActiveFolderArray() {
        try {
            if (!empty(wpUrlsJson)) {
                for (let i = 0; i < wpUrlsJson.length; i += 1) {
                    let wpUrl = wpUrlsJson[i];
                    let currentFeed = JSON.parse(wpUrl);
                    let name = currentFeed.name.toLowerCase();
                    name = name.replace(/\s/g, '-');
                    let folderId = parentFolderId + '-' + name;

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
    }

    /**
    * Checks if the folder name is already present in the array
    * @param {string} folderIdMl - Folder id to be checked
    * @returns {boolean} - true if the folder name is already present in the array
    */
    function ifSameName(folderIdMl) {
        let isSameName = false;
        try {
            for (let j = 0; j < folderIdArray.length; j += 1) {
                if (folderIdArray[j] === folderIdMl) {
                    isSameName = true;
                    break;
                }
            }
        } catch (error) {
            bloglinkLogger.error('Error in getBlogFeeds at line {0}: {1}', error.lineNumber, error);
        }
        return isSameName;
    }

    /**
    * Push a feed handler to the array of folderIds and mlReadyFeeds
    * @param {string} folderIdMl - the folderId to push
    * @param {Object} currentFeedMl - the current feed object
    * @param {string} locale - the locale of the current feed
    * @throws {Error} if the folderId is already in the folderIdArray
    */
    function pushFeedHandler(folderIdMl, currentFeedMl, locale) {
        try {
            if (folderIdArray.indexOf(folderIdMl) >= 0) {
                throw new Error(Resource.msg('blog.invalidrootfolder', 'bloglink', null));
            } else {
                folderIdArray.push(folderIdMl);
                mlReadyFeeds.push(currentFeedMl);
                if (currentLocale === locale) {
                    activeFolderIds.push(folderIdMl);
                }
            }
        } catch (error) {
            bloglinkLogger.error('Error in getBlogFeeds at line {0}: {1}', error.lineNumber, error);
        }
    }

    /**
    * Handles the ML URLs JSON and creates the corresponding folders
    * @param {Array} folderIdArray - array of folder ids
    * @throws {Error} - if the root folder is invalid
    * @returns {Array} - array of folder ids
    */
    function mlUrlJsonHandler() {
        try {
            if (!empty(mlUrlsJson)) {
                for (let k = 0; k < mlUrlsJson.length; k += 1) {
                    let mlUrl = mlUrlsJson[k];
                    let currentFeedMl = JSON.parse(mlUrl);

                    let nameMl = currentFeedMl.name.toLowerCase();
                    nameMl = nameMl.replace(/\s/g, '-');
                    let locale = currentFeedMl.locale.toLowerCase();
                    let folderIdMl = parentFolderId + '-' + nameMl + '-' + locale;

                    if (!ifSameName(folderIdMl)) {
                        pushFeedHandler(folderIdMl, currentFeedMl, locale);
                    }
                }
            }
        } catch (error) {
            bloglinkLogger.error('Error in getBlogFeeds at line {0}: {1}', error.lineNumber, error);
        }
        return null;
    }

    /**
    * Fills the localized active folder array
    * @throws {Error} if the folderId is invalid
    */
    function fillLocalizedActiveFolderArray() {
        try {
            mlUrlJsonHandler();
        } catch (error) {
            bloglinkLogger.error('Error in getBlogFeeds at line {0}: {1}', error.lineNumber, error);
        }
    }

    fillActiveFolderArray();
    fillLocalizedActiveFolderArray();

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
    let allContentAssets;
    let params = ignoreSearchParams ? {} : request.httpParameterMap;
    let searchParams = {};
    if (!empty(params) && !ignoreSearchParams) {
        let parameterNames = params.parameterNames;
        for (let i = 0; i < parameterNames.length; i += 1) {
            let paramName = parameterNames[i];
            let param = params[paramName];
            searchParams[paramName] = param.value;
        }
    }
    let apiContentSearch = SearchModel.constructSearch(searchParams);

    apiContentSearch.addRefinementValues('BlogLinkPostOnline', 1);
    if (Object.prototype.hasOwnProperty.call(params, 'fdid') && params.fdid.stringValue !== null && params.fdid.intValue !== 0) {
        apiContentSearch.setFolderID(params.fdid.stringValue);
        apiContentSearch.search();
        allContentAssets = apiContentSearch.content.asList();
    } else {
        apiContentSearch.setFolderID('Blogs');
        apiContentSearch.search();
        allContentAssets = apiContentSearch.content.asList();
    }

    return allContentAssets;
}

/**
 * Return all WordPress folder ids content
 * @param {boolean} params - determines of the search parameters
 * @return {dw.content.Content[]} - array of Content Assets from all WordPress blogs
 */
function getPDArticles(params) {
    let allContentAssets;
    let apiContentSearch = SearchModel.constructSearch(params);

    apiContentSearch.addRefinementValues('BlogLinkPostOnline', 1);
    if (Object.prototype.hasOwnProperty.call(params, 'fdid') && params.fdid !== null && params.fdid !== 0) {
        apiContentSearch.setFolderID(params.fdid);
        apiContentSearch.search();
        allContentAssets = apiContentSearch;
    }

    return allContentAssets;
}

/**
Returns an object containing information about articles to be displayed in a grid format.
@param {Object} parameters - An object containing parameters to filter and paginate the articles.
@param {string} parameters.folderId - The ID of the folder containing the articles.
@param {number} parameters.start - The index of the first article to be displayed.
@param {number} parameters.size - The number of articles to be displayed per page.
@param {string} parameters.srule - The sorting rule to be applied to the articles.
@returns {Object} - An object containing the folder ID, folder name, an array of article models, sorting options HTML, an array of sort options, a load more link, static text, and a boolean indicating whether there are more articles to be loaded.
*/
function articleGridContent(parameters) {
    const PagingModel = require('dw/web/PagingModel');
    const PDArticleModel = require('*/cartridge/models/PDArticleModel');
    const renderTemplateHelper = require('*/cartridge/scripts/renderTemplateHelper');
    let activeBrandID = require('*/cartridge/scripts/helpers/brand').getActiveBrandId();

    let searchArticles = getPDArticles({
        fdid: parameters.folderId,
        start: parameters.start,
        size: parameters.size,
        srule: parameters.srule
    });
    let pageModel = new PagingModel(searchArticles.content, searchArticles.count);
    pageModel.setStart(parameters.start);
    pageModel.setPageSize(parameters.size);
    let articles = pageModel.getPageElements();
    let articleModels = [];
    while (articles.hasNext()) {
        let article = articles.next();
        let pdArticleModelObject = new PDArticleModel(article);
        if (article.ID.indexOf(activeBrandID) !== -1) {
            articleModels.push(pdArticleModelObject);
        }
    }
    let sortOptions = [];

    for (let index = 0; index < staticText.sortOptions.length; index += 1) {
        let sortOption = staticText.sortOptions[index];
        let urlForFolder = URLUtils.abs('BlogLinkPD-LoadArticles', 'fdid', parameters.folderId, 'start', 0, 'size', parameters.start + parameters.size, 'srule', sortOption);
        sortOptions.push({
            id: sortOption,
            name: Resource.msgf('blog.sortby', 'bloglink', null, ucFirst(sortOption.replace('-', ' '))),
            url: urlForFolder.toString()
        });
    }
    let sortingOptionsHTML = renderTemplateHelper.getRenderedHtml({ sortoptions: sortOptions, srule: parameters.srule }, 'components/modules/pdSortOptions');
    let hasMore = pageModel.count > (parameters.start + parameters.size);
    let folder = ContentMgr.getFolder(parameters.folderId);
    let loadMoreBtn = {
        loadMore: hasMore,
        loadMoreLink: URLUtils.url('BlogLinkPD-LoadArticles', 'fdid', parameters.folderId, 'start', parameters.start + parameters.size, 'size', parameters.size, 'srule', parameters.srule).toString(),
        loadMoreText: Resource.msg('blog.loadMore', 'bloglink', null)
    };
    return {
        folderId: parameters.folderId,
        folderName: folder.displayName,
        articles: articleModels,
        sortingOptionsHTML: sortingOptionsHTML,
        sortOptions: sortOptions,
        staticText: staticText,
        loadMoreBtn: loadMoreBtn
    };
}

/**
 * Gets the main category library folders as defined in Custom Site Preferences
 * @return {BlogMenuCategoryItem[]} - array of blog category items to be displayed in blog menu
 */
function getMainCategories() {
    const categories = [];
    const preferences = getPreferenceSettings();
    const mainCategories = preferences.BlogLinkMainCategories;
    const blogFeeds = getBlogFeeds();
    const activeBlogFolders = blogFeeds.activeFolderIds;
    if (preferences.BlogLinkLocalBlogName) {
        const localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
        activeBlogFolders.push(localFolderID);
    }
    try {
        if (!empty(mainCategories) && mainCategories.length > 0) {
            for (let i = 0; i < mainCategories.length; i += 1) {
                // Limit the results to no more than four categories.
                if (categories.length === 4) {
                    break;
                }
                let folderId = mainCategories[i];
                let folder = ContentMgr.getFolder(folderId);

                // add the folder to the array only if its parent is the WordPress folder and if it isn't a tag
                let isInElement = !empty(folder) && activeBlogFolders.indexOf(folder.parent.ID) > -1;
                let isTag = isInElement && !empty(folder.custom.isBlogLinkTag) && folder.custom.isBlogLinkTag;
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
    let archive = {
        months: [],
        years: []
    };
    /**
    * Updates the year in the archive object
    * @param {number} year - the year to be updated
    */
    function yearUpdate(year) {
        if (!Object.prototype.hasOwnProperty.call(year, archive)) {
            if (!Array.isArray(archive[year])) {
                archive[year] = [];
            }
            if (archive.years.indexOf(year) === -1) {
                archive.years.push(year);
            }
        }
    }

    /**
    * Update the year and month in the archive
    * @param {string} year - The year to update
    * @param {string} month - The month to update
    */
    function yearAndMonthUpdate(year, month) {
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
    }

    let contentAsset = null;
    let year = null;
    let month = null;

    try {
        for (let i = 0; i < articles.length; i += 1) {
            contentAsset = articles[i];
            year = contentAsset.custom.BlogLinkArticleDateYear;
            month = staticText.months[parseInt(contentAsset.custom.BlogLinkArticleDateMonth, 10)];

            // store the years and months in arrays so they can be looped through in the template

            yearUpdate(year);
            yearAndMonthUpdate(year, month);

            // store the articles in a multidimensional array, with the year and month as keys
            archive[year][month].push(contentAsset);
        }
    } catch (error) {
        bloglinkLogger.error('Error in archiveArticles at line {0}: {1}', error.lineNumber, error);
    }

    return archive;
}

/**
* Add the latest content assets to the array
* @param {Object} options - options object containing article count, start from and excluded article
* @param {Array} onlineContent - array of content assets
* @param {Object} contentAsset - content asset object
* @param {Object} latestArticles - object containing the latest articles
* @param {string} excludedArticleID - string containing the excluded article ID
*/
function addLatestContentAssets(options, onlineContent, contentAsset, latestArticles, excludedArticleID) {
    // add the latest content assets to the array
    try {
        let activeBrandID = require('*/cartridge/scripts/helpers/brand').getActiveBrandId();
        for (let j = options.startFrom; j < options.articleCount; j++) {
            if (j < onlineContent.length) {
                contentAsset = onlineContent[j];
                if (contentAsset.ID !== options.excludedArticle
                    && !excludedArticleID.indexOf(contentAsset.ID) > -1 && contentAsset.ID.indexOf(activeBrandID) > -1) {
                    latestArticles.content.push(contentAsset);
                    excludedArticleID += contentAsset.ID;
                } else {
                    options.articleCount += 1;
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getLatestArticles at line {0}: {1}', error.lineNumber, error);
    }
}

/**
* Checks if there are any more content assets left
* @param {Object} options - the options object
* @param {Object} onlineContent - the online content object
* @param {number} length - the length of the online content object
* @param {Object} latestArticles - the latest articles object
* @param {Array} excludedArticleID - the array of excluded article IDs
*/
function checkRestOfTheAssets(options, onlineContent, length, latestArticles, excludedArticleID) {
    // check if there are any more content assets left
    try {
        if (options.articleCount <= length) {
            for (let k = options.articleCount; k < length; k += 1) {
                if (Object.prototype.hasOwnProperty.call(onlineContent, k) && onlineContent[k].ID !== options.excludedArticle && !excludedArticleID.indexOf(onlineContent[k].ID) > -1) {
                    latestArticles.loadMore = true;
                    break;
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error in getLatestArticles at line {0}: {1}', error.lineNumber, error);
    }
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
    let contentAsset = null;
    const options = articleOptions;
    let latestArticles = {};
    latestArticles.content = new ArrayList();

    const onlineContent = getWpContentAssets(false);
    const length = onlineContent.length;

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
    const preferences = getPreferenceSettings();
    let excludedArticleID = options.excludedArticleID || '';
    if (preferences.BlogLinkFeaturedArticle && options.action === 'BlogLink-Home') {
        let brandID = require('*/cartridge/scripts/helpers/brand').getActiveBrandId();
        excludedArticleID += preferences.BlogLinkFeaturedArticle + brandID;
    }
    addLatestContentAssets(options, onlineContent, contentAsset, latestArticles, excludedArticleID);
    latestArticles.excludedArticleID = excludedArticleID;
    // archive articles if specified
    if (options.archive) {
        latestArticles.content = archiveArticles(latestArticles.content);
    }
    checkRestOfTheAssets(options, onlineContent, length, latestArticles, excludedArticleID);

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
    let brandID = require('*/cartridge/scripts/helpers/brand').getActiveBrandId();
    const preferences = getPreferenceSettings();
    const featuredArticleAssetId = preferences.BlogLinkFeaturedArticle + brandID;
    let featuredArticle = null;

    if (!empty(featuredArticleAssetId)) {
        featuredArticle = ContentMgr.getContent(featuredArticleAssetId);
    }

    if (!empty(featuredArticle) && featuredArticle.custom.BlogLinkPostOnline === 1) {
        return featuredArticle;
    }

    const latestArticlesOptions = {
        startFrom: 0,
        articleCount: 1,
        excludedArticleID: excludedArticleID
    };
    const latestArticles = getLatestArticles(latestArticlesOptions);
    if (latestArticles.content.length > 0) {
        featuredArticle = latestArticles.content[0];
    }
    return featuredArticle;
}

/**
* Push CMS categories to cmsCategories array
* @param {dw.object.Folder} parentFolder - the parent folder object
* @param {Array} cmsCategories - the array of categories
*/
function pushCmsCategories(parentFolder, cmsCategories) {
    for (let j = 0; j < parentFolder.subFolders.length; j += 1) {
        let subFolder = parentFolder.subFolders[j];
        if (empty(subFolder.custom.isBlogLinkTag) || !subFolder.custom.isBlogLinkTag) {
            let category = {
                id: subFolder.ID,
                displayName: subFolder.displayName
            };
            cmsCategories.push(category);
        }
    }
}

/**
* Push the site categories to the categoriesSites array
* @param {dw.object.Folder} parentFolder - the parent folder object
* @param {Array} categoriesSites - the array of categories to be pushed
* @param {string} localFolderID - the local folder ID
* @param {Array} cmsCategories - the array of categories from CMS
*/
function pushSiteCategories(parentFolder, categoriesSites, localFolderID, cmsCategories) {
    let cmsFolderDescription = {
        categories: cmsCategories,
        name: parentFolder.displayName,
        id: parentFolder.ID
    };
    if (parentFolder.ID === localFolderID) {
        categoriesSites.push(cmsFolderDescription);
    } else {
        let folderDescription = JSON.parse(parentFolder.description) || [];
        for (let j = 0; j < folderDescription.length; j += 1) {
            categoriesSites.push(folderDescription[j]);
        }
    }
}

/**
 * Gets all the category library folders from the WordPress parent folders and groups them for column rendering
 * @return {BlogMenuBlogCategories[]} Array of blogs categories objects
 */
function getCategories() {
    let categoriesSites = [];
    let cmsCategories = [];
    const blogFeeds = getBlogFeeds();
    const preferences = getPreferenceSettings();
    let localFolderID = '';
    let activeBlogFolders = blogFeeds.activeFolderIds;
    if (preferences.BlogLinkLocalBlogName) {
        localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
        activeBlogFolders.push(localFolderID);
    }

    try {
        if (!empty(activeBlogFolders)) {
            let folderId;
            let parentFolder;

            for (let i = 0; i < activeBlogFolders.length; i += 1) {
                folderId = activeBlogFolders[i];
                parentFolder = ContentMgr.getFolder(folderId);
                if (!empty(parentFolder)) {
                    if (parentFolder.ID === localFolderID) {
                        pushCmsCategories(parentFolder, cmsCategories);
                    }
                    pushSiteCategories(parentFolder, categoriesSites, localFolderID, cmsCategories);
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
    let popularPosts = [];
    let definedPopularPosts = [];
    let contentAsset = null;
    let activeBrandID = require('*/cartridge/scripts/helpers/brand').getActiveBrandId();

    definedPopularPosts = preferences.BlogLinkPopularPosts;
    if (definedPopularPosts.length === 0) {
        return popularPosts;
    }

    const popularPostCount = definedPopularPosts.length;

    // retrieve the specified number of popular posts
    try {
        for (let i = 0; i < popularPostCount; i += 1) {
            contentAsset = ContentMgr.getContent(definedPopularPosts[i]);
            if (!empty(contentAsset) && !empty(contentAsset.name) && contentAsset.ID.indexOf(activeBrandID) !== -1) {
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
    const blogsFolder = ContentMgr.getFolder('Blogs');
    const archiveMenu = JSON.parse(blogsFolder.description);

    return archiveMenu;
}

/**
 * Retrieves a list of sorting options available
 * @param {string} action - the action to use
 * @example
 * @returns {BlogSortOption[]} Sort Options Objects containing id, name and url.
 */
function getSortOptions(action) {
    const params = request.httpParameterMap;
    let sortOptions = [];
    const fdid = Object.prototype.hasOwnProperty.call(params, 'fdid') && params.fdid !== null ? params.fdid.value : '';
    const searchPhrase = Object.prototype.hasOwnProperty.call(params, 'q') && params.q !== null ? params.q.value : '';

    try {
        for (let index = 0; index < staticText.sortOptions.length; index += 1) {
            let sortOption = staticText.sortOptions[index];
            let urlForFolder = fdid ? ContentSearchModel.urlForFolder('BlogLink-Category', fdid) : URLUtils.url(action);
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
    let tags = [];

    try {
        for (let i = 0; i < article.folders.length; i += 1) {
            let folder = article.folders[i];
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

    const intersection = arr1.filter(function (el) {
        return arr2.indexOf(el) !== -1;
    });

    const result = (intersection.length / arr1.length) * 100;
    return result;
}

/**
 * Gets the related posts for an article.
 * @param {string} articleId The ID of the article for which the related posts are retrieved.
 * @return {dw.content.Content[]} Array containing the related posts content objects.
 */
function getRelatedPosts(articleId) {
    const currentArticle = ContentMgr.getContent(articleId);
    let relatedPosts = [];
    if (currentArticle === null) {
        return relatedPosts;
    }
    const currentArticleTags = getArticleTagIds(currentArticle);
    const preferences = getPreferenceSettings();
    let articles = [];
    const tagPercentage = preferences.BlogLinkRelatedTagPercentageThreshhold;
    let intersectPercentage = 0;
    let relatedPostCount = parseInt(preferences.BlogLinkRelatedPostCount, 10) || 3;
    const contentAssets = getWpContentAssets(false);
    let activeBrandID = require('*/cartridge/scripts/helpers/brand').getActiveBrandId();

    try {
        for (let i = 0; i < contentAssets.length; i += 1) {
            let contentAsset = contentAssets[i];
            if (contentAsset.ID !== articleId && contentAsset.ID.indexOf(activeBrandID) !== -1) {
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

    for (let j = 0; j < relatedPostCount; j += 1) {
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
    let rootPriceBook = priceBook;
    while (rootPriceBook.parentPriceBook) {
        rootPriceBook = rootPriceBook.parentPriceBook;
    }
    return rootPriceBook;
}

/**
* Returns a product object with the given properties
* @param {Object} prodObj - the product object to be returned
* @param {dw.catalog.PriceModel} priceModel - the price model of the product
* @param {dw.catalog.Product} product - the product object
* @param {string} productImage - the image of the product
* @param {string} productId - the product ID
* @param {dw.value.Money} salesPrice - the sales price of the product
*/
function getProdObj(prodObj, priceModel, product, productImage, productId, salesPrice) {
    if (priceModel.priceInfo) {
        let priceBook = getRootPriceBook(priceModel.priceInfo.priceBook);
        let listPrice = priceModel.getPriceBookPrice(priceBook.ID);
        prodObj.listPrice = listPrice;
    }
    if (product.productSet) {
        let minPrice = priceModel.minPrice;
        prodObj.minPrice = minPrice;
    }
    let url = URLUtils.abs('Product-Show', 'pid', productId);
    prodObj.url = url;
    prodObj.salesPrice = salesPrice;
    prodObj.name = product.name;
    prodObj.productImage = productImage;
    prodObj.productID = productId;
}

/**
 * Retrieves list of products that associated with article via Shop This Story feature
 * @param {dw.content.Content} article Article content asset
 * @return {Array} Array of products
 */
function getArticlesProducts(article) {
    const ProductMgr = require('dw/catalog/ProductMgr');
    let products = [];
    let productIds = [];
    try {
        const postMeta = JSON.parse(article.custom.BlogLinkPostMeta);
        if (!empty(postMeta) && !empty(postMeta.products)) {
            productIds = postMeta.products;
        }
    } catch (e) {
        bloglinkLogger.error(e.toString());
    }

    try {
        for (let productIndex = 0; productIndex < productIds.length; productIndex += 1) {
            let productId = productIds[productIndex].productid;
            let product = ProductMgr.getProduct(productId);
            if (!empty(product) && product.isAssignedToSiteCatalog()) {
                let prodObj = {};
                let priceModel;
                let productImage;
                let productvariation = product.variationModel;
                if (product.master || product.variationGroup) {
                    priceModel = productvariation.variants[0].priceModel;
                    productImage = productvariation.defaultVariant.getImage('medium', 0);
                } else {
                    priceModel = product.priceModel;
                    productImage = product.getImage('medium', 0);
                }
                let salesPrice = priceModel.price;
                getProdObj(prodObj, priceModel, product, productImage, productId, salesPrice);
                products.push(prodObj);
            }
        }
    } catch (err) {
        bloglinkLogger.error('Error in getArticlesProducts at line {0}: {1}', err.lineNumber, err);
    }
    return products;
}

/**
* Gets the page description and keywords for the blog post
* @param {dw.util.Collection} contentArr - array of content assets
* @param {boolean} checkOnline - flag to check if the post is online
* @param {Array} pageDescription - array of page descriptions
* @param {Array} pageKeywords - array of page keywords
* @param {Array} articleTags - array of article tags
*/
function getPageDescriptionAndKeywords(contentArr, checkOnline, pageDescription, pageKeywords, articleTags) {
    for (let i = 0; i < contentArr.length; i += 1) {
        let contentAsset = contentArr[i];
        if (!checkOnline || contentAsset.custom.BlogLinkPostOnline === 1) {
            pageDescription.push(contentAsset.name);
            articleTags = getArticleTagIds(contentAsset);

            for (let j = 0; j < articleTags.length; j += 1) {
                let articleTag = articleTags[j];
                pageKeywords.push(articleTag);
            }
        }
    }
}

/**
* Sets page meta data for the given folder
* @param {dw.content.Folder} folder - the folder object
* @param {Object} blog - the blog object
* @param {Object} category - the category object
* @param {string} throwMessage - the error message to throw
* @param {Array} pageDescription - the page description array
* @param {Array} pageKeywords - the page keywords array
* @param {Array} articleTags - the article tags array
*/
function setPageMeta(folder, blog, category, throwMessage, pageDescription, pageKeywords, articleTags) {
    const preferences = getPreferenceSettings();
    if (folder) {
        const checkOnline = folder.parent.ID === preferences.BlogLinkBlogName || folder.ID === preferences.BlogLinkBlogName;
        if (folder.parent.ID.indexOf(preferences.BlogLinkFolderId) === -1 && folder.parent.ID.indexOf(preferences.BlogLinkBlogName) === -1) {
            throw (throwMessage);
        }

        category.id = folder.ID;
        category.name = folder.displayName;
        blog.category = category;
        let contentArr = folder.onlineContent.toArray();
        // set page meta data
        getPageDescriptionAndKeywords(contentArr, checkOnline, pageDescription, pageKeywords, articleTags);
        blog.setPageMetadata(
            !empty(folder.pageTitle) ? folder.pageTitle : category.name,
            !empty(folder.pageDescription) ? folder.pageDescription : pageDescription.join(', ').substring(0, 155),
            !empty(folder.pageKeywords) ? folder.pageKeywords : pageKeywords.join(', ')
        );
    }
}

/**
* Gets the blog articles for the blog landing page
* @param {boolean} blogArchive - whether the page is an archive page
* @param {string} action - the action of the page
* @returns {Object} blog - the blog object with page metadata, popular posts, articles, and latest articles options
*/
function getArticles(blogArchive, action) {
    const preferences = getPreferenceSettings();
    const params = request.httpParameterMap;
    const startFrom = Object.prototype.hasOwnProperty.call(params, 'start_from') && params.start_from.stringValue ? params.start_from.stringValue : '0';
    const articleLoadCount = Object.prototype.hasOwnProperty.call(params, 'count') && params.count.intValue ? params.count.intValue : 0;
    const fdid = Object.prototype.hasOwnProperty.call(params, 'fdid') && params.fdid.stringValue ? params.fdid.stringValue : '0';
    const excludedArticleID = params.excludedArticleID.stringValue;
    let latestArticlesOptions = {};
    let featuredArticleId = null;
    const blog = {
        setPageMetadata: function (pageTitle, pageDescription, pageKeywords) { // NOSONAR
            this.pageTitle = pageTitle;
            this.pageDescription = pageDescription;
            this.pageKeywords = pageKeywords;
            return this;
        }
    };

    try {
        let articleTileType = 'articleTile1';
        let articleCount;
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
                blog.pageDescription = preferences.BlogLinkBlogDescription;
                blog.pageKeywords = preferences.BlogLinkBlogName;
                blog.setPageMetadata(
                    preferences.BlogLinkBlogName,
                    blog.pageDescription,
                    blog.pageKeywords
                );
            } else {
                if (!empty(articleTileType)) {
                    articleTileType = preferences.BlogLinkCategoryArticleTileType;
                }
                blog.articleTileTemplate = 'components/article/' + articleTileType;
                let category = [];
                const folder = ContentMgr.getFolder(fdid);
                let pageDescription = [];
                let pageKeywords = [];
                let articleTags = [];
                const throwMessage = 'Category ID is not a valid WordPress folder.';
                setPageMeta(folder, blog, category, throwMessage, pageDescription, pageKeywords, articleTags);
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
        blog.latestArticlesOptions = latestArticlesOptions;
        blog.srule = Object.prototype.hasOwnProperty.call(params, 'srule') && params.srule.value ? params.srule.value : '';
        return blog;
    } catch (e) {
        const error = e;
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
    const blogData = getArticles(blogArchive, action);
    const sOpt = getSortOptions(action);
    blogData.sortOptions = sOpt;
    const blogMainCategories = getMainCategories();
    const sitesCategories = getCategories();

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
    const meta = request.getPageMetaData();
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
    let libraryID = ContentMgr.getSiteLibrary().ID;
    if (libraryID === 'Library') {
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
    let imageAspectRatioVal;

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
    let parsedString = staticLink;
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
    return input.replace(/&[rl]squo;/g, '\'')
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
    getMainCategories: getMainCategories,
    getCategories: getCategories,
    articleGridContent: articleGridContent,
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
