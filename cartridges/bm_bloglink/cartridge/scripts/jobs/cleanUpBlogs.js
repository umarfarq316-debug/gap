'use strict';
/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

/**
 * Deletes all of the blogs in the site library.
 */

var ContentMgr = require('dw/content/ContentMgr');
var Logger = require('dw/system/Logger');
var File = require('dw/io/File');
var bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
var Status = require('dw/system/Status');
var Resource = require('dw/web/Resource');
var OSFLicenseManager = require('*/cartridge/scripts/utils/osfLicenseManager');
var XMLIndentingStreamWriter = require('dw/io/XMLIndentingStreamWriter');
var FileWriter = require('dw/io/FileWriter');
var ContentSearchModel = require('dw/content/ContentSearchModel');
var Site = require('dw/system/Site');

/**
 * Clean Up Blogs: Deletes all content assets created from blogs from the site library.
 * @returns {string}
 * status
 */
exports.execute = function () {
    var BlogHelper = null;
    try {
        BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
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
    var separator = File.SEPARATOR;
    var folderPath = File.IMPEX + separator + 'src' + separator + BlogHelper.static.cleanUpFolder;
    var folder = new File(folderPath);
    try {
        if (!folder.exists()) {
            folder.mkdir();
            bloglinkLogger.info(Resource.msgf('created.folder', 'bloglink', null, folderPath));
        }
    } catch (e) {
        errorMessage = Resource.msgf('cleanUpBlogs.folder.create.error', 'bloglink', null, e.toString());
        bloglinkLogger.error(errorMessage);
        return new Status(Status.ERROR);
    }
    var libPath = folderPath + '/cleanup.xml';
    var libFile = new File(libPath);
    var writer = new FileWriter(libFile, 'UTF-8');
    var xsw = new XMLIndentingStreamWriter(writer);
    try {
        var baseFolder = ContentMgr.getFolder(BlogHelper.static.baseFolder);
        var apiContentSearchModel = new ContentSearchModel();
        apiContentSearchModel.setRecursiveFolderSearch(true);
        apiContentSearchModel.addRefinementValues('BlogLinkIsImported', '1');
        apiContentSearchModel.setFolderID(BlogHelper.static.baseFolder);
        apiContentSearchModel.search();
        var allContentAssets = apiContentSearchModel.content.asList();
        bloglinkLogger.info(Resource.msgf('cleanUpBlogs.content.assets', 'bloglink', null, allContentAssets.length));
        bloglinkLogger.info(Resource.msgf('cleanUpBlogs.folders', 'bloglink', null, baseFolder.subFolders.length));
        bloglinkLogger.info(Resource.msgf('cleanUpBlogs.writing.file', 'bloglink', null, libPath));
        var preferences = Site.current.getPreferences().custom;
        var importLibraryId = preferences.BlogLinkImportLibraryId;
        xsw.setIndent('    ');
        xsw.writeStartDocument();
        xsw.writeStartElement('library');
        xsw.writeNamespace('xmlns', 'http://www.demandware.com/xml/impex/library/2006-10-31');
        if (importLibraryId) {
            xsw.writeAttribute('library-id', importLibraryId);
        }
        bloglinkLogger.info(Resource.msg('cleanUpBlogs.writing.folders', 'bloglink', null));
        for (let i = 0; i < baseFolder.subFolders.length; i++) {
            var subFolder = baseFolder.subFolders[i];
            if (subFolder.custom.BlogLinkIsImported === 1) {
                xsw.writeStartElement('folder');
                xsw.writeAttribute('folder-id', baseFolder.subFolders[i].ID);
                xsw.writeAttribute('mode', 'delete');
                xsw.writeEndElement();
            }
        }
        bloglinkLogger.info(Resource.msg('cleanUpBlogs.writing.content.assets', 'bloglink', null));
        for (let i = 0; i < allContentAssets.length; i++) {
            var content = allContentAssets[i];
            xsw.writeStartElement('content');
            xsw.writeAttribute('content-id', content.ID);
            xsw.writeAttribute('mode', 'delete');
            xsw.writeEndElement();
        }
        xsw.writeEndElement();
    } catch (e) {
        bloglinkLogger.error(e);
    } finally {
        xsw.close();
        writer.close();
        bloglinkLogger.info(Resource.msg('cleanUpBlogs.finished', 'bloglink', null));
    }
    return new Status(Status.OK);
};
