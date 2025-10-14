var File = require("dw/io/File");
var FileReader = require("dw/io/FileReader");
var XMLStreamReader = require("dw/io/XMLStreamReader");
var XMLStreamConstants = require("dw/io/XMLStreamConstants");
var FileWriter = require("dw/io/FileWriter");
var CSVStreamWriter = require("dw/io/CSVStreamWriter");
var CSVStreamReader = require("dw/io/CSVStreamReader");
var Logger = require("dw/system/Logger");
var CustomObjectMgr = require("dw/object/CustomObjectMgr");
var Transaction = require("dw/system/Transaction");

/**
  * Get or create a file on impex
  * @param {string} folderName - owning the name of the folder
  * @param {string} fileName - owning the name of the file
  */

function getFile(folderName, fileName) {
    var exportFolder = folderName;
    var exportFileName = fileName;
    var assignmentFileName = exportFolder + File.SEPARATOR + exportFileName;
    var fullFilename = File.IMPEX + File.SEPARATOR + "src/" + assignmentFileName;
    var file = new File(fullFilename);
    return file;
}

/**
 * Reads the CSV just created and logs the data
 * @param {string} folderName - owning the name of the folder
 * @param {string} fileName - owning the name of the file
 */

function readCsvFile(folder, fileName) {
    var file = getFile(folder, fileName);

    if (!file.exists()) {
        throw new Error("CSV file not found at: " + file.getFullPath());
    }

    var reader = new FileReader(file, "UTF-8");
    var csvReader = new CSVStreamReader(reader);

    // Skip header
    csvReader.readNext();

    //Data reading starts from here
    var csvData = {};
    var row = csvReader.readNext();
    while (row) {
        var sourceCode = row[0] ? row[0].trim() : "";
        var destinationCode = row[1] ? row[1].trim() : "";
        if (sourceCode) {
            csvData[sourceCode] = destinationCode;
        }
        row = csvReader.readNext();
    }

    csvReader.close();
    reader.close();

    // Sync custom objects
    try {
        Transaction.wrap(function () {
            var allCustomObjects = CustomObjectMgr.getAllCustomObjects("RedirectMapping");

            while (allCustomObjects.hasNext()) {
                var obj = allCustomObjects.next();
                var sourceCode = obj.custom.sourceCode;

                if (!Object.prototype.hasOwnProperty.call(csvData, sourceCode)) {
                    CustomObjectMgr.remove(obj); // Remove if not in CSV
                }
            }

            // Create or update objects from CSV
            for (sourceCode in csvData) {
                var destinationCode = csvData[sourceCode];
                var customObj = CustomObjectMgr.getCustomObject("RedirectMapping", sourceCode);
                if (!customObj) {
                    customObj = CustomObjectMgr.createCustomObject("RedirectMapping", sourceCode);
                }
                customObj.custom.destinationCode = destinationCode;
            }
        });
    } catch (e) {
        Logger.error("Error syncing custom objects: " + e);
    }
}

/**
 * Read XML file and write specific attributes in the csv file
 * @param {string} attributes - owning attributes that we need to write in the csv file
 */
function extractRedirectUrls(parameters) {
    var attributes = parameters.attributes.split(",").map(value => value.trim());
    var xmlFile = getFile(parameters.ReadFolderLocation, parameters.FileName + ".xml");
    var fileReader = new FileReader(xmlFile, "UTF-8");
    var xsr = new XMLStreamReader(fileReader);

    var csvFile = getFile(parameters.WriteFolderLocation, parameters.FileName + ".csv");
    var fileWriter = new FileWriter(csvFile, "UTF-8");

    // Write BOM for Excel compatibility
    fileWriter.write("\uFEFF");

    var csw = new CSVStreamWriter(fileWriter);
    csw.writeNext(attributes);

    var sourceId = null;
    var destinationId = null;

    while (xsr.hasNext()) {
        var eventType = xsr.next();

        if (eventType === XMLStreamConstants.START_ELEMENT) {
            var elementName = xsr.getLocalName();

            if (elementName === "redirect-url") {
                sourceId = xsr.getAttributeValue(null, "source-id");
                destinationId = null;
            }

            if (elementName === "destination-id") {
                destinationId = xsr.readElementText();
            }
        }

        if (eventType === XMLStreamConstants.END_ELEMENT && xsr.getLocalName() === "redirect-url") {
            if (sourceId && destinationId) {
                csw.writeNext([sourceId, destinationId]);
            }
            sourceId = null;
            destinationId = null;
        }
    }

    csw.close();
    fileWriter.close();
    xsr.close();
    fileReader.close();

    readCsvFile(parameters.WriteFolderLocation, parameters.FileName + ".csv");
}

module.exports = {
    extractRedirectUrls: extractRedirectUrls
};
