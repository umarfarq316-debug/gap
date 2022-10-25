'use strict';

var currentSite = require('dw/system/Site').getCurrent();
var ocapiConfig = require('*/cartridge/scripts/util/ocapiConfig');
var MANUALIMPORT_FOLDER = 'src/xtm/importmanual';

/**
 *
 * Get product data using OCAPI call
 *
 * @param {string} pids - product ids to be returned
 * @param {string} sourceLang - source language
 * @returns {Object} Products result object
 *
 */
function getProducts(pids, sourceLang) {
    var result = null;

    if (pids) {
        var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
        var url = 'https://' + currentSite.getHttpsHostName() + '/s/' + currentSite.getID();
        url += ocapiConfig.ENDPOINTS.PRODUCT + '(' + pids + ')';
        var response = ocapiService.call({
            url: url,
            method: 'GET',
            type: 'product',
            locale: sourceLang
        });

        if (response.OK) {
            result = response.object;
        }
    }

    return result;
}

/**
 *
 * Get stores definitions
 *
 * @param {string} searchPhrase - Comma separated list of stores ids
 * @returns {Object} Products stores object
 *
 */
function getStores(searchPhrase) {
    var result = null;

    if (searchPhrase) {
        var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
        var url = 'https://' + currentSite.getHttpsHostName();
        var token = require('*/cartridge/scripts/services/xtmOCAPIAuthServiceInit').getAuthToken();
        url += ocapiConfig.ENDPOINTS.STORE_SEARCH + currentSite.getID() + '/store_search';
        var reqData = {
            query: {
                text_query: {
                    fields: [
                        'id',
                        'name'
                    ],
                    search_phrase: searchPhrase
                }
            },
            select: '(**)'
        };
        var response = ocapiService.call({
            url: url,
            method: 'POST',
            type: 'stores',
            reqData: reqData,
            authToken: token
        });

        if (response.OK) {
            result = response.object;
        }
    }

    return result;
}

/**
 *
 * Get category definitions using OCAPI call
 *
 * @param {string} cids - category ids
 * @param {string} sourceLang source language
 * @returns {Object} Categories result object
 *
 */
function getCategories(cids, sourceLang) {
    var result = null;

    if (cids) {
        var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
        var url = 'https://' + currentSite.getHttpsHostName() + '/s/' + currentSite.getID();
        url += ocapiConfig.ENDPOINTS.CATEGORIES + '(' + cids + ')';
        var response = ocapiService.call({
            url: url,
            method: 'GET',
            type: 'category',
            locale: sourceLang
        });

        if (response.OK) {
            result = response.object;
        }
    }

    return result;
}

/**
 *
 * Search for a product using OCAPI call
 *
 * @param {string} query - search query string
 * @param {string} sourceLang - source language
 * @returns {Object} Product result object
 *
 */
function searchProduct(query, sourceLang) {
    var result = null;
    if (query && query.length) {
        var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
        var url = 'https://' + currentSite.getHttpsHostName() + '/s/' + currentSite.getID();
        url += ocapiConfig.ENDPOINTS.PRODUCT_SEARCH;
        url += '?q=' + query;
        var response = ocapiService.call({
            url: url,
            method: 'GET',
            type: 'product',
            locale: sourceLang
        });
        if (response.OK) {
            result = response.object;
        }
    }
    return result;
}

/**
 *
 * Trigger job execution using OCAPI request
 * @param {string} jobId - job id to be triggered
 * @returns {Object} Job result object
 *
 */
function runJob(jobId) {
    var result = null;
    var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
    var url = 'https://' + currentSite.getHttpsHostName();
    var token = require('*/cartridge/scripts/services/xtmOCAPIAuthServiceInit').getAuthToken();

    url += ocapiConfig.ENDPOINTS.JOB;
    url += jobId + '/executions';
    var response = ocapiService.call({
        url: url,
        method: 'POST',
        authToken: token
    });
    if (response.OK) {
        result = response.object;
    }
    return result;
}

