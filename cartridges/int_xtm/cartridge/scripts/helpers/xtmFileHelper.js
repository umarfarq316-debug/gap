'use strict';

var File = require('dw/io/File');
var ContentMgr = require('dw/content/ContentMgr');

/**
 * List files in the Site library
 * @param {string} relativePath relative path string
 * @param {string} searchPhrase searchPhrase string
 * @returns {array} result array
 */
function listLibraryFolder(relativePath, searchPhrase) {
    var result = [];
    var directory = new File(relativePath);

    if (directory.exists()) {
        var fileInfos = directory.listFiles();
        // eslint-disable-next-line
        if (!empty(fileInfos)) { 
            for (var i = 0; i < fileInfos.length; i++) {
                var fileInfo = fileInfos[i];
                var fileInfoSO = {};
                if (!fileInfo.directory) {
                    var fileName = fileInfo.name;
                    // work around quota limitation
                    if (result.length < 20000) {
                        fileInfoSO.name = fileName;
                        fileInfoSO.size = new Number(fileInfo.length() / (1024 * 1024)).toFixed(2) + ' MB'; //eslint-disable-line
                        fileInfoSO.path = fileInfo.fullPath;
                        var fileNameSplitByDot = fileName.split('.');
                        fileInfoSO.format = fileNameSplitByDot[fileNameSplitByDot.length - 1];
                        if (searchPhrase && fileName && fileName.toLowerCase().indexOf(searchPhrase) !== -1) {
                            result.push(fileInfoSO);
                        } else if (!searchPhrase) {
                            result.push(fileInfoSO);
                        }
                    }
                }
            }
        }
        result.sort(sortFilesByName); //eslint-disable-line
    }
    return result;
}

/**
 * Read directory
 * @param {file} file File to check it's directory
 * @returns {boolean} returns if file is directory
 */
function filterFolders(file) {
    return file.isDirectory();
}

/**
 * Read directory
 * @param {folder} folder folders to read
 * @param {Object} obj object
 */
function readDir(folder, obj) {
    var directory = new File(folder);
    var directoryInfo = directory.listFiles(filterFolders);
    for (var i = 0; i < directoryInfo.length; i++) {
        var fileInfo = directoryInfo[i];
        if (fileInfo.isDirectory()) {
            // eslint-disable-next-line
            obj[fileInfo.name] = {
                id: 'xtm_' + require('dw/util/UUIDUtils').createUUID(),
                fullPath: fileInfo.getFullPath(),
                folderSize: fileInfo.listFiles(filterFolders).length
            };
        }
    }
}

/**
 * List folder tree
 * @param {Object} siteLibraryArg site library
 * @returns {Object} folder tree
 */
function folderTree(siteLibraryArg) {
    var locale = 'default';
    var siteLibrary = siteLibraryArg || ContentMgr.siteLibrary.ID;
    var libraryPath = ContentMgr.getLibrary(siteLibrary) ? siteLibrary : require('dw/system/Site').getCurrent().ID;
    var absolutePath = ['/LIBRARIES', libraryPath, locale].join('/');

    var folders = {};
    readDir(absolutePath, folders);
    return folders;
}

/**
 * Read directory
 * @param {folder} folder folder to read
 * @param {Object} obj object with configuration
 */
function readFiles(folder, obj) {
    var directory = new File(folder);
    var directoryInfo = directory.listFiles();
    for (var i = 0; i < directoryInfo.length; i++) {
        var fileInfo = directoryInfo[i];
        if (fileInfo.isDirectory()) {
            readFiles(fileInfo.getFullPath(), obj);
        } else {
            obj.push(fileInfo.getFullPath());
        }
    }
}
/**
 * Sort file alphabetically
 * @param {*} fileInfo1 First file information
 * @param {*} fileInfo2 Second file information
 * @returns {number} sorting rule num
 */
function sortFilesByName(fileInfo1, fileInfo2) {
    if (fileInfo1.name && fileInfo2.name) {
        if (fileInfo1.name > fileInfo2.name) {
            return 1;
        } else if (fileInfo1.name < fileInfo2.name) {
            return -1;
        }
        return 0;
    }
    return 0;
}

/**
 * Recursive remove folder, subfolders and files
 * @param {dw.io.File} directory Directory to remove/delete
 */
function removeDirectory(directory) {
    var directoryInfo = directory.listFiles();
    for (var i = 0; i < directoryInfo.length; i++) {
        var fileInfo = directoryInfo[i];
        if (fileInfo.isDirectory()) {
            removeDirectory(fileInfo);
        }
        fileInfo.remove();
    }
    directory.remove();
}

/**
 * Import library function
 * @param {string} locale selected locale
 * @param {dw.content.Folder} folder selected folder
 */
function importLibrary(locale, folder) {
    // eslint-disable-next-line
    var siteLibrary = siteLibrary || ContentMgr.siteLibrary.ID;
    var libraryPath = ContentMgr.getLibrary(siteLibrary) ? siteLibrary : require('dw/system/Site').getCurrent().ID;
    var absolutePath = ['/LIBRARIES', libraryPath, locale].join('/');
    var absoluteFile = new File(absolutePath);
    if (!absoluteFile.exists()) {
        absoluteFile.mkdirs();
    }
    var firstFolder = folder.listFiles(function (file) {
        return file.isDirectory();
    })[0];
    var files = [];
    readFiles(firstFolder.getFullPath(), files);
    files.forEach(function (file) {
        var fileName = file.replace(firstFolder.getFullPath(), '');
        var imageFile = new File(file);
        var newFile = new File(absolutePath + fileName);
        var pathToCreate = new File(newFile.fullPath.substring(0, newFile.fullPath.lastIndexOf('/') + 1));
        if (!pathToCreate.exists()) {
            pathToCreate.mkdirs();
        }
        if (newFile.exists()) {
            newFile.remove();
        }
        imageFile.copyTo(newFile);
    });

    removeDirectory(folder);
}
module.exports.listLibraryFolder = listLibraryFolder;
module.exports.folderTree = folderTree;
module.exports.removeDirectory = removeDirectory;
module.exports.importLibrary = importLibrary;
module.exports.readDir = readDir;
