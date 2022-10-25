'use strict';
var Calendar = require('dw/util/Calendar');
var ProductSearchModel = require('dw/catalog/ProductSearchModel');
var File = require('dw/io/File');
var FileWriter = require('dw/io/FileWriter');
var FileReader = require('dw/io/FileReader');
var StringUtils = require('dw/util/StringUtils');
var Site = require('dw/system/Site');
var System = require('dw/system/System');
var xtmOcapiHelper = require('*/cartridge/scripts/helpers/xtmOcapiHelper');

var currentSite = Site.getCurrent();

/**
 * XTMTranslateManager
 * @param {string} locale locale
 */
function XTMTranslateManager(locale) {
    this.ocapiToken = null;
    this.locale = locale;
    this.logger = dw.system.Logger.getLogger('XTMCatalogMgr', 'XTMCatalogMgr'); //eslint-disable-line
    this.includeVariations = false;
    this.enableAutoTranslate = false;
    this.runDeltaExport = true;
    this.type = '';
    this.fromDate = null;
    this.writter = null;
    this.fileName = null;
    this.objectCount = 0;
    this.productSearchModel = new ProductSearchModel();
}

XTMTranslateManager.prototype = {
    /**
     * Import entities using a file
     *
     * @param {dw.io.File} file File object with objects
     */
    runImport: function (file) {
        this.verifyToken();
        this.handleImport(file, this.locale);
    },
    /**
     * Export list of products
     *
     * @param {array} plist Comman separater list of products to export
     */
    runListExport: function (plist) {
        request.setLocale(this.locale);
        this.type = 'Product';
        this.handleBeginExport();
        this.handleProductList(plist);
        this.handleEndExport();
    },
    runExport: function (objectList, type, params) {
        if (type === 'autoProduct') {
            this.runProductExport(objectList, params.deltaDate, params.includeVariations, params.enableAutoTranslate);
        } else if (type === 'autoCategory') {
            this.runCategoryExport(objectList, params.deltaDate);
        } else if (type === 'category') {
            this.runTranslationCategoryExport(objectList);
        } else if (type === 'contentAsset') {
            this.runContentAssetExport(objectList);
        } else if (type === 'promotion') {
            this.runPromotionExport(objectList);
        } else if (type === 'contentSlot') {
            this.runContentSlotExport(objectList);
        } else if (type === 'shippingMethod') {
            this.runShippingMethodsExport(objectList);
        } else if (type === 'paymentMethod') {
            this.runPaymentMethodsExport(objectList);
        } else if (type === 'product') {
            this.runListExport(objectList);
        } else if (type === 'library') {
            this.runLibraryExport(objectList);
        } else if (type === 'stores') {
            this.runStoresExport(objectList);
        } else {
            this.logger.error('Export type ' + type + ' is not configured!');
        }
    },
    /**
     * Bulk export of products
     *
     * @param {array} categoryIds Category ids to export
     * @param {string} deltaDate Date to export products from
     * @param {string} includeVariations Flag to include/exclude variation products in the export
     * @param {boolean} enableAutoTranslate enable auto translate
     */
    runProductExport: function (categoryIds, deltaDate, includeVariations, enableAutoTranslate) {
        request.setLocale(this.locale);
        this.type = 'Product';
        this.fromDate = deltaDate;
        this.includeVariations = includeVariations;
        this.enableAutoTranslate = enableAutoTranslate;
        this.handleBeginExport();
        this.handleProducts(categoryIds);
        this.handleEndExport();
    },
    /**
     * Export category objects
     *
     * @param {array} categoryIds List of categories to expot
     * @param {string} deltaDate Date to export products from
     */
    runCategoryExport: function (categoryIds, deltaDate) {
        request.setLocale(this.locale);
        this.type = 'Category';
        this.fromDate = deltaDate;
        this.handleBeginExport();
        this.handleCategories(categoryIds);
        this.handleEndExport();
    },
    /**
     * Export category objects
     *
     * @param {array} categoryIds List of categories to expot
     */
    runTranslationCategoryExport: function (categoryIds) {
        request.setLocale(this.locale);
        this.type = 'Category';
        this.handleBeginExport();
        this.handleCategories(categoryIds);
        this.handleEndExport();
    },
    /**
     * Export content assets
     *
     * @param {array} assetIds List of content asset IDs to export
     */
    runContentAssetExport: function (assetIds) {
        request.setLocale(this.locale);
        this.type = 'ContentAsset';
        this.handleBeginExport();
        this.handleContentAssets(assetIds);
        this.handleEndExport();
    },
    /**
     * Export promotion objects
     *
     * @param {array} promoIds List of promotion ids to export
     */
    runPromotionExport: function (promoIds) {
        request.setLocale(this.locale);
        this.type = 'Promotion';
        this.handleBeginExport();
        this.handlePromotions(promoIds);
        this.handleEndExport();
    },
    /**
     * Export content slot configurations
     *
     * @param {array} configIds List of content slot configuration ids
     */
    runContentSlotExport: function (configIds) {
        request.setLocale(this.locale);
        this.type = 'ContentSlot';
        this.handleBeginExport();
        this.handleContentSlots(configIds);
        this.handleEndExport();
    },
    /**
     * Export content slot configurations
     *
     * @param {array} configIds List of content slot configuration ids
     */
    runShippingMethodsExport: function (configIds) {
        request.setLocale(this.locale);
        this.type = 'ShippingMethod';
        this.handleBeginExport();
        this.handleShippingMethods(configIds);
        this.handleEndExport();
    },
    /**
     * Export payment methods configuration
     *
     * @param {array} configIds List of content slot configuration ids
     */
    runPaymentMethodsExport: function (configIds) {
        request.setLocale(this.locale);
        this.type = 'PaymentMethod';
        this.handleBeginExport();
        this.handlePaymentMethods(configIds);
        this.handleEndExport();
    },
    /**
     * Export library files
     *
     * @param {array} fileIds List of files to be exported
     */
    runLibraryExport: function (fileIds) {
        request.setLocale(this.locale);
        this.type = 'Library';
        var File = require('dw/io/File'); //eslint-disable-line
        var uuid = require('dw/util/UUIDUtils').createUUID();

        // TMP Folder for copying the files
        var tmpFolder = new File('/Impex/src/xtm/tmp' + File.SEPARATOR + uuid + '_Library');
        if (!tmpFolder.exists()) {
            tmpFolder.mkdirs();
        }

        fileIds.forEach(function (filepath) {
            // Get exportable file name
            var xFile = new File(filepath);
            // Get filepath without the locale
            var xFilepath = filepath.substring(filepath.indexOf('/default/') + 8);
            // Tmp file path
            var copyFile = new File(tmpFolder.getFullPath() + xFilepath);

            // Get folder path only
            var copyPath = new File(copyFile.getFullPath().substring(0, copyFile.getFullPath().lastIndexOf('/')));

            // Create full path if doesnt exist
            if (!copyPath.exists()) {
                copyPath.mkdirs();
            }

            // Copy selected file to tmp folder
            xFile.copyTo(copyFile);
        });

        // Prepare export zip
        var exportFolder = new File(File.IMPEX + File.SEPARATOR + 'src/xtm/export' + File.SEPARATOR);
        if (!exportFolder.exists()) {
            exportFolder.mkdirs();
        }

        var tempFileName = 'xtm_export_' + Site.getCurrent().ID + '_' + StringUtils.formatCalendar(System.getCalendar(), 'yyyyMMddHHmmssSSS') + '.zip';
        var tmpFile = new File(exportFolder.getFullPath() + tempFileName);
        tmpFolder.zip(tmpFile);
        this.fileName = tmpFile.getFullPath();

        // Empty tmp folder
        require('*/cartridge/scripts/helpers/xtmFileHelper').removeDirectory(tmpFolder);
    },

     /**
     * Export store configurations
     *
     * @param {array} storeIds List of store configuration ids
     */
    runStoresExport: function (storeIds) {
        request.setLocale(this.locale);
        this.type = 'Stores';
        this.handleBeginExport();
        this.handleStores(storeIds);
        this.handleEndExport();
    },

    /**
     * Handles export file creation and initial checks
     */
    handleBeginExport: function () {
        var exportFolder = new File(File.IMPEX + File.SEPARATOR + 'src/xtm/export' + File.SEPARATOR);
        if (!exportFolder.exists()) {
            exportFolder.mkdirs();
        }
        var tempFileName = 'xtm_export_' + Site.getCurrent().ID + '_' + StringUtils.formatCalendar(System.getCalendar(), 'yyyyMMddHHmmssSSS') + '.json';
        var tmpFile = new File(exportFolder.getFullPath() + tempFileName);

        this.fileName = tmpFile.getFullPath();

        var fw = new FileWriter(tmpFile);
        this.writter = fw;
        this.writter.write('{ "type": "' + this.type + '", "data": [');
    },
    /**
     * Finish export file and closes file writer
     */
    handleEndExport: function () {
        this.writter.write(']}');
        this.writter.close();
        if (this.objectCount === 0) {
            var fileToRemove = new File(this.fileName);
            fileToRemove.remove();
            this.fileName = null;
        }
    },
    /**
     * Handle single category export
     *
     * @param {Object} category Category object to export
     */
    handleCategory: function (category) {
        if (category == null || !category.isOnline()) {
            return;
        }

        for (var i = 0; i < category.subCategories.length; i++) {
            var cat = category.subCategories[i];
            this.handleCategory(cat);
        }
    },
    /**
     * Handle product list export
     *
     * @param {array} products Comma separate list of products to export
     */
    handleProductList: function (products) {
        var ProductMgr = require('dw/catalog/ProductMgr');
        this.logger.info('Handle product list [' + products.join(',') + ' with ' + products.length + ' products.');
        for (var i = 0; i < products.length; i++) {
            var productId = products[i];
            var p = ProductMgr.getProduct(productId);
            if (p) {
                this.handleObject(p);
                if (products.length > 1 && i !== (products.length - 1)) {
                    this.writter.write(',');
                }
            }
        }
    },
    /**
     * Handle products export by category
     *
     * @param {array} categoryList List of category objects
     */
    handleProducts: function (categoryList) {
        // do search and handle products (and assignements)
        // when we encounter a new master we call handleMaster
        for (var i = 0; i < categoryList.length; i++) {
            var CatalogMgr = require('dw/catalog/CatalogMgr');
            var categoryId = categoryList[i];
            var category = CatalogMgr.getCategory(categoryId);
            if (category) {
                // search for available products
                this.productSearchModel.setCategoryID(category.ID);
                this.productSearchModel.setRecursiveCategorySearch(true);
                this.productSearchModel.search();
                var orderableProductHits = this.productSearchModel.getProductSearchHits();
                var ap = this.productSearchModel.count;
                this.logger.info('Handle category ' + category.ID + ' with ' + ap + ' products.');
                var count = 0;
                while (orderableProductHits.hasNext()) {
                    var productHit = orderableProductHits.next();
                    if (this.runDeltaExport) {
                        var p = productHit.getProduct();
                        if (!this.enableAutoTranslate && !p.custom.xtmAlwaysTranslate) {
                            //eslint-disable-next-line
                            continue;
                        }
                        if (p.custom.xtmLastModified !== null &&
                            new Calendar(p.custom.xtmLastModified).after(new Calendar(new Date(this.fromDate)))) {
                            if (count > 0) {
                                this.writter.write(',');
                            }
                            this.handleObject(p);
                            if (this.includeVariations) {
                                if ((p.master || p.variationGroup) && p.variants.length > 0) {
                                    this.writter.write(',');
                                    this.handleMaster(p);
                                }
                            }
                            count++;
                        }
                    }
                }
            }
        }
    },
    /**
     * Handle export of master product variants
     *
     * @param {dw.catalog.Product} master Master product
     */
    handleMaster: function (master) {
        if (master.variants) {
            var variants = master.getVariants();
            var count = 0;
            for (var i = 0; i < variants.length; i++) {
                var variant = variants[i];
                if (this.enableAutoTranslate && !variant.custom.xtmAlwaysTranslate) {
                    // eslint-disable-next-line
                    continue;
                }
                if (count > 0) {
                    this.writter.write(',');
                }
                this.handleObject(variant);
                count++;
            }
        }
    },
    /**
     * Handle category object exports
     *
     * @param {Array} categoryList List of categories to export
     */
    handleCategories: function (categoryList) {
        // do search and handle products (and assignements)
        // when we encounter a new master we call handleMaster
        for (var i = 0; i < categoryList.length; i++) {
            var CatalogMgr = require('dw/catalog/CatalogMgr');
            var categoryId = categoryList[i];
            var category = CatalogMgr.getCategory(categoryId);
            if (category && category.lastModified &&
                new Calendar(category.lastModified).after(new Calendar(new Date(this.fromDate)))) {
                this.logger.info('Handle category ' + category.ID);
                this.handleObject(category);
                if (categoryList.length > 1 && i !== (categoryList.length - 1)) {
                    this.writter.write(',');
                }
            }
        }
    },
    /**
     * Handle content assets to export
     *
     * @param {Array} assetList List of content assets to export
     */
    handleContentAssets: function (assetList) {
        for (var i = 0; i < assetList.length; i++) {
            var ContentMgr = require('dw/content/ContentMgr');
            var assetId = assetList[i];
            var asset = ContentMgr.getContent(assetId);
            if (asset) {
                this.logger.info('Handle category ' + asset.ID);
                this.handleObject(asset);
                if (assetList.length > 1 && i !== (assetList.length - 1)) {
                    this.writter.write(',');
                }
            }
        }
    },
    /**
     * Handle promotions export
     *
     * @param {Array} promosList List of promotions to export
     */
    handlePromotions: function (promosList) {
        for (var i = 0; i < promosList.length; i++) {
            var PromotionMgr = require('dw/campaign/PromotionMgr');
            var assetId = promosList[i];
            var asset = PromotionMgr.getPromotion(assetId);
            if (asset) {
                this.logger.info('Handle category ' + asset.ID);
                this.handleObject(asset);
                if (promosList.length > 1 && i !== (promosList.length - 1)) {
                    this.writter.write(',');
                }
            }
        }
    },
    /**
     * Handle shipping methods export
     *
     * @param {Array} shippingMethods List of shipping methods to export
     */
    handleShippingMethods: function (shippingMethods) {
        var ShippingMgr = require('dw/order/ShippingMgr');
        for (var i = 0; i < shippingMethods.length; i++) {
            var shippingMethodID = shippingMethods[i];
            // eslint-disable-next-line
            var shippingMethod = ShippingMgr.getAllShippingMethods().toArray().filter(function (method) {
                return method.ID === shippingMethodID;
            })[0];
            if (shippingMethod) {
                this.logger.info('Handle category ' + shippingMethod.ID);
                this.handleObject(shippingMethod);
                if (shippingMethods.length > 1 && i !== (shippingMethods.length - 1)) {
                    this.writter.write(',');
                }
            }
        }
    },
    /**
     * Handle shipping methods export
     *
     * @param {Array} paymentMethods List of payment methods to export
     */
    handlePaymentMethods: function (paymentMethods) {
        var PaymentMgr = require('dw/order/PaymentMgr');
        for (var i = 0; i < paymentMethods.length; i++) {
            var paymentMethod = PaymentMgr.getPaymentMethod(paymentMethods[i]);
            if (paymentMethod) {
                this.logger.info('Handle category ' + paymentMethod.ID);
                this.handleObject(paymentMethod);
                if (paymentMethods.length > 1 && i !== (paymentMethods.length - 1)) {
                    this.writter.write(',');
                }
            }
        }
    },
    /**
     * Handle export of content slots configurations
     *
     * @param {Array} configs List of configurations to export
     */
    handleContentSlots: function (configs) {
        this.token = require('*/cartridge/scripts/services/xtmOCAPIAuthServiceInit').getAuthToken();
        for (var i = 0; i < configs.length; i++) {
            var config = configs[i];
            var idSuffix = config.context_id ? config.context_id : 'xtmGlobal';
            var slotConfig = {
                slot_id: config.slotId,
                config_id: config.id.replace('_' + idSuffix, ''),
                context: config.context,
                context_id: config.context_id || null
            };
            var contentSlotConfig = require('*/cartridge/scripts/helpers/xtmOcapiHelper').getContentSlotConfig(slotConfig, this.token);
            if (contentSlotConfig) {
                this.handleObject(contentSlotConfig, slotConfig.slot_id);
                if (configs.length > 1 && i !== (configs.length - 1)) {
                    this.writter.write(',');
                }
            }
        }
    },
    /**
     * Handle stores to export
     *
     * @param {Array} stores List of stores to export
     */
    handleStores: function (stores) {
        this.logger.info("****Haris2");
        for (var i = 0; i < stores.length; i++) {
            var StoreMgr = require('dw/catalog/StoreMgr');
            var storeId = stores[i];
            var store = StoreMgr.getStore(storeId);
            if (store) {
                this.logger.info('Handle stores ' + store.ID);
                this.handleObject(store);
                if (stores.length > 1 && i !== (stores.length - 1)) {
                    this.writter.write(',');
                }
            }
        }
    },
    /**
     * Handles product
     *
     * @param {dw.catalog.Product} object class product
     * @param {string} id id of the product
     */
    handleObject: function (object, id) {
        var exportedObject = this.exportObject(object);
        if (id) {
            exportedObject.ID = id;
        }
        var stringifyedObject = JSON.stringify(exportedObject);
        if (stringifyedObject && stringifyedObject !== 'null') {
            this.writter.write(stringifyedObject);
            this.objectCount++;
        }
    },
    /**
     * Prepare object for export to XTM
     * @param {Object} object object to export
     * @returns {Object} Returns exportable object
     */
    exportObject: function (object) {
        var exportableObject = {};
        var exportableAttributesId = 'XTM_' + this.type + 'Attributes';
        var exportableAttributes = currentSite.getCustomPreferenceValue(exportableAttributesId);              
        for (var idx = 0; idx < exportableAttributes.length; idx++) {
            var exportableAttribute = exportableAttributes[idx];           
            var result;
            if (exportableAttribute.indexOf('custom.') === 0) {
                var cname = exportableAttribute.substr(7);
                exportableObject[exportableAttribute] = this.getAttrValue(object, cname);
            } else if (exportableAttribute in object) {               
                result = '';
                result = this.getAttrValue(object, exportableAttribute);
                exportableObject[exportableAttribute] = result;
            } else if (exportableAttribute.indexOf('.') !== -1) {                
                var attrNameSplit = exportableAttribute.split('.');
                if (attrNameSplit[0] in object) {
                    result = this.getAttrValue(object[attrNameSplit[0]], attrNameSplit[1]);
                    exportableObject[exportableAttribute] = result;
                }
            }
        }
        return exportableObject;
    },
    /**
     * Handles different type of custom attributes in SFCC
     *
     * @param {dw.catalog.Product} obj that needs to checked
     * @param {string} attrName attribute name that must be checked
     * @returns {Object|null} returns product custom attribute or null
     */
    getAttrValue: function (obj, attrName) {
        var attribute = null;
        var markupTxt = currentSite.getCustomPreferenceValue('xtmMarkupAttributes');
        if (attrName in obj) {
            attribute = obj[attrName];
        } else if (obj.custom && obj.custom[attrName]) {
            attribute = obj.custom[attrName];
        }

        if (attribute) {
            if (attribute instanceof dw.value.EnumValue && !_.isEmpty(attribute.value)) { //eslint-disable-line
                return {
                    value: attribute.value,
                    displayValue: attribute.displayValue
                };
            } else if (attribute instanceof dw.content.MarkupText) { //eslint-disable-line
                return attribute.source;
            } else if (markupTxt.indexOf(attrName) !== -1) {
                return this.locale in attribute ? attribute[this.locale].source : attribute.default.source;
            } else if (attribute instanceof Object) {
                var result = [];
                for (var i = 0; i < attribute.length; i++) {
                    var item = attribute[i];
                    if (Object.hasOwnProperty.call(item, 'value')) {
                        result.push({
                            value: item.value,
                            displayValue: item.displayValue
                        });
                    } else {
                        result.push(item);
                    }
                }
                return result;
            } else if (!(attribute instanceof dw.value.EnumValue) && !(attribute instanceof Object)) { //eslint-disable-line
                return attribute || null;
            }
        }

        return null;
    },
    /**
     * Import file content to the SFCC instance
     *
     * @param {string} file Path to the import file
     * @returns {boolean} is import handled true/false
     */
    handleImport: function (file) { //eslint-disable-line
        var that = this;
        if (!file.exists()) {
            return false;
        }
        var fr = new FileReader(file);
        var fileContent = fr.readString();
        var fileContentAsJSON = JSON.parse(fileContent);
        if (fileContentAsJSON.type === 'Product') {
            this.type = 'Product';
            fileContentAsJSON.data.forEach(function (content) {
                that.verifyToken();
                that.handleProductImport(content);
            });
        }
        if (fileContentAsJSON.type === 'Category') {
            this.type = 'Category';
            fileContentAsJSON.data.forEach(function (content) {
                if (content) {
                    that.handleCategoryImport(content);
                }
            });
        }
        if (fileContentAsJSON.type === 'ContentAsset') {
            this.type = 'ContentAsset';
            fileContentAsJSON.data.forEach(function (content) {
                that.handleAssetImport(content);
            });
        }
        if (fileContentAsJSON.type === 'Promotion') {
            this.type = 'Promotion';
            fileContentAsJSON.data.forEach(function (content) {
                that.handlePromotionImport(content);
            });
        }
        if (fileContentAsJSON.type === 'ContentSlot') {
            this.type = 'ContentSlot';
            fileContentAsJSON.data.forEach(function (content) {
                that.handleContentSlotImport(content);
            });
        }
        if (fileContentAsJSON.type === 'PaymentMethod') {
            this.type = 'PaymentMethod';
            that.handlePaymentMethodImport(fileContentAsJSON, file);
        }
        if (fileContentAsJSON.type === 'ShippingMethod') {
            this.type = 'ShippingMethod';
            that.handleShippingMethodImport(fileContentAsJSON, file);
        }
        if (fileContentAsJSON.type === 'Stores') {
            this.type = 'Stores';
            fileContentAsJSON.data.forEach(function (content) {
                that.verifyToken();
                that.handleStoresImport(content);
            });
        }
        fr.close();
    },
    handleProductImport: function (content) {
        return xtmOcapiHelper.importProduct(content, this.locale, this.ocapiToken);
    },
    handleCategoryImport: function (content) {
        return xtmOcapiHelper.importCategory(content, this.locale, this.ocapiToken);
    },
    handleAssetImport: function (content) {
        return xtmOcapiHelper.importContentAsset(content, this.locale, this.ocapiToken);
    },
    handlePromotionImport: function (content) {
        return xtmOcapiHelper.importPromotions(content, this.locale, this.ocapiToken);
    },
    handleContentSlotImport: function (content) {
        return xtmOcapiHelper.importContentSlots(content, this.locale, this.ocapiToken);
    },
    handlePaymentMethodImport: function (content, file) {
        return xtmOcapiHelper.importPaymentMethod(content, this.locale, file);
    },
    handleShippingMethodImport: function (content, file) {
        return xtmOcapiHelper.importShippingMethod(content, this.locale, file);
    },
    handleLibraryImport: function (folder) {
        return require('*/cartridge/scripts/helpers/xtmFileHelper').importLibrary(this.locale, folder);
    },
    handleStoresImport: function (content) {
        return xtmOcapiHelper.importStores(content, this.locale, this.ocapiToken);
    },
    archiveFile: function (fileName, type, subFolder) {
        var file = new File(fileName);
        if (file) {
            var archiveFileName = file.getName().replace(new RegExp('.zip|.json'), '_') + type + '.zip';
            var archiveFolder = new File(File.IMPEX + File.SEPARATOR + 'src/xtm/archive' + File.SEPARATOR + subFolder);
            if (!archiveFolder.exists()) {
                archiveFolder.mkdirs();
            }
            var archiveFile = new File(archiveFolder.getFullPath() + File.SEPARATOR + archiveFileName);
            file.zip(archiveFile);
            file.remove();
            return true;
        }
        return false;
    },
    verifyToken: function () {
        var currentDate = new Date();
        if (this.ocapiToken === null || (this.ocapiToken !== null && new Calendar(currentDate).after(new Calendar(new Date(this.tokenExpires))))) {
            this.ocapiToken = require('*/cartridge/scripts/services/xtmOCAPIAuthServiceInit').getAuthToken();

            // Set TokenExpires to currentTime + 1500 seconds
            var latestDate = new Date();
            this.tokenExpires = latestDate.setSeconds(latestDate.getSeconds() + 1500);
            this.logger.info('Generating new token. Expires at ' + latestDate);
        }
    }
};

if (typeof exports !== 'undefined') {
    module.exports = XTMTranslateManager;
}