/**
 *
 * Map SFCC attribute names to OCAPI names
 * @param {string} name name string
 * @param {string} type type string
 * @returns {string} mapped name
 *
 */
function mapJSONNames(name, type) {
    var mapping = JSON.parse(currentSite.getCustomPreferenceValue('xtmAttributeMapping'));
    if (name.indexOf('custom.') === 0) {
        //eslint-disable-next-line
        name = 'c_' + name.substr(7);
    }

    if ((Object.hasOwnProperty.call(mapping, type) && Object.hasOwnProperty.call(mapping[type], name))) {
        return mapping[type][name];
    }
    return name;
}

/**
 *
 * Replace _ with - in the locale names
 * @param {string} input Input string to be transformed.
 * @returns {string} Transformed string.
 *
 */
function transformLocale(input) {
    return input.replace('_', '-');
}

/**
 *
 * Parse localizable attributes and prepare the structure for an OCAPI call
 *
 * @param {Object} reqObject - request object
 * @param {string} reqKey - item key
 * @param {string} locale - target locale
 * @param {Object} value - item value
 * @param {boolean} isSecondLevel - flag to show if item is property of an object
 *
 */
function parseLocalizableAttribute(reqObject, reqKey, locale, value, isSecondLevel) {
    /* eslint-disable */
    reqObject[reqKey] = {};
    var markupTxt = currentSite.getCustomPreferenceValue('xtmMarkupAttributes');
    var localeName = transformLocale(locale);

    if (markupTxt.indexOf(reqKey) > -1) {
        reqObject[reqKey][localeName] = {};
        reqObject[reqKey][localeName]['_type'] = 'markup_text';
        reqObject[reqKey][localeName].source = value;
    } else if (isSecondLevel) {
        reqObject[reqKey] = value;
    } else {
        reqObject[reqKey][localeName] = value;
    }
    /* eslint-enable */
}

/**
 *
 * Prepare the payload for an OCAPI call
 *
 * @param {Object} jsonObj - json object to be parsed
 * @param {string} locale - target locale
 * @param {string} type - object type for import
 * @returns {Object} OcapiPayload object
 *
 */
function prepareOcapiPayload(jsonObj, locale, type) {
    var localizableAttributesId = 'XTM_Localizable' + type + 'Attributes';
    var localizable = currentSite.getCustomPreferenceValue(localizableAttributesId);

    var reqObject = {};
    var keys = Object.keys(jsonObj);
    for (var i = 0; i < keys.length; i++) {
        var key = keys[i];

        if (key === 'ID' || key === 'configuration_id' || key === 'context' || key === 'context_id') continue; //eslint-disable-line
        if (Object.hasOwnProperty.call(jsonObj, key)) {
            var reqKey = mapJSONNames(key, type);
            var value = jsonObj[key];
            if (localizable.indexOf(key) > -1) {
                parseLocalizableAttribute(reqObject, reqKey, locale, value, false);
            } else if (reqKey.indexOf('.') !== -1) {
                var reqKeySplit = reqKey.split('.');
                if (!(reqKeySplit[0] in reqObject)) {
                    reqObject[reqKeySplit[0]] = {};
                }
                parseLocalizableAttribute(reqObject[reqKeySplit[0]], reqKeySplit[1], locale, value, true);
            } else {
                reqObject[reqKey] = value;
            }
        }
    }

    reqObject.c_xtmLastTranslated = new Date();
    return reqObject;
}

/**
 * Import products using OCAPI request
 * @param {Object} content - product data to be imported
 * @param {string} locale - target locale for which products to be imported
 * @param {string} ocapiToken - generate OCAPI token
 * @returns {Object} Status result object
 *
 */
function importProduct(content, locale, ocapiToken) {
    var prodID = content.ID;
    var ocapiReq = prepareOcapiPayload(content, locale, 'Product');
    // Import the file using ocapi
    var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
    var url = 'https://' + currentSite.getHttpsHostName() + '/s/-';
    url += ocapiConfig.ENDPOINTS.PRODUCT_DATA + prodID;
    var response = ocapiService.call({
        url: url,
        method: 'POST',
        overwrite: 'PATCH',
        authToken: ocapiToken,
        reqData: ocapiReq
    });
    if (!response.OK) {
        return {
            success: false,
            type: response.object.fault.type
        };
    }

    return {
        success: true
    };
}

