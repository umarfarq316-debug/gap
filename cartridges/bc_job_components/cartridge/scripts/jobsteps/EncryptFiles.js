"use strict";

/**
 * @description Get the File from IMPEX/src and encrypt it.
 *
 * Job Parameters:
 * SourceFolder: String The local folder where to find files to encrypt.
 * FilePattern: String Input File pattern to search in source folder (default is  "^[\\w\-]{1,}\\.xml$" (*.xml)).
 * TargetFolder: String The local folder in which will be placed the encrypted files, relatively to IMPEX/.
 * RemoveSourceFolderAfterCompletion: Boolean Ask the script to remove the source folder after completion.
 * NoFileFoundStatus: String The status to fire when no files are found in
 */
var File = require("dw/io/File");
var Status = require("dw/system/Status");
var FileReader = require("dw/io/FileReader");
var StringUtils = require("dw/util/StringUtils");
var FileWriter = require("dw/io/FileWriter");
var Cipher = require("dw/crypto/Cipher");
var FileHelper = require("~/cartridge/scripts/file/FileHelper");
var StepUtil = require("~/cartridge/scripts/util/StepUtil");

/**
 * Iterate over the File length
 * @param {object} args - Job parameters as arguments
 * @returns {dw.system.Status}
 */
exports.run = function () {
    var args = arguments[0];

    try {
        var filePattern = args.FilePattern;
        var noFilesFoundStatus = args.NoFileFoundStatus;
        var removeSourceFolderAfterCompletion = args.RemoveSourceFolderAfterCompletion;
        var sourceFolder = StepUtil.replacePathPlaceholders(args.SourceFolder);
        var targetFolder = StepUtil.replacePathPlaceholders(args.TargetFolder);
        var isMandatoryParamMissed = [
            sourceFolder,
            targetFolder,
            args.hashKey,
            args.saltOrIV,
            args.transformation,
        ].some(function (param) {
            return empty(param);
        });

        if (isMandatoryParamMissed) {
            return new Status(Status.ERROR, "ERROR", "One or more mandatory parameters are missing.");
        }
        var relatedFolder = File.IMPEX + File.SEPARATOR + "src";
        var sourceDirStr =
            relatedFolder +
            (sourceFolder.charAt(0).equals(File.SEPARATOR) ? sourceFolder : File.SEPARATOR + sourceFolder);
        var targetDirStr =
            relatedFolder +
            (targetFolder.charAt(0).equals(File.SEPARATOR) ? targetFolder : File.SEPARATOR + targetFolder);
        var fileList = FileHelper.getFiles(sourceDirStr, filePattern);

        if (fileList.length === 0) {
            if (noFilesFoundStatus === "ERROR") {
                return new Status(Status.ERROR, "ERROR", "No files to encrypt.");
            }

            return new Status(Status.OK, "NO_FILE_FOUND", "No files to encrypt.");
        }

        for (var file in fileList) {
            var srcFile = new File(fileList[file]);
            var fileName = srcFile.getName();
            var fileReader = new FileReader(srcFile);
            var fileContent = fileReader.readString();
            var cipher = new Cipher();
            var hashKey = StringUtils.encodeBase64(args.hashKey);
            var saltKey = StringUtils.encodeBase64(args.saltOrIV);
            var encryptedFile = cipher.encrypt(fileContent, hashKey, args.transformation, saltKey, 0);
            var outputFile = new File(targetDirStr + File.SEPARATOR + fileName);
            var fileWriter = new FileWriter(outputFile);
            fileWriter.write(encryptedFile);

            if (args.afterProcessAction === "DELETE_FILE") {
                fileList[file].remove();
            } else if (args.afterProcessAction === "ARCHIVE_FILE") {
                var archivefilepath = relatedFolder + File.SEPARATOR + args.archiveFolder;
                var filepathFile = new File(archivefilepath);
                var renameFile = new File(archivefilepath + File.SEPARATOR + fileName);
                filepathFile.mkdirs();
                fileList[file].renameTo(renameFile);
            }

            fileReader.close();
            fileWriter.flush();
            fileWriter.close();
        }

        if (removeSourceFolderAfterCompletion === true) {
            FileHelper.removeFile(new File(sourceDirStr));
        }
    } catch (e) {
        return new Status(Status.ERROR, "ERROR", "Error occured while Encrypting file EncryptFile.js : " + e.message);
    }
};
