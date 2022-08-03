"use strict";

/**
 * @description Generates XML files for site locales with product data for Google Merchant
 *
 * Job Parameters:
 * FolderName: String the local folder in which the generated XML files will be created, relatively to IMPEX/src/
 * FileName: String the local generated XML file, relatively to IMPEX/src/FolderName
 * SiteHostName: String the site host name
 */

/* API Includes */
var FileWriter = require("dw/io/FileWriter");
var File = require("dw/io/File");
var ProductMgr = require("dw/catalog/ProductMgr");
var SitePreferences = require("dw/system/Site");
var Status = require("dw/system/Status");
var StringUtils = require("dw/util/StringUtils");
var URLUtils = require("dw/web/URLUtils");
var XMLIndentingStreamWriter = require("dw/io/XMLIndentingStreamWriter");

/* Modules Includes */
var FileHelper = require("~/cartridge/scripts/file/FileHelper");
var StepUtil = require("~/cartridge/scripts/util/StepUtil");

var NS_PREFIX = "g";
var NS_URI = "http://base.google.com/ns/1.0";
var hostName;

/**
 * The main function.
 * @param {object} args - Job parameters as arguments
 * @returns {dw.system.Status} The exit status for the job step
 */
exports.run = function () {
    var args = arguments[0];

    if (StepUtil.isDisabled(args)) {
        return new Status(Status.OK, "OK", "Step disabled, skip it...");
    }

    var collections = require("*/cartridge/scripts/util/collections");

    // Load input parameters
    var folderName = args.FolderName;
    var fileName = args.FileName;
    hostName = args.SiteHostName;

    if (empty(folderName) || empty(fileName) || empty(hostName)) {
        return new Status(Status.ERROR, "ERROR", "One or more mandatory parameters are missing.");
    }

    if (fileName.substring(fileName.length - 4) !== "_{0}") {
        fileName += "_{0}";
    }
    fileName += ".xml";
    var relatedPath = File.IMPEX + File.SEPARATOR + "src";
    var exportPath =
        relatedPath + (folderName.charAt(0).equals(File.SEPARATOR) ? folderName : File.SEPARATOR + folderName);
    var siteLocales = SitePreferences.getCurrent().getAllowedLocales();
    var sep = "_";

    FileHelper.createDirectory(exportPath);
    collections.forEach(siteLocales, function (locale) {
        if (locale != "default" && locale.indexOf(sep) > -1) {
            var createdFileName = exportPath + File.SEPARATOR + StringUtils.format(fileName, locale.toLowerCase());
            var file = new File(createdFileName);
            var xsw = new XMLIndentingStreamWriter(new FileWriter(file));
            var productsList = ProductMgr.queryAllSiteProducts().asList();
            var products = Array.from(productsList);

            // Count language related locales e.g. en_CA, fr_CA
            var amount = collections
                .map(siteLocales, function (localesArr) {
                    return localesArr.indexOf(sep) > -1;
                })
                .filter(function (item) {
                    return item;
                }).length;

            if (amount == 1) {
                hostName += File.SEPARATOR + locale.replace(sep, "-");
            }
            // Set request locale explicitly
            // eslint-disable-next-line no-undef
            request.setLocale(locale);
            writeOpening(xsw);
            products.forEach(function (product) {
                var productObj = process(product);

                if (!empty(productObj)) {
                    xsw.writeStartElement("item");
                    writeAttributes(xsw, productObj);
                    xsw.writeEndElement();
                }
            });
            writeClosure(xsw);
        }
    });
};

/**
 * The main function.
 * @param {Object} product Product object
 * @returns {Object} The product object with the interest data for the google merchant feed
 */
function process(product) {
    var PriceFactory = require("*/cartridge/scripts/factories/price");
    var prices = PriceFactory.getPrice(product, null, false, "", product.getOptionModel());
    var priceAvailable = (prices.sales && prices.sales.value > 0) || (prices.list && prices.list.value > 0);
    var allowedForExport = !product.master && product.searchable && priceAvailable;

    if (allowedForExport) {
        var item = {
            ID: product.ID,
            availability: product.getAvailabilityModel().isInStock() ? "in stock" : "out of stock",
            condition: "New",
            description: product.getShortDescription(),
            imageLink: !empty(product.getImage("large")) ? product.getImage("large").absURL : null,
            additionalImageLink: !empty(product.getImage("medium")) ? product.getImage("medium").absURL : null,
            link: URLUtils.https("Product-Show", "pid", product.ID).host(hostName).toString(),
            title: product.name,
            price: product.bundle
                ? prices.list
                    ? prices.list.value.toFixed(2)
                    : prices.sales.value.toFixed(2)
                : product.priceModel.price.value.toFixed(2),
            gtin: product.manufacturerSKU || "none",
            brand: product.brand || "none",
            productCategory: product.getPrimaryCategory() ? product.getPrimaryCategory().displayName : "none",
            colorCode: product.custom.color || "none",
            groupId: product.isVariant() ? product.getMasterProduct().getID() : "",
        };

        if (prices.sales && prices.sales.value) {
            item.salePrice = prices.sales.value.toFixed(2);
        } else if (prices.list && prices.list.value) {
            item.salePrice = prices.list.value.toFixed(2);
        }

        return item;
    }
}

/**
 * Writes product specific attributes to XML.
 *
 * @param {*} writer writes properties to XML
 * @param {*} product product object
 */
function writeAttributes(writer, product) {
    const attrMap = {
        id: product.ID,
        availability: product.availability,
        condition: product.condition,
        description: product.description,
        image_link: product.imageLink,
        additional_image_link: product.additionalImageLink,
        link: product.link,
        title: product.title,
        price: product.price,
        gtin: product.gtin,
        brand: product.brand,
        product_type: product.productCategory,
        color_code: product.colorCode,
        sale_price: product.salePrice,
    };

    Object.keys(attrMap).forEach(function (key) {
        writeSingleElement(writer, key, attrMap[key]);
    });

    writeElement(writer, "item_group_id", product.groupId);
}

/**
 * Writes opening XML tags.
 *
 * @param {*} writer writes properties to XML
 */
function writeOpening(writer) {
    writer.setPrefix(NS_PREFIX, NS_URI);
    writer.writeStartDocument();
    writer.writeStartElement("rss");
    writer.writeNamespace(NS_PREFIX, NS_URI);
    writer.writeAttribute("version", "2.0");
    writer.writeStartElement("channel");
}

/**
 * Writes closing tags and closes XML writer.
 *
 * @param {*} writer writes properties to XML
 */
function writeClosure(writer) {
    writer.writeEndElement(); // end channel
    writer.writeEndElement(); // end rss
    writer.writeEndDocument();
    writer.close();
}

/**
 * Write element if key and value are not empty.
 *
 * @param {*} writer writes properties to XML
 * @param {*} key name of tag
 * @param {*} value value inside of tag
 */
function writeSingleElement(writer, key, value) {
    if (key && value) {
        writeElement(writer, key, value);
    }
}

/**
 * Wrapper for XMLStreamWriter that opens the tag, writes value and closes it.
 *
 * @param {*} writer writes properties to XML
 * @param {*} key name of tag
 * @param {*} value value inside of tag
 */
function writeElement(writer, key, value) {
    writer.writeStartElement(NS_URI, key);
    writer.writeCharacters(value);
    writer.writeEndElement();
}