/**
 * Import category using OCAPI request
 * @param {Object} content - product data to be imported
 * @param {string} locale - target locale for which products to be imported
 * @param {string} ocapiToken - generate OCAPI token
 * @returns {Object} Status result object
 *
 */
function importCategory(content, locale, ocapiToken) {
    var categoryID = content.ID;
    var ocapiReq = prepareOcapiPayload(content, locale, 'Category');
    // Import the file using ocapi
    var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
    var url = 'https://' + currentSite.getHttpsHostName() + '/s/-';
    url += ocapiConfig.ENDPOINTS.CATALOG + require('dw/catalog/CatalogMgr').getSiteCatalog().ID + '/categories/' + encodeURIComponent(categoryID);
    var response = ocapiService.call({
        url: url,
        method: 'POST',
        overwrite: 'PATCH',
        authToken: ocapiToken,
        reqData: ocapiReq
    });
    if (!response.OK) {
        return {
            success: false,
            type: response.object.fault.type
        };
    }

    return {
        success: true
    };
}

/**
 * Import content assets using OCAPI request
 * @param {Object} content - product data to be imported
 * @param {string} locale - target locale for which products to be imported
 * @param {string} ocapiToken - generate OCAPI token
 * @returns {Object} Status result object
 *
 */
function importContentAsset(content, locale, ocapiToken) {
    var assetID = content.ID;
    var ocapiReq = prepareOcapiPayload(content, locale, 'ContentAsset');
    // Import the file using ocapi
    var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
    var url = 'https://' + currentSite.getHttpsHostName() + '/s/-';
    url += ocapiConfig.ENDPOINTS.CONTENTASSET + require('dw/content/ContentMgr').getSiteLibrary().ID + '/content/' + encodeURIComponent(assetID);
    var response = ocapiService.call({
        url: url,
        method: 'POST',
        overwrite: 'PATCH',
        authToken: ocapiToken,
        reqData: ocapiReq
    });
    if (!response.OK) {
        return {
            success: false,
            type: response.object.fault.type
        };
    }

    return {
        success: true
    };
}

/**
 * Import promotions using OCAPI request
 * @param {Object} content - product data to be imported
 * @param {string} locale - target locale for which products to be imported
 * @param {string} ocapiToken - generate OCAPI token
 * @returns {Object} Status result object
 *
 */
function importPromotions(content, locale, ocapiToken) {
    var promoID = content.ID;
    var ocapiReq = prepareOcapiPayload(content, locale, 'Promotion');
    // Import the file using ocapi
    var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
    var url = 'https://' + currentSite.getHttpsHostName() + '/s/-';
    url += ocapiConfig.ENDPOINTS.PROMOTION + currentSite.ID + '/promotions/' + encodeURIComponent(promoID);
    var response = ocapiService.call({
        url: url,
        method: 'POST',
        overwrite: 'PATCH',
        authToken: ocapiToken,
        reqData: ocapiReq
    });
    if (!response.OK) {
        return {
            success: false,
            type: response.object.fault.type
        };
    }

    return {
        success: true
    };
}

/**
 * Import content slots configurations using OCAPI request
 * @param {Object} content - product data to be imported
 * @param {string} locale - target locale for which products to be imported
 * @param {string} ocapiToken - generate OCAPI token
 * @returns {Object} Status result object
 *
 */
function importContentSlots(content, locale, ocapiToken) {
    var ocapiReq = prepareOcapiPayload(content, locale, 'ContentSlot');
    // Import the file using ocapi
    var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
    var url = 'https://' + currentSite.getHttpsHostName() + '/s/-';
    url += ocapiConfig.ENDPOINTS.SLOTCONFIG + currentSite.ID + '/slots/' + content.ID + '/slot_configurations/' + encodeURIComponent(content.configuration_id) + '?context=' + content.context;
    if (content.context_id) {
        url += '=' + content.context_id;
    }
    var response = ocapiService.call({
        url: url,
        method: 'POST',
        overwrite: 'PATCH',
        authToken: ocapiToken,
        reqData: ocapiReq
    });
    if (!response.OK) {
        return {
            success: false,
            type: response.object.fault.type
        };
    }

    return {
        success: true
    };
}

