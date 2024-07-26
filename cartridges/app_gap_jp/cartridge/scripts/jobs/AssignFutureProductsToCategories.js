'use strict';

/* Script Modules */
var File = require('dw/io/File');
var FileWriter = require('dw/io/FileWriter');
var XMLStreamWriter = require('dw/io/XMLStreamWriter');
var Calendar = require('dw/util/Calendar');
var StringUtils = require('dw/util/StringUtils');
var Logger = require('dw/system/Logger').getLogger('GapTech');
var Status = require('dw/system/Status');
var CatalogMgr = require('dw/catalog/CatalogMgr');

/**
 * @description create directory if it does not exist
 * @param {String} path the directory path
 */
function createDirectoryIfNotExists(path) {
    if (!File(path).exists()) {
        File(path).mkdirs();
    }
}

/**
 * @description Formats date to 'YYYY-MM-DDThh:mm:ss.sss+0000'
 * @param {Date} date The date to format
 * @returns {String} The formatted date string
 */
function formatDate(date) {
    var pad = function (num) { return ('00' + num).slice(-2); };
    return date.getFullYear() + '-' +
        pad(date.getMonth() + 1) + '-' +
        pad(date.getDate()) + 'T' +
        pad(date.getHours()) + ':' +
        pad(date.getMinutes()) + ':' +
        pad(date.getSeconds()) + '.000+0000';
}

/**
 * @description Writes product elements to XML
 *
 * @param {dw.catalog.Product} product
 * @param {XMLStreamWriter} XMLWriter
 */
