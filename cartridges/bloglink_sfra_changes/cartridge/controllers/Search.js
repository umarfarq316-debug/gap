/**
 * Controller for displaying folder content
 * @module controllers/Search
 */

'use strict';

/* Script Modules */
var server = require('server');
server.extend(module.superModule);
/**
 * Render the folder content
 * @param {Object} req request
 * @param {Object} res response
 * @param {function} next move to next middleware functions
 */

server.get('ShowContent', function (req, res, next) {
    var ContentMgr = require('dw/content/ContentMgr');
    var folderId = request.httpParameterMap.fdid.stringValue;
    var folder = ContentMgr.getFolder(folderId);

    res.render(folder.template, {
        fdid: folder.ID
    });
    next();
});

module.exports = server.exports();
