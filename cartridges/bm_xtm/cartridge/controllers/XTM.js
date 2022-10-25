/**
 * Main controller responsible for BM extensions
 *
 * @module  controllers/XTM
 */

'use strict';

var ISML = require('dw/template/ISML');
var Response = require('*/cartridge/scripts/utils/Response');
var Resource = require('dw/web/Resource');
var Transaction = require('dw/system/Transaction');
var Logger = require('dw/system/Logger');

var xtmHelper = require('*/cartridge/scripts/helpers/xtmHelper');

/**
 * checkJobStatus
 *
 */
function checkJobStatus() {
    ISML.renderTemplate('extensions/xtmJobStatus');
}

/**
 * getProjects
 *
 */
function getProjects() {
    var maxPageSize = 100;
    var current = request.httpParameterMap.current ? request.httpParameterMap.current.intValue : 1;
    var rowCount = request.httpParameterMap.rowCount ? request.httpParameterMap.rowCount.intValue : 10;
    var searchPhrase = request.httpParameterMap.searchPhrase ? request.httpParameterMap.searchPhrase.stringValue : '';
    var apiCallsCounter = 0;
    var projects = {
        current: current,
        rowCount: rowCount,
        rows: [],
        total: 0
    };
    var sortingRule = xtmHelper.getSortingRule();

    if (!searchPhrase.length) {
        xtmHelper.populateProjectRows(projects, current, rowCount, undefined, sortingRule);
        Response.json(projects);
    } else {
        while (projects.rows.length < rowCount) {
            apiCallsCounter++;

            xtmHelper.populateProjectRows(projects, 1 * apiCallsCounter, maxPageSize, function (project) {
                return (new String(project.id).indexOf(searchPhrase) > -1 || (project.name && project.name.toLowerCase().indexOf(searchPhrase.toLowerCase()) > -1)); //eslint-disable-line
            });
            if ((projects.total - (apiCallsCounter * maxPageSize)) <= (maxPageSize * -1)) {
                break;
            }
        }

        projects.total = projects.rows.length;
        Response.json(xtmHelper.formatSearchResults(projects, current, rowCount, sortingRule));
    }
}

/**
 * sendTranslation
 *
 */
function sendTranslation() {
    var templateResponse = xtmHelper.getTemplates();

    ISML.renderTemplate('extensions/xtmTranslate', {
        xtmTemplates: templateResponse.response ? JSON.parse(templateResponse.response) : [],
        warning: templateResponse.errMsg || null
    });
}

/**
 * submitTranslation
 *
 */
function submitTranslation() {
    var requestBody = JSON.parse(request.httpParameterMap.requestBodyAsString);    
    var subFolder = 'export';
    var requestObject = {
        projectName: requestBody.projectName,
        sourceLanguage: requestBody.sourceLanguage,
        targetLanguages: requestBody.targetLanguages.join(','),
        callbackURL: dw.web.URLUtils.https(new dw.web.URLAction('XTMCallbacks-ProjectCallback', dw.system.Site.getCurrent().ID)).toString(), //eslint-disable-line
        projectCallbackURL: requestBody.productType === 'library' ? dw.web.URLUtils.https(new dw.web.URLAction('XTMCallbacks-ProjectCallbackImages', dw.system.Site.getCurrent().ID)).toString() : '', //eslint-disable-line
        analysisCallbackURL: requestBody.productType === 'library' ? dw.web.URLUtils.https(new dw.web.URLAction('XTMCallbacks-ProjectCallbackAnalysis', dw.system.Site.getCurrent().ID)).toString() : '', //eslint-disable-line
        templateId: requestBody.xtmTemplate,
        customerId: requestBody.customerId,
        type: requestBody.productType,
        dueDate: requestBody.dueDate
    };

    var exporter = xtmHelper.createExport(requestBody.ids, 'default', requestBody.productType);
    if (!exporter || (exporter.fileName === null && exporter.objectCount === 0)) {
        Response.json({
            status: 'error',
            errMsg: 'Nothing to export'
        });
        return;
    }
    requestObject.fileName = exporter.fileName;

    var xtmProjectService = require('*/cartridge/scripts/services/xtmProjectServiceInit').sendProject(requestObject);
    if (xtmProjectService.success) {
        subFolder += '/' + JSON.parse(xtmProjectService.response).projectId;
    }
    exporter.archiveFile(exporter.fileName, exporter.type, subFolder);   

    Response.json({
        success: xtmProjectService.success,
        errMsg: xtmProjectService.errMsg
    });
}

