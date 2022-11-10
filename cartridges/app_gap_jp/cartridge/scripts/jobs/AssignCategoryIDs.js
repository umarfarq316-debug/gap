"use strict";

/**
 * @module scripts/jobs/AssignCategoryIDs
 *
 * @description This script is used assign category IDs to product
 *
 * @param {dw.system.PipelineDictionary} args - The arguments passed to the job
 * @param {dw.system.Logger} args.Logger - The logger object
 * @param {dw.system.Transaction} args.Transaction - The transaction object
 * @context {dw.job.JobStepExecution} - Job Step
 * @scope {dw.system.Site} - Site
 *
 * @returns {dw.system.Status} args.Status - The status object
 * @throws {dw.system.Exception} args.Exception - The exception object
 */

// API includes
var Status = require("dw/system/Status");
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger");
var ArrayList = require("dw/util/ArrayList");
var Transaction = require("dw/system/Transaction");
var ProductMgr = require("dw/catalog/ProductMgr");
var SeekableIterator = require("dw/util/SeekableIterator");

// Constants
var brBrandName = Resource.msg("global.brand.bananarepublic", "common", null);
var gapBrandName = Resource.msg("global.brand.gap", "common", null);

// Script modules
var collection = require("app_storefront_base/cartridge/scripts/util/collections");
var JSONHelper = require("app_gap_jp/cartridge/scripts/helpers/json");

/**
 * Returns online category of the product which is assigned to it.
 *
 * @param {dw.catalog.Product | dw.catalog.VariationGroup} productOrVariationGroup
 * @param {dw.util.Collection} onlineCategories
 * @returns {dw.util.Collection}
 */
function getOnlineCategories(productOrVariationGroup, onlineCategories) {
    var categories = productOrVariationGroup.getOnlineCategories();

    collection.forEach(categories, function (category) {
        if (!onlineCategories.contains(category.ID)) {
            onlineCategories.add(category.ID);
            includeParentCategory(category, onlineCategories);
        }
    });

    return onlineCategories;
}

/**
 * This function includes the parent category of the given category in the onlineCategories collection
 * if the parent category is not root category
 * and is not already included in the onlineCategories collection
 * and is not a brand category
 *
 * @param {dw.catalog.Category} category
 * @param {dw.util.Collection} onlineCategories
 */
function includeParentCategory(category, onlineCategories) {
    var parentCategory = category.getParent();
    if (parentCategory && (parentCategory.ID !== brBrandName && parentCategory.ID !== gapBrandName
        && !parentCategory.isRoot() && !onlineCategories.contains(parentCategory.ID))) {

        onlineCategories.add(parentCategory.ID);
        includeParentCategory(parentCategory, onlineCategories);
    }
}

/**
 * This function checks if the given category ids are same as the current assigned category ids
 *
 * @param {dw.util.Collection} onlineCategories
 * @param {dw.util.Collection} assignedCategoryIds
 *
 * @returns {Boolean}
 */
function isNotSameAsAssignedCategoryIDs(onlineCategories, assignedCategoryIds) {
    var hasAllCategories = assignedCategoryIds.containsAll(onlineCategories);
    var isUnequal = onlineCategories.length !== assignedCategoryIds.length;
    var isEqual = onlineCategories.length === assignedCategoryIds.length;

    return isUnequal || (isEqual && !hasAllCategories);
}

/**
 * This function assigns category IDs to the product
 *
 * @param {dw.catalog.Product} product
 * @returns {Boolean}
 */
function assignCategoryIDs(product) {
    var itemProcessed = false;

    try {
        var isVariant = product.isVariant();
        var isVariationGroup = product.isVariationGroup();

        var onlineCategories = getOnlineCategories(product, new ArrayList());

        // if product is a variant, first check the categories in variation groups
        if (onlineCategories.isEmpty() && isVariant && !product.getVariationGroups().isEmpty()) {
            collection.forEach(product.getVariationGroups(), function (variationGroup) {
                getOnlineCategories(variationGroup, onlineCategories);
            });
        }

        // if no category is assigned for the product and it's a variant or variation group
        // then get all the online categories to which this master product is assigned
        if (onlineCategories.isEmpty() && (isVariant || isVariationGroup)) {
            getOnlineCategories(product.getMasterProduct(), onlineCategories);
        }

        var currentAssignedCategoryIds = new ArrayList(product.custom.assignedCategoryIds);
        if (onlineCategories && !onlineCategories.isEmpty()
            && isNotSameAsAssignedCategoryIDs(onlineCategories, currentAssignedCategoryIds)) {

            // assign the all category ids to the custom attribute
            Transaction.wrap(function () {
                product.custom.assignedCategoryIds = onlineCategories.toArray();
            });

            itemProcessed = true;
        } else if (onlineCategories.isEmpty() && !currentAssignedCategoryIds.isEmpty()) {
            // if no category is assigned to variation or variation group or master then empty the custom attribute

            Transaction.wrap(function () {
                product.custom.assignedCategoryIds = [];
            });

            itemProcessed = true;
        }

        if (itemProcessed) {
            var assignedValues = JSONHelper.stringify(onlineCategories.toArray());
            var previousValues = JSONHelper.stringify(currentAssignedCategoryIds.toArray());

            Logger.debug("\rProduct processed. ID: {0}" +
                         "\rCategories assigned: {1}" +
                         "\rPrevious categories: {2} ", product.ID || "", assignedValues, previousValues);
        }
    } catch (error) {
        Logger.error("\rError assigning category IDs to Product. " +
                     "\rProduct ID - {0}. " +
                     "\r{1} : {2}", product.ID || "", error.message, error.stack);
    }

    return itemProcessed;
}

/**
 * @description Entry function for the job
 *
 * @param {dw.system.PipelineDictionary} args
 * @returns
 */
function execute() {
    var currentProductID = "";
    var productIterator = null;
    var Site = require("dw/system/Site");

    try {
        var numberOfUpdatedProducts = 0;
        productIterator = ProductMgr.queryAllSiteProducts();

        if (productIterator.getCount() < 1) {
            // return an error if there is no product since it's unusual
            Logger.error("Product list empty. No product assigned to the current site {0}", Site.getCurrent().ID);
            productIterator.close();

            return new Status(Status.ERROR);
        }

        Logger.info("Starting category id assignment...");

        // iterating through all products to assign their category ids to custom attribute
        while (productIterator.hasNext()) {
            var product = productIterator.next();
            var isUpdated = assignCategoryIDs(product);

            if (isUpdated) {
                numberOfUpdatedProducts++;
            }
        }

        productIterator.close();
        Logger.info("category id assignment is successful. " +
                    "{0} products are updated.", numberOfUpdatedProducts);
    } catch (e) {
        Logger.error("\rError in script- AssignCategoryIDs. " +
                     "\rProduct ID - {0}. " +
                     "\rError message: {1}, " +
                     "\rStack trace: {2}", currentProductID || "", e.message, e.stack);

        if (productIterator && productIterator instanceof SeekableIterator) {
            productIterator.close();
        }

        return new Status(Status.ERROR);
    }

    return new Status(Status.OK);
}

exports.execute = execute;
