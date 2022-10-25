'use strict';
var xtmOcapiHelper = require('*/cartridge/scripts/helpers/xtmOcapiHelper');
var File = require('dw/io/File');

var CatalogMgr = require('dw/catalog/CatalogMgr');
var ProductSearchModel = require('dw/catalog/ProductSearchModel');
var URLUtils = require('dw/web/URLUtils');
var Site = require('dw/system/Site');

/**
 * Create export file for xtm platform
 *
 * @param {Array} ids - List of object IDs for export
 * @param {string} sourceLang - Source language
 * @param {string} type - Type of the input objects
 * @returns {Object} exported object
 */
function createExport(ids, sourceLang, type) {
    var TranslateManager = require('*/cartridge/scripts/helpers/XTMTranslateManager');
    if (ids) {
        var exporter = new TranslateManager(sourceLang);
        exporter.runExport(ids, type);
        return exporter;
    }
    return null;
}

/**
 * Get sorting rule function
 * @returns {Object} sorting rule object
 */
function getSortingRule() {
    var sort = request.httpParameterMap.getParameterMap('sort');
    var sortingIterator = sort.getParameterNames().iterator();
    var sortingRule = {
        name: 'id',
        direction: 'desc'
    };
    while (sortingIterator.hasNext()) {
        var rule = sortingIterator.next();
        sortingRule = {
            name: rule.replace('[', '').replace(']', ''),
            direction: sort.get(rule) ? sort.get(rule).stringValue : null
        };
        break;
    }
    return sortingRule;
}

/**
 * Helper function to format the search results on the FE
 *
 * @param {Object} input - object to be formatted
 * @param {number} current - current page number
 * @param {number} count - current page count
 * @param {Object} sortingRule - sorting rule
 * @returns {number} sorting rule number (1/-1)
 */
function formatSearchResults(input, current, count, sortingRule) {
    var start = (current - 1) * count;
    var end = current * count;
    var rows = input.rows;

    if (sortingRule) {
        //eslint-disable-next-line
        rows = rows.sort(function (a, b) {
            if (sortingRule.direction === 'asc' && a[sortingRule.name] && b[sortingRule.name]) {
                return a[sortingRule.name].toLowerCase() >= b[sortingRule.name].toLowerCase() ? 1 : -1;
            }
            if (sortingRule.direction === 'desc' && a[sortingRule.name] && b[sortingRule.name]) {
                return a[sortingRule.name].toLowerCase() <= b[sortingRule.name].toLowerCase() ? 1 : -1;
            }
        });
    }

    return {
        current: current,
        rowCount: count,
        total: input.total || input.rows.length,
        rows: end === -1 ? rows.slice(start) : rows.slice(start, end),
        start: start,
        end: end
    };
}

/**
 *
 * Function to flatten category tree structure
 * and use it for search
 *
 * @param {dw.catalog.Category} category category to search
 * @param {Array} categories categories array to search
 * @returns {Array} categories array
 *
 */
function flattenCatalogTree(category, categories) {
    var subcategories = category.subCategories;
    for (var i = 0; i < subcategories.length; i++) {
        var subCategory = subcategories[i];
        if (subCategory.subCategories.length > 0) {
            flattenCatalogTree(subCategory, categories);
        } else {
            categories.push(subCategory);
        }
    }
    categories.push(category);

    return categories;
}

/**
 *
 * Function to process category sub-categories
 *
 * @param {Array} rows Rows array
 * @param {Array} processedCategories Processed categories
 * @param {dw.catalog.Category} category category to process
 * @returns {Array} Processed rows array
 */
