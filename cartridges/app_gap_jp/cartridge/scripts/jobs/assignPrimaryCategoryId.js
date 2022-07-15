"use strict";

const Status = require("dw/system/Status");
const Logger = require("dw/system/Logger").getLogger("PrimaryCatIdJob", "PrimaryCatIdJob");

/**
 * Assigning primary category ids of the products to the primaryCategoryId custom attribute
 *
 * @return {dw.system.Status} job status
 */
function assignPrimaryCategoryId() {
    const Transaction = require("dw/system/Transaction");
    const ProductMgr = require("dw/catalog/ProductMgr");

    let productIterator = ProductMgr.queryAllSiteProducts();

    if (productIterator.getCount() < 1) {
        // return an error if there is no product since it's unusual
        Logger.error("There is no product in the given catalog");
        productIterator.close();

        return new Status(Status.ERROR);
    }

    Logger.info("Starting primary category id assignment...");

    let numberOfUpdatedProducts = 0;
    while (productIterator.hasNext()) {
        // iterating through all products to assign their primary category ids to custom attribute
        let product = productIterator.next();

        Transaction.wrap(function () {
            let category = product.getPrimaryCategory();

            if (!category && (product.variant || product.variationGroup)) {
                // if no primary category for the product and it's a variant or variation group
                // then get its master product's primary category
                category = product.getMasterProduct().getPrimaryCategory();
            }

            if (category) {
                // assign the primary category id to the custom attribute
                product.custom.primaryCategoryId = category.getID();
            } else {
                // empty it if there is no primary category assignment
                product.custom.primaryCategoryId = "";
            }

            numberOfUpdatedProducts += 1;
        });
    }

    productIterator.close();
    Logger.info("Primary category id assignment is successful. {0} products are updated.", numberOfUpdatedProducts);

    return new Status(Status.OK);
}

module.exports.assignPrimaryCategoryId = assignPrimaryCategoryId;
