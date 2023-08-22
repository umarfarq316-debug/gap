'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

/**
 * Imports a blog into the site.
 */

var File = require('dw/io/File');
var Logger = require('dw/system/Logger');
var bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
var Status = require('dw/system/Status');
var Resource = require('dw/web/Resource');
var OSFLicenseManager = require('*/cartridge/scripts/utils/osfLicenseManager');

/**
 * Import Blog: Get external blog data and import into BM.
 * @returns {string}
 * status
 */
exports.execute = function () {
    var JobHelper = null;
    var BlogHelper = null;
    try {
        BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
        JobHelper = require('*/cartridge/scripts/helpers/jobHelper');
    } catch (e) {
        return new Status(Status.OK);
    }
    var errorMessage = null;
    try {
        var license = OSFLicenseManager.getLicenseStatus('DWWPI');
        if (!license.isValid) {
            errorMessage = Resource.msg('license.validation.result.invalid', 'bloglink', null);
            bloglinkLogger.error(errorMessage);

            return new Status(Status.ERROR);
        }
    } catch (e) {
        errorMessage = Resource.msgf('license.validation.result.error', 'bloglink', null, e.toString());
        bloglinkLogger.error(errorMessage);

        return new Status(Status.ERROR);
    }

    var blogFeeds = BlogHelper.getBlogFeeds();
    try {
        if ((empty(blogFeeds.wpReadyFeeds) && empty(blogFeeds.mlReadyFeeds)) || (empty(blogFeeds.wpReadyFeeds.length) && empty(blogFeeds.mlReadyFeeds.length))) {
            errorMessage = Resource.msg('blog.import.missingparameter', 'bloglink', null);
            bloglinkLogger.error(errorMessage);

            return new Status(Status.ERROR);
        }
    } catch (e) {
        errorMessage = Resource.msgf('blog.import.unknownerror', 'bloglink', null, e.toString());
        bloglinkLogger.error(errorMessage);

        return new Status(Status.ERROR);
    }

    var allFeeds = blogFeeds.wpReadyFeeds.concat(blogFeeds.mlReadyFeeds);
    var allPosts = [];

    for (let i = 0; i < allFeeds.length; i++) {
        var feedElement = allFeeds[i];
        var feedName = !empty(feedElement.locale) ? feedElement.name.replace(/\s/g, '-') + '-' + feedElement.locale : feedElement.name;
        var feedType = feedElement.type.toLowerCase();
        var doesUseApi = feedType === 'api';
        var lowerCaseFeedName = feedName.toLowerCase();
        var locale = feedElement.locale || 'default';
        var separator = File.SEPARATOR;
        var libPath = File.IMPEX + separator + 'src' + separator + lowerCaseFeedName + (doesUseApi ? '_upload_api.xml' : '_upload_rss.xml');
        var fileToImport = null;
        var posts = [];

        try {
            posts = doesUseApi ? JobHelper.getApiPosts(feedElement) : JobHelper.getPostsRSS(feedElement);
        } catch (e) {
            errorMessage = Resource.msgf('blog.error.getposts', 'bloglink', null, feedElement.url, e.toString());
            bloglinkLogger.error(errorMessage);

            return new Status(Status.ERROR);
        }

        try {
            bloglinkLogger.info(fileToImport);
            var lastFeedEXecution = false;
            if (i === allFeeds.length - 1) {
                lastFeedEXecution = true;
            }
            allPosts = allPosts.concat(posts);
            var postsInfo = {
                path: libPath,
                locale: locale,
                feedName: feedElement.name,
                lowerCaseFeedName: lowerCaseFeedName,
                lastFeedEXecution: lastFeedEXecution,
                isLocal: 0,
                IsImported: 1
            };
            fileToImport = JobHelper.writePostXml(posts, postsInfo, allPosts);
        } catch (e) {
            errorMessage = Resource.msgf('blog.error.writepost', 'bloglink', null, e.toString());
            bloglinkLogger.error(errorMessage);

            return new Status(Status.ERROR);
        }
    }

    return new Status(Status.OK);
};
