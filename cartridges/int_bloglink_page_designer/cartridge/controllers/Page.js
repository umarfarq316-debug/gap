'use strict';

const cache = require('*/cartridge/scripts/middleware/cache');
const consentTracking = require('*/cartridge/scripts/middleware/consentTracking');
const pageMetaData = require('*/cartridge/scripts/middleware/pageMetaData');

const server = require('server');
server.extend(module.superModule);

/**
 * Page-Show : This end point will render a content asset in full storefront page
 * @name Base/Page-Show
 * @function
 * @memberof Page
 * @param {middleware} - cache.applyDefaultCache
 * @param {middleware} - consentTracking.consent
 * @param {querystringparameter} - cid - the id of the content asset to be displayed in a full page
 * @param {category} - non-sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.prepend('Show', cache.applyDefaultCache, consentTracking.consent, function (req, res, next) {
    const ContentMgr = require('dw/content/ContentMgr');
    const PageMgr = require('dw/experience/PageMgr');
    const URLUtils = require('dw/web/URLUtils');
    const Logger = require('dw/system/Logger');
    const bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');

    const page = PageMgr.getPage(req.querystring.cid);

    if (!empty(page)) {
        let articleID;
        let article;

        try {
            articleID = page.getAttribute('articleId');
            article = ContentMgr.getContent(articleID);
        } catch (e) {
            bloglinkLogger.error('Error retrieving article ID:', e);
        }

        if (!empty(article)) {
            res.setStatusCode(301);
            response.redirect(URLUtils.url('Page-Show', 'cid', articleID));
        }
    }
    next();
}, pageMetaData.computedPageMetaData);


module.exports = server.exports();
