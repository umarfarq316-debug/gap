'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
const Site = require('dw/system/Site');

/**
 * Preference Model
 */
function PreferenceModel() {
    this.preferences = {};
    this.preferences.blogLinkEnableProduct = Site.getCurrent().getCustomPreferenceValue('BlogLinkEnableProduct');
    this.preferences.blogLinkBlogName = Site.getCurrent().getCustomPreferenceValue('BlogLinkBlogName');
    this.preferences.blogLinkFeaturedArticleGap = Site.getCurrent().getCustomPreferenceValue('BlogLinkFeaturedArticleGap');
    this.preferences.blogLinkFeaturedArticleBr = Site.getCurrent().getCustomPreferenceValue('BlogLinkFeaturedArticleBr');
    this.preferences.blogLinkPageArticleCount = Site.getCurrent().getCustomPreferenceValue('BlogLinkPageArticleCount');
    this.preferences.blogLinkPopularPosts = Site.getCurrent().getCustomPreferenceValue('BlogLinkPopularPosts');
    this.preferences.blogLinkRelatedTagPercentageThreshhold = Site.getCurrent().getCustomPreferenceValue('BlogLinkRelatedTagPercentageThreshhold');
    this.preferences.blogLinkRelatedPostCount = Site.getCurrent().getCustomPreferenceValue('BlogLinkRelatedPostCount');
    this.preferences.blogLinkMainCategories = Site.getCurrent().getCustomPreferenceValue('BlogLinkMainCategories');
    this.preferences.blogLinkArchiveArticleCount = Site.getCurrent().getCustomPreferenceValue('BlogLinkArchiveArticleCount');
    this.preferences.blogLinkHomeArticleTileType = Site.getCurrent().getCustomPreferenceValue('BlogLinkHomeArticleTileType');
    this.preferences.blogLinkArchiveArticleTileType = Site.getCurrent().getCustomPreferenceValue('BlogLinkArchiveArticleTileType');
    this.preferences.blogLinkCategoryArticleTileType = Site.getCurrent().getCustomPreferenceValue('BlogLinkCategoryArticleTileType');
    this.preferences.blogLinkBlogDescription = Site.getCurrent().getCustomPreferenceValue('BlogLinkBlogDescription');
    this.preferences.blogLinkSetOfFeedUrl = Site.getCurrent().getCustomPreferenceValue('BlogLinkSetOfFeedUrl');
    this.preferences.blogLinkMultiLanguage = Site.getCurrent().getCustomPreferenceValue('BlogLinkMultiLanguage');
    this.preferences.blogLinkFolderId = Site.getCurrent().getCustomPreferenceValue('BlogLinkFolderId');
    this.preferences.blogLinkUrlDisplay = Site.getCurrent().getCustomPreferenceValue('BlogLinkUrlDisplay');
    this.preferences.blogLinkPopulateArticlePageUrl = Site.getCurrent().getCustomPreferenceValue('BlogLinkPopulateArticlePageUrl');
    this.preferences.blogLinkPopulateCategoryPageUrl = Site.getCurrent().getCustomPreferenceValue('BlogLinkPopulateCategoryPageUrl');
    this.preferences.blogLinkLocalBlogName = Site.getCurrent().getCustomPreferenceValue('BlogLinkLocalBlogName');
    this.preferences.blogLinkLatestPostID = Site.getCurrent().getCustomPreferenceValue('BlogLinkLatestPostID');
    this.preferences.blogLinkPaginationArticle = Site.getCurrent().getCustomPreferenceValue('BlogLinkPaginationArticle');
    this.preferences.blogLinkPaginationCategory = Site.getCurrent().getCustomPreferenceValue('BlogLinkPaginationCategory');
    this.preferences.blogLinkPaginationTag = Site.getCurrent().getCustomPreferenceValue('BlogLinkPaginationTag');
    this.preferences.blogLinkImageAspectRatio = Site.getCurrent().getCustomPreferenceValue('BlogLinkImageAspectRatio');
    this.preferences.blogLinkImageObjectFit = Site.getCurrent().getCustomPreferenceValue('BlogLinkImageObjectFit');

    Object.defineProperty(this, 'BlogLinkEnableProduct', {
        get: function () {
            return this.preferences.blogLinkEnableProduct;
        },
        set: function (value) {
            this.preferences.blogLinkEnableProduct = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkEnableProduct', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkBlogName', {
        get: function () {
            return this.preferences.blogLinkBlogName;
        },
        set: function (value) {
            this.preferences.blogLinkBlogName = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkBlogName', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkFeaturedArticleGap', {
        get: function () {
            return this.preferences.blogLinkFeaturedArticleGap;
        },
        set: function (value) {
            this.preferences.blogLinkFeaturedArticleGap = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkFeaturedArticleGap', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkFeaturedArticleBr', {
        get: function () {
            return this.preferences.blogLinkFeaturedArticleBr;
        },
        set: function (value) {
            this.preferences.blogLinkFeaturedArticleBr = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkFeaturedArticleBr', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkPageArticleCount', {
        get: function () {
            return this.preferences.blogLinkPageArticleCount;
        },
        set: function (value) {
            this.preferences.blogLinkPageArticleCount = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkPageArticleCount', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkPopularPosts', {
        get: function () {
            return this.preferences.blogLinkPopularPosts;
        },
        set: function (value) {
            this.preferences.blogLinkPopularPosts = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkPopularPosts', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkRelatedTagPercentageThreshhold', {
        get: function () {
            return this.preferences.blogLinkRelatedTagPercentageThreshhold;
        },
        set: function (value) {
            this.preferences.blogLinkRelatedTagPercentageThreshhold = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkRelatedTagPercentageThreshhold', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkRelatedPostCount', {
        get: function () {
            return this.preferences.blogLinkRelatedPostCount;
        },
        set: function (value) {
            this.preferences.blogLinkRelatedPostCount = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkRelatedPostCount', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkMainCategories', {
        get: function () {
            return this.preferences.blogLinkMainCategories;
        },
        set: function (value) {
            this.preferences.blogLinkMainCategories = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkMainCategories', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkArchiveArticleCount', {
        get: function () {
            return this.preferences.blogLinkArchiveArticleCount;
        },
        set: function (value) {
            this.preferences.blogLinkArchiveArticleCount = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkArchiveArticleCount', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkHomeArticleTileType', {
        get: function () {
            return this.preferences.blogLinkHomeArticleTileType;
        },
        set: function (value) {
            this.preferences.blogLinkHomeArticleTileType = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkHomeArticleTileType', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkArchiveArticleTileType', {
        get: function () {
            return this.preferences.blogLinkArchiveArticleTileType;
        },
        set: function (value) {
            this.preferences.blogLinkArchiveArticleTileType = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkArchiveArticleTileType', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkCategoryArticleTileType', {
        get: function () {
            return this.preferences.blogLinkCategoryArticleTileType;
        },
        set: function (value) {
            this.preferences.blogLinkCategoryArticleTileType = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkCategoryArticleTileType', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkBlogDescription', {
        get: function () {
            return this.preferences.blogLinkBlogDescription;
        },
        set: function (value) {
            this.preferences.blogLinkBlogDescription = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkBlogDescription', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkSetOfFeedUrl', {
        get: function () {
            return this.preferences.blogLinkSetOfFeedUrl;
        },
        set: function (value) {
            this.preferences.blogLinkSetOfFeedUrl = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkSetOfFeedUrl', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkMultiLanguage', {
        get: function () {
            return this.preferences.blogLinkMultiLanguage;
        },
        set: function (value) {
            this.preferences.blogLinkMultiLanguage = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkMultiLanguage', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkFolderId', {
        get: function () {
            return this.preferences.blogLinkFolderId;
        },
        set: function (value) {
            this.preferences.blogLinkFolderId = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkFolderId', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkUrlDisplay', {
        get: function () {
            return this.preferences.blogLinkUrlDisplay;
        },
        set: function (value) {
            this.preferences.blogLinkUrlDisplay = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkUrlDisplay', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkPopulateArticlePageUrl', {

        get: function () {
            return this.preferences.blogLinkPopulateArticlePageUrl;
        },
        set: function (value) {
            this.preferences.blogLinkPopulateArticlePageUrl = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkPopulateArticlePageUrl', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkPopulateCategoryPageUrl', {
        get: function () {
            return this.preferences.blogLinkPopulateCategoryPageUrl;
        },
        set: function (value) {
            this.preferences.blogLinkPopulateCategoryPageUrl = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkPopulateCategoryPageUrl', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkLocalBlogName', {
        get: function () {
            return this.preferences.blogLinkLocalBlogName || '';
        },
        set: function (value) {
            this.preferences.blogLinkLocalBlogName = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkLocalBlogName', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkLatestPostID', {
        get: function () {
            return this.preferences.blogLinkLatestPostID;
        },
        set: function (value) {
            this.preferences.blogLinkLatestPostID = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkLatestPostID', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkPaginationArticle', {
        get: function () {
            return this.preferences.blogLinkPaginationArticle;
        },
        set: function (value) {
            this.preferences.blogLinkPaginationArticle = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkPaginationArticle', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkPaginationCategory', {
        get: function () {
            return this.preferences.blogLinkPaginationCategory;
        },
        set: function (value) {
            this.preferences.blogLinkPaginationCategory = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkPaginationCategory', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkPaginationTag', {
        get: function () {
            return this.preferences.blogLinkPaginationTag;
        },
        set: function (value) {
            this.preferences.blogLinkPaginationTag = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkPaginationTag', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkImageAspectRatio', {
        get: function () {
            return this.preferences.blogLinkImageAspectRatio;
        },
        set: function (value) {
            this.preferences.blogLinkImageAspectRatio = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkImageAspectRatio', value);
        },
        enumerable: true,
        writeable: true
    });

    Object.defineProperty(this, 'BlogLinkImageObjectFit', {
        get: function () {
            return this.preferences.blogLinkImageObjectFit;
        },
        set: function (value) {
            this.preferences.blogLinkImageObjectFit = value;
            Site.getCurrent().setCustomPreferenceValue('BlogLinkImageObjectFit', value);
        },
        enumerable: true,
        writeable: true
    });
}

module.exports = PreferenceModel;
