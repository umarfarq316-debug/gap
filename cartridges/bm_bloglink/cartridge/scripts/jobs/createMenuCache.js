'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

/**
 * Creates Blog folder with refinements.
 */

var Logger = require('dw/system/Logger');
var bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
var Resource = require('dw/web/Resource');
var Status = require('dw/system/Status');
var File = require('dw/io/File');

/**
 * Create Blog folder with refinements.
 * @returns {string}
 * status
 */
exports.execute = function () {
    var JobHelper = null;
    try {
        JobHelper = require('*/cartridge/scripts/helpers/jobHelper');
    } catch (e) {
        return new Status(Status.OK);
    }
    var errorMessage = null;
    var separator = File.SEPARATOR;
    var libPath = File.IMPEX + separator + 'src' + separator + 'Blog_cache_upload_api.xml';
    var fileToImport = null;

    try {
        bloglinkLogger.info(fileToImport);
        JobHelper.writeFoldersWithCache(libPath);
    } catch (e) {
        errorMessage = Resource.msgf('blog.error.writepost', 'bloglink', null, e.toString());
        bloglinkLogger.error(errorMessage);

        return new Status(Status.ERROR);
    }
    return new Status(Status.OK);
};