function processCategoryResults(rows, processedCategories, category) {
    var subcategories = category.subCategories;
    for (var i = 0; i < subcategories.length; i++) {
        var subCategory = subcategories[i];
        if (subCategory.subCategories.length > 0) {
            processCategoryResults(rows, processedCategories, subCategory);
        } else if (processedCategories.indexOf(subCategory.ID) === -1) {
            rows.push({
                id: subCategory.getID(),
                name: subCategory.getDisplayName(),
                lastUpdated: subCategory.getLastModified(),
                lastTranslated: subCategory.custom.xtmLastTranslated || '',
                product_url: URLUtils.https(new dw.web.URLAction('Search-Show', Site.getCurrent().ID), new dw.web.URLParameter('cgid', subCategory.ID)).toString() //eslint-disable-line
            });
            processedCategories.push(subCategory.getID());
        }
    }
    if (processedCategories.indexOf(category.getID()) === -1) {
        rows.push({
            id: category.getID(),
            name: category.getDisplayName(),
            lastUpdated: category.getLastModified(),
            lastTranslated: category.custom.xtmLastTranslated || '',
            product_url: URLUtils.https(new dw.web.URLAction('Search-Show', Site.getCurrent().ID), new dw.web.URLParameter('cgid', category.ID)).toString() //eslint-disable-line
        });
        processedCategories.push(category.getID());
    }
    return rows;
}

/**
 * Helper function for search for a category by name or ID in the site catalog
 *
 * @param {string} queryString - search query string
 * @returns {Object} Search category result object
 *
 */
function searchCategory(queryString) {
    var result = {};
    result.rows = [];
    var processedCategories = [];

    if (queryString && queryString.length) {
        var siteCatalog = CatalogMgr.getSiteCatalog();
        var queryStringCat = CatalogMgr.getCategory(queryString);
        if (queryStringCat) {
            result.rows = processCategoryResults(result.rows, processedCategories, queryStringCat);
        } else if (siteCatalog) {
            var rootCategory = siteCatalog.getRoot();
            if (rootCategory) {
                var cats = [];
                var subCategories = rootCategory.subCategories;
                if (subCategories.length > 0) {
                    var flatten = flattenCatalogTree(rootCategory, cats);
                    for (var i = 0; i < flatten.length; i++) {
                        var category = flatten[i];
                        var categoryName = category.getDisplayName();
                        if ((categoryName && categoryName.toLowerCase().indexOf(queryString.toLowerCase()) > -1) ||
                            category.ID.toLowerCase().indexOf(queryString.toLowerCase()) > -1) {
                            result.rows = processCategoryResults(result.rows, processedCategories, category);
                        }
                    }
                }
            }
        }
    }
    return result;
}

/**
 * Helper function to search for a product by name or ID
 * @param {*} queryString - search query string
 * @returns {Object} Search product result object
 */
function searchProduct(queryString) {
    var result = {};
    result.rows = [];

    if (queryString && queryString.length) {
        var productSearchModel = new ProductSearchModel();

        productSearchModel.setSearchPhrase(queryString);
        productSearchModel.search();

        if (productSearchModel.count > 0) {
            var searchHits = productSearchModel.productSearchHits;

            while (searchHits.hasNext()) {
                var hit = searchHits.next();
                var product = hit.getProduct();
                result.rows.push({
                    id: product.getID(),
                    name: product.getName(),
                    lastUpdated: product.getLastModified(),
                    lastTranslated: product.custom.xtmLastTranslated || '',
                    alwaysTranslate: product.custom.xtmAlwaysTranslate,
                    product_url: URLUtils.https(new dw.web.URLAction('Product-Show', Site.getCurrent().ID), new dw.web.URLParameter('pid', product.ID)).toString() //eslint-disable-line
                });
            }
        }
    }
    return result;
}

/**
 * Helper function to search for a content asset by name or ID
 *
 * @param {*} queryString - content asset query string
 * @param {*} sourceLang - source language
 * @returns {Object} Search content asset result object
 **/
