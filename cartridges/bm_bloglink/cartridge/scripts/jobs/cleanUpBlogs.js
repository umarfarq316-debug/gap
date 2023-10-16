'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

/**
 * Deletes all of the blogs in the site library.
 */

const ContentMgr = require('dw/content/ContentMgr');
const Logger = require('dw/system/Logger');
const File = require('dw/io/File');
const bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
const Status = require('dw/system/Status');
const Resource = require('dw/web/Resource');
const XMLIndentingStreamWriter = require('dw/io/XMLIndentingStreamWriter');
const FileWriter = require('dw/io/FileWriter');
const ContentSearchModel = require('dw/content/ContentSearchModel');
const Site = require('dw/system/Site');

/**
 * Clean Up Blogs: Deletes all content assets created from blogs from the site library.
 * @returns {string}
 * status
 */
exports.execute = function () {
    let BlogHelper = null;
    let OSFLicenseManager = null;
    try {
        OSFLicenseManager = require('*/cartridge/scripts/utils/osfLicenseManager');
        BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    } catch (e) {
        return new Status(Status.OK, null, Resource.msg('bloglink.not.available', 'bloglink', null));
    }
    let errorMessage = null;
    try {
        const license = OSFLicenseManager.getLicenseStatus('DWWPI');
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

    const preferences = BlogHelper.getPreferenceSettings();
    const isBloglinkEnabled = preferences.BlogLinkEnableProduct;
    if (!isBloglinkEnabled) {
        return new Status(Status.OK, null, Resource.msg('bloglink.not.enabled', 'bloglink', null));
    }

    const separator = File.SEPARATOR;
    const folderPath = File.IMPEX + separator + 'src' + separator + BlogHelper.static.cleanUpFolder;
    const folder = new File(folderPath);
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
    const libPath = folderPath + '/cleanup.xml';
    const libFile = new File(libPath);
    const writer = new FileWriter(libFile, 'UTF-8');
    const xsw = new XMLIndentingStreamWriter(writer);
    try {
        const baseFolder = ContentMgr.getFolder(BlogHelper.static.baseFolder);
        const apiContentSearchModel = new ContentSearchModel();
        apiContentSearchModel.setRecursiveFolderSearch(true);
        apiContentSearchModel.addRefinementValues('BlogLinkIsImported', '1');
        apiContentSearchModel.setFolderID(BlogHelper.static.baseFolder);
        apiContentSearchModel.search();
        const allContentAssets = apiContentSearchModel.content.asList();
        bloglinkLogger.info(Resource.msgf('cleanUpBlogs.content.assets', 'bloglink', null, allContentAssets.length));
        bloglinkLogger.info(Resource.msgf('cleanUpBlogs.folders', 'bloglink', null, baseFolder.subFolders.length));
        bloglinkLogger.info(Resource.msgf('cleanUpBlogs.writing.file', 'bloglink', null, libPath));
        xsw.setIndent('    ');
        xsw.writeStartDocument();
        xsw.writeStartElement('library');
        xsw.writeNamespace('xmlns', 'http://www.demandware.com/xml/impex/library/2006-10-31');
        const importLibraryId = BlogHelper.getLibraryId();
        if (importLibraryId !== Site.current.ID) {
            xsw.writeAttribute('library-id', importLibraryId);
        }
        bloglinkLogger.info(Resource.msg('cleanUpBlogs.writing.folders', 'bloglink', null));
        for (let i = 0; i < baseFolder.subFolders.length; i += 1) {
            let subFolder = baseFolder.subFolders[i];
            if (subFolder.custom.BlogLinkIsImported === 1) {
                xsw.writeStartElement('folder');
                xsw.writeAttribute('folder-id', baseFolder.subFolders[i].ID);
                xsw.writeAttribute('mode', 'delete');
                xsw.writeEndElement();
            }
        }
        bloglinkLogger.info(Resource.msg('cleanUpBlogs.writing.content.assets', 'bloglink', null));
        for (let i = 0; i < allContentAssets.length; i += 1) {
            let content = allContentAssets[i];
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
