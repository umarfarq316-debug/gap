/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
/**
 * Controller for managing the gathering and display of wordpress articles on page
 * @module controllers/BlogLink
 */

'use strict';

/* Script Modules */
const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
const ContentMgr = require('dw/content/ContentMgr');
const PDArticleModel = require('*/cartridge/models/PDArticleModel');
const cache = require('*/cartridge/scripts/middleware/cache');

const server = require('server');

server.use('ArticleTile', cache.applyDefaultCache, function (req, res, next) {
    const params = request.httpParameterMap;
    let articleContent = {};
    if (!params.articleId.empty) {
        articleContent = ContentMgr.getContent(params.articleId.value);
    }
    if (empty(articleContent)) {
        articleContent = {};
    }
    const pdArticleModelObject = new PDArticleModel(articleContent);
    const template = 'experience/components/bloglink_assets/bloglinkArticleTile' + params.template.value;
    res.render(template, {
        content: pdArticleModelObject
    });
    next();
});

server.get('LoadArticles', function (req, res, next) {
    const params = request.httpParameterMap;
    const blogData = BlogHelper.articleGridContent({
        folderId: params.fdid.value,
        start: params.start.intValue,
        size: params.size.intValue,
        srule: params.srule.value
    });
    res.json(blogData);
    next();
});

module.exports = server.exports();
