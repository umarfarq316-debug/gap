/* eslint-disable no-undef */
"use strict";

const blogLinkHelper = module.superModule;

const Resource = require("dw/web/Resource");
const ContentMgr = require("dw/content/ContentMgr");
const ArrayList = require("dw/util/ArrayList");
const Logger = require("dw/system/Logger");
const bloglinkLogger = Logger.getLogger("bloglink", "bloglink");
const Site = require("dw/system/Site");
const URLUtils = require("dw/web/URLUtils");
const ContentSearchModel = require("dw/content/ContentSearchModel");

const brandCodeMap = JSON.parse(Site.getCurrent().getCustomPreferenceValue("brandCodeMap"));

const months = {
    January: "1月",
    February: "2月",
    March: "3月",
    April: "4月",
    May: "5月",
    June: "6月",
    July: "7月",
    August: "8月",
    September: "9月",
    October: "10月",
    November: "11月",
    December: "12月"
};

const sortingOptions = {
    "Newest": Resource.msg("blog.sortby.newest", "bloglink", null),
    "Oldest": Resource.msg("blog.sortby.oldest", "bloglink", null),
    "Name ascending": Resource.msg("blog.sortby.name-ascending", "bloglink", null),
    "Name descending":Resource.msg("blog.sortby.name-descending", "bloglink", null)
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
* Converts a string to sentence case
* @param {string} str - the string to convert
* @returns {string} - the string converted to sentence case
*/
function toSentenceCase(str) {
    return str.replace(/\w\S*/g, function (txt) {
        return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
    });
}

/**
* Checks if the given article ID is a brand article
* @param {string} articleID - The article ID
* @returns {boolean} - true if the article is a brand article, false otherwise
*/
function isBrandArticle(articleID) {
    let activeBrandID = require("*/cartridge/scripts/helpers/brand").getActiveBrandId();
    let hasBrandSuffix = Object.keys(brandCodeMap).some(function (brand) {
        var idChunks = articleID.split("-");
        return brand === idChunks[idChunks.length - 1];
    });

    if (hasBrandSuffix) {
        return articleID.indexOf(activeBrandID) > -1;
    } else {
        return true;
    }
}

/**
 * Gets the years and months of publication for all articles
 * @return {Array} Array that contains the distinct years and months of publication for all articles
 */
function getArchiveMenu() {
    const blogsFolder = ContentMgr.getFolder("Blogs");
    const archiveMenu = JSON.parse(blogsFolder.description);

    return archiveMenu;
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
        bloglinkLogger.error("Error in getArticleTagIds at line {0}: {1}", error.lineNumber, error);
    }

    return tags;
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
    const preferences = blogLinkHelper.getPreferenceSettings();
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
            !empty(folder.pageDescription) ? folder.pageDescription : pageDescription.join(", ").substring(0, 155),
            !empty(folder.pageKeywords) ? folder.pageKeywords : pageKeywords.join(", ")
        );
    }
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
    const fdid = Object.prototype.hasOwnProperty.call(params, "fdid") && params.fdid !== null ? params.fdid.value : "";
    const searchPhrase = Object.prototype.hasOwnProperty.call(params, "q") && params.q !== null ? params.q.value : "";

    try {
        for (let index = 0; index < blogLinkHelper.static.sortOptions.length; index += 1) {
            let sortOption = blogLinkHelper.static.sortOptions[index];
            let urlForFolder = fdid ? ContentSearchModel.urlForFolder("BlogLink-Category", fdid) : URLUtils.url(action);
            urlForFolder.append("srule", sortOption);
            if (searchPhrase) {
                urlForFolder.append("q", searchPhrase);
            }
            sortOptions.push({
                id: sortOption,
                name: ucFirst(sortOption.replace("-", " ")),
                url: urlForFolder.toString()
            });
        }
    } catch (error) {
        bloglinkLogger.error("Error in getSortOptions at line {0}: {1}", error.lineNumber, error);
    }
    return sortOptions;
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
            month = blogLinkHelper.static.months[parseInt(contentAsset.custom.BlogLinkArticleDateMonth, 10)];

            // store the years and months in arrays so they can be looped through in the template

            yearUpdate(year);
            yearAndMonthUpdate(year, month);

            // store the articles in a multidimensional array, with the year and month as keys
            archive[year][month].push(contentAsset);
        }
    } catch (error) {
        bloglinkLogger.error("Error in archiveArticles at line {0}: {1}", error.lineNumber, error);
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
        for (let j = options.startFrom; j < options.articleCount; j += 1) {
            if (j < onlineContent.length) {
                contentAsset = onlineContent[j];
                if (contentAsset.ID !== options.excludedArticle && !excludedArticleID.indexOf(contentAsset.ID) > -1 && isBrandArticle(contentAsset.ID)) {
                    latestArticles.content.push(contentAsset);
                    excludedArticleID += contentAsset.ID;
                } else {
                    options.articleCount += 1;
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error("Error in getLatestArticles at line {0}: {1}", error.lineNumber, error);
    }
}

/**
 * Gets the featured article from the WordPress library folder.
 * The featured article asset ID is retrieved from Custom Site Preferences.
 * If a valid content asset ID is not set, then the latest article is retrieved.
* @param {string} excludedArticleID - The ID of the article to exclude.
 * @return {dw.content.Content} Object containing the featured article data.
 */
function getFeaturedArticle(excludedArticleID) {
    let activeBrandID = require("*/cartridge/scripts/helpers/brand").getActiveBrandId();
    const preferences = blogLinkHelper.getPreferenceSettings();
    const featuredArticleAssetId = preferences["BlogLinkFeaturedArticle" + toSentenceCase(activeBrandID)];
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
        bloglinkLogger.error("Error in getLatestArticles at line {0}: {1}", error.lineNumber, error);
    }
}


/**
 * Gets the latest articles sorted by the publish date in descending order by default.
 * @param {Object} articleOptions Contains the function parameters.
 * @param {number} options.startFrom The position to start from.
 * @param {number} options.articleCount Number of articles to retrieve.
 * @param {string} options.excludedArticle The ID of the article to be excluded, necessary so that
 * the featured article isn"t included twice in the page.
 * @param {string} options.fdid The ID of the category to retrieve articles from; if the value is 0
 * or undefined, then articles from all categories will be returned.
 * @param {boolean} options.archive Specifies whether to retrieve the articles in archive format.
 * @return {BlogLatestArticles} Object containing an array of content assets
 */
function getLatestArticles(articleOptions) {
    let activeBrandID = require("*/cartridge/scripts/helpers/brand").getActiveBrandId();
    let contentAsset = null;
    const options = articleOptions;
    let latestArticles = {};
    latestArticles.content = new ArrayList();

    const onlineContent = blogLinkHelper.getWpContentAssets(false);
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
    const preferences = blogLinkHelper.getPreferenceSettings();
    let excludedArticleID = options.excludedArticleID || "";
    if (preferences["BlogLinkFeaturedArticle" + toSentenceCase(activeBrandID)] && options.action === "BlogLink-Home") {
        excludedArticleID += preferences["BlogLinkFeaturedArticle" + toSentenceCase(activeBrandID)];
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
 * Gets the popular posts Content Assets specified in Custom Site Preferences.
 * @param {dw.system.SitePreferences} preferences custom site preferences
 * @return {dw.content.Content[]} Array containing the popular posts content objects.
 */
function getPopularPosts(preferences) {
    let popularPosts = [];
    let definedPopularPosts = [];
    let contentAsset = null;

    definedPopularPosts = preferences.BlogLinkPopularPosts;
    if (definedPopularPosts.length === 0) {
        return popularPosts;
    }

    const popularPostCount = definedPopularPosts.length;

    // retrieve the specified number of popular posts
    try {
        for (let i = 0; i < popularPostCount; i += 1) {
            contentAsset = ContentMgr.getContent(definedPopularPosts[i]);
            if (!empty(contentAsset) && !empty(contentAsset.name) && isBrandArticle(contentAsset.ID)) {
                if (contentAsset.custom.BlogLinkPostOnline === 1) {
                    popularPosts.push(contentAsset);
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error("Error in getPopularPosts at line {0}: {1}", error.lineNumber, error);
    }

    return popularPosts;
}

/**
* Gets the blog articles for the blog landing page
* @param {boolean} blogArchive - whether the page is an archive page
* @param {string} action - the action of the page
* @returns {Object} blog - the blog object with page metadata, popular posts, articles, and latest articles options
*/
function getArticles(blogArchive, action) {
    const preferences = blogLinkHelper.getPreferenceSettings();
    const params = request.httpParameterMap;
    const startFrom = Object.prototype.hasOwnProperty.call(params, "start_from") && params.start_from.stringValue ? params.start_from.stringValue : "0";
    const articleLoadCount = Object.prototype.hasOwnProperty.call(params, "count") && params.count.intValue ? params.count.intValue : 0;
    const fdid = Object.prototype.hasOwnProperty.call(params, "fdid") && params.fdid.stringValue ? params.fdid.stringValue : "0";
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
        let articleTileType = "articleTile1";
        let articleCount;
        if (blogArchive) {
            articleCount = articleLoadCount || parseInt(preferences.BlogLinkArchiveArticleCount, 10);
            if (!empty(articleTileType)) {
                articleTileType = preferences.BlogLinkArchiveArticleTileType;
            }
            blog.articleTileTemplate = "components/article/" + articleTileType;
            blog.months = blogLinkHelper.static.months;
            blog.template = "content/archiveLandingPage";
            blog.archiveMenu = getArchiveMenu();
            /**
             * Set the default articleCount at five articles
             */
            if (!articleCount || articleCount === null || articleCount === 0) {
                articleCount = 0;
            }

            blog.setPageMetadata(
                preferences.BlogLinkBlogName + " " + Resource.msg("blog.archive", "bloglink", null),
                Resource.msg("blog.archive", "bloglink", null) + " " + preferences.BlogLinkBlogDescription,
                preferences.BlogLinkBlogName + ", " + Resource.msg("blog.archive", "bloglink", null)
            );
        } else {
            blog.template = "content/homeLandingPage";
            if (fdid === "0") {
                if (!empty(articleTileType)) {
                    articleTileType = preferences.BlogLinkHomeArticleTileType;
                }
                blog.articleTileTemplate = "components/article/" + articleTileType;
                blog.featuredArticle = getFeaturedArticle(excludedArticleID);

                featuredArticleId = "";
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
                blog.articleTileTemplate = "components/article/" + articleTileType;
                let category = [];
                const folder = ContentMgr.getFolder(fdid);
                let pageDescription = [];
                let pageKeywords = [];
                let articleTags = [];
                const throwMessage = "Category ID is not a valid WordPress folder.";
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
        blog.srule = Object.prototype.hasOwnProperty.call(params, "srule") && params.srule.value ? params.srule.value : "";
        return blog;
    } catch (e) {
        const error = e;
        bloglinkLogger.error(error.toString());
        return error;
    }
}

/**
* Translates static text into the current locale
* @returns {string} - the translated static text
*/
blogLinkHelper.translateStaticText = function (prop) {
    var translatedText = sortingOptions[prop];

    if (translatedText == null) {
        Object.keys(months).forEach(function (month) {
            if (prop.indexOf(month) > -1) {
                translatedText = prop.replace(new RegExp(month, "g"), months[month]);
            }
        });
    }

    return translatedText;
};

/**
* Formats the given date into a string of the form YYYY年MM月DD日.
* @param {Date|string} date - the date to be formatted
* @returns {string} - the formatted date
*/
blogLinkHelper.formatDate = function (date) {
    var formattedDate = "";

    if (date === null || date === undefined) {
        date = new Date(date);
    }

    if (typeof date === "string") {
        date = new Date(date);
    }

    if (date instanceof Date) {
        formattedDate = Resource.msgf("blog.article.date.format", "bloglink", null, date.getFullYear().toString(), date.getMonth() + 1, date.getDate());
    }

    return formattedDate;
};

/**
 * Checks if value exists in multidimensional array.
 * @param {boolean} blogArchive - specify whether archive blog
 * @param {string} action - action parameter
 * @return {Object} return all blog data
 */
blogLinkHelper.getBlogContent = function (blogArchive, action) {
    const blogData = getArticles(blogArchive, action);
    const sOpt = getSortOptions(action);
    blogData.sortOptions = sOpt;
    const blogMainCategories = blogLinkHelper.getMainCategories();
    const sitesCategories = blogLinkHelper.getCategories();

    return {
        blogData: blogData,
        blogMainCategories: blogMainCategories,
        sitesCategories: sitesCategories
    };
};

blogLinkHelper.getArticles = getArticles;

module.exports = blogLinkHelper;