function searchContentAsset(queryString, sourceLang) {
    var result = {};
    result.rows = [];
    var cleanedQueryString = [];

    if (queryString && queryString.length) {
        queryString.split(',').forEach(function (param) {
            cleanedQueryString.push(param.trim());
        });
        var ContentMgr = require('dw/content/ContentMgr');
        var contentSearchResult;
        if (ContentMgr.getFolder(cleanedQueryString)) {
            contentSearchResult = xtmOcapiHelper.getFolderContentAssets(cleanedQueryString);
        } else {
            contentSearchResult = xtmOcapiHelper.getContentAsset(cleanedQueryString, sourceLang);
        }

        if (contentSearchResult && contentSearchResult.count > 0) {
            var searchHits = contentSearchResult.hits || contentSearchResult.data;

            searchHits.forEach(function (asset) {
                result.rows.push({
                    id: asset.id,
                    name: typeof asset.name === 'object' ? asset.name.default : asset.name,
                    lastUpdated: asset.last_modified || '',
                    lastTranslated: asset.c_xtmLastTranslated || ''
                });
            });
        }
    }

    return result;
}

/**
 *
 * Helper function to search for a promotion by name or id
 *
 * @param {string} queryString - promotion search query string
 * @param {string} sourceLang - source language
 * @returns {Object} Search promotions result object
 */
function searchPromotions(queryString, sourceLang) {
    var result = {};
    result.rows = [];

    if (queryString && queryString.length) {
        var promoSearchResult = xtmOcapiHelper.getPromotions(queryString);

        if (promoSearchResult.count > 0) {
            var searchHits = promoSearchResult.hits;
            searchHits.forEach(function (promo) {
                result.rows.push({
                    id: promo.id,
                    name: promo.name[sourceLang],
                    lastUpdated: promo.last_modified || '',
                    lastTranslated: promo.c_xtmLastTranslated || ''
                });
            });
        }
    }

    return result;
}

/**
 *
 * Helper function to search for a shipping methods by name or id
 *
 * @param {string} queryString - shipping method search query string
 * @returns {Object} Search shipping methods result object
 *
 */
function searchShippingMethods(queryString) {
    var result = {};
    result.rows = [];

    if (queryString && queryString.length) {
        var ShippingMgr = require('dw/order/ShippingMgr');
        var shippingMethods = ShippingMgr.getAllShippingMethods();
        if (shippingMethods.length > 0) {
            var rows = [];
            for (var i = 0; i < shippingMethods.length; i++) {
                var shippingMethod = shippingMethods[i];
                var shippingMethodName = shippingMethod.getDisplayName();
                if (shippingMethodName.toLowerCase().indexOf(queryString.toLowerCase()) > -1 ||
                    shippingMethod.ID.toLowerCase().indexOf(queryString.toLowerCase()) > -1) {
                    rows.push({
                        id: shippingMethod.getID(),
                        name: shippingMethodName,
                        lastUpdated: '',
                        lastTranslated: shippingMethod.custom.xtmLastTranslated || ''
                    });
                }
            }
            result.rows = rows;
        }
    }
    return result;
}

/**
 *
 * Helper function to search for a payment methods by name or id
 *
 * @param {string} queryString - payment methods search query string
 * @returns {Object} Search payment methods result object
 */
function searchPaymentMethods(queryString) {
    var result = {};
    result.rows = [];

    if (queryString && queryString.length) {
        var PaymentMgr = require('dw/order/PaymentMgr');
        var paymentMethods = PaymentMgr.getActivePaymentMethods();
        if (paymentMethods.length > 0) {
            var rows = [];
            for (var i = 0; i < paymentMethods.length; i++) {
                var paymentMethod = paymentMethods[i];
                var paymentMethodName = paymentMethod.getName();
                if ((paymentMethodName && paymentMethodName.toLowerCase().indexOf(queryString.toLowerCase()) > -1) ||
                    paymentMethod.ID.toLowerCase().indexOf(queryString.toLowerCase()) > -1) {
                    rows.push({
                        id: paymentMethod.getID(),
                        name: paymentMethodName,
                        lastUpdated: '',
                        lastTranslated: paymentMethod.custom.xtmLastTranslated || ''
                    });
                }
            }
            result.rows = rows;
        }
    }
    return result;
}

