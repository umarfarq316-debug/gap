/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

/**
 * Creates Blog folder with refinements.
 */

'use strict';

const Logger = require('dw/system/Logger');
const bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
const Resource = require('dw/web/Resource');
const Status = require('dw/system/Status');
const File = require('dw/io/File');

/**
 * Create Blog folder with refinements.
 * @returns {string}
 * status
 */
exports.execute = function () {
    let JobHelper = null;
    let BlogHelper = null;
    try {
        JobHelper = require('*/cartridge/scripts/helpers/jobHelper');
        BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    } catch (e) {
        return new Status(Status.OK, null, Resource.msg('bloglink.not.available', 'bloglink', null));
    }

    const preferences = BlogHelper.getPreferenceSettings();
    const isBloglinkEnabled = preferences.BlogLinkEnableProduct;
    if (!isBloglinkEnabled) {
        return new Status(Status.OK, null, Resource.msg('bloglink.not.enabled', 'bloglink', null));
    }

    let errorMessage = null;
    const separator = File.SEPARATOR;
    const libPath = File.IMPEX + separator + 'src' + separator + 'BlogRoot_upload_api.xml';

    try {
        bloglinkLogger.info(Resource.msg('info.writing.base.folder', 'bloglink', null));
        bloglinkLogger.info(libPath);
        JobHelper.writeBaseFolderXml(libPath);
    } catch (e) {
        errorMessage = Resource.msgf('blog.error.writepost', 'bloglink', null, e.toString());
        bloglinkLogger.error(errorMessage);

        return new Status(Status.ERROR);
    }
    return new Status(Status.OK);
};
