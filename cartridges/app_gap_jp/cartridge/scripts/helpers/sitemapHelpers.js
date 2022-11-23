var File = require("dw/io/File");
var Site = require("dw/system/Site");
var Calendar = require("dw/util/Calendar");
var StringUtils = require("dw/util/StringUtils");

var archivePrefix = "archive";
var sitemapPrefix = "sitemaps";
var feedPrefix = "feeds";
var productPrefix = "products";
var fileNamePrefix = "customSitemap_";

var sitemapsPath = File.IMPEX + File.SEPARATOR + "src" + File.SEPARATOR + sitemapPrefix;
var sitemapsProductPath = sitemapsPath + File.SEPARATOR + productPrefix;
var sitemapsProductFeedPath = sitemapsProductPath + File.SEPARATOR + feedPrefix;
var sitemapsProductArchivePath = sitemapsProductPath + File.SEPARATOR + archivePrefix;
var archiveFolderPath = File.IMPEX + File.SEPARATOR + "src" + File.SEPARATOR + sitemapPrefix + File.SEPARATOR + archivePrefix;

var sitemapFolder = new File(sitemapsPath);
var sitemapProductFolder = new File(sitemapsProductPath);
var sitemapProductArchiveFolder = new File(sitemapsProductArchivePath);
var archiveFolder = new File(archiveFolderPath);
var feedsFolder = new File(sitemapsProductFeedPath);

/**
 * Returns last modified date for current sitemap object.
 * @param {Object} object object
 * @returns {String} lastModifiedDateString
 */
function getLastModifiedDate(object) {
    var lastModifiedDateString = StringUtils.formatCalendar(new Calendar(object.lastModified), "yyyy-MM-dd'T'hh:mm:ss");

    lastModifiedDateString = lastModifiedDateString + "+00:00";

    return lastModifiedDateString;
}

/**
 * Creates sitemaps folder in IMPEX.
 */
function createSitemapFolder() {
    if (!sitemapFolder.exists()) {
        sitemapFolder.mkdirs();
    }
}

/**
 * Creates a folder to generate a catalog XML file in IMPEX for the products which should be updated for 'siteMapIncluded' attributes.
 */
function createSitemapProductFolder() {
    if (!sitemapProductFolder.exists()) {
        sitemapProductFolder.mkdirs();
    }

    if (!sitemapProductArchiveFolder.exists()) {
        sitemapProductArchiveFolder.mkdirs();
    }

    if (!feedsFolder.exists()) {
        feedsFolder.mkdirs();
    }
}
/**
 * Archives sitemap XML files in IMPEX.
 */
function archiveSitemapFiles() {
    var collections = require("app_storefront_base/cartridge/scripts/util/collections");

    if (!archiveFolder.exists()) {
        archiveFolder.mkdirs();
    }

    if (sitemapFolder.exists() && sitemapFolder.isDirectory()) {
        var sitemapFiles = sitemapFolder.listFiles();

        collections.forEach(sitemapFiles, function (file) {
            if (!file.isDirectory()) {
                var fullPath = file.fullPath;
                var newArchivePath = sitemapPrefix + "/" + archivePrefix;
                var replacedPath = fullPath.replace(sitemapPrefix, newArchivePath);
                var newPath = new File(replacedPath);
                file.renameTo(newPath);
            }
        });
    }
}

/**
 * Returns file name as a full path of IMPEX.
 * @param {String} brand
 * @param {String} type
 * @param {Number} fileNameIndex
 * @returns {String} fileName
 */
function getFileName(brand, type, fileNameIndex) {
    var fileName = fileNamePrefix + Site.getCurrent().ID + "_" + brand + "_" + type +  ".xml";

    if (sitemapFolder.exists() && sitemapFolder.isDirectory()) {
        var currentPath = "";
        var listFiles = sitemapFolder.listFiles();

        for (var i = 0; i < listFiles.length; i++) {
            var currentFileName = listFiles[i].getName();
            var partOfName = fileNamePrefix + Site.getCurrent().ID + "_" + brand + "_" + type + "";

            if (listFiles[i] && listFiles[i].getFullPath().indexOf(".xml") > -1 && currentFileName.indexOf(partOfName) > -1) {
                currentPath = setExtendedFileName(brand, type);

                if (!empty(currentPath)) {
                    break;
                }
            }
        }

        if (!empty(currentPath)) {
            return currentPath;
        }
    }

    if (fileNameIndex > 0) {
        fileName = fileNamePrefix + Site.getCurrent().ID + "_" + brand + "_" + type + "_" + fileNameIndex + ".xml";
    }

    return sitemapsPath + File.SEPARATOR + fileName;
}

/**
 * Sets file names for splitted sitemap files in IMPEX.
 * @param {String} brand
 * @param {String} type
 * @returns {String} path - extended file name
 */
function setExtendedFileName(brand, type) {
    var name = "";
    var count = 1;
    var currentFile;

    do {
        name = sitemapsPath + File.SEPARATOR + fileNamePrefix + Site.getCurrent().ID + "_" + brand + "_" + type + "_" + count + ".xml";
        currentFile = new File(name);

        count++;
    } while (currentFile.exists());

    return name;
}

/**
 * Editing the string value with lower case and trim.
 * @param {String} item Current string variable
 * @returns {String} item -edited string value
 */
function getString(item) {
    return item.toString().toLowerCase().trim();
}

exports.getLastModifiedDate = getLastModifiedDate;
exports.createSitemapFolder = createSitemapFolder;
exports.getFileName = getFileName;
exports.archiveSitemapFiles = archiveSitemapFiles;
exports.createSitemapProductFolder = createSitemapProductFolder;
exports.getString = getString;
