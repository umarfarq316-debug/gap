/* eslint linebreak-style: ["error", "windows"] */
'use strict';
var File = require('dw/io/File');
var Site = require('dw/system/Site');
var Logger = require('dw/system/Logger');

/**
 * Import translated file
 * @returns {boolean} returns status of import translation
 */
function importTranslation() {
    var inboxFolder = new File(File.IMPEX + File.SEPARATOR + 'src/xtm/import');
    if (!inboxFolder.exists()) {
        return false;
    }

    var files = inboxFolder.listFiles();
    var TranslateManager = require('*/cartridge/scripts/helpers/XTMTranslateManager');
    for (var i = 0; i < files.length; i++) {
        var file = new File(files[i].getFullPath());
        if (file.isFile() && file.name.indexOf('.zip') > -1 && file.name.indexOf(Site.getCurrent().ID) > -1) {
            var tmpDir = new File(inboxFolder.getFullPath() + File.SEPARATOR + 'tmpFolder_' + file.name.replace('.zip', ''));
            tmpDir.mkdirs();
            // Unzip file
            file.unzip(tmpDir);

            var importType = '';
            var exporter;
            var translationFolders = tmpDir.listFiles();
            for (var j = 0; j < translationFolders.length; j++) {
                var translationFolder = translationFolders[j];
                if (translationFolder.isDirectory()) {
                    // Folder name will be actually the locale
                    var locale = translationFolder.getName();
                    var translationFiles = translationFolder.listFiles();
                    for (var z = 0; z < translationFiles.length; z++) {
                        var translationFile = translationFiles[z];
                        if (translationFile.isFile() && translationFile.name.indexOf('.json') > -1) {
                            exporter = new TranslateManager(locale);
                            exporter.runImport(translationFile);
                            importType = exporter.type;
                            translationFile.remove();
                        }
                    }
                    translationFolder.remove();
                }
            }
            try {
                tmpDir.remove();
                exporter.archiveFile(file.getFullPath(), importType, 'import');
            } catch (e) {
                Logger.error('Cannot remove folder with name ' + tmpDir.getFullPath());
            }
        }
    }
    return true;
}


/**
 * Import image translated files
 * @returns {boolean} returns status of import images
 */
function importImages() {
    var inboxFolder = new File(File.IMPEX + File.SEPARATOR + 'src/xtm/import');
    if (!inboxFolder.exists()) {
        return false;
    }

    var files = inboxFolder.listFiles();
    var TranslateManager = require('*/cartridge/scripts/helpers/XTMTranslateManager');
    for (var i = 0; i < files.length; i++) {
        var file = new File(files[i].getFullPath());
        if (file.isFile() && file.name.indexOf('.zip') > -1 && file.name.indexOf(Site.getCurrent().ID) > -1) {
            var localesRegex = new RegExp('_locales-(.*[^\.zip])', 'gm'); //eslint-disable-line
            var regexMatchArray = localesRegex.exec(file.name);
            if (regexMatchArray && regexMatchArray.length > 1) {
                var locales = regexMatchArray[1];
                var localesArray = locales.split('-');
                var tempFolder = new File(inboxFolder.getFullPath() + File.SEPARATOR + 'tmpFolder_' + file.name.replace('.zip', ''));
                for (var k = 0; k < localesArray.length; k++) {
                    var locale = localesArray[k];
                    var tempLocaleFolder = new File(tempFolder.getFullPath() + File.SEPARATOR + locale);
                    tempLocaleFolder.mkdirs();
                    // Unzip file
                    file.unzip(tempLocaleFolder);
                }
                var importType = '';
                var exporter;
                var translationFolders = tempFolder.listFiles();
                for (var j = 0; j < translationFolders.length; j++) {
                    var translationFolder = translationFolders[j];
                    if (translationFolder.isDirectory()) {
                        // Folder name will be actually the locale
                        var folderLocale = translationFolder.getName();
                        var translationFiles = translationFolder.listFiles();
                        for (var z = 0; z < translationFiles.length; z++) {
                            var translationFile = translationFiles[z];
                            if (translationFile.isDirectory() && translationFile.path.indexOf('Library') > -1) {
                                exporter = new TranslateManager(folderLocale);
                                exporter.handleLibraryImport(translationFolder);
                                importType = 'Library';
                            }
                        }
                        translationFolder.remove();
                    }
                }
                try {
                    tempFolder.remove();
                    exporter.archiveFile(file.getFullPath(), importType, 'import');
                } catch (e) {
                    Logger.error('Cannot remove folder with name ' + tempFolder.getFullPath());
                }
            }
        }
    }
    return true;
}

module.exports.importTranslation = importTranslation;
module.exports.importImages = importImages;