/**
 * Import stores configurations using OCAPI request
 * @param {Object} content - stores data to be imported
 * @param {string} locale - target locale for which stores to be imported
 * @param {string} ocapiToken - generate OCAPI token
 * @returns {Object} Returns status object
 *
 */
function importStores(content, locale, ocapiToken) {
    var storeId = content.ID;
    var ocapiReq = prepareOcapiPayload(content, locale, 'Stores');
    var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
    var url = 'https://' + currentSite.getHttpsHostName();
    url += ocapiConfig.ENDPOINTS.STORES + currentSite.ID + '/stores/' + storeId;
    var response = ocapiService.call({
        url: url,
        method: 'PATCH',
        authToken: ocapiToken,
        reqData: ocapiReq
    });
    if (!response.OK) {
        return {
            success: false,
            type: response.object.fault.type
        };
    }

    return {
        success: true
    };
}

/**
 *
 * Prepare the payload for an OCAPI call
 *
 * @param {Object} jsonObj - json object to be parsed
 * @param {string} locale - target locale
 * @param {string} type - object type for import
 * @param {dw.io.FileWriter} writer - file writer
 * @returns {Object} Returns requested object.
 *
 */
function prepareXML(jsonObj, locale, type, writer) {
    var localizableAttributesId = 'XTM_Localizable' + type + 'Attributes';
    var localizable = currentSite.getCustomPreferenceValue(localizableAttributesId);

    var reqObject = {};
    var customAttributes = [];
    var keys = Object.keys(jsonObj);
    for (var i = 0; i < keys.length; i++) {
        var key = keys[i];

        if (key === 'ID' || key === 'defaultMethod' || key === 'configuration_id' || key === 'context' || key === 'context_id') continue; //eslint-disable-line
        if (Object.hasOwnProperty.call(jsonObj, key)) {
            if (key.indexOf('custom.') === -1) {
                var reqKey = mapJSONNames(key, type);
                writer.writeStartElement(reqKey);
                if (localizable.indexOf(key) > -1) {
                    writer.writeAttribute('xml:lang', transformLocale(locale));
                }
                writer.writeCharacters(jsonObj[key]);
                writer.writeEndElement();
            } else {
                customAttributes.push({
                    key: key,
                    value: jsonObj[key]
                });
            }
        }
    }

    writer.writeStartElement('custom-attributes');

    for (var j = 0; j < customAttributes.length; j++) {
        var customAttribute = customAttributes[j];
        var customAttributeKey = customAttribute.key.substr('custom.'.length);
        writer.writeStartElement('custom-attribute');
        writer.writeAttribute('attribute-id', customAttributeKey);
        if (localizable.indexOf(customAttribute.key) > -1) {
            writer.writeAttribute('xml:lang', transformLocale(locale));
        }
        writer.writeCharacters(customAttribute.value);
        writer.writeEndElement();
    }
    writer.writeStartElement('custom-attribute');
    writer.writeAttribute('attribute-id', 'xtmLastTranslated');
    var translationDate = new dw.util.Calendar(new Date()); //eslint-disable-line
    writer.writeCharacters(dw.util.StringUtils.formatCalendar(translationDate, 'yyyy-MM-dd\'T\'HH:mm:ss.SSSZ')); //eslint-disable-line
    writer.writeEndElement();
    writer.writeEndElement();

    return reqObject;
}

/**
 *
 * Get content asset definitions
 *
 * @param {string} cids - Comma separated list of content asset ids
 * @param {string} sourceLang -  Source language
 * @returns {Object} Content Asset result object
 *
 */
