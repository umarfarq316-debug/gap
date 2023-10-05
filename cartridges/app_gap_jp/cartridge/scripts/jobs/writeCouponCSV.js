var File = require("dw/io/File");
var FileReader = require("dw/io/FileReader");
var XMLStreamReader = require("dw/io/XMLStreamReader");
var XMLStreamConstants = require("dw/io/XMLStreamConstants");
var FileWriter = require("dw/io/FileWriter");
var CSVStreamWriter = require("dw/io/CSVStreamWriter");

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

module.exports = {
/**
 * Read XML file and write specific attributes in the csv file
 * @param {string} attributes - owning attributes that we need to write in the csv file
 */
    extractCoupons: function (parameters) {
        var attributes = parameters.attributes.split(",").map(value => value.trim());

        var file = getFile(parameters.ReadFolderLocation, parameters.FileName+ ".xml");
        var fileReader = new FileReader(file, "UTF-8");
        var xsr = new XMLStreamReader(fileReader);
        var fileCreation = true;

        while (xsr.hasNext()) {
            if (xsr.next() == XMLStreamConstants.START_ELEMENT) {
                var localElementName = xsr.getLocalName();
                if (attributes.includes(localElementName)) {

                    if (fileCreation) {
                        var CSVfile = getFile(parameters.WriteFolderLocation, parameters.FileName + ".csv");
                        var fileWriter = new FileWriter(CSVfile);
                        var csw = new CSVStreamWriter(fileWriter);
                        csw.writeNext("Coupons Code");
                        fileCreation = false;
                    }

                    var coupon = xsr.readElementText();
                    csw.writeNext(coupon);
                }
            }
        }

        csw.close();
        fileWriter.close();
        xsr.close();
        fileReader.close();
    }
};
