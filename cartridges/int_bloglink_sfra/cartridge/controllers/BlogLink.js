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

const server = require('server');

/**
 * Used to show latests blog posts.
 * If fdid is defined it will display posts from category defined by fdid.
 * @param {string} blogArchive - blogArchive
 * @param {string} action - describes the action of controller
 */
function show(blogArchive, action) {
    const ISML = require('dw/template/ISML');
    const URLUtils = require('dw/web/URLUtils');
    const PreferenceModel = require('*/cartridge/models/preference');
    const preferences = new PreferenceModel();
    const blogArchiveParam = blogArchive || false;
    const isEnabledBlogLink = preferences.BlogLinkEnableProduct;
    const blogName = preferences.BlogLinkBlogName;
    const actionParam = action === 'BlogLink-Category' ? 'Search-ShowContent' : action;
    const blogContent = BlogHelper.getBlogContent(blogArchiveParam, actionParam);
    BlogHelper.setBLogMetadata(blogContent.blogData);

    const context = {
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
    const ISML = require('dw/template/ISML');
    const blogArchive = request.httpParameterMap.archive.booleanValue;
    const blogData = BlogHelper.getArticles(blogArchive);
    if (blogArchive) {
        blogData.template = 'components/blogArchiveArticleTilesComponent';
    } else {
        blogData.template = 'components/blogArticleTilesComponent';
    }

    ISML.renderTemplate(blogData.template, {
        Blog: blogData
    });
});

server.use('PDPage', function (req, res, next) {
    const PageMgr = require('dw/experience/PageMgr');
    const page = PageMgr.getPage(req.querystring.cid);

    if (!empty(page)) {
        if (!page.hasVisibilityRules()) {
            res.cachePeriod = 168; // eslint-disable-line no-param-reassign
            res.cachePeriodUnit = 'hours'; // eslint-disable-line no-param-reassign
        }
        res.page(page.ID, {});
    } else {
        // Handle the case where the page does not exist or is not visible
        res.render('error', {
            message: 'The requested page does not exist or is not visible.'
        });
    }
    return next();
});

module.exports = server.exports();