/**
 * Helper function to search for store by name or ID
 * @param {*} queryString - search query string
 * @returns {Object} Search stores result object
 */
function searchStores(queryString) {
    var result = {};
    result.rows = [];

    if (queryString && queryString.length) {
        var storeSearchResult = xtmOcapiHelper.getStores(queryString);

        if (storeSearchResult && storeSearchResult.count > 0) {
            var searchHits = storeSearchResult.hits;

            searchHits.forEach(function (store) {
                result.rows.push({
                    id: store.id,
                    name: typeof store.name === 'object' ? store.name.default : store.name
                });
            });
        }
    }

    return result;
}

/**
 * Helper function to search for a slot configuration by name or id
 *
 * @param {*} queryString - slot configuration query string
 * @returns {Object} Search slots result object
 *
 */
function searchSlots(queryString) {
    var result = {};
    result.rows = [];

    if (queryString && queryString.length) {
        var slotSearchResult = xtmOcapiHelper.getSlots(queryString);
        if (slotSearchResult.count > 0) {
            var searchHits = slotSearchResult.hits;

            searchHits.forEach(function (slotConfig) {
                if (slotConfig) {
                    var idSuffix = slotConfig.context_id ? slotConfig.context_id : 'xtmGlobal';
                    result.rows.push({
                        id: slotConfig.configuration_id + '_' + idSuffix,
                        configs: [],
                        slotId: slotConfig.slot_id,
                        context: slotConfig.context,
                        context_id: slotConfig.context_id,
                        name: slotConfig.description,
                        lastUpdated: slotConfig.last_modified,
                        lastTranslated: slotConfig.c_xtmLastTranslated
                    });
                }
            });
        }
    }

    return result;
}

/**
 *
 * Process custom objects for finished XTM jobs
 *
 */
function processFinishedJobs() {
    var CustomObjectMgr = require('dw/object/CustomObjectMgr');
    var customObjects = CustomObjectMgr.getAllCustomObjects('XTMTranslation');
    while (customObjects.hasNext()) {
        var customObject = customObjects.next();
        var requestObject = {
            projectId: customObject.custom.projectId ? customObject.custom.projectId : customObject.custom.jobId,
            jobId: customObject.custom.projectId ? customObject.custom.jobId : 'projectOnly',
            siteId: customObject.custom.siteId
        };
        var xtmProjectService;
        if (customObject.custom.projectType === 'library') {
            xtmProjectService = require('*/cartridge/scripts/services/xtmProjectServiceInit').getProjectFilesSoap(requestObject);
        } else {
            xtmProjectService = require('*/cartridge/scripts/services/xtmProjectServiceInit').getProjectFiles(requestObject);
        }

        if (xtmProjectService.success) {
            CustomObjectMgr.remove(customObject);
        }
    }
}

/**
 * Delete project in XTM
 * @param {string} projectId - project to be deleted
 * @returns {void} deletes project with selected id
 *
 */
function deleteProject(projectId) {
    return require('*/cartridge/scripts/services/xtmProjectServiceInit').deleteProject({
        id: projectId
    });
}

/**
 * Resend project to XTM
 * @param {string} projectId - project to be resend
 *  @returns {boolean} returns resend boolean status
 */
function resendProject(projectId) {
    if (projectId) {
        var CustomObjectMgr = require('dw/object/CustomObjectMgr');
        try {
            if (CustomObjectMgr.getCustomObject('XTMTranslation', projectId.toString())) {
                return {
                    success: false,
                    errMsg: 'Project already created for re-import in SFCC. Check XTM-DownloadAndImportFiles job log for additional details.'
                };
            }
            // eslint-disable-next-line
            dw.system.Transaction.wrap(function () {
                var xtmJobCustom = CustomObjectMgr.createCustomObject('XTMTranslation', projectId.toString());
                xtmJobCustom.custom.siteId = Site.getCurrent().ID;
            });
            xtmOcapiHelper.runJob('XTM-DownloadAndImportFiles');
        } catch (e) {
            dw.system.Logger.error('Exception while resending project. Error: ' + e.message + e.stack); // eslint-disable-line
            return {
                success: false,
                errMsg: 'Error while resending the project. Check project configuration'
            };
        }
    }

    return {
        success: true
    };
}