/**
 * search function
 *
 */
function search() {
    var searchPhrase = request.httpParameterMap.searchPhrase;
    var sourceLang = request.httpParameterMap.sourceLang.stringValue ? request.httpParameterMap.sourceLang.stringValue : 'default';
    var current = request.httpParameterMap.current.intValue ? request.httpParameterMap.current.intValue : 1;
    var rowCount = request.httpParameterMap.rowCount.intValue ? request.httpParameterMap.rowCount.intValue : 10;
    var productResult = {
        rows: []
    };

    if (searchPhrase.isSubmitted()) {
        if (request.httpParameterMap.type.isSubmitted()) {
            if (request.httpParameterMap.type.stringValue === 'product') {
                productResult = xtmHelper.searchProduct(searchPhrase.stringValue, sourceLang);
            }
            if (request.httpParameterMap.type.stringValue === 'category') {
                productResult = xtmHelper.searchCategory(searchPhrase.stringValue, sourceLang);
            }
            if (request.httpParameterMap.type.stringValue === 'contentAsset') {
                productResult = xtmHelper.searchContentAsset(searchPhrase.stringValue, sourceLang);
            }
            if (request.httpParameterMap.type.stringValue === 'promotion') {
                productResult = xtmHelper.searchPromotions(searchPhrase.stringValue, sourceLang);
            }
            if (request.httpParameterMap.type.stringValue === 'contentSlot') {
                productResult = xtmHelper.searchSlots(searchPhrase.stringValue, sourceLang);
            }
            if (request.httpParameterMap.type.stringValue === 'shippingMethod') {
                productResult = xtmHelper.searchShippingMethods(searchPhrase.stringValue, sourceLang);
            }
            if (request.httpParameterMap.type.stringValue === 'paymentMethod') {
                productResult = xtmHelper.searchPaymentMethods(searchPhrase.stringValue, sourceLang);
            }
            if (request.httpParameterMap.type.stringValue === 'stores') {
                productResult = xtmHelper.searchStores(searchPhrase.stringValue, sourceLang);
            }
        }
    }

    Response.json(xtmHelper.formatSearchResults(productResult, current, rowCount, xtmHelper.getSortingRule()));
}

/**
 * Delete project
 *
 */
function deleteProject() {
    var body = JSON.parse(request.httpParameterMap.requestBodyAsString);
    var projectId = body.id ? body.id : null;
    var result = {
        success: false
    };

    if (projectId) {
        result = xtmHelper.deleteProject(projectId);
    }

    Response.json(result);
}

/**
 * Resend Project
 *
 */
function resendProject() {
    var body = JSON.parse(request.httpParameterMap.requestBodyAsString);
    var projectId = body.id ? body.id : null;
    var result = {
        success: false
    };

    if (projectId) {
        result = xtmHelper.resendProject(projectId);
    }

    Response.json(result);
}

/**
 * Set Auto Translate
 *
 */
function setAutoTranslate() {
    var requestBody = JSON.parse(request.httpParameterMap.requestBodyAsString);
    if (requestBody.productType === 'product') {
        var productIDs = requestBody.ids;

        for (var i = 0; i < productIDs.length; i++) {
            var productId = productIDs[i];
            var product = dw.catalog.ProductMgr.getProduct(productId); //eslint-disable-line
            Transaction.wrap(function () { //eslint-disable-line
                product.custom.xtmAlwaysTranslate = requestBody.action;
            });
        }
    }

    Response.json({
        success: true
    });
}

