'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

/**
 * Imports a blog into the site.
 */

const File = require('dw/io/File');
const Logger = require('dw/system/Logger');
const bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
const Status = require('dw/system/Status');
const Resource = require('dw/web/Resource');

/**
 * Import Blog: Get external blog data and import into BM.
 * @returns {string}
 * status
 */
exports.execute = function () {
    let JobHelper = null;
    let BlogHelper = null;
    let OSFLicenseManager = null;
    try {
        OSFLicenseManager = require('*/cartridge/scripts/utils/osfLicenseManager');
        BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
        JobHelper = require('*/cartridge/scripts/helpers/jobHelper');
    } catch (e) {
        return new Status(Status.OK, null, Resource.msg('bloglink.not.available', 'bloglink', null));
    }
    let errorMessage = null;

    /**
    * Checks the license status of the OSF License Manager
    * @returns {dw.system.Status} - the status of the license check
    */
    function licenseCheck() {
        let hasValidLicense = true;
        try {
            const license = OSFLicenseManager.getLicenseStatus('DWWPI');
            if (!license.isValid) {
                errorMessage = Resource.msg('license.validation.result.invalid', 'bloglink', null);
                bloglinkLogger.error(errorMessage);

                hasValidLicense = false;
            }
        } catch (e) {
            errorMessage = Resource.msgf('license.validation.result.error', 'bloglink', null, e.toString());
            bloglinkLogger.error(errorMessage);

            hasValidLicense = false;
        }
        return hasValidLicense;
    }

    // Check license status
    if (!licenseCheck()) {
        return new Status(Status.ERROR);
    }

    const preferences = BlogHelper.getPreferenceSettings();
    const isBloglinkEnabled = preferences.BlogLinkEnableProduct;
    if (!isBloglinkEnabled) {
        return new Status(Status.OK, null, Resource.msg('bloglink.not.enabled', 'bloglink', null));
    }

    bloglinkLogger.info(Resource.msg('info.getting.blog.feeds', 'bloglink', null));
    const blogFeeds = BlogHelper.getBlogFeeds();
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

    let allFeeds = blogFeeds.wpReadyFeeds.concat(blogFeeds.mlReadyFeeds);
    let allPosts = [];

    for (let i = 0; i < allFeeds.length; i += 1) {
        let feedElement = allFeeds[i];
        let feedName = !empty(feedElement.locale) ? feedElement.name.replace(/\s/g, '-') + '-' + feedElement.locale : feedElement.name;
        let feedType = feedElement.type.toLowerCase();
        let doesUseApi = feedType === 'api';
        let lowerCaseFeedName = feedName.toLowerCase();
        let locale = feedElement.locale || 'default';
        let separator = File.SEPARATOR;
        let libPath = File.IMPEX + separator + 'src' + separator + lowerCaseFeedName + (doesUseApi ? '_upload_api.xml' : '_upload_rss.xml');
        let fileToImport = null;
        let posts = [];

        try {
            posts = doesUseApi ? JobHelper.getApiPosts(feedElement) : JobHelper.getPostsRSS(feedElement);
        } catch (e) {
            errorMessage = Resource.msgf('blog.error.getposts', 'bloglink', null, feedElement.url, e.toString());
            bloglinkLogger.error(errorMessage);

            return new Status(Status.ERROR);
        }

        try {
            bloglinkLogger.info(fileToImport);
            let lastFeedEXecution = false;
            if (i === allFeeds.length - 1) {
                lastFeedEXecution = true;
            }
            allPosts = allPosts.concat(posts);
            let postsInfo = {
                path: libPath,
                locale: locale,
                feedName: feedElement.name,
                lowerCaseFeedName: lowerCaseFeedName,
                lastFeedEXecution: lastFeedEXecution,
                isLocal: 0,
                IsImported: 1
            };
            bloglinkLogger.info(Resource.msg('info.writing.xml.file.to.import.posts', 'bloglink', null));
            JobHelper.writePostXml(posts, postsInfo, allPosts);
        } catch (e) {
            errorMessage = Resource.msgf('blog.error.writepost', 'bloglink', null, e.toString());
            bloglinkLogger.error(errorMessage);

            return new Status(Status.ERROR);
        }
    }

    return new Status(Status.OK);
};
