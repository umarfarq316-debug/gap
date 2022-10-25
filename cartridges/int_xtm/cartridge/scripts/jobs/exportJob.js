'use strict';
var Status = require('dw/system/Status');
var System = require('dw/system/System');
var Logger = require('dw/system/Logger');
var CustomObjectMgr = require('dw/object/CustomObjectMgr');
var Transaction = require('dw/system/Transaction');
var StringUtils = require('dw/util/StringUtils');
var xtmConfigurationsCO = 'xtmConfigurations';
var lastRunID = 'xtm_LastRun';
var xtmHelper = require('*/cartridge/scripts/helpers/xtmHelper');

/**
 *
 * Query all xtmConfigurations records and run the associated export jobs
 * @returns {Object} returns status
 *
 */
function runDeltaExport() {
    var TranslateManager = require('*/cartridge/scripts/helpers/XTMTranslateManager');
    try {
        var categoriesRecords = CustomObjectMgr.getAllCustomObjects(xtmConfigurationsCO);
        if (categoriesRecords) {
            while (categoriesRecords.hasNext()) {
                var categoriesCO = categoriesRecords.next();
                if (categoriesCO.custom.enabled) {
                    var jobLastRun = categoriesCO.custom[lastRunID];
                    var catList = categoriesCO.custom.categories;
                    var sourceLang = categoriesCO.custom.sourceLang;
                    var targetLang = categoriesCO.custom.targetLang;
                    var xtmTemplate = categoriesCO.custom.template;
                    var xtmCustomerId = categoriesCO.custom.xtmCustomerId;
                    var includeVariations = categoriesCO.custom.includeVariations;
                    var enableAutoTranslate = categoriesCO.custom.enableAutoTranslate;
                    var dueDate = categoriesCO.custom.dueDate;
                    var configType = categoriesCO.custom.configType;
                    var exporter = new TranslateManager(sourceLang);

                    if (configType === 'product' || !configType) {
                        exporter.runExport(catList, 'autoProduct', {
                            deltaDate: jobLastRun,
                            includeVariations: includeVariations,
                            enableAutoTranslate: enableAutoTranslate
                        });
                    } else {
                        var CatalogMgr = require('dw/catalog/CatalogMgr');
                        var categories = [];
                        var subCategories;
                        for (var i = 0; i < catList.length; i++) {
                            var categoryStr = catList[i];
                            var category = CatalogMgr.getCategory(categoryStr);
                            subCategories = xtmHelper.flattenCatalogTree(category, categories);
                        }
                        var mappedSubCategories = subCategories.map(function (el) {
                            return el.ID;
                        });
                        exporter.runExport(mappedSubCategories, 'autoCategory', {
                            deltaDate: jobLastRun
                        });
                    }

                    if (!exporter.fileName && exporter.objectCount === 0) {
                        Transaction.wrap(function () { //eslint-disable-line
                            categoriesCO.custom[lastRunID] = new Date();
                        });
                        Logger.warn('Configuration ' + categoriesCO.custom.name + ' has no objects to export!');
                        continue; //eslint-disable-line
                    }
                    var generateTranslationFile = exporter.fileName;

                    // Generate projectname
                    var projectName = 'automated_' + categoriesCO.custom.name + '_' + StringUtils.formatCalendar(System.getCalendar(), 'yyyyMMddHHmmssSSS');
                    // Run export to XTM
                    var requestObject = {
                        projectName: projectName,
                        sourceLanguage: sourceLang,
                        targetLanguages: targetLang.join(','),
                        callbackURL: dw.web.URLUtils.https(new dw.web.URLAction('XTMCallbacks-ProjectCallback', dw.system.Site.getCurrent().ID)).toString(), //eslint-disable-line
                        templateId: xtmTemplate,
                        customerId: xtmCustomerId,
                        dueDate: dueDate
                    };

                    requestObject.fileName = generateTranslationFile;
                    var xtmProjectService = require('*/cartridge/scripts/services/xtmProjectServiceInit').sendProject(requestObject);
                    var subFolder = 'export';
                    if (xtmProjectService.success) {
                        subFolder += '/' + JSON.parse(xtmProjectService.response).projectId;
                    }

                    exporter.archiveFile(exporter.fileName, exporter.type, subFolder);
                    Transaction.wrap(function () { //eslint-disable-line
                        categoriesCO.custom[lastRunID] = new Date();
                    });
                }
            }
        } else {
            Logger.warn('No categories configured for export!');
            return new Status(Status.ERROR, 'No categories configured for export!');
        }
    } catch (e) {
        Logger.error('Error in export XTM translations job execution. Trace: ' + e.message + e.stack);
        return new Status(Status.ERROR);
    }

    return new Status(Status.OK);
}

module.exports.runDeltaExport = runDeltaExport;
