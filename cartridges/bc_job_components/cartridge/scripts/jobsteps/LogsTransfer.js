var Logger = require("dw/system/Logger");
var ServiceMgr = require("~/cartridge/scripts/services/ServiceMgr");
var FileHelper = require("~/cartridge/scripts/file/FileHelper");
var Status = require("dw/system/Status");
var Calendar = require("dw/util/Calendar");
var StringUtils = require("dw/util/StringUtils");
var Site = require("dw/system/Site");
var WebDAVClient = require("dw/net/WebDAVClient");
var File = require("dw/io/File");

var customLogNames;

var logMaxAge;
var LOG_DIRECTORY = "Logs";

exports.run = function () {
    var args = arguments[0];
    //set the DIS connection credentials
    var PATH = args.WEBDAV_PATH;
    var USERNAME = args.WEBDAV_USERNAME;
    var PASSWORD = args.WEBDAV_PASSWORD;
    var numberOfFiles = args.NO_FILES;
    var MaxAge = args.LOG_MAX_AGE;
    var filePattern = args.FilePattern;

    //SFTP target details
    var serviceID = args.ServiceID;
    var targetFolder = args.TargetFolder;
    var privateKeyAlias = args.PrivateKeyAlias;
    var svc;
    var logDateCal = new Calendar();
    var webdavClient;

    if (!targetFolder && !numberOfFiles) {
        return new Status(Status.ERROR, "ERROR", "Required input parameters are missing");
    }

    Logger.info("Starting SFTP Upload Job Step...");

    if (empty(privateKeyAlias)) {
        svc = ServiceMgr.getFTPService(serviceID);
    } else {
        svc = ServiceMgr.getFTPServiceForSSH(serviceID, privateKeyAlias);
    }

    logDateCal.setTimeZone("GMT");
    logDateCal.add(14, 0 - MaxAge * 60000);

    var formattedlogMaxAge = StringUtils.formatCalendar(logDateCal, "MM/dd/YYYY hh:mm a");
    logMaxAge = new Date(formattedlogMaxAge);
    Logger.info("Log Max age..." + logMaxAge);

    //fetching the Log File name JSON from site preference
    try {
        customLogNames = Site.getCurrent().getCustomPreferenceValue("logFileNames");
    } catch (e) {
        Logger.info("Custom Preference not found" + e);
        return new Status(Status.ERROR, "ERROR", "Required custom preference is missing");
    }

    //Remove existing logs in the directory

    var logDirectory = File.IMPEX + File.SEPARATOR + LOG_DIRECTORY;
    var childFiles = FileHelper.getFiles(logDirectory, filePattern);

    if (childFiles.length > 0) {
        childFiles.forEach((file) => {
            var sourceFile = new File(file);
            FileHelper.removeFile(sourceFile);
        });
    }

    try {
        //create webDAV connection client
        webdavClient = new WebDAVClient(PATH, USERNAME, PASSWORD);
        var fileList = webdavClient.propfind("Logs");

        if (webdavClient.succeeded()) {
            //copy logs from production
            var status = copyLogFiles(fileList, webdavClient);
            if (status) {
                Logger.info("Connecting to SFTP Server...");

                //copy logs to SFTP server
                var result = copyFileToTargetSFTP(
                    svc,
                    privateKeyAlias,
                    "Logs/",
                    targetFolder,
                    numberOfFiles,
                    filePattern
                );
                if (result) {
                    return new Status(Status.OK, "OK", "Upload successful.");
                } else {
                    return new Status(Status.ERROR, "ERROR", "Uploading files failed.");
                }
            } else {
                Logger.info("copying files from Prod failed .... ");
            }
        }
    } catch (e) {
        Logger.error("[Log Transfer Failed #" + e.lineNumber + "] - " + e);
    }
    webdavClient.close();
};
/**
 Copy files to given folders based on file pattern
*/
function copyLogFiles(fileList, webdavClient) {
    Logger.info("copyLogFiles Start ...");
    var status = false;
    fileList.forEach((file) => {
        if (file.name.indexOf(".log") >= 0) {
            //check if the file name is present in the Given JSON
            if (fileValidate(file)) {
                Logger.info("copyLogFile -- FileName ..." + file.name);
                var filePath = file.path.substr("/on/demandware.servlet/webdav/Sites/".length);
                var name = createFileName(filePath.substr(5));
                var newName = "Logs/" + name + ".log";
                var dirs = filePath.substr(0, filePath.lastIndexOf("/"));
                var file2 = new File(File.IMPEX + "/" + newName);
                new File(File.IMPEX + "/" + dirs).mkdirs();
                status = webdavClient.getBinary(encodeURI(filePath), file2, WebDAVClient.MAX_GET_FILE_SIZE);
            }
        }
    });
    return status;
}
/**
 validates if first_part(tile 'blade') of File name is present in the file names array, if yes Returns True.
*/
function fileValidate(file) {
    var nameJson = JSON.parse(customLogNames);
    var nameArray = nameJson.logfilenames;
    var fileName = file.name;
    var bladeIndex = fileName.indexOf("blade");
    var logCreationDate = file.creationDate;
    var logCreationDateCal = new Calendar(logCreationDate);
    var formatlogDate = StringUtils.formatCalendar(logCreationDateCal, "MM/dd/YYYY hh:mm a");
    var logDate = new Date(formatlogDate);

    var status = false;
    if (bladeIndex > -1) {
        var nameComparator = fileName.substr(0, bladeIndex + 5);
        Logger.info("nameComparator ..."+nameComparator);
        if (nameArray.indexOf(nameComparator) >= 0 && logDate > logMaxAge) {
            status = true;
        }
    }
    return status;
}

function createFileName(fileName) {
    var bladeIndex = fileName.indexOf("blade");
    var newName = fileName.substr(0, bladeIndex + 8);
    var end = fileName.substr(fileName.length - 6, 2);
    return newName + "-" + end;
}

function copyFileToTargetSFTP(svc, privateKeyAlias, sourceFolder, targetFolder, transferList, filePattern) {
    var relatedFolder = File.IMPEX;
    var sourceDirStr = relatedFolder + (sourceFolder.charAt(0).equals(File.SEPARATOR) ? sourceFolder : File.SEPARATOR + sourceFolder);
    var fileList;
    fileList = FileHelper.getFiles(sourceDirStr, filePattern);
    if (fileList.length === 0) {
        return new Status(Status.OK, "NO_FILE_FOUND", "No files to upload.");
    }
    try {
        if (fileList.length > transferList) {
            fileList.splice(transferList, fileList.length - transferList);
        }
        svc.uploadFiles(fileList, targetFolder, "/archive", false);
        return true;
    } catch (e) {
        Logger.info("Failed to upload files." + e);
        return false;
    }
}
