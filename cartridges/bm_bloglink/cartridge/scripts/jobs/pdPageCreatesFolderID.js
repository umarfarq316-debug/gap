'use strict';

const Logger = require('dw/system/Logger');
const bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
const FileReader = require('dw/io/FileReader');
const XMLStreamReader = require('dw/io/XMLStreamReader');
const XMLStreamConstants = require('dw/io/XMLStreamConstants');
const File = require('dw/io/File');
const XMLStreamWriter = require('dw/io/XMLStreamWriter');
const FileWriter = require('dw/io/FileWriter');
const ContentMgr = require('dw/content/ContentMgr');
const Site = require('dw/system/Site');
const Status = require('dw/system/Status');
const Resource = require('dw/web/Resource');

/**
 * Cleans the library file by removing special characters.
 * @param {string} inputFile - The input file path.
 * @param {string} exportedLibraryFileName - The exported library file name.
 */
function cleanLibraryFile(inputFile, exportedLibraryFileName) {
    try {
        const tempReader = new FileReader(inputFile, 'UTF-8');
        const tempWriter = new FileWriter(new File(File.IMPEX + File.SEPARATOR + 'src' + File.SEPARATOR + 'temp-' + exportedLibraryFileName));
        let line = tempReader.readLine();
        while (line !== null) {
            tempWriter.writeLine(line.replace(/&#\d{4,};/gim, ''));
            line = tempReader.readLine();
        }
        tempReader.close();
        tempWriter.close();
    } catch (error) {
        bloglinkLogger.error('Error in pdPageCreatesFolderID.js: ' + error);
    }
}

/**
 * Writes a folder element with custom attributes to the XML writer.
 * @param {XMLStreamWriter} xmlWriter - The XML writer object.
 * @param {Object} parsedData - The parsed data object.
 * @param {string} pdID - The pdID value.
 * @param {Object} library - The library object.
 */
function writeFolder(xmlWriter, parsedData, pdID, library) {
    if (!empty(parsedData) && !empty(parsedData.folderId)) {
        let folder = ContentMgr.getFolder(library, parsedData.folderId);
        if (!empty(folder)) {
            xmlWriter.writeStartElement('folder');
            xmlWriter.writeAttribute('folder-id', parsedData.folderId);
            xmlWriter.writeStartElement('parent');
            xmlWriter.writeCharacters(folder.parent.ID);
            xmlWriter.writeEndElement();
            xmlWriter.writeStartElement('custom-attributes');
            xmlWriter.writeStartElement('custom-attribute');
            xmlWriter.writeAttribute('attribute-id', 'BlogLinkPdFolderId');
            xmlWriter.writeCharacters(pdID);
            xmlWriter.writeEndElement();
            xmlWriter.writeEndElement();
            xmlWriter.writeEndElement();
        }
    }
}

/**
 * Gets the parse status based on the XML reader's local name.
 * @param {Object} parseStatus - The current parse status object.
 * @param {XMLStreamReader} xmlReader - The XML reader object.
 * @returns {Object} - The updated parse status object.
 */
function getParseStatus(parseStatus, xmlReader) {
    let newStatus = parseStatus;
    switch (xmlReader.getLocalName()) {
        case 'content':
            newStatus.isContent = true;
            newStatus.pdID = xmlReader.getAttributeValue(0);
            break;
        case 'type':
            if (newStatus.isContent) {
                let typeElement = xmlReader.readXMLObject();
                let type = typeElement.text().toString();
                if (type === 'page.bloglinkFolderLayout') {
                    newStatus.isCorrectType = true;
                }
            }
            break;
        case 'data':
            if (newStatus.isCorrectType) {
                let dataElement = xmlReader.readXMLObject();
                newStatus.data = dataElement.text().toString();
                newStatus.isCorrectType = false;
            }
            break;
        default:
            break;
    }
    return newStatus;
}

/**
* Generates a library file with custom attributes for category pages
* @param {Object} parameters - The parameters object
* @param {dw.system.StepExecution} stepExecution - The Step Execution object
 * @returns {dw.system.Status} - The status of the execution.
*/
exports.execute = function (parameters) {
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

    const exportedLibraryFileName = parameters.LibraryToProcessPath + '.xml';
    const generatedLibraryFileName = parameters.GeneratedLibraryPath + '.xml';

    let inputFile = new File(File.IMPEX + File.SEPARATOR + 'src' + File.SEPARATOR + exportedLibraryFileName);
    cleanLibraryFile(inputFile, exportedLibraryFileName);
    inputFile = new File(File.IMPEX + File.SEPARATOR + 'src' + File.SEPARATOR + 'temp-' + exportedLibraryFileName);

    const xmlReader = new XMLStreamReader(new FileReader(inputFile, 'UTF-8'));

    const outputFile = new File(File.IMPEX + File.SEPARATOR + 'src' + File.SEPARATOR + generatedLibraryFileName);
    const xmlWriter = new XMLStreamWriter(new FileWriter(outputFile, 'UTF-8'));

    let libraryID = BlogHelper.getLibraryId();
    xmlWriter.writeStartDocument();
    xmlWriter.writeStartElement('library');
    xmlWriter.writeNamespace('xmlns', 'http://www.demandware.com/xml/impex/library/2006-10-31');

    if (libraryID !== Site.current.ID) {
        xmlWriter.writeAttribute('library-id', libraryID);
    } else {
        libraryID = ContentMgr.PRIVATE_LIBRARY;
    }

    const library = ContentMgr.getLibrary(libraryID);

    let parseStatus = {
        isContent: false,
        isCorrectType: false,
        pdID: '',
        data: ''
    };

    while (xmlReader.hasNext()) {
        let eventType = xmlReader.next();
        try {
            if (eventType === XMLStreamConstants.START_ELEMENT) {
                parseStatus = getParseStatus(parseStatus, xmlReader);
            }
            if (!empty(parseStatus.data)) {
                let parsedData = JSON.parse(parseStatus.data);
                parseStatus.data = '';
                writeFolder(xmlWriter, parsedData, parseStatus.pdID, library);
            }
            if (eventType === XMLStreamConstants.END_ELEMENT && xmlReader.getLocalName() === 'content') {
                parseStatus.isContent = false;
            }
        } catch (error) {
            bloglinkLogger.error('Error in pdPageCreatesFolderID.js: ' + error);
        }
    }

    xmlWriter.writeEndDocument();
    xmlWriter.close();
    xmlReader.close();
    return new Status(Status.OK);
};