function writeProductXML(product, XMLWriter) {
    var showComingSoonFlag = product.custom.showComingSoonFlag;
    if (showComingSoonFlag) {
        var currentDate = new Date();
        var onlineFromDate = product.getOnlineFrom();
        var firstVariantOnlineFromDate = product.variants[0].getOnlineFrom();
        var masterOnlineFromDate = product.masterProduct.getOnlineFrom();
        var actualOnlineFrom = product.custom.futureProductActualOnlineDate;
        var firstVariantActualOnlineFromDate = product.variants[0].custom.futureProductActualOnlineDate;
        var masterActualOnlineFromDate = product.masterProduct.custom.futureProductActualOnlineDate;
        var overrideComingSoonFlag = product.custom.flipComingSoonFlag;
        if (onlineFromDate && onlineFromDate > currentDate) {
            // Determine the values based on the given conditions
            actualOnlineFrom = onlineFromDate;
            overrideComingSoonFlag = true;
            onlineFromDate = currentDate;

            // Write product details to XML
            XMLWriter.writeStartElement('product');
            XMLWriter.writeAttribute('product-id', product.ID);

            XMLWriter.writeStartElement('online-from');
            XMLWriter.writeCharacters(onlineFromDate.toISOString());
            XMLWriter.writeEndElement();

            XMLWriter.writeStartElement('custom-attributes');

            XMLWriter.writeStartElement('custom-attribute');
            XMLWriter.writeAttribute('attribute-id', 'flipComingSoonFlag');
            XMLWriter.writeCharacters(overrideComingSoonFlag ? 'true' : 'false');
            XMLWriter.writeEndElement();

            XMLWriter.writeStartElement('custom-attribute');
            XMLWriter.writeAttribute('attribute-id', 'futureProductActualOnlineDate');
            XMLWriter.writeCharacters(formatDate(actualOnlineFrom));
            XMLWriter.writeEndElement();

            XMLWriter.writeEndElement(); // end of custom-attributes
            XMLWriter.writeEndElement(); // end of product
            if (firstVariantOnlineFromDate && firstVariantOnlineFromDate > currentDate) {
                firstVariantActualOnlineFromDate = firstVariantOnlineFromDate;
                firstVariantOnlineFromDate = currentDate;
    
                // Write product variants details to XML
                XMLWriter.writeStartElement('product');
                XMLWriter.writeAttribute('product-id', product.variants[0].ID);
    
                XMLWriter.writeStartElement('online-from');
                XMLWriter.writeCharacters(firstVariantOnlineFromDate.toISOString());
                XMLWriter.writeEndElement();
    
                XMLWriter.writeStartElement('custom-attributes');
    
                XMLWriter.writeStartElement('custom-attribute');
                XMLWriter.writeAttribute('attribute-id', 'futureProductActualOnlineDate');
                XMLWriter.writeCharacters(formatDate(firstVariantActualOnlineFromDate));
                XMLWriter.writeEndElement();
    
                XMLWriter.writeEndElement(); // end of custom-attributes
                XMLWriter.writeEndElement(); // end of product
            }
            if (masterOnlineFromDate && masterOnlineFromDate > currentDate) {
                masterActualOnlineFromDate = masterOnlineFromDate;
                masterOnlineFromDate = currentDate;
    
                // Write product variants details to XML
                XMLWriter.writeStartElement('product');
                XMLWriter.writeAttribute('product-id', product.masterProduct.ID);
    
                XMLWriter.writeStartElement('online-from');
                XMLWriter.writeCharacters(masterOnlineFromDate.toISOString());
                XMLWriter.writeEndElement();
    
                XMLWriter.writeStartElement('custom-attributes');
    
                XMLWriter.writeStartElement('custom-attribute');
                XMLWriter.writeAttribute('attribute-id', 'futureProductActualOnlineDate');
                XMLWriter.writeCharacters(formatDate(masterActualOnlineFromDate));
                XMLWriter.writeEndElement();
    
                XMLWriter.writeEndElement(); // end of custom-attributes
                XMLWriter.writeEndElement(); // end of product
                
            }
        } else if (actualOnlineFrom && actualOnlineFrom <= currentDate && overrideComingSoonFlag) {
            // Write product details to XML with updated flags
            XMLWriter.writeStartElement('product');
            XMLWriter.writeAttribute('product-id', product.ID);

            XMLWriter.writeStartElement('online-from');
            XMLWriter.writeCharacters(actualOnlineFrom.toISOString());
            XMLWriter.writeEndElement();

            XMLWriter.writeStartElement('custom-attributes');

            XMLWriter.writeStartElement('custom-attribute');
            XMLWriter.writeAttribute('attribute-id', 'flipComingSoonFlag');
            XMLWriter.writeCharacters('false');
            XMLWriter.writeEndElement();

            XMLWriter.writeStartElement('custom-attribute');
            XMLWriter.writeAttribute('attribute-id', 'futureProductActualOnlineDate');
            XMLWriter.writeCharacters(formatDate(onlineFromDate));
            XMLWriter.writeEndElement();

            XMLWriter.writeEndElement(); // end of custom-attributes
            XMLWriter.writeEndElement(); // end of product
            if (firstVariantActualOnlineFromDate && firstVariantActualOnlineFromDate <= currentDate && overrideComingSoonFlag) {
                // Write product details to XML for products variants Future dated
                XMLWriter.writeStartElement('product');
                XMLWriter.writeAttribute('product-id', product.variants[0].ID);
                
                XMLWriter.writeStartElement('online-from');
                XMLWriter.writeCharacters(firstVariantActualOnlineFromDate.toISOString());
                XMLWriter.writeEndElement();
                
                XMLWriter.writeStartElement('custom-attributes');
                
                XMLWriter.writeStartElement('custom-attribute');
                XMLWriter.writeAttribute('attribute-id', 'futureProductActualOnlineDate');
                XMLWriter.writeCharacters(formatDate(firstVariantOnlineFromDate));
                XMLWriter.writeEndElement();
                
                XMLWriter.writeEndElement(); // end of custom-attributes
                XMLWriter.writeEndElement(); // end of product
        
            }
            if (masterActualOnlineFromDate && masterActualOnlineFromDate <= currentDate && overrideComingSoonFlag) {
                // Write product details to XML for products variants Future dated
                XMLWriter.writeStartElement('product');
                XMLWriter.writeAttribute('product-id', product.masterProduct.ID);
                
                XMLWriter.writeStartElement('online-from');
                XMLWriter.writeCharacters(masterActualOnlineFromDate.toISOString());
                XMLWriter.writeEndElement();
                
                XMLWriter.writeStartElement('custom-attributes');
                
                XMLWriter.writeStartElement('custom-attribute');
                XMLWriter.writeAttribute('attribute-id', 'futureProductActualOnlineDate');
                XMLWriter.writeCharacters(formatDate(masterOnlineFromDate));
                XMLWriter.writeEndElement();
                
                XMLWriter.writeEndElement(); // end of custom-attributes
                XMLWriter.writeEndElement(); // end of product
        
            }
        }
    }
}

/**
 * @description Writes category assignment elements to XML
 *
 * @param {dw.catalog.Product} product
 * @param {XMLStreamWriter} XMLWriter
 * @param {String} brand
 */
function writeCategoryAssignmentXML(product, XMLWriter, brand, assignmentsSet) {
    var assignmentKey = brand + '-' + product.ID;
    if (!assignmentsSet.has(assignmentKey)) {
        XMLWriter.writeStartElement('category-assignment');
        XMLWriter.writeAttribute('category-id', brand);
        XMLWriter.writeAttribute('product-id', product.ID);
        XMLWriter.writeEndElement(); // end of category-assignment
        assignmentsSet.add(assignmentKey);
    }
}

