"use strict";

/**
 * Export Products to CSV
 *
 * Job Parameters:
 * FileName: String filename.
 * TargetFolder: String Local folder in which will placed files, relatively to IMPEX/.
 * BatchSize: Integer Number of records. If empty, the default number of records will be applied.
 * IsDisabled: Boolean, This will skip the step and returns a OK status.
 * FieldsToExport: String fields to be exported. If empty, all the fields will be exported.
 * ExportMode: String AllProducts / Catalog.
 * CatalogID: String - catalogID
 */

var File = require("dw/io/File");
var Status = require("dw/system/Status");
var StepUtil = require("~/cartridge/scripts/util/StepUtil");
var CSVStreamWriter = require("dw/io/CSVStreamWriter");
var FileWriter = require("dw/io/FileWriter");
var FileHelper = require("~/cartridge/scripts/file/FileHelper");
var CatalogMgr = require("dw/catalog/CatalogMgr");
var ProductMgr = require("dw/catalog/ProductMgr");
var StringUtils = require("dw/util/StringUtils");
var dwutil = require("dw/util");

/**
 * The main function.
 *
 * @returns {dw.system.Status} The exit status for the job step
 */
exports.run = function () {
    var args = arguments[0];

    if (StepUtil.isDisabled(args)) {
        return new Status(Status.OK, "OK", "Step disabled, skip it...");
    }

    // Load input Parameters
    var batchSize = args.BatchSize;
    var fieldsToExport = args.FieldsToExport;
    fieldsToExport = fieldsToExport
        ? fieldsToExport.split(",").map(function (item) {
            return item.trim();
        })
        : null;
    var targetFolder = StepUtil.replacePathPlaceholders(args.TargetFolder);
    var today = new dwutil.Calendar(new Date());
    var fileName = args.fileName || "{{brand}}_products_{{date}}_{{time}}_{{batch}}.csv";
    var ExportMode = args.ExportMode;
    var CatalogID = args.CatalogID;
    var Site = require("dw/system/Site");
    var currentSite = Site.getCurrent();
    var siteId = currentSite.getID();
    var iteration = 0;
    var totalCount = 0;
    var batch = 1;
    var reportName = fileName
        .replace("{{brand}}", siteId)
        .replace("{{date}}", StringUtils.formatCalendar(today, "yyyyMMdd"))
        .replace("{{time}}", StringUtils.formatCalendar(today, "HHmmss"))
        .replace("{{batch}}", batch);

    if (empty(targetFolder)) {
        return new Status(Status.ERROR, "ERROR", "One or more mandatory parameters are missing.");
    }
    var header = [];
    if (fieldsToExport && fieldsToExport.length) {
        header = fieldsToExport;
    }

    var directory = FileHelper.createDirectory(File.IMPEX + File.SEPARATOR + targetFolder + File.SEPARATOR);

    try {
        var csv = new File(directory, reportName);
        var isFileCreated = csv.createNewFile();
        var filew = new FileWriter(csv, true);
        var csvw = new CSVStreamWriter(filew);
        var productsList;

        if (!isFileCreated) {
            return new Status(Status.ERROR, "ERROR", "Unable to create CSV File.");
        }

        if (ExportMode === "AllProducts") {
            productsList = ProductMgr.queryAllSiteProducts().asList();
        } else if (ExportMode === "Catalog" && CatalogID) {
            var catalog = CatalogMgr.getCatalog(CatalogID);
            productsList = catalog ? ProductMgr.queryProductsInCatalog(catalog).asList() : null;
        }

        var products = productsList ? Array.from(productsList) : [];

        products.forEach(function (product) {
            // write the header
            if (product && totalCount === 0) {
                csvw.writeNext(header);
            }
            // check if batch size === iteration
            if (batchSize && batchSize === iteration) {
                iteration = 0;
                batch++;
                csvw.close();
                reportName = fileName
                    .replace("{{brand}}", siteId)
                    .replace("{{date}}", StringUtils.formatCalendar(today, "yyyyMMdd"))
                    .replace("{{time}}", StringUtils.formatCalendar(today, "HHmmss"))
                    .replace("{{batch}}", batch);
                csv = new File(directory, reportName);
                isFileCreated = csv.createNewFile();
                if (!isFileCreated) {
                    return new Status(Status.ERROR, "ERROR", "Unable to create CSV File.");
                }
                filew = new FileWriter(csv, true);
                csvw = new CSVStreamWriter(filew);
                csvw.writeNext(header);
            }

            var csvLine = [];
            header.forEach(function (key) {
                if (key in product) {
                    csvLine.push(product[key]);
                } else {
                    // push null to not lost the header and value correlation position;
                    csvLine.push(null);
                }
            });
            // write the csv line
            csvw.writeNext(csvLine);

            // increase the iteration
            iteration++;
            totalCount++;
        });

        // close the file
        csvw.close();

        if (totalCount) {
            return new Status(Status.OK, "OK", "Export Products successful. Total products exported: " + totalCount);
        } else {
            return new Status(Status.OK, "OK", "No products found");
        }
        //
    } catch (e) {
        return new Status(Status.ERROR, "ERROR", "Unable to complete products export.", e);
    }
};
