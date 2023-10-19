/**
 * Controller for displaying folder content
 * @module controllers/Search
 */

'use strict';

/* Script Modules */
const server = require('server');
server.extend(module.superModule);

/**
* Renders the CMS page
* @param {Object} res - the response object
* @param {dw.object.Folder} folder - the folder object
* @param {string} folderId - the folder ID
*/
function renderCMS(res, folder, folderId) {
    const fdid = !empty(folder) ? folder.ID : folderId;
    res.render(folder.template || 'content/categoryLandingPage', {
        fdid: fdid
    });
}

/**
 * Render the folder content
 * @param {Object} req request
 * @param {Object} res response
 * @param {function} next move to next middleware functions
 */
server.get('ShowContent', function (req, res, next) {
    const PageMgr = require('dw/experience/PageMgr');
    const ContentMgr = require('dw/content/ContentMgr');
    const folderId = request.httpParameterMap.fdid.stringValue;
    const folder = ContentMgr.getFolder(folderId);
    if (!empty(folder) && !empty(folder.custom.BlogLinkPdFolderId)) {
        const page = PageMgr.getPage(folder.custom.BlogLinkPdFolderId);
        if (!empty(page) && page.isVisible()) {
            if (!page.hasVisibilityRules()) {
                res.cachePeriod = 168; // eslint-disable-line no-param-reassign
                res.cachePeriodUnit = 'hours'; // eslint-disable-line no-param-reassign
            }
            res.page(page.ID, {});
        } else {
            renderCMS(res, folder, folderId);
        }
    } else {
        renderCMS(res, folder, folderId);
    }
    next();
});

module.exports = server.exports();