/**
 * @description Recursively gathers products and their assignments from a category and its subcategories
 *
 * @param {dw.catalog.Category} category {Category object}
 * @param {Array} productsArray {Array to hold product objects}
 * @param {Array} assignmentsArray {Array to hold category assignment objects}
 * @param {Set} productSet {Set to track unique products}
 * @param {boolean} parentFlagOn {Flag to indicate if parent category has the coming soon flag enabled}
 */
function gatherProductsAndAssignmentsFromCategory(category, productsArray, assignmentsArray, productSet, parentFlagOn) {
    var catComingSoon = category.custom && category.custom.showComingSoonProduct ? category.custom.showComingSoonProduct : false;
    if (parentFlagOn || catComingSoon) {
        var products = category.products;

        products.toArray().forEach(function(product) {
            if (product.custom.showComingSoonFlag && !productSet.has(product.ID)) {
                productsArray.push(product);
                assignmentsArray.push({
                    product: product,
                    categoryID: category.ID
                });
                productSet.add(product.ID);
            }
        });

        var subCategories = category.getOnlineSubCategories().toArray();
        subCategories.forEach(function (subCategory) {
            gatherProductsAndAssignmentsFromCategory(subCategory, productsArray, assignmentsArray, productSet, true);
        });
    } else {
        var subCategories = category.getOnlineSubCategories().toArray();
        subCategories.forEach(function (subCategory) {
            gatherProductsAndAssignmentsFromCategory(subCategory, productsArray, assignmentsArray, productSet, false);
        });
    }
}

/**
 * @description Entry function for the job
 *
 * @param {dw.system.PipelineDictionary} args
 * @returns {dw.system.Status}
 */
function execute(parameters) {
    // Only run code if Step is not disabled
    if (!parameters.DisableStep) {
        try {
            var BrandHelper = require("*/cartridge/scripts/helpers/brand");
            var brand = BrandHelper.getActiveBrandId();
            var catalogID;
            var categoryIDsString = parameters.CategoryID;
            var outputFileName = parameters.OutputFileName;
            var outputFolder = File.IMPEX + parameters.OutputFolder;
            var categoryIDs = categoryIDsString.split(',');
            var cidParam = CatalogMgr.getCategory(categoryIDs[0]);
            if (cidParam.topLevel) {
                if (cidParam.ID == "gap") {
                    catalogID = "gap-master-catalog";
                } else {
                    catalogID = "br-master-catalog";
                }
            } else {
                if (brand == "gap") {
                    catalogID = "gap-master-catalog";
                } else {
                    catalogID = "br-master-catalog";
                }
            }
            // Create output folder if not exists
            createDirectoryIfNotExists(outputFolder);

            var date = StringUtils.formatCalendar(new Calendar(new Date()), 'yyyyMMddHHmmss');
            var outputXMLFile = outputFolder + File.SEPARATOR + outputFileName + date + '.xml';
            var fileWriterXML = new FileWriter(File(outputXMLFile), 'UTF-8');
            var XMLWriter = new XMLStreamWriter(fileWriterXML);

            // Start writing xml file
            XMLWriter.writeStartDocument('UTF-8', '1.0');
            XMLWriter.writeStartElement('catalog'); // begin xml node catalog
            XMLWriter.writeAttribute('xmlns', 'http://www.demandware.com/xml/impex/catalog/2006-10-31');
            XMLWriter.writeAttribute('catalog-id', catalogID);

            var productsArray = [];
            var assignmentsArray = [];
            var assignmentsSet = new Set(); 
            var productSet = new Set();
            // Loop through each category ID to gather products and assignments
            categoryIDs.forEach(function (categoryID) {
                var category = CatalogMgr.getCategory(categoryID.trim());
                if (category) {
                    gatherProductsAndAssignmentsFromCategory(category, productsArray, assignmentsArray, productSet, false);
                }
            });

            // Write all product entries to XML
            productsArray.forEach(function (product) {
                writeProductXML(product, XMLWriter);
            });

            // Write all category assignment entries to XML
            assignmentsArray.forEach(function (assignment) {
                writeCategoryAssignmentXML(assignment.product, XMLWriter, assignment.categoryID, assignmentsSet);
            });

            XMLWriter.writeEndElement(); // end xml node catalog
            XMLWriter.writeEndDocument(); // end file
            fileWriterXML.flush();
            XMLWriter.close();
            fileWriterXML.close();
        } catch (e) {
            Logger.error('Error in function execute: ' + e.toString());
            return new Status(Status.ERROR, null, e.toString());
        }
    }

    return new Status(Status.OK);
}

exports.execute = execute;
