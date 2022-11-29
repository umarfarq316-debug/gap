"use strict";

/* Script Modules */
var File = require("dw/io/File");
var FileReader = require("dw/io/FileReader");
var FileWriter = require("dw/io/FileWriter");
var CSVStreamReader = require("dw/io/CSVStreamReader");
var XMLStreamWriter = require("dw/io/XMLStreamWriter");
var Calendar = require("dw/util/Calendar");
var StringUtils = require("dw/util/StringUtils");
var Logger = require("dw/system/Logger").getLogger("GapTech");
var Status = require("dw/system/Status");
var CatalogMgr = require("dw/catalog/CatalogMgr");

/**
* @description create directory if it does not exists
 * @param {String} path the directory path
 */
function createDirectoryIfNotExists(path) {
    if (!File(path).exists()) {
        File(path).mkdirs();
    }
}

/**
 * @description iterate each CSV entry as category id, fetches all category assignment to that category and write to xml file
 *              <category-assignment category-id="00000000000000000000000000000000" product-id="00000000000000000000000000000000"/>
 *
 * @param {Object} element {CSV entry}
 * @param {Object} XMLWriter {XMLWriter object}
 * @param {Number} index {element index}
 */
function writeOutputFile(element, XMLWriter, index) {
    try {
        var category = CatalogMgr.getCategory(element[0].replace(/"/g, ""));
        var categoryAssignments = category && category.getCategoryAssignments().iterator();
        var assignment = null;

        while (categoryAssignments && categoryAssignments.hasNext()) {
            assignment = categoryAssignments.next();

            // write xml node category-assignment
            XMLWriter.writeStartElement("category-assignment"); // begin xml node category-assignment
            XMLWriter.writeAttribute("category-id", assignment.category.ID);
            XMLWriter.writeAttribute("product-id", assignment.product.ID);
            XMLWriter.writeEndElement(); // end xml category-assignment
        }

    } catch (e) {
        Logger.error("Error in row no." + index + " in function writeOutputFile for category-assignment" + e.toString());
        throw e;
    }
}

/**
 * @description Entry function for the job
 *
 * @param {dw.system.PipelineDictionary} args
 * @returns
 */
function execute(parameters) {
    // Only run code if Step is not disabled
    if (!parameters.DisableStep) {
        try {
            var sourcePath = parameters.SourceFolder;
            var catalogID = parameters.CatalogID;
            var filePattern = parameters.FilePattern;
            var outputFileName = parameters.OutputFileName;
            var outputFolder = File.IMPEX + parameters.OutputFolder;
            var archivePath = File.IMPEX + sourcePath + File.SEPARATOR + "archive" + File.SEPARATOR;

            // Create output and archive folders if not exists
            createDirectoryIfNotExists(outputFolder);
            createDirectoryIfNotExists(archivePath);

            var directory = File(File.IMPEX + sourcePath);

            // If source folder is not provided, return with status OK
            // If source folder is provided, check if it exists
            // If source folder does not exist, return with status OK
            if (!directory || !directory.isDirectory()) {
                return new Status(Status.OK, "FOLDER_NOT_FOUND", "The path to the source folder is not provided.");
            }

            // Get all files in the source folder
            // Filter files by filePattern if provided
            var regExp = new RegExp(filePattern || "");
            var fileList = directory.listFiles(function filterFiles(file) {
                return !file.isDirectory() && regExp.test(file.name);
            });

            // check if the source directory contains files
            // If no files found, return with status OK
            if (fileList.isEmpty()) {
                Logger.info("File not found for source path: " + directory);
                return new Status(Status.OK, "FILE_NOT_FOUND", "No files found in the provided source folder.");
            }

            // If files found, process each file
            fileList.toArray().forEach(function processCSVFiles(file) {
                try {
                    var sourceFile = file.fullPath;
                    var fileReaderCSV = new FileReader(File(sourceFile), "UTF-8");
                    var CSVReader = new CSVStreamReader(fileReaderCSV, ",", "'", 1);
                    var date = StringUtils.formatCalendar(new Calendar(new Date()), "yyyyMMddHHmmss");
                    var outputXMLFile = outputFolder + File.SEPARATOR + outputFileName + date + ".xml";
                    var fileWriterXML = new FileWriter(File(outputXMLFile), "UTF-8");
                    var XMLWriter = new XMLStreamWriter(fileWriterXML);

                    var CSVData = CSVReader.readNext();

                    // Start writing xml file
                    XMLWriter.writeStartDocument("UTF-8", "1.0");
                    XMLWriter.writeStartElement("catalog"); // begin xml node catalog
                    XMLWriter.writeAttribute("xmlns", "http://www.demandware.com/xml/impex/catalog/2006-10-31");
                    XMLWriter.writeAttribute("catalog-id", catalogID);
                    var index = 1;

                    // Loop through each row of the csv file
                    while (CSVData) {
                        writeOutputFile(CSVData, XMLWriter, index);
                        CSVData = CSVReader.readNext();
                        index++;
                    }

                    XMLWriter.writeEndElement(); // end xml node catalog
                    XMLWriter.writeEndDocument(); // end file
                    CSVReader.close();
                    fileReaderCSV.close();
                    fileWriterXML.flush();
                    XMLWriter.close();
                    fileWriterXML.close();

                    // archive file after processing successfully
                    if (parameters.Archive) {
                        File(sourceFile).renameTo(File(archivePath + file.name));
                    }

                } catch (e) {
                    Logger.error("UnAssignProductsFromCategories: error in function processXMLFiles: EXCEPTION. Error message: " + e.toString());
                    throw e;
                }
            });
        } catch (e) {
            Logger.error("UnAssignProductsFromCategories: EXCEPTION. Error message: " + e.toString());
            return new Status(Status.ERROR, null, e.toString());
        }
    }

    return new Status(Status.OK);
}

exports.execute = execute;