/**
 * Get list of templates from XTM
 * @param {string} customerId customer id
 * @returns {Object} Returns the templates for selected customerid.
 */
function getTemplates(customerId) {
    return require('*/cartridge/scripts/services/xtmProjectServiceInit').getTemplates(customerId);
}

/**
 * Helper function to populate project status list view
 * @param {Object} projects - returned projects from XTM
 * @param {number} page - page number
 * @param {number} rowCount - row count
 * @param {Function} filter - filter function for the results
 * @param {Object} sortingRule - sorting rule
 */
function populateProjectRows(projects, page, rowCount, filter, sortingRule) {
    var projectService = require('*/cartridge/scripts/services/xtmProjectServiceInit');
    var projectsResponse = projectService.getProjects({
        page: page,
        pageSize: rowCount
    });
    var parsedResponse = JSON.parse(projectsResponse.response);

    for (var i = 0; i < parsedResponse.length; i++) {
        var project = parsedResponse[i];
        if (typeof filter === 'undefined' || filter(project)) {
            var projectFolder = new File(File.IMPEX + File.SEPARATOR + 'src/xtm/archive/export' + File.SEPARATOR + project.id + File.SEPARATOR);
            var projectExist = false;

            if (projectFolder.list()) {
                for (var j = 0; j < projectFolder.list().length; j++) {
                    if (projectFolder.list()[j] !== 'temp') {
                        var projectFile = new File(File.IMPEX + File.SEPARATOR + 'src/xtm/archive/export' + File.SEPARATOR + project.id + File.SEPARATOR + projectFolder.list()[j]);
                        projectExist = projectFile.exists() ? true : false; //eslint-disable-line
                    }
                }
            }
            projects.rows.push({
                id: project.id.toString(),
                name: project.name,
                status: project.status,
                activity: project.activity,
                projectExist: projectExist
            });
        }
    }

    if (sortingRule) {
        //eslint-disable-next-line
        projects.rows.sort(function (a, b) {
            if (sortingRule.direction === 'asc') {
                return a[sortingRule.name] > b[sortingRule.name] ? 1 : -1;
            }
            if (sortingRule.direction === 'desc') {
                return a[sortingRule.name] < b[sortingRule.name] ? 1 : -1;
            }
        });
    }

    // eslint-disable-next-line
    projects.total = projectsResponse.count;
}

/**
 * Helper function to check if object has properties and values
 * @param {Object} obj - obj to check
 * @returns {boolean} returns if object is empty (true/false)
 */
function isEmpty(obj) {
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
        if (Object.hasOwnProperty.call(obj, keys[i])) {
            return false;
        }
    }
    return true;
}

module.exports.createExport = createExport;
module.exports.formatSearchResults = formatSearchResults;
module.exports.searchProduct = searchProduct;
module.exports.searchCategory = searchCategory;
module.exports.processFinishedJobs = processFinishedJobs;
module.exports.deleteProject = deleteProject;
module.exports.resendProject = resendProject;
module.exports.getTemplates = getTemplates;
module.exports.searchContentAsset = searchContentAsset;
module.exports.searchPromotions = searchPromotions;
module.exports.searchSlots = searchSlots;
module.exports.searchShippingMethods = searchShippingMethods;
module.exports.searchPaymentMethods = searchPaymentMethods;
module.exports.searchStores = searchStores;
module.exports.populateProjectRows = populateProjectRows;
module.exports.getSortingRule = getSortingRule;
module.exports.flattenCatalogTree = flattenCatalogTree;
module.exports.isEmpty = isEmpty;