function getContentAsset(cids, sourceLang) {
    var result = null;

    if (cids) {
        var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
        var url = 'https://' + currentSite.getHttpsHostName() + '/s/' + currentSite.getID();
        url += ocapiConfig.ENDPOINTS.CONTENT_SEARCH + '(' + cids + ')';
        var response = ocapiService.call({
            url: url,
            method: 'GET',
            type: 'contentasset',
            locale: sourceLang
        });

        if (response.OK) {
            result = response.object;
        }
    }

    return result;
}

/**
 *
 * Get content asset definitions
 *
 * @param {string} fid - folder id
 * @returns {Object} Folder content assets result object
 */
function getFolderContentAssets(fid) {
    var result = null;

    if (fid) {
        var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
        var siteLibrary = require('dw/content/ContentMgr').siteLibrary.ID;
        var url = 'https://' + currentSite.getHttpsHostName() + '/s/-/dw/data/v19_5/libraries/' + siteLibrary + '/folders/' + fid + '/content';
        var token = require('*/cartridge/scripts/services/xtmOCAPIAuthServiceInit').getAuthToken();
        var response = ocapiService.call({
            url: url,
            method: 'GET',
            authToken: token
        });

        if (response.OK) {
            result = response.object;
        }
    }

    return result;
}

/**
 *
 * Search through the promotions
 * @param {string} searchPhrase - promotion search phrase
 * @returns {Object} Promotions result object
 */
function getPromotions(searchPhrase) {
    var result = null;

    if (searchPhrase) {
        var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
        var url = 'https://' + currentSite.getHttpsHostName();
        var token = require('*/cartridge/scripts/services/xtmOCAPIAuthServiceInit').getAuthToken();
        url += ocapiConfig.ENDPOINTS.PROMOTION_SEARCH + currentSite.getID() + '/promotion_search';
        var reqData = {
            query: {
                text_query: {
                    fields: [
                        'name',
                        'id'
                    ],
                    search_phrase: searchPhrase
                }
            },
            select: '(**)'
        };
        var response = ocapiService.call({
            url: url,
            method: 'POST',
            type: 'promotion',
            reqData: reqData,
            authToken: token
        });

        if (response.OK) {
            result = response.object;
        }
    }

    return result;
}

/**
 *
 * Seach content slot configurations
 * @param {string} searchPhrase - slot config search phrase
 * @returns {Object} Slots result object
 *
 */
function getSlots(searchPhrase) {
    var result = null;

    if (searchPhrase) {
        var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
        var url = 'https://' + currentSite.getHttpsHostName();
        var token = require('*/cartridge/scripts/services/xtmOCAPIAuthServiceInit').getAuthToken();
        url += ocapiConfig.ENDPOINTS.PROMOTION_SEARCH + currentSite.getID() + '/slot_configuration_search';
        var reqData = {
            query: {
                text_query: {
                    fields: [
                        'configuration_id',
                        'description'
                    ],
                    search_phrase: searchPhrase
                }
            },
            select: '(**)'
        };
        var response = ocapiService.call({
            url: url,
            method: 'POST',
            type: 'promotion',
            reqData: reqData,
            authToken: token
        });

        if (response.OK) {
            result = response.object;
        }
    }

    return result;
}

/**
 *
 * Get content slot configuration
 * @param {Object} content - content slot config to be search for
 * @param {string} ocapiToken - generated ocapi token
 * @return {Object} Content slot config object
 */
function getContentSlotConfig(content, ocapiToken) {
    var ocapiService = require('*/cartridge/scripts/services/xtmOCAPIServiceInit');
    var url = 'https://' + currentSite.getHttpsHostName() + '/s/-';
    url += ocapiConfig.ENDPOINTS.SLOTCONFIG + currentSite.ID + '/slots/' + content.slot_id + '/slot_configurations/' + encodeURIComponent(content.config_id) + '?context=' + content.context;
    if (content.context_id) {
        url += '=' + encodeURIComponent(content.context_id);
    }
    var response = ocapiService.call({
        url: url,
        method: 'GET',
        authToken: ocapiToken
    });

    return response.object;
}

