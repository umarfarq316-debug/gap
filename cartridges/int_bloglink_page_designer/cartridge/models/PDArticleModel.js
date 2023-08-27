'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
/**
 * @module PDArticleModel
 */

const BlogService = require('*/cartridge/scripts/services/bloglinkServices');
const URLUtils = require('dw/web/URLUtils');
const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
const Resource = require('dw/web/Resource');

/**
* Returns the page title of the given Article
* @param {dw.content.Content} Article - the target Article object
* @returns {string} the page title of the Article
*/
function getTitle(Article) {
    let result = null;
    if (Article.pageTitle) {
        result = Article.pageTitle;
    }
    return result;
}

/**
* Returns the publish date of an article
* @param {Object} Article - the article object
* @returns {Date} - the publish date of the article
*/
function getPublishDate(Article) {
    let result = null;
    if (!empty(Article.custom)) {
        result = Article.custom.BlogLinkArticleDate;
    } else {
        result = new Date();
    }
    return result;
}

/**
* Gets the feature image for a given article
* @param {Object} Article - the target article object
* @returns {string} the feature image of the article, encoded as a URI
*/
function getArticleFeatureImage(Article) {
    let result = null;
    if (!empty(Article.custom)) {
        result = encodeURIComponent(BlogHelper.parseStaticLink(Article.custom.BlogLinkArticleFeaturedMedia));
    }
    return result;
}

/**
* Returns the featured media of a given Article
* @param {Object} Article - the target Article object
* @returns {string} - the featured media of the Article
*/
function getFeaturedMedia(Article) {
    let result = '';
    if (!empty(Article.custom)) {
        result = BlogHelper.parseStaticLink(Article.custom.BlogLinkArticleFeaturedMedia) || URLUtils.staticURL('/experience/components/bloglink_assets/articlenotfound.png').toString();
    }
    return result;
}

/**
 * @description Model for PDArticleModel
 * @typedef {PDArticleModel} PDArticleModel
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
 * @description Constructor for PDArticleModel
 * @param {Object} Article Plain object that matches the model properties
 * @constructor PDArticleModel
 */
function PDArticleModel(Article) {
    this.id = Article.ID || '';
    this.name = Article.name || '';
    this.title = getTitle(Article);
    this.description = Article.pageDescription || '';
    this.excerpt = Article.description || '';
    this.keywords = Article.pageKeywords || '';

    this.creationDate = Article.creationDate || new Date();
    this.modificationDate = Article.lastModified || new Date();
    this.publishDate = getPublishDate(Article);
    if (!empty(Article.custom)) {
        this.online = parseInt(Article.custom.BlogLinkPostOnline, 10);
        this.featuredMediaIsVideo = Article.custom.BlogLinkArticleFeaturedMediaIsVideo || '';
        this.postMeta = Article.custom.BlogLinkPostMeta;
        this.locale = Article.custom.BlogLinkArticleLocale;
        if (Article.custom.body) {
            this.content = Article.custom.body;
        }
    }
    this.pageURL = URLUtils.url('Page-Show', 'cid', Article.ID).toString() || '';
    this.readMoreText = Resource.msg('blog.readMore', 'bloglink', null);
    this.tagsTitle = Resource.msg('blog.tags', 'bloglink', null);
    this.escapedArticleName = encodeURIComponent(Article.name);
    this.articleFeatureImage = getArticleFeatureImage(Article);
    this.articleUrlencode = encodeURIComponent(URLUtils.https('Page-Show', 'cid', Article.ID));
    this.featuredMedia = getFeaturedMedia(Article);
    this.template = Article.template || BlogService.constants.IMPORT_ARTICLE_TEMPLATE;
    this.tags = [];
    this.categories = [];
    this.classificationCategory = {};
    if (!empty(Article.classificationFolder)) {
        this.classificationCategory.ID = Article.classificationFolder.ID;
        this.classificationCategory.name = Article.classificationFolder.displayName;
        this.classificationCategory.url = URLUtils.abs('Search-ShowContent', 'fdid', Article.classificationFolder.ID).toString();
    } else if (!empty(Article.folders)) {
        this.classificationCategory.ID = Article.folders[0].ID;
        this.classificationCategory.name = Article.folders[0].displayName;
        this.classificationCategory.url = URLUtils.abs('Search-ShowContent', 'fdid', Article.folders[0].ID).toString();
    }
    if (!empty(Article.folders)) {
        for (let i = 0; i < Article.folders.length; i += 1) {
            let folder = Article.folders[i];
            let folderObject = {
                id: folder.ID,
                name: folder.displayName,
                url: URLUtils.abs('Search-ShowContent', 'fdid', folder.ID).toString(),
                isTag: folder.custom.isBlogLinkTag
            };
            if (folderObject.isTag) {
                this.tags.push(folderObject);
            } else {
                this.categories.push(folderObject);
            }
        }
    }
}

module.exports = PDArticleModel;
