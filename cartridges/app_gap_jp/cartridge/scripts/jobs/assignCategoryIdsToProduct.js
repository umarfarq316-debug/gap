"use strict";

const Status = require("dw/system/Status");
const Resource = require("dw/web/Resource");
const Logger = require("dw/system/Logger");
const brBrandName = Resource.msg("global.brand.bananarepublic", "common", null);
const gapBrandName = Resource.msg("global.brand.gap", "common", null);

/**
 * Assigning all the assigned online category ids of the products to the assignedCategoryIds custom attribute
 *
 * @return {dw.system.Status} job status
 */
function assignCategoryIdsToProduct() {
    const ArrayList = require("dw/util/ArrayList");
    const Transaction = require("dw/system/Transaction");
    const ProductMgr = require("dw/catalog/ProductMgr");
    const collection = require("*/cartridge/scripts/util/collections");

    let productIterator = ProductMgr.queryAllSiteProducts();

    if (productIterator.getCount() < 1) {
        // return an error if there is no product since it's unusual
        Logger.error("There is no product in the given catalog");
        productIterator.close();

        return new Status(Status.ERROR);
    }

    Logger.info("Starting assigned category id assignment...");

    let numberOfUpdatedProducts = 0;
    while (productIterator.hasNext()) {
        // iterating through all products to assign their category ids to custom attribute
        let product = productIterator.next();
        let onlineCategories = product.getOnlineCategories();

        // if product is a variant, first check the categories in variation groups
        if (onlineCategories.isEmpty() && product.variant && !product.getVariationGroups().isEmpty()) {
            let tempCategoryContainer = new ArrayList();
            collection.forEach(product.getVariationGroups(), function (variationGroup) {
                collection.forEach(variationGroup.getOnlineCategories(), function (cat) {
                    tempCategoryContainer.add(cat);
                });
            });
            onlineCategories = tempCategoryContainer;
        }

        if (onlineCategories.isEmpty() && (product.variant || product.variationGroup)) {
            // if no category is assigned for the product and it's a variant or variation group
            // then get all the online categories to which this master product is assigned
            onlineCategories = product.getMasterProduct().getOnlineCategories();
        }

        let includedParentCategories = new ArrayList(onlineCategories);
        //Checks for the parent categories and adds them to the list
        collection.forEach(onlineCategories, function (cat) {
            addParentCategory(cat, includedParentCategories);
        });

        if (includedParentCategories && !includedParentCategories.isEmpty()) {
            includedParentCategories = collection.map(includedParentCategories, function (cat) {
                return cat.ID;
            });
            // assign the all category ids to the custom attribute
            Transaction.wrap(function () {
                product.custom.assignedCategoryIds = includedParentCategories;
            });
        } else {
            // if no category is assinged to variation or variation group or master then empty the custom attribute
            Transaction.wrap(function () {
                product.custom.assignedCategoryIds = [];
            });
        }

        numberOfUpdatedProducts += 1;
    }

    productIterator.close();
    Logger.info("category id assignment is successful. {0} products are updated.", numberOfUpdatedProducts);

    return new Status(Status.OK);
}

/**
 * Checks for the parent categories and adds them to the list
 * @param {dw.catalog.Category} category
 * @param {dw.util.ArrayList} includedParentCategories
 */

function addParentCategory(category, includedParentCategories) {
    var cat = category.getParent();
    if (cat && (cat.ID !== brBrandName && cat.ID !== gapBrandName && cat.ID !== "root")) {
        includedParentCategories.add(cat);
        addParentCategory(cat, includedParentCategories);
    }
}
module.exports.assignCategoryIdsToProduct = assignCategoryIdsToProduct;
