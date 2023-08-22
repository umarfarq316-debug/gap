/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
/**
 * Controller for managing the gathering and display of wordpress articles on page
 * @module controllers/BlogLink
 */
'use strict';

/* Script Modules */
var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');

var server = require('server');

/**
 * Used to show latests blog posts.
 * If fdid is defined it will display posts from category defined by fdid.
 * @param {string} blogArchive - blogArchive
 * @param {string} action - describes the action of controller
 */
function show(blogArchive, action) {
    var ISML = require('dw/template/ISML');
    var URLUtils = require('dw/web/URLUtils');
    var PreferenceModel = require('*/cartridge/models/preference');
    var preferences = new PreferenceModel();
    var blogArchiveParam = blogArchive || false;
    var isEnabledBlogLink = preferences.BlogLinkEnableProduct;
    var blogName = preferences.BlogLinkBlogName;
    var actionParam = action === 'BlogLink-Category' ? 'Search-ShowContent' : action;
    var blogContent = BlogHelper.getBlogContent(blogArchiveParam, actionParam);
    BlogHelper.setBLogMetadata(blogContent.blogData);

    var context = {
        action: actionParam,
        Blog: blogContent.blogData,
        blogArchive: blogArchiveParam,
        blogName: blogName,
        blogMainCategories: blogContent.blogMainCategories,
        sitesCategories: blogContent.sitesCategories
    };

    if (!isEnabledBlogLink) {
        response.redirect(URLUtils.url('Home-Show'));
    } else {
        ISML.renderTemplate(blogContent.blogData.template, context);
    }
}


/**
 * Used to show latests blog posts.
 */
server.get('Home', function () {
    show(false, 'BlogLink-Home');
});

/**
 * Used to show the latest category blog posts.
 */
server.get('Category', function () {
    show(false, 'BlogLink-Category');
});

/**
 * Used to show blog archive. Showing posts from current month by default.
 * If blog_year and blog_month are set it will show posts for selected date.
 *
 */
server.get('Archive', function () {
    show(true, 'BlogLink-Archive');
});

/**
 * Shows articles.
 */
server.get('LoadArticles', function () {
    var ISML = require('dw/template/ISML');
    var blogArchive = request.httpParameterMap.archive.booleanValue;
    var blogData = BlogHelper.getArticles(blogArchive);
    if (blogArchive) {
        blogData.template = 'components/blogArchiveArticleTilesComponent';
    } else {
        blogData.template = 'components/blogArticleTilesComponent';
    }

    ISML.renderTemplate(blogData.template, {
        Blog: blogData
    });
});

module.exports = server.exports();