/**
 * Import Products
 *
 */
function importProducts() {
    xtmHelper.importTranslation();

    Response.json({
        status: 'success'
    });
}

/**
 * Show job configuration
 *
 */
function showJobConfig() {
    var templateResponse = xtmHelper.getTemplates();

    ISML.renderTemplate('extensions/xtmJobConfig', {
        xtmTemplates: JSON.parse(templateResponse.response)
    });
}

/**
 * Get job config
 *
 */
function getJobConfigs() {
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var current = request.httpParameterMap.current ? request.httpParameterMap.current.intValue : 1;
    var rowCount = request.httpParameterMap.rowCount ? request.httpParameterMap.rowCount.intValue : 10;
    var jobConfigs = CustomObjectMgr.getAllCustomObjects('xtmConfigurations');
    var configs = {
        current: 1,
        rowCount: 10,
        rows: [],
        total: jobConfigs.getCount()
    };

    while (jobConfigs.hasNext()) {
        var jobConfig = jobConfigs.next();
        var config = {
            id: jobConfig.custom.name,
            enabled: jobConfig.custom.enabled
        };
        configs.rows.push(config);
    }

    Response.json(xtmHelper.formatSearchResults(configs, current, rowCount));
}

/**
 * Get config
 *
 */
function getConfig() {
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var configId = request.httpParameterMap.id.stringValue;
    var jobConfig = CustomObjectMgr.getCustomObject('xtmConfigurations', configId);

    if (jobConfig) {
        var targetLangs = jobConfig.custom.targetLang;
        var configTargetLangs = [];

        for (var i = 0; i < targetLangs.length; i++) {
            var targetLang = targetLangs[i];
            configTargetLangs.push(targetLang);
        }

        var config = {
            id: jobConfig.custom.name,
            name: jobConfig.custom.name,
            sourceLang: jobConfig.custom.sourceLang,
            targetLang: configTargetLangs,
            template: jobConfig.custom.template,
            enabled: jobConfig.custom.enabled,
            customerId: jobConfig.custom.xtmCustomerId,
            includeVariations: jobConfig.custom.includeVariations,
            enableAutoTranslate: jobConfig.custom.enableAutoTranslate,
            categories: jobConfig.custom.categories.join(','),
            dueDate: jobConfig.custom.dueDate,
            configType: jobConfig.custom.configType,
            status: 'success'
        };
        Response.json(config);
    } else {
        Response.json({
            status: 'error',
            errMsg: 'Configuration not found'
        });
    }
}

/**
 * Create Config
 *
 */
function createConfig() {
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var body = JSON.parse(request.httpParameterMap.requestBodyAsString);
    var configId = body.id ? body.id : null;
    var jobConfig = CustomObjectMgr.getCustomObject('xtmConfigurations', configId);

    if (jobConfig) {
        Response.json({
            status: 'error',
            errMsg: 'Duplicated configuration ID'
        });
    } else {
        Transaction.wrap(function () {
            var newJobConfig = CustomObjectMgr.createCustomObject('xtmConfigurations', configId);
            newJobConfig.custom.sourceLang = body.sourceLanguage;
            newJobConfig.custom.targetLang = body.targetLanguages;
            newJobConfig.custom.template = body.xtmTemplate;
            newJobConfig.custom.enabled = body.enabled;
            newJobConfig.custom.includeVariations = body.includeVariations;
            newJobConfig.custom.enableAutoTranslate = body.enableAutoTranslate;
            newJobConfig.custom.categories = body.categories.replace(/ /g, '').split(',');
            newJobConfig.custom.xtmCustomerId = body.customerId;
            newJobConfig.custom.dueDate = body.dueDate ? body.dueDate : '';
            newJobConfig.custom.configType = body.configType;
        });

        Response.json({
            status: 'success'
        });
    }
}

/**
 * Update config
 *
 */