/**
 * Create payment method import file
 * @param {Object} content - content from which xml to be created
 * @param {string} locale - target locale
 * @param {dw.io.File} file - target file
 */
function importPaymentMethod(content, locale, file) {
    var XMLIndentingStreamWriter = require('dw/io/XMLIndentingStreamWriter');
    var File = require('dw/io/File');
    var FileWriter = require('dw/io/FileWriter');

    var localFolder = new File(File.IMPEX + '/' + MANUALIMPORT_FOLDER);
    if (!localFolder.exists()) {
        localFolder.mkdirs();
    }

    var localFileName = localFolder.getFullPath() + '/' + file.getName().replace(new RegExp('.json'), '_') + 'paymentMethod_' + locale + '.xml';
    var out = new File(localFileName);
    var fileData = content.data;
    if (fileData.length > 0) {
        if (!out.exists()) {
            out.createNewFile();
        }
        var fwriter = new FileWriter(out);
        var writer = new XMLIndentingStreamWriter(fwriter);
        writer.writeStartDocument();
        writer.writeStartElement('payment-settings');
        writer.writeAttribute('xmlns', 'http://www.demandware.com/xml/impex/paymentsettings/2009-09-15');

        for (var i = 0; i < fileData.length; i++) {
            var item = fileData[i];
            writer.writeStartElement('payment-method');
            writer.writeAttribute('method-id', item.ID);
            prepareXML(item, locale, 'PaymentMethod', writer);
            writer.writeEndElement();
        }
        writer.writeEndDocument();
        writer.flush();
        writer.close();
    }
}

/**
 * Create shipping method import file
 * @param {Object} content - content from which xml to be created
 * @param {string} locale - target locale
 * @param {dw.io.File} file - target file
 */
function importShippingMethod(content, locale, file) {
    var XMLIndentingStreamWriter = require('dw/io/XMLIndentingStreamWriter');
    var File = require('dw/io/File');
    var FileWriter = require('dw/io/FileWriter');

    var localFolder = new File(File.IMPEX + '/' + MANUALIMPORT_FOLDER);
    if (!localFolder.exists()) {
        localFolder.mkdirs();
    }

    var localFileName = localFolder.getFullPath() + '/' + file.getName().replace(new RegExp('.json'), '_') + 'shippingMethod_' + locale + '.xml';
    var out = new File(localFileName);
    var fileData = content.data;
    if (fileData.length > 0) {
        if (!out.exists()) {
            out.createNewFile();
        }
        var fwriter = new FileWriter(out);
        var writer = new XMLIndentingStreamWriter(fwriter);
        writer.writeStartDocument();
        writer.writeStartElement('shipping');
        writer.writeAttribute('xmlns', 'http://www.demandware.com/xml/impex/shipping/2007-03-31');

        for (var i = 0; i < fileData.length; i++) {
            var item = fileData[i];
            writer.writeStartElement('shipping-method');
            writer.writeAttribute('method-id', item.ID);
            writer.writeAttribute('default', item.defaultMethod || false);
            prepareXML(item, locale, 'ShippingMethod', writer);
            writer.writeEndElement();
        }
        writer.writeEndDocument();
        writer.flush();
        writer.close();
    }
}

module.exports.getProducts = getProducts;
module.exports.searchProduct = searchProduct;
module.exports.getCategories = getCategories;
module.exports.importProduct = importProduct;
module.exports.runJob = runJob;
module.exports.getContentAsset = getContentAsset;
module.exports.getPromotions = getPromotions;
module.exports.getSlots = getSlots;
module.exports.importCategory = importCategory;
module.exports.getStores = getStores;
module.exports.importContentAsset = importContentAsset;
module.exports.importPromotions = importPromotions;
module.exports.getContentSlotConfig = getContentSlotConfig;
module.exports.importContentSlots = importContentSlots;
module.exports.importPaymentMethod = importPaymentMethod;
module.exports.importStores = importStores;
module.exports.importShippingMethod = importShippingMethod;
module.exports.getFolderContentAssets = getFolderContentAssets;