function updateConfig() {
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var body = JSON.parse(request.httpParameterMap.requestBodyAsString);
    var configId = body.id ? body.id : null;
    var jobConfig = CustomObjectMgr.getCustomObject('xtmConfigurations', configId);

    if (jobConfig) {
        Transaction.wrap(function () {
            jobConfig.custom.sourceLang = body.sourceLanguage;
            jobConfig.custom.targetLang = body.targetLanguages;
            jobConfig.custom.template = body.xtmTemplate;
            jobConfig.custom.enabled = body.enabled;
            jobConfig.custom.includeVariations = body.includeVariations;
            jobConfig.custom.enableAutoTranslate = body.enableAutoTranslate;
            jobConfig.custom.categories = body.categories.replace(/ /g, '').split(',');
            jobConfig.custom.xtmCustomerId = body.customerId;
            jobConfig.custom.configType = body.configType;
            jobConfig.custom.dueDate = body.dueDate;
        });
    }

    Response.json({
        status: 'success'
    });
}

/**
 * Delete config
 *
 */
function deleteConfig() {
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var body = JSON.parse(request.httpParameterMap.requestBodyAsString);
    var configId = body.id ? body.id : null;
    var jobConfig = CustomObjectMgr.getCustomObject('xtmConfigurations', configId);

    if (jobConfig) {
        Transaction.wrap(function () {
            CustomObjectMgr.remove(jobConfig);
        });
    }
    Response.json({
        status: 'success'
    });
}

/**
 * Enable config
 *
 */
function enableConfig() {
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var body = JSON.parse(request.httpParameterMap.requestBodyAsString);
    var configId = body.id ? body.id : null;
    var action = body.action;
    var jobConfig = CustomObjectMgr.getCustomObject('xtmConfigurations', configId);

    if (jobConfig) {
        Transaction.wrap(function () {
            jobConfig.custom.enabled = action;
        });
    }
    Response.json({
        status: 'success'
    });
}

/**
 * Image search controller
 */
function showImageSearch() {
    var errMsg = null;
    var folderTree;
    try {
        var fileHelper = require('*/cartridge/scripts/helpers/xtmFileHelper');
        folderTree = fileHelper.folderTree();
    } catch (e) {
        errMsg = Resource.msg('message.cannot.list.folder', 'translations', null) + e.message + e.stack;
    }
    ISML.renderTemplate('extensions/xtmImages', {
        folders: folderTree,
        warning: errMsg || null
    });
}

/**
 * Returns Folder navigation
 */
function getFolderNav() {
    var folderPath = request.httpParameterMap.folderPath.stringValue;
    var fileHelper = require('*/cartridge/scripts/helpers/xtmFileHelper');
    var folders = {};
    fileHelper.readDir(decodeURIComponent(folderPath), folders);
    ISML.renderTemplate('common/folderNav', {
        folders: folders
    });
}

/**
 * Returns images for a specific library folder
 */
function getImages() {
    var current = request.httpParameterMap.current ? request.httpParameterMap.current.intValue : 1;
    var rowCount = request.httpParameterMap.rowCount ? request.httpParameterMap.rowCount.intValue : 10;
    var folderName = request.httpParameterMap.folderName ? request.httpParameterMap.folderName.stringValue : '';
    var searchPhrase = request.httpParameterMap.folderName ? request.httpParameterMap.searchPhrase.stringValue : '';

    var files = require('*/cartridge/scripts/helpers/xtmFileHelper');
    var sortingRule = xtmHelper.getSortingRule();
    var data = {
        current: current,
        rowCount: rowCount,
        rows: [],
        total: 0
    };

    var errMsg = null;
    try {
        data.rows = files.listLibraryFolder(folderName, searchPhrase);
        Response.json(xtmHelper.formatSearchResults(data, current, rowCount, sortingRule));
    } catch (e) {
        errMsg = Resource.msg('message.cannot.list.folder', 'translations', null) + e.message + e.stack;
        Response.json({
            status: 'error',
            errMsg: errMsg
        });
    }
}

/**
 * Get template
 *
 */
function GetTemplate() {
    var customerId = request.httpParameterMap.id.stringValue;
    var requestedTemplates = xtmHelper.getTemplates(customerId);
    var globalTemplates = xtmHelper.getTemplates();

    Response.json({
        requestedTemplates: requestedTemplates,
        globalTemplates: globalTemplates,
        xtmCustomerName: request.httpParameterMap.xtmCustomerName.stringValue
    });
}

/**
 * Get project history
 *
 */
function ProjectHistory() {
    var projectId = request.httpParameterMap.projectId;
    var File = require('dw/io/File');
    var FileReader = require('dw/io/FileReader');

    var projectFolderLocation = File.IMPEX + File.SEPARATOR + 'src/xtm/archive/export' + File.SEPARATOR + projectId + File.SEPARATOR;
    var projectFolder = new File(projectFolderLocation);
    if (projectFolder.exists()) {
        var projectFile = new File(projectFolderLocation + projectFolder.list()[0]);

        var tempFolder = new File(projectFolderLocation + 'temp' + File.SEPARATOR);
        if (!tempFolder.exists()) {
            projectFile.unzip(tempFolder);
        }

        var unzippedFile = new File(projectFolderLocation + 'temp' + File.SEPARATOR + tempFolder.list()[0]);

        var fr = new FileReader(unzippedFile);
        var fileContent = fr.readString();
        var responseProject = {};

        try {
            var fileContentAsJSON = JSON.parse(fileContent);

            if (xtmHelper.isEmpty(fileContentAsJSON.data[0])) {
                responseProject = {
                    errorMsg: 'Empty file data.'
                };
            } else {
                responseProject = {
                    current: fileContentAsJSON.type,
                    rowCount: 10,
                    rows: fileContentAsJSON.data,
                    total: fileContentAsJSON.data.length
                };
            }
        } catch (error) {
            responseProject = {
                errorMsg: 'Empty file data.'
            };
        }
        fr.close();
        Response.json(responseProject);
    }
}

module.exports.ImportProducts = importProducts;
module.exports.ImportProducts.public = true;

module.exports.CheckJobStatus = checkJobStatus;
module.exports.CheckJobStatus.public = true;

module.exports.GetProjects = getProjects;
module.exports.GetProjects.public = true;

module.exports.SendTranslation = sendTranslation;
module.exports.SendTranslation.public = true;

module.exports.SubmitTranslation = submitTranslation;
module.exports.SubmitTranslation.public = true;

module.exports.Search = search;
module.exports.Search.public = true;

module.exports.DeleteProject = deleteProject;
module.exports.DeleteProject.public = true;

module.exports.ResendProject = resendProject;
module.exports.ResendProject.public = true;

module.exports.SetAutoTranslate = setAutoTranslate;
module.exports.SetAutoTranslate.public = true;

// Job Configuration
module.exports.ShowJobConfig = showJobConfig;
module.exports.ShowJobConfig.public = true;

module.exports.GetJobConfigs = getJobConfigs;
module.exports.GetJobConfigs.public = true;

module.exports.GetConfig = getConfig;
module.exports.GetConfig.public = true;

module.exports.CreateConfig = createConfig;
module.exports.CreateConfig.public = true;

module.exports.UpdateConfig = updateConfig;
module.exports.UpdateConfig.public = true;

module.exports.DeleteConfig = deleteConfig;
module.exports.DeleteConfig.public = true;

module.exports.EnableConfig = enableConfig;
module.exports.EnableConfig.public = true;

// Image Search
module.exports.ShowImages = showImageSearch;
module.exports.ShowImages.public = true;

module.exports.GetFolderNav = getFolderNav;
module.exports.GetFolderNav.public = true;

module.exports.GetImages = getImages;
module.exports.GetImages.public = true;

module.exports.GetTemplate = GetTemplate;
module.exports.GetTemplate.public = true;

module.exports.ProjectHistory = ProjectHistory;
module.exports.ProjectHistory.public = true;
